// Minute payments (007 FR-045 to FR-058). One ladder per tick; a tick is paid at most once (unique session_id + seq).
import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, ticks } from './schema.ts'
import { config } from '../config.ts'
import { publish } from '../events/bus.ts'
import { audit } from '../ops/audit.ts'
import { log } from '../platform/logger.ts'
import { gateway, GatewayError, type Hex32 } from '../fiber/index.ts'
import { accountRow, getPayerStatus, invalidateBalance } from '../wallet/service.ts'
import { feeFromPpm } from '../shared/money.ts'
import { minutesLeft } from './machine.ts'
import { bothPresent, broadcast } from './presence.ts'
import { lockSession, sessionEventData, tryApply, dryRunNext, type SessionRow } from './engine.ts'

type Tick = typeof ticks.$inferSelect
const GUARD = new Set(['method_not_allowed', 'payee_mismatch', 'amount_mismatch', 'currency_mismatch', 'over_cap', 'not_ready'])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const inflight = new Map<string, Promise<void>>()
/** Resolves when the session's current payment ladder has finished. */
export const inflightFor = async (sessionId: string) => { await inflight.get(sessionId) }

type Outcome =
  | { kind: 'paid'; fee: bigint; hash: Hex32 }
  | { kind: 'failed'; code: string; retry: boolean }
  | { kind: 'guard'; code: string }
  | { kind: 'precondition' }
  | { kind: 'stuck'; hash: Hex32 }

export function payTick(tickId: string, sessionId: string): Promise<void> {
  const prev = inflight.get(sessionId) ?? Promise.resolve()
  // FR-052: chain on the previous ladder, so one session never has two payments in flight.
  const run = prev.then(async () => {
    const [t] = await db().select().from(ticks).where(eq(ticks.id, tickId))
    if (t) await ladder(t)
  }).catch((e) => log().error({ err: e, tick_id: tickId }, 'tick ladder failed'))
  inflight.set(sessionId, run)
  void run.then(() => { if (inflight.get(sessionId) === run) inflight.delete(sessionId) })
  return run
}

async function ladder(first: Tick): Promise<void> {
  const delays = [0, ...config().TICK_RETRY_DELAYS_SECONDS]
  let freshUsed = false
  for (let i = 0; i < delays.length; i++) {
    if (delays[i]) {
      const [s] = await db().select({ version: sessions.version }).from(sessions).where(eq(sessions.id, first.sessionId))
      broadcast(first.sessionId, s?.version ?? 0, () => ({ type: 'retrying', seq: first.seq, attempt: i + 1, next_attempt_at: new Date(Date.now() + delays[i]! * 1000).toISOString(), reason_code: 'payment_failed' }))
      await sleep(delays[i]! * 1000)
    }
    const [t] = await db().select().from(ticks).where(eq(ticks.id, first.id))
    if (!t || t.status === 'paid' || t.status === 'failed') return
    let o = await attempt(t, !freshUsed).catch((e): Outcome => {
      log().warn({ tick_id: t.id, failure: e instanceof GatewayError ? e.code : 'unknown', detail: e instanceof Error ? e.message : String(e) }, 'tick attempt threw')
      return { kind: 'failed', code: e instanceof GatewayError ? e.code : 'unknown', retry: true }
    })
    // Fiber reports an empty payer as "no route". Check the balance so the student sees "Add money", not a routing error.
    if (o.kind === 'failed' && o.code === 'route_not_found' && (await payerIsShort(t))) o = { kind: 'failed', code: 'insufficient_balance', retry: false }
    if (o.kind === 'failed') log().warn({ tick_id: t.id, attempt: i + 1, failure: o.code }, 'tick attempt failed')
    if (o.kind === 'failed' && o.code === 'route_not_found') await resyncPayer(t.sessionId)
    if (o.kind === 'failed' && o.code === 'invoice_expired_or_unknown') freshUsed = true
    if (o.kind === 'paid') return recordPaid(t.id, o.fee, o.hash)
    if (o.kind === 'stuck') {
      await pauseFor(t.sessionId, 'payment_failed')
      return watchTick(t.id)
    }
    if (o.kind === 'precondition') return markFailed(t.id, 'guard_rejected', 'The session was not running')
    if (o.kind === 'guard') {
      await markFailed(t.id, 'guard_rejected', o.code)
      await audit(db(), { actorType: 'system', action: 'session.guard_rejected', subjectId: t.sessionId, detail: { tick_id: t.id, code: o.code } })
      return pauseFor(t.sessionId, o.code === 'over_cap' ? 'cap_reached' : 'payment_failed')
    }
    if (o.code === 'insufficient_balance' || !o.retry || i === delays.length - 1) {
      await markFailed(t.id, o.code, new GatewayError(o.code as never).plainReason)
      return pauseFor(t.sessionId, o.code === 'insufficient_balance' ? 'low_balance' : 'payment_failed')
    }
  }
}

async function payerIsShort(t: Tick): Promise<boolean> {
  const [s] = await db().select({ studentId: sessions.studentId, expectedFee: sessions.expectedFee }).from(sessions).where(eq(sessions.id, t.sessionId))
  if (!s) return false
  const payer = await getPayerStatus(s.studentId).catch(() => null)
  return !!payer && payer.reason !== 'unreachable' && payer.available < t.amount + s.expectedFee
}

/** A stale payer graph finds no route; reconnecting to the hub lets the next retry succeed. */
async function resyncPayer(sessionId: string): Promise<void> {
  const [s] = await db().select({ studentId: sessions.studentId }).from(sessions).where(eq(sessions.id, sessionId))
  const student = s ? await accountRow(s.studentId) : null
  if (student) await gateway.resyncWithHub(student.id).catch((e) => log().warn({ session_id: sessionId, detail: String(e) }, 'hub resync failed'))
}

async function attempt(t: Tick, allowFresh: boolean): Promise<Outcome> {
  const c = config()
  const [s] = await db().select().from(sessions).where(eq(sessions.id, t.sessionId))
  if (!s || s.state !== 'running') return { kind: 'precondition' }
  const tutor = (await accountRow(s.tutorId))!, student = (await accountRow(s.studentId))!

  // Reuse the open request; a fresh one only when the old one expired or was withdrawn unpaid (FR-050, FR-051).
  let address = t.invoiceAddress, hash = t.paymentHash as Hex32 | null
  if (address && hash) {
    // A lookup error throws and the ladder retries. It is never read as "expired", which would pay the minute twice.
    const st = await gateway.invoiceStatus(tutor.id, hash)
    if (st === 'Paid') return { kind: 'paid', ...(await gateway.paymentStatus(student.id, hash)), hash }
    if (st !== 'Open') {
      // The old payment may still land. Only replace the request once the payer node says it failed or never existed.
      const old = await gateway.findPayment(student.id, hash)
      if (old && old.status !== 'Failed') return { kind: 'stuck', hash }
      if (!allowFresh) return { kind: 'failed', code: 'invoice_expired_or_unknown', retry: false }
      await db().update(ticks).set({ supersededPaymentHashes: sql`array_append(${ticks.supersededPaymentHashes}, ${hash})`, invoiceAddress: null, paymentHash: null }).where(eq(ticks.id, t.id))
      address = null; hash = null
    }
  }
  if (!address) {
    const inv = await gateway.createInvoice(tutor.id, { amount: t.amount, description: `dakika:${s.id}:${t.seq}`, expirySeconds: c.TICK_INVOICE_EXPIRY_SECONDS })
    address = inv.invoiceAddress; hash = inv.paymentHash
    await db().update(ticks).set({ invoiceAddress: address, paymentHash: hash, status: 'invoiced', updatedAt: new Date() }).where(eq(ticks.id, t.id))
    await audit(db(), { actorType: 'system', action: 'tick.invoiced', subjectId: t.id, detail: { session_id: s.id, seq: t.seq } })
  }
  if (dryRunNext.has(s.id)) {
    await gateway.dryRun(student.id, address, 'tick')
    dryRunNext.delete(s.id)
  }
  await db().update(ticks).set({ status: 'paying', attempts: t.attempts + 1, paymentStartedAt: t.paymentStartedAt ?? new Date(), updatedAt: new Date() }).where(eq(ticks.id, t.id))
  const expectedFee = s.expectedFee > 0n ? s.expectedFee : feeFromPpm(t.amount, BigInt(c.HUB_FEE_PPM))
  let r
  try {
    r = await gateway.payInvoice(student.id, address, 'tick', {
      expectedPayeePubkey: s.tutorPayeePubkey, expectedAmount: t.amount, remainingCap: (s.capAmount ?? 0n) - s.totalSpent, expectedFee,
      precondition: async () => {
        const [now] = await db().select({ state: sessions.state }).from(sessions).where(eq(sessions.id, s.id))
        if (now?.state !== 'running' || !bothPresent(s.id)) throw new Error('not running')
      },
    })
  } catch (e) {
    if (e instanceof GatewayError && e.code === 'precondition_failed') return { kind: 'precondition' }
    if (e instanceof GatewayError && GUARD.has(e.code)) return { kind: 'guard', code: e.code }
    throw e
  }
  if (r.status === 'Failed') return { kind: 'failed', code: r.failedError ?? 'unknown', retry: true }
  // Wait for a final state, up to the payment timeout (FR-054).
  const deadline = Date.now() + c.TICK_PAYMENT_TIMEOUT_SECONDS * 1000
  let st: { status: string; fee: bigint; failedError?: string } = { status: r.status, fee: r.fee, failedError: r.failedError }
  while (st.status !== 'Success' && st.status !== 'Failed' && Date.now() < deadline) {
    await sleep(500)
    st = await gateway.paymentStatus(student.id, r.paymentHash)
  }
  if (st.status === 'Failed') return { kind: 'failed', code: st.failedError ?? 'unknown', retry: true }
  if (st.status !== 'Success') return { kind: 'stuck', hash: r.paymentHash }
  return (await tutorConfirms(tutor.id, r.paymentHash)) ? { kind: 'paid', fee: st.fee, hash: r.paymentHash } : { kind: 'stuck', hash: r.paymentHash }
}

/** FR-048: both sides must agree. The tutor's request must report Paid. */
async function tutorConfirms(tutorAccount: string, hash: Hex32): Promise<boolean> {
  for (let i = 0; i < 10; i++) {
    if ((await gateway.invoiceStatus(tutorAccount, hash).catch(() => null)) === 'Paid') return true
    await sleep(300)
  }
  return false
}

/** Keeps watching a payment still in progress until it is final. A late success is recorded (money truth). */
export async function watchTick(tickId: string): Promise<void> {
  for (let i = 0; i < 360; i++) {
    const [t] = await db().select().from(ticks).where(eq(ticks.id, tickId))
    if (!t || t.status === 'paid' || !t.paymentHash) return
    const [s] = await db().select({ studentId: sessions.studentId, tutorId: sessions.tutorId }).from(sessions).where(eq(sessions.id, t.sessionId))
    const student = (await accountRow(s!.studentId))!, tutor = (await accountRow(s!.tutorId))!
    const p = await gateway.paymentStatus(student.id, t.paymentHash as Hex32).catch(() => null)
    if (p?.status === 'Success' && await tutorConfirms(tutor.id, t.paymentHash as Hex32)) return recordPaid(t.id, p.fee, t.paymentHash as Hex32)
    if (p?.status === 'Failed' || (!p && t.status === 'invoiced')) return markFailed(t.id, p?.failedError ?? 'unknown', 'The payment did not go through')
    await sleep(5000)
  }
  log().error({ tick_id: tickId }, 'tick_stuck')
}

async function markFailed(tickId: string, code: string, error: string): Promise<void> {
  const [t] = await db().update(ticks).set({ status: 'failed', errorCode: code, error, updatedAt: new Date() }).where(and(eq(ticks.id, tickId), sql`${ticks.status} <> 'paid'`)).returning()
  if (t) await audit(db(), { actorType: 'system', action: 'tick.failed', subjectId: tickId, detail: { session_id: t.sessionId, seq: t.seq, code } })
}

async function pauseFor(sessionId: string, reason: 'payment_failed' | 'low_balance' | 'cap_reached'): Promise<void> {
  await tryApply(sessionId, { type: 'pause', reason }, { type: 'system' })
}

/** Record a confirmed payment, update totals and run the cap and balance checks (FR-031, FR-032, FR-058). */
export async function recordPaid(tickId: string, fee: bigint, hash: Hex32): Promise<void> {
  const res = await db().transaction(async (tx) => {
    const [t] = await tx.select().from(ticks).where(eq(ticks.id, tickId)).for('update')
    if (!t || t.status === 'paid') return null
    const s = await lockSession(tx, t.sessionId)
    const paidAt = new Date()
    const spent = s.totalSpent + t.amount + fee
    // Money truth beats the cap: a confirmed payment is always recorded. The guard makes this branch unreachable in practice.
    const cap = s.capAmount !== null && spent > s.capAmount ? spent : s.capAmount
    if (cap !== s.capAmount) log().error({ session_id: s.id }, 'cap overrun recorded')
    await tx.update(ticks).set({ status: 'paid', fee, paymentHash: hash, paidAt, latencyMs: paidAt.getTime() - t.dueAt.getTime(), updatedAt: paidAt }).where(eq(ticks.id, t.id))
    const [u] = await tx.update(sessions).set({
      capAmount: cap, minutesPaid: s.minutesPaid + t.minutes, totalPaid: s.totalPaid + t.amount, totalFees: s.totalFees + fee, totalSpent: spent,
      expectedFee: fee > s.expectedFee ? fee : s.expectedFee, version: s.version + 1, updatedAt: paidAt,
    }).where(eq(sessions.id, s.id)).returning()
    await publish(tx, { type: 'session.minute_paid', data: sessionEventData(u!, { tick: { id: t.id, seq: t.seq, kind: t.kind, minutes: t.minutes, amount: t.amount, fee, payment_hash: hash, paid_at: paidAt } }) })
    return { s: u!, t: { ...t, fee, paymentHash: hash, paidAt } }
  })
  if (!res) return
  const { s, t } = res
  const student = await accountRow(s.studentId)
  if (student) invalidateBalance(student.id)
  const payer = await getPayerStatus(s.studentId)
  const per = s.tickAmount + s.expectedFee
  const left = minutesLeft(s.capAmount!, s.totalSpent, payer.available, per)
  broadcast(s.id, s.version, (role) => ({
    type: 'tick', kind: t.kind, seq: t.seq, minutes: t.minutes, amount: t.amount, paid_at: t.paidAt, payment_reference: t.paymentHash,
    totals: { minutes_paid: s.minutesPaid, running_minutes: s.runningMinutes, total_paid: s.totalPaid, ...(role === 'student' ? { total_spent: s.totalSpent, total_fees: s.totalFees, minutes_left: left.minutes, minutes_left_limited_by: left.limitedBy } : {}) },
    ...(role === 'student' ? { fee: t.fee } : {}),
  }))
  await afterSpend(s, payer.available, left)
}

/** Cap warning, cap reached and low balance checks after any spend (FR-031 to FR-033). */
export async function afterSpend(s: SessionRow, available: bigint, left: { minutes: number; limitedBy: 'cap' | 'balance' }): Promise<void> {
  const c = config()
  const per = s.tickAmount + s.expectedFee
  if (s.capAmount !== null && s.capWarnedFor !== s.capAmount && s.totalSpent * 100n >= s.capAmount * BigInt(c.CAP_WARNING_PERCENT)) {
    await db().update(sessions).set({ capWarnedFor: s.capAmount }).where(eq(sessions.id, s.id))
    broadcast(s.id, s.version, (role) => role === 'student' ? { type: 'cap_warning', remaining_amount: s.capAmount! - s.totalSpent, minutes_left: left.minutes, minutes_left_limited_by: left.limitedBy } : null)
  }
  if (s.state !== 'running') return
  if (s.capAmount !== null && s.capAmount - s.totalSpent < per) await pauseFor(s.id, 'cap_reached')
  else if (available < per) await pauseFor(s.id, 'low_balance')
}
