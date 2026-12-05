// Booked sessions (007 FR-059 to FR-064): settle the deposit at minute DEPOSIT_MINUTES, or bundle and release on an early end.
import { eq } from 'drizzle-orm'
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
export async function settleForSession(id: string): Promise<void> {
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
  const minutes = Math.min(s.runningMinutes, config().DEPOSIT_MINUTES - 1)
  const reason = s.startedAt ? 'ended_early' : 'not_started'
  if (minutes >= 1) {
    const paid = await payBundle(s.id, minutes)
    if (!paid) {
      await releaseDepositForSession(s.bookingId, id, reason)
      if (!(await payBundle(s.id, minutes))) {
        log().error({ session_id: id }, 'early_end_payment_failed')
        await audit(db(), { actorType: 'system', action: 'session.early_end_payment_failed', subjectId: id, detail: { minutes } })
      }
      await db().update(sessions).set({ depositState: 'released' }).where(eq(sessions.id, id))
      return
    }
  }
  const r = await releaseDepositForSession(s.bookingId, id, reason)
  await db().update(sessions).set({ depositState: r.state }).where(eq(sessions.id, id))
}

async function payBundle(sessionId: string, minutes: number): Promise<boolean> {
  const c = config()
  const [s] = await db().select().from(sessions).where(eq(sessions.id, sessionId))
  if (!s) return false
  const [existing] = await db().select().from(ticks).where(eq(ticks.sessionId, sessionId)).limit(1)
  const tickId = existing?.kind === 'early_end_bundle' ? existing.id : newId('tick')
  if (!existing) await db().insert(ticks).values({ id: tickId, sessionId, seq: 1, kind: 'early_end_bundle', minutes, amount: s.tickAmount * BigInt(minutes), dueAt: new Date() })
  const [t] = await db().select().from(ticks).where(eq(ticks.id, tickId))
  if (t!.status === 'paid') return true
  const tutor = (await accountRow(s.tutorId))!, student = (await accountRow(s.studentId))!
  for (const delay of [0, ...c.TICK_RETRY_DELAYS_SECONDS]) {
    if (delay) await sleep(delay * 1000)
    try {
      const inv = await gateway.createInvoice(tutor.id, { amount: t!.amount, description: `dakika:${sessionId}:bundle`, expirySeconds: c.TICK_INVOICE_EXPIRY_SECONDS })
      await db().update(ticks).set({ invoiceAddress: inv.invoiceAddress, paymentHash: inv.paymentHash, status: 'paying', attempts: t!.attempts + 1, paymentStartedAt: new Date() }).where(eq(ticks.id, tickId))
      const r = await gateway.payInvoice(student.id, inv.invoiceAddress, 'tick', { expectedPayeePubkey: s.tutorPayeePubkey, expectedAmount: t!.amount, remainingCap: (s.capAmount ?? 0n) - s.totalSpent })
      let st = await gateway.paymentStatus(student.id, r.paymentHash)
      for (let i = 0; i < 60 && st.status !== 'Success' && st.status !== 'Failed'; i++) { await sleep(500); st = await gateway.paymentStatus(student.id, r.paymentHash) }
      if (st.status === 'Success') { await recordPaid(tickId, st.fee, r.paymentHash as Hex32); return true }
    } catch (e) {
      log().warn({ err: e, session_id: sessionId }, 'bundle attempt failed')
    }
  }
  await db().update(ticks).set({ status: 'failed', errorCode: 'unknown', error: 'The payment did not go through' }).where(eq(ticks.id, tickId))
  return false
}
