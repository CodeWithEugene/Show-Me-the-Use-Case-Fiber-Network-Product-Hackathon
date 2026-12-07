// Booked sessions (007 FR-059 to FR-064): settle the deposit at minute DEPOSIT_MINUTES, or bundle and release on an early end.
import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, ticks } from './schema.ts'
import { config } from '../config.ts'
import { log } from '../platform/logger.ts'
import { newId } from '../shared/ids.ts'
import { audit } from '../ops/audit.ts'
import { gateway, type Hex32 } from '../fiber/index.ts'
import { accountRow, getPayerStatus } from '../wallet/service.ts'
import { settleDepositForSession, releaseDepositForSession, getDeposit } from '../bookings/service.ts'
import { broadcast } from './presence.ts'
import { lockSession, tryApply } from './engine.ts'
import { recordPaid, afterSpend } from './ticks.ts'
import { minutesLeft } from './machine.ts'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Minute DEPOSIT_MINUTES ended with both present. Per minute billing starts only after the settle confirms. */
const settling = new Map<string, Promise<void>>()
/** Resolves when the session's deposit settle, if one is running, has finished. */
export const settlingFor = async (sessionId: string) => { await settling.get(sessionId) }

export function settleForSession(id: string): Promise<void> {
  const running = settling.get(id)
  if (running) return running
  const p = settleOnce(id).finally(() => settling.delete(id))
  settling.set(id, p)
  return p
}

async function settleOnce(id: string): Promise<void> {
  const c = config()
  const [s] = await db().select().from(sessions).where(eq(sessions.id, id))
  if (!s?.bookingId || s.depositState === 'settled') return
  await db().update(sessions).set({ depositState: 'settling' }).where(eq(sessions.id, id))
  try {
    const r = await settleDepositForSession(s.bookingId, id)
    const d = await getDeposit(s.bookingId)
    const row = await db().transaction(async (tx) => {
      const cur = await lockSession(tx, id)
      if (cur.depositState === 'settled') return null
      const spent = cur.totalSpent + d.amount + r.fee
      const [u] = await tx.update(sessions).set({
        depositState: 'settled', depositMinutes: c.DEPOSIT_MINUTES, nextSeq: c.DEPOSIT_MINUTES + 1, totalPaid: cur.totalPaid + d.amount, totalFees: cur.totalFees + r.fee,
        totalSpent: spent, capAmount: cur.capAmount !== null && spent > cur.capAmount ? spent : cur.capAmount, version: cur.version + 1, updatedAt: new Date(),
      }).where(eq(sessions.id, id)).returning()
      return u!
    })
    if (!row) return
    const payer = await getPayerStatus(row.studentId)
    const left = minutesLeft(row.capAmount!, row.totalSpent, payer.available, row.tickAmount + row.expectedFee)
    broadcast(id, row.version, (role) => ({
      type: 'tick', kind: 'deposit', seq: 0, minutes: c.DEPOSIT_MINUTES, amount: d.amount, paid_at: r.paidAt, payment_reference: r.paymentHash,
      totals: { minutes_paid: row.minutesPaid, running_minutes: row.runningMinutes, total_paid: row.totalPaid, ...(role === 'student' ? { total_spent: row.totalSpent, total_fees: row.totalFees, minutes_left: left.minutes, minutes_left_limited_by: left.limitedBy } : {}) },
      ...(role === 'student' ? { fee: r.fee } : {}),
    }))
    await afterSpend(row, payer.available, left)
  } catch (e) {
    log().error({ err: e, session_id: id }, 'deposit_settle_failed')
    await db().update(sessions).set({ depositState: 'held' }).where(eq(sessions.id, id))
    await audit(db(), { actorType: 'system', action: 'session.deposit_settle_failed', subjectId: id })
    await tryApply(id, { type: 'pause', reason: 'payment_failed' }, { type: 'system' })
  }
}

/** Ended before the deposit settled: pay the completed minutes as one bundle while the hold is still there, then release (FR-063, FR-064). */
export async function endBookedEarly(id: string): Promise<void> {
  const [s] = await db().select().from(sessions).where(eq(sessions.id, id))
  if (!s?.bookingId) return
  // The deposit may already be decided as a settle (the minute 10 settle failed half way, or the sweep ruled a no show).
  // Then the deposit pays for the minutes, and a bundle on top would charge them twice.
  const dep = await getDeposit(s.bookingId)
  if (dep.state === 'settling' || dep.state === 'settled') {
    await settleForSession(id)
    return
  }
  const minutes = Math.min(s.runningMinutes, config().DEPOSIT_MINUTES - 1)
  const reason = s.startedAt ? 'ended_early' : 'not_started'
  if (minutes >= 1 && !(await payBundle(s.id, minutes))) {
    log().error({ session_id: id }, 'early_end_payment_failed')
    await audit(db(), { actorType: 'system', action: 'session.early_end_payment_failed', subjectId: id, detail: { minutes } })
  }
  const r = await releaseDepositForSession(s.bookingId, id, reason)
  await db().update(sessions).set({ depositState: r.state }).where(eq(sessions.id, id))
}

/** Waits for a payment to reach a final state. Null when it is still in progress after the wait. */
async function settled(studentAccount: string, hash: Hex32, seconds: number) {
  for (let i = 0; i < seconds * 2; i++) {
    const st = await gateway.findPayment(studentAccount, hash)
    if (!st || st.status === 'Success' || st.status === 'Failed') return st
    await sleep(500)
  }
  return undefined
}

/** One bundle payment, at most once. Every attempt first checks the stored request before making another. */
export async function payBundle(sessionId: string, minutes: number): Promise<boolean> {
  const c = config()
  const [s] = await db().select().from(sessions).where(eq(sessions.id, sessionId))
  if (!s) return false
  const [existing] = await db().select().from(ticks).where(and(eq(ticks.sessionId, sessionId), eq(ticks.kind, 'early_end_bundle')))
  const tickId = existing?.id ?? newId('tick')
  if (!existing) await db().insert(ticks).values({ id: tickId, sessionId, seq: s.nextSeq, kind: 'early_end_bundle', minutes, amount: s.tickAmount * BigInt(minutes), dueAt: new Date() })
  const tutor = (await accountRow(s.tutorId))!, student = (await accountRow(s.studentId))!
  for (const delay of [0, ...c.TICK_RETRY_DELAYS_SECONDS]) {
    if (delay) await sleep(delay * 1000)
    try {
      const [t] = await db().select().from(ticks).where(eq(ticks.id, tickId))
      if (t!.status === 'paid') return true
      let address = t!.invoiceAddress, hash = t!.paymentHash as Hex32 | null
      if (address && hash) {
        const prev = await settled(student.id, hash, c.TICK_PAYMENT_TIMEOUT_SECONDS)
        if (prev === undefined) continue // still in flight, never start a second payment beside it
        if (prev?.status === 'Success') { await recordPaid(tickId, prev.fee, hash); return true }
        // Failed or never sent. Reuse the request while it is open, otherwise withdraw it and make a new one.
        if ((await gateway.cancelInvoice(tutor.id, hash).catch(() => ({ status: 'Open' as const }))).status !== 'Open' || prev?.status === 'Failed') {
          await db().update(ticks).set({ supersededPaymentHashes: sql`array_append(${ticks.supersededPaymentHashes}, ${hash})`, invoiceAddress: null, paymentHash: null }).where(eq(ticks.id, tickId))
          address = null; hash = null
        }
      }
      if (!address || !hash) {
        const inv = await gateway.createInvoice(tutor.id, { amount: t!.amount, description: `dakika:${sessionId}:bundle`, expirySeconds: c.TICK_INVOICE_EXPIRY_SECONDS })
        address = inv.invoiceAddress; hash = inv.paymentHash
        await db().update(ticks).set({ invoiceAddress: address, paymentHash: hash, status: 'invoiced' }).where(eq(ticks.id, tickId))
      }
      await db().update(ticks).set({ status: 'paying', attempts: sql`${ticks.attempts} + 1`, paymentStartedAt: new Date() }).where(eq(ticks.id, tickId))
      await gateway.payInvoice(student.id, address, 'tick', { expectedPayeePubkey: s.tutorPayeePubkey, expectedAmount: t!.amount, remainingCap: (s.capAmount ?? 0n) - s.totalSpent })
      const st = await settled(student.id, hash, c.TICK_PAYMENT_TIMEOUT_SECONDS)
      if (st?.status === 'Success') { await recordPaid(tickId, st.fee, hash); return true }
    } catch (e) {
      log().warn({ err: e, session_id: sessionId }, 'bundle attempt failed')
    }
  }
  // Left as it is when a payment may still land: restart recovery and reconciliation watch open ticks.
  await db().update(ticks).set({ status: 'failed', errorCode: 'unknown', error: 'The payment did not go through' }).where(and(eq(ticks.id, tickId), sql`${ticks.status} <> 'paid'`, sql`${ticks.paymentHash} is null`))
  return false
}
