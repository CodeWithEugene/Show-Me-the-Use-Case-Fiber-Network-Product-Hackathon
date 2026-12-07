// Deposit lifecycle (008 R1 to R8). A hold invoice on the tutor's node, paid by the student, settled or released later.
// Decision first (status settling or releasing in one transaction with the booking), node call second, sweep finishes after a crash.
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, inArray, lte, sql } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { bookings, deposits } from './schema.ts'
import { config } from '../config.ts'
import { publish } from '../events/bus.ts'
import { audit } from '../ops/audit.ts'
import { log } from '../platform/logger.ts'
import { sealSecret, openSecret } from '../platform/crypto.ts'
import { gateway, GatewayError, type Hex32 } from '../fiber/index.ts'
import { accountRow, invalidateBalance } from '../wallet/service.ts'

export type Booking = typeof bookings.$inferSelect
export type Deposit = typeof deposits.$inferSelect
export type Outcome = NonNullable<Deposit['outcome']>
type Terminal = 'completed' | 'student_no_show' | 'tutor_no_show' | 'missed' | 'cancelled'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Step 1: a hold invoice on the tutor node with our own hash. The preimage is stored sealed and never leaves this module. */
export async function createHold(depositId: string, bookingId: string, tutorUserId: string, amount: bigint) {
  const tutor = (await accountRow(tutorUserId))!
  const preimage = randomBytes(32)
  const hash = `0x${createHash('sha256').update(preimage).digest('hex')}` as Hex32
  const inv = await gateway.createHoldInvoice(tutor.id, { amount, paymentHash: hash, description: `dakika-deposit:${bookingId}`, expirySeconds: 3600 })
  return { inv, preimageEnc: sealSecret(preimage, depositId), payee: tutor.pubkey }
}

/** Step 2: the student pays. The payment stays Inflight while held. */
export async function payHold(depositId: string): Promise<void> {
  const c = config()
  const [d] = await db().select().from(deposits).where(eq(deposits.id, depositId))
  if (!d || d.status !== 'pending' || d.paymentSentAt) return
  const [b] = await db().select().from(bookings).where(eq(bookings.id, d.bookingId))
  const student = (await accountRow(b!.studentId))!
  try {
    await gateway.payInvoice(student.id, d.invoiceAddress, 'deposit', { expectedPayeePubkey: d.payeePubkey, expectedAmount: d.amount })
    const sent = new Date(), expires = new Date(sent.getTime() + c.HOLD_FINAL_EXPIRY_MS)
    await db().update(deposits).set({
      paymentSentAt: sent, holdExpiresAt: expires, safetyReleaseAt: new Date(expires.getTime() - c.HOLD_SAFETY_RELEASE_MINUTES * 60_000),
      confirmDeadlineAt: new Date(sent.getTime() + c.DEPOSIT_CONFIRM_TIMEOUT_SECONDS * 1000), updatedAt: sent,
    }).where(eq(deposits.id, d.id))
    invalidateBalance(student.id)
  } catch (e) {
    await failHold(d, e instanceof GatewayError ? e.plainReason : 'We could not hold the deposit')
  }
}

async function failHold(d: Deposit, reason: string): Promise<void> {
  const tutor = await accountRow((await db().select({ t: bookings.tutorId }).from(bookings).where(eq(bookings.id, d.bookingId)))[0]!.t)
  await gateway.cancelInvoice(tutor!.id, d.paymentHash as Hex32).catch(() => undefined)
  await db().transaction(async (tx) => {
    await tx.update(deposits).set({ status: 'failed', outcome: 'hold_not_confirmed', lastError: reason, updatedAt: new Date() }).where(and(eq(deposits.id, d.id), eq(deposits.status, 'pending')))
    await tx.update(bookings).set({ status: 'failed', outcome: 'hold_not_confirmed', resolvedAt: new Date(), updatedAt: new Date() }).where(and(eq(bookings.id, d.bookingId), eq(bookings.status, 'requested')))
  })
}

/** Step 3: the tutor node reports Received. The booking becomes confirmed. */
export async function checkHold(depositId: string): Promise<'held' | 'pending' | 'failed'> {
  const [d] = await db().select().from(deposits).where(eq(deposits.id, depositId))
  if (!d) return 'failed'
  if (d.status !== 'pending') return d.status === 'failed' ? 'failed' : 'held'
  const [b] = await db().select().from(bookings).where(eq(bookings.id, d.bookingId))
  const tutor = (await accountRow(b!.tutorId))!, student = (await accountRow(b!.studentId))!
  const inv = await gateway.invoiceStatus(tutor.id, d.paymentHash as Hex32).catch(() => null)
  const pay = d.payer === 'account' && d.paymentSentAt ? await gateway.paymentStatus(student.id, d.paymentHash as Hex32).catch(() => null) : null
  await db().update(deposits).set({ nodeInvoiceStatus: inv, nodePaymentStatus: pay?.status ?? null }).where(eq(deposits.id, d.id))
  if (inv === 'Received') {
    const now = new Date()
    await db().transaction(async (tx) => {
      // An own node payment was sent moments before we saw it, so its hold expiry is counted from now, inside the safety margin.
      const expiry = d.payer === 'own_node' ? { holdExpiresAt: new Date(now.getTime() + config().HOLD_FINAL_EXPIRY_MS), safetyReleaseAt: new Date(now.getTime() + config().HOLD_FINAL_EXPIRY_MS - config().HOLD_SAFETY_RELEASE_MINUTES * 60_000) } : {}
      const [u] = await tx.update(deposits).set({ status: 'held', heldAt: now, updatedAt: now, ...expiry }).where(and(eq(deposits.id, d.id), eq(deposits.status, 'pending'))).returning()
      if (!u) return
      const [bk] = await tx.update(bookings).set({ status: 'confirmed', confirmedAt: now, updatedAt: now }).where(eq(bookings.id, d.bookingId)).returning()
      await publish(tx, { type: 'booking.created', data: { booking_id: bk!.id, booking: bookingEvent(bk!, d) } })
      await publish(tx, { type: 'deposit.held', data: { booking_id: bk!.id, deposit: { id: d.id, booking_id: bk!.id, amount: d.amount, currency: d.currency, payment_reference: d.paymentHash, held_at: now } } })
    })
    return 'held'
  }
  if (pay?.status === 'Failed' || (d.confirmDeadlineAt && d.confirmDeadlineAt < new Date())) {
    await failHold(d, pay?.failedText ?? 'The deposit was not confirmed in time')
    return 'failed'
  }
  return 'pending'
}

const bookingEvent = (b: Booking, d: Deposit) => ({
  id: b.id, tutor_id: b.tutorId, student_id: b.studentId, start_at: b.startAt, end_at: b.endAt, duration_minutes: b.durationMinutes,
  rate_per_minute: b.ratePerMinute, currency: 'CKB', late_cancel_policy: b.lateCancelPolicy, resolution_at: b.resolutionAt, is_demo: b.isDemo,
  deposit: { amount: d.amount, currency: d.currency },
})

/** Decide settle or release under the booking lock. Idempotent: the same decision again is a no op, the opposite is refused (FR-022). */
export async function decide(tx: Tx, bookingId: string, action: 'settle' | 'release', outcome: Outcome, status: Terminal, extra: Partial<Booking> = {}): Promise<Deposit | null> {
  const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).for('update')
  const [d] = await tx.select().from(deposits).where(eq(deposits.bookingId, bookingId)).for('update')
  if (!b || !d) return null
  const want = action === 'settle' ? 'settling' : 'releasing'
  if (d.status !== 'held') return d.status === want || d.status === (action === 'settle' ? 'settled' : 'released') ? d : null
  const now = new Date()
  const [u] = await tx.update(deposits).set({ status: want, outcome, decidedAt: now, attempts: 0, updatedAt: now }).where(eq(deposits.id, d.id)).returning()
  await tx.update(bookings).set({ status, outcome, resolvedAt: now, updatedAt: now, needsReview: outcome === 'not_started' || outcome === 'safety_release' || b.needsReview, ...extra }).where(eq(bookings.id, b.id))
  await audit(tx, { actorType: 'system', action: `deposit.${action}_decided`, subjectId: b.id, detail: { outcome } })
  return u!
}

/** Step 4: make the node match the decision. Returns the final deposit, or throws after the attempts. */
const completing = new Map<string, Promise<Deposit>>()
export function complete(depositId: string, attempts = 3): Promise<Deposit> {
  const running = completing.get(depositId)
  if (running) return running
  const p = completeWithRetries(depositId, attempts).finally(() => completing.delete(depositId))
  completing.set(depositId, p)
  return p
}

async function completeWithRetries(depositId: string, attempts: number): Promise<Deposit> {
  const c = config()
  const delays = [0, ...c.TICK_RETRY_DELAYS_SECONDS].slice(0, attempts + 1)
  let lastErr: unknown
  for (const delay of delays) {
    if (delay) await sleep(delay * 1000)
    const [d] = await db().select().from(deposits).where(eq(deposits.id, depositId))
    if (!d) throw new Error('deposit not found')
    if (d.status === 'settled' || d.status === 'released') return d
    try {
      return await completeOnce(d)
    } catch (e) {
      lastErr = e
      await db().update(deposits).set({ attempts: d.attempts + 1, lastError: e instanceof GatewayError ? e.plainReason : 'Node action failed', updatedAt: new Date() }).where(eq(deposits.id, d.id))
    }
  }
  throw lastErr
}

async function completeOnce(d: Deposit): Promise<Deposit> {
  const [b] = await db().select().from(bookings).where(eq(bookings.id, d.bookingId))
  const tutor = (await accountRow(b!.tutorId))!, student = (await accountRow(b!.studentId))!
  const hash = d.paymentHash as Hex32
  let inv = await gateway.invoiceStatus(tutor.id, hash)
  if (d.status === 'settling' && inv === 'Received') {
    const preimage = `0x${openSecret(d.preimageEnc, d.id).toString('hex')}` as Hex32
    await gateway.settleHold(tutor.id, hash, preimage)
  } else if (d.status === 'releasing' && inv === 'Received') {
    await gateway.cancelHold(tutor.id, hash)
  }
  // With an own node payer we cannot see the payment side, so the tutor's invoice is the whole truth.
  const payState = async (i: string) => d.payer === 'own_node'
    ? { status: i === 'Paid' ? 'Success' as const : i === 'Cancelled' || i === 'Expired' ? 'Failed' as const : 'Inflight' as const, fee: d.expectedFee }
    : gateway.paymentStatus(student.id, hash)
  let pay = await payState(inv)
  for (let i = 0; i < 40 && !((inv === 'Paid' && pay.status === 'Success') || ((inv === 'Cancelled' || inv === 'Expired') && pay.status === 'Failed')); i++) {
    await sleep(500)
    inv = await gateway.invoiceStatus(tutor.id, hash)
    pay = await payState(inv)
  }
  const paid = inv === 'Paid' && pay.status === 'Success'
  const back = (inv === 'Cancelled' || inv === 'Expired') && pay.status === 'Failed'
  if (!paid && !back) throw new GatewayError('timeout', `invoice ${inv}, payment ${pay.status}`)
  const now = new Date()
  invalidateBalance(student.id); invalidateBalance(tutor.id)
  return db().transaction(async (tx) => {
    // Node truth wins (money truth rule). A settle that came back released is hold_lost, a release that came back paid is an anomaly.
    const outcome: Outcome = d.status === 'settling' && back ? 'hold_lost' : d.outcome!
    const [u] = await tx.update(deposits).set({
      status: paid ? 'settled' : 'released', outcome, fee: paid ? pay.fee : 0n, completedAt: now, nodeInvoiceStatus: inv, nodePaymentStatus: pay.status, updatedAt: now,
    }).where(and(eq(deposits.id, d.id), inArray(deposits.status, ['settling', 'releasing']))).returning()
    if (!u) return (await tx.select().from(deposits).where(eq(deposits.id, d.id)))[0]!
    if (outcome !== d.outcome || (d.status === 'releasing' && paid)) {
      await tx.update(bookings).set({ needsReview: true, updatedAt: now }).where(eq(bookings.id, d.bookingId))
      log().error({ booking_id: d.bookingId, from: d.status, inv, pay: pay.status }, 'deposit anomaly')
    }
    if (!(d.status === 'releasing' && paid)) {
      const data = { booking_id: d.bookingId, deposit: { id: d.id, booking_id: d.bookingId, amount: d.amount, currency: d.currency, fee: u.fee, payment_reference: d.paymentHash, completed_at: now }, reason: outcome }
      await publish(tx, { type: paid ? 'deposit.settled' : 'deposit.released', data })
    }
    return u
  })
}

export function completeInBackground(depositId: string): void {
  void complete(depositId).catch((e) => log().warn({ err: e, deposit_id: depositId }, 'deposit completion pending, the sweep retries'))
}

/** Every 30 seconds: confirm holds, resolve due bookings, release before the hold expires, finish decisions. */
export async function sweep(now = new Date()): Promise<void> {
  const c = config()
  for (const d of await db().select({ id: deposits.id }).from(deposits).where(eq(deposits.status, 'pending'))) await checkHold(d.id).catch(() => undefined)
  const due = await db().select().from(bookings).where(and(eq(bookings.status, 'confirmed'), lte(bookings.resolutionAt, now)))
  const { getAttendance } = await import('../sessions/service.ts')
  for (const b of due) {
    const a = await getAttendance(b.id)
    if (a.ownsDeposit) continue
    const tutorIn = !!a.tutorFirstSeenAt && a.tutorFirstSeenAt <= b.resolutionAt
    const studentIn = !!a.studentFirstSeenAt && a.studentFirstSeenAt <= b.resolutionAt
    let plan: [ 'settle' | 'release', Outcome, Terminal ] | null = null
    if (tutorIn && !studentIn) plan = ['settle', 'student_no_show', 'student_no_show']
    else if (studentIn && !tutorIn) plan = ['release', 'tutor_no_show', 'tutor_no_show']
    else if (!tutorIn && !studentIn) plan = ['release', 'neither_present', 'missed']
    else if (b.resolutionAt.getTime() + c.ABANDON_AFTER_MINUTES * 60_000 <= now.getTime()) plan = ['release', 'not_started', 'missed']
    if (!plan) continue
    const p = plan
    const d = await db().transaction((tx) => decide(tx, b.id, ...p))
    if (d) completeInBackground(d.id)
  }
  const unsafe = await db().select({ bookingId: deposits.bookingId }).from(deposits).where(and(eq(deposits.status, 'held'), lte(deposits.safetyReleaseAt, now)))
  for (const u of unsafe) {
    const d = await db().transaction((tx) => decide(tx, u.bookingId, 'release', 'safety_release', 'missed'))
    if (d) completeInBackground(d.id)
  }
  const open = await db().select({ id: deposits.id }).from(deposits).where(and(inArray(deposits.status, ['settling', 'releasing']), sql`${deposits.decidedAt} < now() - interval '30 seconds'`))
  for (const d of open) completeInBackground(d.id)
}
