// Activation, top up and withdrawal as resumable job steps. Each step reads node truth and either
// finishes, or advances one stage and schedules itself again.
import { and, eq, sql, gte, isNotNull } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { paymentAccounts, channels, walletEvents } from './schema.ts'
import { config } from '../config.ts'
import { newId } from '../shared/ids.ts'
import { AppError } from '../shared/errors.ts'
import { publish } from '../events/bus.ts'
import { enqueue, registerJob } from '../platform/jobs.ts'
import { audit } from '../ops/audit.ts'
import { log } from '../platform/logger.ts'
import { accountInfo, hubAccount, listChannels, listPeers, openChannel, connectPeer, updateChannelFee, gateway, GatewayError, type AccountInfo, type Hex32 } from '../fiber/index.ts'
import { accountRow, getBalance, setReadiness, invalidateBalance } from './service.ts'
import { ckb, demoRates } from './rates.ts'

const STEP_SECONDS = 3
const MIN = 60_000

/** A channel can only be opened with a connected peer. Connecting twice is harmless. */
async function connectToHub(node: AccountInfo, hub: AccountInfo): Promise<void> {
  const [row] = await db().select({ address: paymentAccounts.p2pAddress }).from(paymentAccounts).where(eq(paymentAccounts.id, hub.id))
  if (!row?.address) return
  if ((await listPeers(node).catch((): string[] => [])).includes(hub.pubkey)) return
  await connectPeer(node, row.address).catch((e) => log().debug({ err: e, account_id: node.id }, 'connect to hub'))
  // Fiber refuses open_channel until the peers have exchanged Init, which takes a moment after connecting.
  await new Promise((r) => setTimeout(r, 1500))
}

// ---------- Tutor activation (F03) ----------

export async function activateTutor(userId: string): Promise<void> {
  const row = await accountRow(userId)
  if (!row) return // the claim job will call again once a node is assigned
  if (row.readiness === 'ready' || row.readiness === 'low_capacity') return
  await db().transaction(async (tx) => {
    await tx.update(paymentAccounts).set({ activationRequestedAt: sql`coalesce(${paymentAccounts.activationRequestedAt}, now())`, activationAttempt: sql`greatest(${paymentAccounts.activationAttempt}, 1)` }).where(eq(paymentAccounts.id, row.id))
    await setReadiness(tx, row.id, userId, 'activating')
  })
  await enqueue('wallet.activation_step', { accountId: row.id }, { singletonKey: `activate:${row.id}` })
}

export async function activationStep(accountId: string): Promise<'ready' | 'waiting' | 'delayed'> {
  const c = config()
  const [row] = await db().select().from(paymentAccounts).where(eq(paymentAccounts.id, accountId))
  if (!row?.userId || row.role !== 'tutor') return 'ready'
  if (row.readiness === 'ready' || row.readiness === 'low_capacity') return 'ready'
  const hub = await hubAccount()
  const tutor = (await accountInfo(accountId))!
  const target = ckb(row.isDemo ? c.DEMO_TUTOR_INBOUND_CKB : c.TUTOR_INBOUND_CKB)
  const hubChans = await listChannels(hub, tutor.pubkey)
  const ready = hubChans.filter((ch) => ch.state.state_name === 'ChannelReady')
  const opening = hubChans.filter((ch) => !['ChannelReady', 'Closed', 'ShuttingDown'].includes(ch.state.state_name))
  // Every public hub channel toward a tutor charges the hub fee, which is Dakika's 2.5 percent (F03, D2).
  // Fiber refuses update_channel on private channels; those are the tutor's own and carry no hub inbound.
  for (const ch of ready.filter((x) => x.is_public)) {
    if (ch.tlc_fee_proportional_millionths !== BigInt(c.HUB_FEE_PPM)) await updateChannelFee(hub, ch.channel_id, c.HUB_FEE_PPM)
  }
  const inbound = ready.reduce((a, ch) => a + ch.local_balance, 0n)
  if (inbound >= target / 2n) {
    // Route check. The hub dry runs a small payment to the tutor.
    const probe = await gateway.createInvoice(accountId, { amount: ckb(1), description: `dakika-route-check:${accountId}`, expirySeconds: 120 })
    try {
      await gateway.dryRun(hub.id, probe.invoiceAddress, 'transfer')
    } catch (e) {
      log().info({ account_id: accountId, code: (e as GatewayError).code }, 'route check not passing yet')
      await enqueue('wallet.activation_step', { accountId }, { startAfterSeconds: STEP_SECONDS })
      return 'waiting'
    } finally {
      await gateway.cancelInvoice(accountId, probe.paymentHash).catch(() => undefined)
    }
    await syncTutorChannels(accountId)
    await db().transaction(async (tx) => {
      await tx.update(paymentAccounts).set({ activationStep: 'done', activatedAt: new Date() }).where(eq(paymentAccounts.id, accountId))
      await setReadiness(tx, accountId, row.userId!, 'ready')
      await audit(tx, { actorType: 'system', action: 'money.tutor_activated', subjectId: row.userId })
    })
    return 'ready'
  }
  if (!opening.length) {
    await connectToHub(tutor, hub)
    const temp = await openChannel(hub, { pubkey: tutor.pubkey, fundingAmount: target, isPublic: true, feePpm: c.HUB_FEE_PPM })
    await db().insert(channels).values({ accountId, purpose: 'tutor_inbound', counterpartyPubkey: hub.pubkey, temporaryChannelId: temp, funder: 'hub', fundingAmount: target, isPublic: true, feePpm: c.HUB_FEE_PPM, state: 'NegotiatingFunding' })
    await db().update(paymentAccounts).set({ activationStep: 'channel' }).where(eq(paymentAccounts.id, accountId))
  }
  const started = row.activationRequestedAt?.getTime() ?? Date.now()
  if (Date.now() - started > c.TUTOR_ACTIVATION_TIMEOUT_MINUTES * MIN) {
    const next = row.activationAttempt >= 2 ? 'action_needed' : 'delayed'
    await db().transaction(async (tx) => {
      await tx.update(paymentAccounts).set({ activationAttempt: row.activationAttempt + 1, activationRequestedAt: new Date() }).where(eq(paymentAccounts.id, accountId))
      await setReadiness(tx, accountId, row.userId!, next)
    })
    if (next === 'action_needed') return 'delayed'
  }
  await enqueue('wallet.activation_step', { accountId }, { startAfterSeconds: STEP_SECONDS })
  return 'waiting'
}

/**
 * Fills in tutor_inbound records still waiting for their channel: the real channel id, state and balances
 * as the tutor's node reports them. Pairs each record with one ready public hub channel not yet recorded.
 * Safe to rerun. Returns how many records were filled in.
 */
export async function syncTutorChannels(accountId: string): Promise<number> {
  const hub = await hubAccount()
  const tutor = (await accountInfo(accountId))!
  const recorded = new Set((await db().select({ id: channels.channelId }).from(channels).where(isNotNull(channels.channelId))).map((r) => r.id))
  const ready = (await listChannels(tutor, hub.pubkey)).filter((ch) => ch.is_public && ch.state.state_name === 'ChannelReady' && !recorded.has(ch.channel_id))
  const waiting = await db().select().from(channels).where(and(eq(channels.accountId, accountId), eq(channels.purpose, 'tutor_inbound'), sql`${channels.channelId} is null`))
  let filled = 0
  for (const [i, row] of waiting.entries()) {
    const ch = ready[i]
    if (!ch) break
    await db().update(channels).set({
      channelId: ch.channel_id, state: 'ChannelReady', readyAt: row.readyAt ?? new Date(), lastSyncedAt: new Date(),
      localBalance: ch.local_balance, remoteBalance: ch.remote_balance, offeredTlcBalance: ch.offered_tlc_balance, receivedTlcBalance: ch.received_tlc_balance,
    }).where(eq(channels.id, row.id))
    filled++
  }
  return filled
}

// ---------- Mock top up (F06) ----------

export async function startTopup(userId: string, amount: bigint, idempotencyKey: string, isDemo: boolean, system = false): Promise<typeof walletEvents.$inferSelect> {
  const c = config()
  // system: demo provisioning only (013). Users never reach this path.
  if (isDemo && !system) throw new AppError('permission', 'demo_topup_disabled')
  if (amount <= 0n) throw new AppError('invalid_request', 'amount_invalid', undefined, { param: 'amount' })
  if (amount < ckb(c.MIN_CHANNEL_CKB)) throw new AppError('invalid_request', 'topup_below_minimum', undefined, { param: 'amount' })
  if (amount > ckb(c.TOPUP_MAX_CKB)) throw new AppError('invalid_request', 'topup_above_maximum', undefined, { param: 'amount' })
  const row = await accountRow(userId)
  if (!row || row.status !== 'ready') throw new AppError('conflict', 'account_not_ready')
  const [same] = await db().select().from(walletEvents).where(and(eq(walletEvents.userId, userId), eq(walletEvents.idempotencyKey, idempotencyKey)))
  if (same) return same
  const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0)
  const [{ n }] = (await db().select({ n: sql<number>`count(*)::int` }).from(walletEvents)
    .where(and(eq(walletEvents.userId, userId), eq(walletEvents.kind, 'topup'), gte(walletEvents.createdAt, dayStart), sql`status <> 'failed'`))) as [{ n: number }]
  if (n >= c.TOPUP_MAX_PER_DAY && !system) throw new AppError('rate_limited', 'topup_daily_limit', undefined, { retryAfterSeconds: 3600 })
  try {
    const [ev] = await db().insert(walletEvents).values({
      id: newId('wev'), userId, accountId: row.id, kind: 'topup', amount, status: 'pending', stage: 'sending', mock: true,
      rateSnapshot: { usd_per_ckb: demoRates().usdPerCkb, kes_per_usd: demoRates().kesPerUsd }, idempotencyKey,
    }).returning()
    await enqueue('wallet.topup_step', { id: ev!.id })
    return ev!
  } catch (e) {
    if (String((e as Error).message).includes('wallet_events_one_topup') || (e as { cause?: { constraint?: string } }).cause?.constraint === 'wallet_events_one_topup') {
      throw new AppError('conflict', 'topup_in_progress')
    }
    throw e
  }
}

export async function topupStep(id: string): Promise<void> {
  const c = config()
  const [ev] = await db().select().from(walletEvents).where(eq(walletEvents.id, id))
  if (!ev || ev.status !== 'pending') return
  const student = (await accountInfo(ev.accountId))!
  const hub = await hubAccount()
  const fail = async (code: string) => {
    await db().update(walletEvents).set({ status: 'failed', stage: 'failed', failureCode: code, completedAt: new Date() }).where(eq(walletEvents.id, id))
  }
  if (Date.now() - ev.createdAt.getTime() > 10 * MIN) return fail('timeout')

  if (ev.stage === 'sending' || ev.stage === 'confirming') {
    // Mock top up: every pool node is prefunded on chain when it is registered (faucet on testnet, the dev chain
    // on fiber-forge). The student's own node funds the channel, so the money in it is the student's, not the hub's.
    await connectToHub(student, hub)
    const temp = await openChannel(student, { pubkey: hub.pubkey, fundingAmount: ev.amount + ckb(c.CHANNEL_RESERVE_CKB), isPublic: false })
      .catch(async (e) => { log().warn({ err: e, id }, 'top up channel open failed'); return null })
    if (!temp) return fail('channel_open_failed')
    await db().insert(channels).values({ accountId: ev.accountId, purpose: 'student_funding', counterpartyPubkey: hub.pubkey, temporaryChannelId: temp, funder: 'user', fundingAmount: ev.amount + ckb(c.CHANNEL_RESERVE_CKB), isPublic: false, walletEventId: id, state: 'NegotiatingFunding' })
    await db().update(walletEvents).set({ stage: 'opening' }).where(eq(walletEvents.id, id))
    return enqueue('wallet.topup_step', { id }, { startAfterSeconds: STEP_SECONDS })
  }

  if (ev.stage === 'opening') {
    const known = new Set((await db().select({ id: channels.channelId }).from(channels).where(and(eq(channels.accountId, ev.accountId), isNotNull(channels.channelId)))).map((r) => r.id))
    const mine = (await listChannels(student, hub.pubkey)).filter((ch) => !known.has(ch.channel_id) && (ch as { is_acceptor?: boolean }).is_acceptor === false)
    const readyOne = mine.find((ch) => ch.state.state_name === 'ChannelReady')
    if (!readyOne) return enqueue('wallet.topup_step', { id }, { startAfterSeconds: STEP_SECONDS })
    await db().transaction(async (tx) => {
      await tx.update(channels).set({ channelId: readyOne.channel_id, state: 'ChannelReady', readyAt: new Date(), localBalance: readyOne.local_balance, remoteBalance: readyOne.remote_balance })
        .where(and(eq(channels.walletEventId, id)))
      await tx.update(walletEvents).set({ status: 'done', stage: 'done', completedAt: new Date() }).where(eq(walletEvents.id, id))
      await publish(tx, { type: 'topup.completed', data: { user_id: ev.userId, wallet_event_id: id, amount: ev.amount.toString(), currency: 'CKB' } })
      await audit(tx, { actorType: 'user', actorId: ev.userId, action: 'money.topup_completed', subjectId: id, detail: { amount: ev.amount } })
    })
    invalidateBalance(ev.accountId)
  }
}

// ---------- Mock withdrawal (F17) ----------

export const PHONE = /^(?:\+254|0)(7|1)\d{8}$/
export const maskPhone = (p: string) => {
  const d = p.replace(/^0/, '+254')
  return `+254 ${d[4]}•• ••• ${d.slice(-3)}`
}

export async function startWithdrawal(userId: string, amount: bigint | 'all', phone: string, idempotencyKey: string): Promise<typeof walletEvents.$inferSelect> {
  const clean = phone.replace(/\s+/g, '')
  if (!PHONE.test(clean)) throw new AppError('invalid_request', 'phone_invalid', undefined, { param: 'phone' })
  const row = await accountRow(userId)
  if (!row || row.status !== 'ready') throw new AppError('conflict', 'account_not_ready')
  const [same] = await db().select().from(walletEvents).where(and(eq(walletEvents.userId, userId), eq(walletEvents.idempotencyKey, idempotencyKey)))
  if (same) return same
  const [pending] = await db().select({ id: walletEvents.id }).from(walletEvents).where(and(eq(walletEvents.userId, userId), eq(walletEvents.kind, 'withdrawal'), eq(walletEvents.status, 'pending')))
  if (pending) throw new AppError('conflict', 'withdrawal_in_progress')
  const bal = await getBalance(userId, true)
  if (!bal.live) throw new AppError('fiber_unavailable', 'hub_unreachable')
  const value = amount === 'all' ? bal.available : amount
  if (value <= 0n) throw new AppError('invalid_request', 'amount_invalid', undefined, { param: 'amount' })
  if (value > bal.available) throw new AppError('invalid_request', 'amount_above_available', undefined, { param: 'amount' })
  const [ev] = await db().insert(walletEvents).values({
    id: newId('wev'), userId, accountId: row.id, kind: 'withdrawal', amount: value, status: 'pending', stage: 'paying', mock: true,
    rateSnapshot: { usd_per_ckb: demoRates().usdPerCkb, kes_per_usd: demoRates().kesPerUsd }, phoneMasked: maskPhone(clean), idempotencyKey,
  }).returning()
  await enqueue('wallet.withdraw_step', { id: ev!.id })
  return ev!
}

export async function withdrawStep(id: string): Promise<void> {
  const [ev] = await db().select().from(walletEvents).where(eq(walletEvents.id, id))
  if (!ev || ev.status !== 'pending') return
  const hub = await hubAccount()
  const finish = async (ok: boolean, hash: string | null, code?: string) => {
    await db().transaction(async (tx) => {
      await tx.update(walletEvents).set({ status: ok ? 'done' : 'failed', stage: ok ? 'done' : 'failed', paymentHash: hash, failureCode: code ?? null, completedAt: new Date() }).where(eq(walletEvents.id, id))
      if (ok) await publish(tx, { type: 'withdrawal.completed', data: { user_id: ev.userId, wallet_event_id: id, amount: ev.amount.toString(), currency: 'CKB', mock: true } })
    })
    invalidateBalance(ev.accountId)
  }
  if (!ev.paymentHash) {
    // The tutor pays a hub invoice, which refills the hub's capacity toward the tutor (J7).
    const inv = await gateway.createInvoice(hub.id, { amount: ev.amount, description: `dakika-withdrawal:${id}`, expirySeconds: 600 })
    await db().update(walletEvents).set({ paymentHash: inv.paymentHash }).where(eq(walletEvents.id, id))
    try {
      const r = await gateway.payInvoice(ev.accountId, inv.invoiceAddress, 'transfer', { expectedPayeePubkey: hub.pubkey, expectedAmount: ev.amount })
      if (r.status === 'Failed') return finish(false, inv.paymentHash, 'payment_failed')
    } catch (e) {
      log().warn({ err: e, id }, 'withdrawal payment refused')
      return finish(false, inv.paymentHash, 'payment_failed')
    }
    return enqueue('wallet.withdraw_step', { id }, { startAfterSeconds: 1 })
  }
  const st = await gateway.paymentStatus(ev.accountId, ev.paymentHash as Hex32).catch(() => null)
  if (st?.status === 'Success') return finish(true, ev.paymentHash)
  if (st?.status === 'Failed') return finish(false, ev.paymentHash, 'payment_failed')
  if (Date.now() - ev.createdAt.getTime() > 2 * MIN) return finish(false, ev.paymentHash, 'timeout')
  return enqueue('wallet.withdraw_step', { id }, { startAfterSeconds: 1 })
}

registerJob('wallet.activation_step', async (d) => { await activationStep(String(d.accountId)) })
registerJob('wallet.topup_step', async (d) => { await topupStep(String(d.id)) })
registerJob('wallet.withdraw_step', async (d) => { await withdrawStep(String(d.id)) })
