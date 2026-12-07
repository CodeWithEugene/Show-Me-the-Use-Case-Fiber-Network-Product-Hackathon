// MoneyService (006 contracts/money-service.md). What other features call. No Fiber types leak out.
import { eq, sql } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { paymentAccounts, balanceSnapshots } from './schema.ts'
import { accountInfo, hubAccount, listChannels, gateway, type AccountInfo, type Hex32 } from '../fiber/index.ts'
import { AppError } from '../shared/errors.ts'
import { publish } from '../events/bus.ts'

export type Readiness = 'not_started' | 'provisioning' | 'activating' | 'ready' | 'low_capacity' | 'delayed' | 'action_needed'
const ACCEPTING = new Set<Readiness>(['ready', 'low_capacity'])

export async function accountRow(userId: string) {
  const [row] = await db().select().from(paymentAccounts).where(eq(paymentAccounts.userId, userId))
  return row ?? null
}

export async function getAccountForUser(userId: string): Promise<{ account: string; pubkey: string; role: 'tutor' | 'student'; ready: boolean; info: AccountInfo }> {
  const row = await accountRow(userId)
  if (!row) throw new AppError('conflict', 'account_not_ready')
  const info = (await accountInfo(row.id))!
  return { account: row.id, pubkey: row.pubkey, role: row.role as 'tutor' | 'student', ready: row.status === 'ready', info }
}

export async function getReadiness(userId: string): Promise<{ state: Readiness; since: Date; accepting: boolean }> {
  const row = await accountRow(userId)
  if (!row) return { state: 'provisioning', since: new Date(), accepting: false }
  const state = row.status === 'ready' ? row.readiness : row.readiness === 'not_started' ? 'not_started' : 'provisioning'
  return { state, since: row.readinessSince, accepting: row.status === 'ready' && ACCEPTING.has(row.readiness) }
}

export async function setReadiness(tx: Tx, accountId: string, userId: string, state: Readiness): Promise<void> {
  const r = await tx.update(paymentAccounts).set({ readiness: state, readinessSince: new Date(), updatedAt: new Date() })
    .where(sql`${paymentAccounts.id} = ${accountId} and ${paymentAccounts.readiness} <> ${state}`).returning({ id: paymentAccounts.id })
  if (!r.length) return
  await publish(tx, { type: 'money.readiness_changed', data: { user_id: userId, state } })
  if (state === 'ready') await publish(tx, { type: 'tutor.ready', data: { user_id: userId } })
}

export interface Balance { available: bigint; held: bigint; inbound: bigint; readyChannels: number; currency: 'CKB'; asOf: Date; live: boolean }

const liveCache = new Map<string, { at: number; value: Balance }>()

/** Live balance from the node, at most 5 seconds old. Falls back to the last snapshot when unreachable. */
export async function getBalance(userId: string, fresh = false): Promise<Balance> {
  const row = await accountRow(userId)
  if (!row) return { available: 0n, held: 0n, inbound: 0n, readyChannels: 0, currency: 'CKB', asOf: new Date(), live: true }
  const cached = liveCache.get(row.id)
  if (!fresh && cached && Date.now() - cached.at < 5000) return cached.value
  try {
    const hub = await hubAccount()
    const info = (await accountInfo(row.id))!
    const chans = (await listChannels(info, hub.pubkey)).filter((c) => c.state.state_name === 'ChannelReady')
    const value: Balance = {
      // Fiber keeps an in flight payment (a held deposit) inside local_balance and also reports it as
      // offered_tlc_balance, so spendable is the difference. Measured on fnn 0.10.1 testnet, 7 Dec.
      available: chans.reduce((a, c) => a + (c.local_balance > c.offered_tlc_balance ? c.local_balance - c.offered_tlc_balance : 0n), 0n),
      held: chans.reduce((a, c) => a + c.offered_tlc_balance, 0n),
      inbound: chans.reduce((a, c) => a + c.remote_balance, 0n),
      readyChannels: chans.length, currency: 'CKB', asOf: new Date(), live: true,
    }
    liveCache.set(row.id, { at: Date.now(), value })
    const [last] = await db().select().from(balanceSnapshots).where(eq(balanceSnapshots.accountId, row.id)).orderBy(sql`taken_at desc`).limit(1)
    if (!last || last.spendable !== value.available || last.held !== value.held) {
      await db().insert(balanceSnapshots).values({ accountId: row.id, spendable: value.available, held: value.held, inboundRemaining: value.inbound, readyChannels: value.readyChannels, source: 'on_demand' })
    }
    return value
  } catch {
    const [last] = await db().select().from(balanceSnapshots).where(eq(balanceSnapshots.accountId, row.id)).orderBy(sql`taken_at desc`).limit(1)
    return { available: last?.spendable ?? 0n, held: last?.held ?? 0n, inbound: last?.inboundRemaining ?? 0n, readyChannels: last?.readyChannels ?? 0, currency: 'CKB', asOf: last?.takenAt ?? new Date(), live: false }
  }
}
export const invalidateBalance = (accountId: string) => { liveCache.delete(accountId) }

export async function getPayerStatus(userId: string): Promise<{ canPay: boolean; available: bigint; account: string; reason?: 'not_ready' | 'empty' | 'unreachable' }> {
  const row = await accountRow(userId)
  if (!row || row.status !== 'ready') return { canPay: false, available: 0n, account: row?.id ?? '', reason: 'not_ready' }
  const b = await getBalance(userId, true)
  if (!b.live) return { canPay: false, available: b.available, account: row.id, reason: 'unreachable' }
  return b.available > 0n ? { canPay: true, available: b.available, account: row.id } : { canPay: false, available: 0n, account: row.id, reason: 'empty' }
}

/** Tutor can receive when ready and the hub's capacity toward them covers the amount. */
export async function canReceive(tutorUserId: string, amount: bigint): Promise<{ canReceive: boolean; inboundRemaining: bigint; reason?: 'not_ready' | 'low_inbound' | 'unreachable' }> {
  const r = await getReadiness(tutorUserId)
  if (!r.accepting) return { canReceive: false, inboundRemaining: 0n, reason: 'not_ready' }
  const b = await getBalance(tutorUserId, true)
  if (!b.live) return { canReceive: false, inboundRemaining: b.inbound, reason: 'unreachable' }
  return b.inbound >= amount ? { canReceive: true, inboundRemaining: b.inbound } : { canReceive: false, inboundRemaining: b.inbound, reason: 'low_inbound' }
}

// 009 reconciliation hooks. Read only, node truth.
export async function verifyInvoice(payeeUserId: string, paymentHash: string) {
  const row = await accountRow(payeeUserId)
  if (!row) return null
  return gateway.invoiceStatus(row.id, paymentHash as Hex32).catch(() => null)
}
export async function verifyPayment(payerUserId: string, paymentHash: string) {
  const row = await accountRow(payerUserId)
  if (!row) return null
  return gateway.paymentStatus(row.id, paymentHash as Hex32).catch(() => null)
}
