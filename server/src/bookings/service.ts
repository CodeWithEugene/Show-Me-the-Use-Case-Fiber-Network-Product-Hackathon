// BookingService (008 contracts/internal-services.md) and the App API operations.
import { and, asc, desc, eq, gt, inArray, isNull, lt, or, sql } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { bookings, deposits } from './schema.ts'
import { paymentAccounts } from '../wallet/schema.ts'
import { users } from '../auth/schema.ts'
import { config } from '../config.ts'
import { AppError } from '../shared/errors.ts'
import { newId } from '../shared/ids.ts'
import { feeFromPpm } from '../shared/money.ts'
import { publish } from '../events/bus.ts'
import { audit } from '../ops/audit.ts'
import { gateway, GatewayError, type Hex32 } from '../fiber/index.ts'
import { accountRow, getPayerStatus } from '../wallet/service.ts'
import { demoPolicy } from '../demo/policy.ts'
import { getTutorBySlug, profileForUser, fitsAvailability, checkBookable } from '../tutors/service.ts'
import { type User } from '../auth/service.ts'
import { createHold, payHold, decide, complete, completeInBackground, type Booking, type Deposit } from './deposits.ts'
import { enqueue } from '../platform/jobs.ts'

const c = () => config()
const hubFee = (amount: bigint) => feeFromPpm(amount, BigInt(c().HUB_FEE_PPM))
const money = (amount: bigint | null) => amount === null ? null : { amount, currency: 'CKB' as const }

export function estimate(rate: bigint, minutes: number) {
  const lesson = rate * BigInt(minutes), fee = hubFee(lesson)
  return { lesson: money(lesson)!, fee: money(fee)!, total: money(lesson + fee)! }
}

/** Slot grid (R12, DR-025): every BOOKING_SLOT_MINUTES from the next grid point, or 2 minutes ahead for demo tutors. */
export function slotCandidates(now: Date, isDemo: boolean): Date[] {
  const step = c().BOOKING_SLOT_MINUTES * 60_000
  const first = isDemo ? new Date(Math.ceil((now.getTime() + 120_000) / 60_000) * 60_000) : new Date(Math.ceil((now.getTime() + 60_000) / step) * step)
  const end = now.getTime() + c().BOOKING_MAX_LEAD_HOURS * 3_600_000
  const out: Date[] = []
  for (let t = first.getTime(); t <= end; t += step) out.push(new Date(t))
  return out
}

export async function bookingPage(slug: string, duration: number, viewer: User | null) {
  const t = await getTutorBySlug(slug)
  const p = t.profile
  const deposit = t.ratePerMinute * BigInt(c().DEPOSIT_MINUTES)
  const now = new Date()
  const busy = await db().select({ s: bookings.startAt, e: bookings.endAt }).from(bookings).where(and(eq(bookings.tutorId, t.tutorUserId), inArray(bookings.status, ['requested', 'confirmed']), gt(bookings.endAt, now)))
  const slots = t.acceptingSessions && p.bookingsOpen ? slotCandidates(now, t.isDemo).filter((s) => {
    const e = new Date(s.getTime() + duration * 60_000)
    return fitsAvailability(p, s, duration) && !busy.some((b) => b.s < e && s < b.e)
  }) : []
  let viewerOut = null
  if (viewer) {
    let blocked: string | null = null
    const policy = demoPolicy({ isDemo: t.isDemo }, viewer)
    if (viewer.role !== 'student') blocked = viewer.id === t.tutorUserId ? 'own_profile' : 'not_a_student'
    else if (!policy.allowed) blocked = 'demo_student_real_tutor'
    else if (!t.acceptingSessions) blocked = 'tutor_not_ready'
    else if (!p.bookingsOpen) blocked = 'bookings_paused'
    else if (await openCount(viewer.id) >= c().OPEN_BOOKINGS_MAX_PER_STUDENT) blocked = 'too_many_open_bookings'
    const payer = viewer.role === 'student' ? await getPayerStatus(viewer.id) : null
    if (!blocked && payer && payer.available < deposit + hubFee(deposit)) blocked = 'insufficient_balance'
    viewerOut = { signed_in: true, role: viewer.role, can_book: !blocked, blocked_reason: blocked, spendable: payer ? money(payer.available) : null }
  }
  return {
    tutor: { id: t.tutorUserId, display_name: t.displayName, subject: p.subjects[0], slug: t.canonicalSlug, time_zone: t.timeZone, ready: t.acceptingSessions },
    rate_per_minute: money(t.ratePerMinute), deposit: { minutes: c().DEPOSIT_MINUTES, amount: money(deposit), expected_fee: money(hubFee(deposit)) },
    late_cancel_policy: p.lateCancelPolicy, late_cancel_window_hours: c().LATE_CANCEL_WINDOW_HOURS, durations: c().BOOKING_DURATIONS_MINUTES,
    estimate: estimate(t.ratePerMinute, duration), slot_interval_minutes: c().BOOKING_SLOT_MINUTES, slots,
    window_ends_at: new Date(now.getTime() + c().BOOKING_MAX_LEAD_HOURS * 3_600_000), is_demo: t.isDemo, viewer: viewerOut,
  }
}

const openCount = async (studentId: string) => Number((await db().execute<{ n: string }>(sql`select count(*)::text n from bookings where student_id = ${studentId} and status in ('requested','confirmed')`)).rows[0]!.n)

export async function createBooking(student: User, input: { tutor_slug: string; start_at: string; duration_minutes: number; expected_deposit: bigint; pay_from?: 'dakika' | 'own_node' }) {
  const ownNode = input.pay_from === 'own_node'
  if (student.role !== 'student') throw new AppError('permission', 'not_a_student')
  const t = await getTutorBySlug(input.tutor_slug)
  if (t.tutorUserId === student.id) throw new AppError('permission', 'own_profile')
  const policy = demoPolicy({ isDemo: t.isDemo }, student)
  if (!policy.allowed) throw new AppError('permission', 'demo_student_real_tutor')
  if (!c().BOOKING_DURATIONS_MINUTES.includes(input.duration_minutes)) throw new AppError('invalid_request', 'invalid_duration', undefined, { param: 'duration_minutes' })
  const start = new Date(input.start_at)
  const now = new Date()
  if (Number.isNaN(start.getTime()) || !slotCandidates(now, t.isDemo).some((s) => s.getTime() === start.getTime())) throw new AppError('invalid_request', 'invalid_start_at', undefined, { param: 'start_at' })
  const ok = await checkBookable(t.tutorUserId, start, input.duration_minutes, now)
  if (!ok.bookable) throw new AppError('conflict', ok.reason === 'not_ready' ? 'tutor_not_ready' : 'slot_taken')
  const amount = t.ratePerMinute * BigInt(c().DEPOSIT_MINUTES)
  if (amount !== input.expected_deposit) throw new AppError('conflict', 'deposit_changed', undefined, { details: { deposit: money(amount), estimate: estimate(t.ratePerMinute, input.duration_minutes) } })
  const [existing] = await db().select().from(bookings).where(and(eq(bookings.studentId, student.id), eq(bookings.tutorId, t.tutorUserId), eq(bookings.startAt, start), inArray(bookings.status, ['requested', 'confirmed'])))
  if (existing) return { created: false, view: await bookingView(existing.id, student.id) }
  if (await openCount(student.id) >= c().OPEN_BOOKINGS_MAX_PER_STUDENT) throw new AppError('conflict', 'too_many_open_bookings')
  if (!ownNode) {
    const payer = await getPayerStatus(student.id)
    if (payer.reason === 'unreachable') throw new AppError('fiber_unavailable', 'student_unreachable')
    if (payer.available < amount + hubFee(amount)) throw new AppError('payment_failed', 'insufficient_balance', undefined, { details: { needed: money(amount + hubFee(amount)) } })
  }

  const bookingId = newId('bkg'), depositId = newId('dep')
  let hold
  try { hold = await createHold(depositId, bookingId, t.tutorUserId, amount) } catch { throw new AppError('fiber_unavailable', 'tutor_unreachable') }
  let expectedFee = hubFee(amount)
  if (!ownNode) try { expectedFee = (await gateway.dryRun((await accountRow(student.id))!.id, hold.inv.invoiceAddress, 'deposit')).fee } catch (e) {
    await gateway.cancelInvoice((await accountRow(t.tutorUserId))!.id, hold.inv.paymentHash).catch(() => undefined)
    if (e instanceof GatewayError && e.code === 'insufficient_balance') throw new AppError('payment_failed', 'insufficient_balance')
    throw new AppError('fiber_unavailable', 'student_unreachable')
  }
  const snap = t.profile
  const grace = policy.noShowGraceMinutes
  try {
    await db().transaction(async (tx) => {
      await tx.insert(bookings).values({
        id: bookingId, tutorId: t.tutorUserId, studentId: student.id, startAt: start, endAt: new Date(start.getTime() + input.duration_minutes * 60_000),
        durationMinutes: input.duration_minutes, ratePerMinute: t.ratePerMinute, lateCancelPolicy: snap.lateCancelPolicy,
        lateCancelAt: new Date(start.getTime() - c().LATE_CANCEL_WINDOW_HOURS * 3_600_000), graceMinutes: grace, resolutionAt: new Date(start.getTime() + grace * 60_000),
        isDemo: policy.demo, tutorTimeZone: t.timeZone, studentTimeZone: student.timeZone,
      })
      await tx.insert(deposits).values({
        id: depositId, bookingId, amount, paymentHash: hold.inv.paymentHash, preimageEnc: hold.preimageEnc, invoiceAddress: hold.inv.invoiceAddress, payeePubkey: hold.payee, expectedFee,
        payer: ownNode ? 'own_node' : 'account', confirmDeadlineAt: ownNode ? new Date(Date.now() + c().OWN_NODE_DEPOSIT_WINDOW_MINUTES * 60_000) : null,
      })
      await audit(tx, { actorType: 'user', actorId: student.id, action: 'booking.requested', subjectId: bookingId, detail: { start_at: start, duration: input.duration_minutes } })
    })
  } catch (e) {
    await gateway.cancelInvoice((await accountRow(t.tutorUserId))!.id, hold.inv.paymentHash).catch(() => undefined)
    const code = (e as { code?: string; cause?: { code?: string } }).cause?.code ?? (e as { code?: string }).code
    if (code === '23P01' || code === '23505') throw new AppError('conflict', 'slot_taken')
    throw e
  }
  if (!ownNode) await payHold(depositId)
  await enqueue('bookings.confirm_hold', { depositId, slow: ownNode }, { startAfterSeconds: 1 })
  return { created: true, view: await bookingView(bookingId, student.id) }
}

export function cancelOutcomeNow(b: Booking, role: 'student' | 'tutor', now = new Date()): { outcome: 'cancelled_in_time' | 'cancelled_late' | 'tutor_cancelled'; action: 'settle' | 'release'; shown: 'returned' | 'paid_to_tutor' } {
  if (role === 'tutor') return { outcome: 'tutor_cancelled', action: 'release', shown: 'returned' }
  if (now < b.lateCancelAt) return { outcome: 'cancelled_in_time', action: 'release', shown: 'returned' }
  return b.lateCancelPolicy === 'deposit_to_tutor' ? { outcome: 'cancelled_late', action: 'settle', shown: 'paid_to_tutor' } : { outcome: 'cancelled_late', action: 'release', shown: 'returned' }
}

export async function cancelBooking(user: User, bookingId: string, expected: 'returned' | 'paid_to_tutor') {
  const [b] = await db().select().from(bookings).where(eq(bookings.id, bookingId))
  if (!b || (b.studentId !== user.id && b.tutorId !== user.id)) throw new AppError('not_found', 'booking_not_found')
  const role = b.tutorId === user.id ? 'tutor' : 'student'
  if (b.status === 'cancelled') return bookingView(b.id, user.id)
  if (b.status === 'failed') throw new AppError('conflict', 'booking_failed')
  if (b.sessionId) throw new AppError('conflict', 'session_started')
  if (b.status !== 'confirmed') throw new AppError('conflict', 'already_resolved')
  const o = cancelOutcomeNow(b, role)
  if (o.shown !== expected) throw new AppError('conflict', 'cancel_outcome_changed', undefined, { details: { outcome: o.shown } })
  const d = await db().transaction(async (tx) => {
    const now = new Date()
    const dep = await decide(tx, b.id, o.action, o.outcome, 'cancelled', { cancelledBy: role, cancelledAt: now })
    if (!dep) throw new AppError('conflict', 'already_resolved')
    await publish(tx, { type: 'booking.cancelled', data: { booking_id: b.id, booking: { id: b.id, cancelled_by: role, cancelled_at: now, start_at: b.startAt, reason: o.outcome, tutor_id: b.tutorId, student_id: b.studentId } } })
    return dep
  })
  completeInBackground(d.id)
  return bookingView(b.id, user.id)
}

const hubAccountRow = async () => (await db().select({ p2pAddress: paymentAccounts.p2pAddress }).from(paymentAccounts).where(eq(paymentAccounts.role, 'hub')))[0]

const depositState = (d: Deposit) => ({ pending: 'holding', held: 'held', settling: 'updating', releasing: 'updating', settled: d.outcome === 'minute_10' ? 'used_for_lesson' : 'paid_to_tutor', released: 'returned', failed: 'not_held' } as const)[d.status]

export async function bookingView(bookingId: string, viewerId: string | null) {
  const [b] = await db().select().from(bookings).where(eq(bookings.id, bookingId))
  if (!b || (viewerId && b.studentId !== viewerId && b.tutorId !== viewerId)) throw new AppError('not_found', 'booking_not_found')
  const [d] = await db().select().from(deposits).where(eq(deposits.bookingId, b.id))
  const names = await db().select({ id: users.id, name: users.displayName }).from(users).where(inArray(users.id, [b.tutorId, b.studentId]))
  const name = (id: string) => names.find((n) => n.id === id)?.name ?? ''
  const tp = await profileForUser(b.tutorId)
  const role = viewerId === b.tutorId ? 'tutor' : 'student'
  const cancel = b.status === 'confirmed' && !b.sessionId ? cancelOutcomeNow(b, role) : null
  return {
    id: b.id, role, tutor: { id: b.tutorId, display_name: tp?.displayName ?? name(b.tutorId), slug: tp?.slug ?? '', time_zone: b.tutorTimeZone },
    student: { id: b.studentId, display_name: name(b.studentId), time_zone: b.studentTimeZone }, start_at: b.startAt, end_at: b.endAt,
    duration_minutes: b.durationMinutes, rate_per_minute: money(b.ratePerMinute), estimate: estimate(b.ratePerMinute, b.durationMinutes),
    late_cancel_policy: b.lateCancelPolicy, late_cancel_at: b.lateCancelAt, resolution_at: b.resolutionAt, status: b.status, outcome: b.outcome,
    cancelled_by: b.cancelledBy, session_id: b.sessionId, room_url: `${c().APP_URL}/r/${tp?.slug ?? ''}`, is_demo: b.isDemo,
    deposit: {
      id: d!.id, amount: money(d!.amount), expected_fee: money(d!.expectedFee), fee: money(d!.fee), state: depositState(d!), outcome: d!.outcome,
      payment_reference: d!.paymentHash, held_at: d!.heldAt, completed_at: d!.completedAt, pay_from: d!.payer === 'own_node' ? 'own_node' : 'dakika',
      // Only the student who has to pay it from their own node sees the invoice, and only until it is held.
      own_node_invoice: d!.payer === 'own_node' && d!.status === 'pending' && role === 'student' ? d!.invoiceAddress : null,
      hub_address: d!.payer === 'own_node' && d!.status === 'pending' && role === 'student' ? c().FIBER_HUB_PUBLIC_ADDRESS ?? (await hubAccountRow())?.p2pAddress ?? null : null,
      pay_by: d!.payer === 'own_node' && d!.status === 'pending' ? d!.confirmDeadlineAt : null,
    },
    actions: { can_cancel: !!cancel, cancel_outcome_now: cancel?.shown ?? null, calendar_url: `/app/bookings/${b.id}/calendar.ics` },
  }
}

export async function listBookings(user: User, scope: 'upcoming' | 'past', limit: number, startingAfter?: string) {
  const mine = or(eq(bookings.studentId, user.id), eq(bookings.tutorId, user.id))
  const open = inArray(bookings.status, ['requested', 'confirmed'])
  let cursor
  if (startingAfter) [cursor] = await db().select({ s: bookings.startAt }).from(bookings).where(eq(bookings.id, startingAfter))
  const rows = await db().select({ id: bookings.id, tutorId: bookings.tutorId, status: bookings.status }).from(bookings)
    .where(and(mine, scope === 'upcoming' ? open : sql`not ${open}`, cursor ? (scope === 'upcoming' ? gt(bookings.startAt, cursor.s) : lt(bookings.startAt, cursor.s)) : undefined))
    .orderBy(scope === 'upcoming' ? asc(bookings.startAt) : desc(bookings.startAt)).limit(limit + 1)
  const visible = rows.filter((r) => !(r.status === 'failed' && r.tutorId === user.id))
  return { data: await Promise.all(visible.slice(0, limit).map((r) => bookingView(r.id, user.id))), has_more: rows.length > limit }
}

export function calendarIcs(v: Awaited<ReturnType<typeof bookingView>>): string {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const cancelled = v.status === 'cancelled'
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dakika//Bookings//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${v.id}@dakika.codewitheugene.top`,
    `DTSTAMP:${f(new Date())}`, `DTSTART:${f(v.start_at)}`, `DTEND:${f(v.end_at)}`, `SEQUENCE:${cancelled ? 1 : 0}`, `STATUS:${cancelled ? 'CANCELLED' : 'CONFIRMED'}`,
    `SUMMARY:Lesson with ${v.tutor.display_name} on Dakika`, `DESCRIPTION:Join at ${v.room_url}\\nYour ${c().DEPOSIT_MINUTES} minute deposit is held and pays for your first ${c().DEPOSIT_MINUTES} minutes.`,
    `URL:${v.room_url}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
}

// Internal contract for 007

export async function findAttachableBooking(tutorId: string, studentId: string) {
  const [b] = await db().select().from(bookings).where(and(eq(bookings.tutorId, tutorId), eq(bookings.studentId, studentId), eq(bookings.status, 'confirmed'), isNull(bookings.sessionId))).orderBy(asc(bookings.startAt)).limit(1)
  if (!b) return null
  const [d] = await db().select().from(deposits).where(eq(deposits.bookingId, b.id))
  return { bookingId: b.id, durationMinutes: b.durationMinutes, startAt: b.startAt, ratePerMinute: b.ratePerMinute, depositAmount: d!.amount, depositMinutes: c().DEPOSIT_MINUTES, expectedDepositFee: d!.expectedFee, isDemo: b.isDemo }
}

export async function attachSession(tx: Tx, bookingId: string, sessionId: string): Promise<void> {
  const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).for('update')
  if (!b || b.status !== 'confirmed' || b.sessionId) throw new AppError('conflict', 'booking_not_attachable')
  await tx.update(bookings).set({ sessionId, updatedAt: new Date() }).where(eq(bookings.id, bookingId))
}

export async function getDeposit(bookingId: string) {
  const [d] = await db().select().from(deposits).where(eq(deposits.bookingId, bookingId))
  if (!d) throw new AppError('not_found', 'booking_not_found')
  return { state: d.status, amount: d.amount, fee: d.fee ?? d.expectedFee, feeIsFinal: d.fee !== null, paymentHash: d.paymentHash }
}

/** Preflight check (FR-037): the tutor node still reports the hold Received. */
export async function depositHeld(bookingId: string): Promise<boolean> {
  const [b] = await db().select().from(bookings).where(eq(bookings.id, bookingId))
  const [d] = await db().select().from(deposits).where(eq(deposits.bookingId, bookingId))
  if (!b || !d || d.status !== 'held') return false
  return (await gateway.invoiceStatus((await accountRow(b.tutorId))!.id, d.paymentHash as Hex32).catch(() => null)) === 'Received'
}

export async function settleDepositForSession(bookingId: string, sessionId: string): Promise<{ state: 'settled'; paidAt: Date; fee: bigint; paymentHash: string }> {
  const d = await db().transaction(async (tx) => {
    const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId))
    if (b?.sessionId !== sessionId) throw new AppError('conflict', 'booking_not_attachable')
    return decide(tx, bookingId, 'settle', 'minute_10', 'completed')
  })
  if (!d) throw new Error('deposit not held')
  const done = await complete(d.id)
  if (done.status !== 'settled') throw new Error(`deposit ${done.status}`)
  return { state: 'settled', paidAt: done.completedAt!, fee: done.fee ?? 0n, paymentHash: done.paymentHash }
}

export async function releaseDepositForSession(bookingId: string, sessionId: string, reason: 'ended_early' | 'not_started'): Promise<{ state: 'held' | 'settling' | 'settled' | 'releasing' | 'released' }> {
  const d = await db().transaction(async (tx) => {
    const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId))
    if (b?.sessionId !== sessionId) return null
    return decide(tx, bookingId, 'release', reason, reason === 'ended_early' ? 'completed' : 'missed')
  })
  if (!d) {
    // Refused: the deposit was already decided the other way (or the booking belongs to another session). Report what is true.
    const [cur] = await db().select({ status: deposits.status }).from(deposits).where(eq(deposits.bookingId, bookingId))
    const s = cur?.status
    return { state: s === 'held' || s === 'settling' || s === 'settled' || s === 'releasing' ? s : 'released' }
  }
  completeInBackground(d.id)
  return { state: d.status === 'released' ? 'released' : 'releasing' }
}

export async function getDepositLine(ref: { sessionId: string } | { bookingId: string }) {
  const [b] = await db().select().from(bookings).where('sessionId' in ref ? eq(bookings.sessionId, ref.sessionId) : eq(bookings.id, ref.bookingId))
  if (!b) return null
  const [d] = await db().select().from(deposits).where(eq(deposits.bookingId, b.id))
  if (!d) return null
  return {
    depositId: d.id, bookingId: b.id, sessionId: b.sessionId, amount: d.amount, currency: 'CKB' as const, fee: d.fee, status: d.status, outcome: d.outcome,
    paymentHash: d.paymentHash, minutesCovered: d.outcome === 'minute_10' && d.status === 'settled' ? c().DEPOSIT_MINUTES : 0, heldAt: d.heldAt, completedAt: d.completedAt,
    nodeInvoiceStatus: d.nodeInvoiceStatus, nodePaymentStatus: d.nodePaymentStatus, tutorId: b.tutorId, studentId: b.studentId,
  }
}

export async function listUpcomingForTutor(tutorUserId: string, until: Date) {
  const rows = await db().select().from(bookings).where(and(eq(bookings.tutorId, tutorUserId), eq(bookings.status, 'confirmed'), gt(bookings.endAt, new Date()), lt(bookings.startAt, until))).orderBy(asc(bookings.startAt))
  const names = rows.length ? await db().select({ id: users.id, name: users.displayName }).from(users).where(inArray(users.id, rows.map((r) => r.studentId))) : []
  return rows.map((r) => ({ id: r.id, student_display_name: names.find((n) => n.id === r.studentId)?.name ?? '', start_at: r.startAt, duration_minutes: r.durationMinutes, deposit_status: 'held' }))
}

export async function unresolved() {
  return db().select().from(bookings).innerJoin(deposits, eq(deposits.bookingId, bookings.id))
    .where(or(and(inArray(deposits.status, ['held', 'settling', 'releasing']), lt(bookings.resolutionAt, new Date(Date.now() - c().HOLD_UNRESOLVED_ALERT_MINUTES * 60_000))), eq(bookings.needsReview, true)))
}
