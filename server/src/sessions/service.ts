// SessionService (007 contracts/service-interfaces.md). Views and participant operations.
import { and, asc, desc, eq, inArray, lt, ne, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, ticks, rooms, presenceEvents } from './schema.ts'
import { users } from '../auth/schema.ts'
import { config } from '../config.ts'
import { AppError } from '../shared/errors.ts'
import { newId } from '../shared/ids.ts'
import { feeFromPpm } from '../shared/money.ts'
import { subscribe } from '../events/bus.ts'
import { audit } from '../ops/audit.ts'
import { getAccountForUser, accountRow, getBalance, getReadiness } from '../wallet/service.ts'
import { getTutorBySlug, getPublicCard } from '../tutors/service.ts'
import { demoPolicy } from '../demo/policy.ts'
import { findAttachableBooking, attachSession, getDeposit } from '../bookings/service.ts'
import { type User } from '../auth/service.ts'
import { defaultCap, minimumCap, minutesLeft } from './machine.ts'
import { apply, tryApply, nextBoundaryAt, stateMessage, recover, sweep, type SessionRow } from './engine.ts'
import { presentAt, bothPresent, phoneHint, broadcast, setPresenceHooks, startPresenceSweeper, type Role } from './presence.ts'

const c = () => config()
const hubFee = (a: bigint) => feeFromPpm(a, BigInt(c().HUB_FEE_PPM))

async function rowOr404(id: string): Promise<SessionRow> {
  const [r] = await db().select().from(sessions).where(eq(sessions.id, id))
  if (!r) throw new AppError('not_found', 'session_not_found')
  return r
}
function roleOf(r: SessionRow, userId: string): Role {
  if (r.tutorId === userId) return 'tutor'
  if (r.studentId === userId) return 'student'
  throw new AppError('permission', 'not_participant')
}

export async function sessionView(r: SessionRow, role: Role | 'operator') {
  const names = await db().select({ id: users.id, name: users.displayName }).from(users).where(inArray(users.id, [r.tutorId, r.studentId]))
  const name = (id: string) => names.find((n) => n.id === id)?.name ?? ''
  const [room] = await db().select({ callMode: rooms.callMode }).from(rooms).where(eq(rooms.id, r.roomId))
  const recent = await db().select().from(ticks).where(and(eq(ticks.sessionId, r.id), eq(ticks.status, 'paid'))).orderBy(desc(ticks.paidAt)).limit(10)
  const [open] = await db().select().from(ticks).where(and(eq(ticks.sessionId, r.id), inArray(ticks.status, ['created', 'invoiced', 'paying']))).limit(1)
  const p = presentAt(r.id)
  const deposit = r.bookingId ? await getDeposit(r.bookingId).catch(() => null) : null
  let studentOnly = null
  if (role !== 'tutor') {
    const fee = r.expectedFee > 0n ? r.expectedFee : hubFee(r.tickAmount)
    const bal = await getBalance(r.studentId)
    const left = r.capAmount === null ? null : minutesLeft(r.capAmount, r.totalSpent, bal.available, r.tickAmount + fee)
    const booking = r.bookingId ? await db().execute<{ d: number }>(sql`select duration_minutes d from bookings where id = ${r.bookingId}`) : null
    const planned = booking?.rows[0]?.d ?? c().DEFAULT_CAP_MINUTES
    const dep = deposit ? { amount: deposit.amount, fee: deposit.fee } : undefined
    studentOnly = {
      cap_amount: r.capAmount, total_spent: r.totalSpent, total_fees: r.totalFees, expected_fee: fee, minutes_left: left?.minutes ?? null, minutes_left_limited_by: left?.limitedBy ?? null,
      default_cap: defaultCap(r.tickAmount, planned, c().HUB_FEE_PPM), min_cap: minimumCap(r.tickAmount, c().HUB_FEE_PPM, dep), balance: bal.available,
    }
  }
  return {
    id: r.id, room_id: r.roomId, booking_id: r.bookingId, role, state: r.state, pause_reason: r.pauseReason, preflight_failure: r.preflightFailure, end_reason: r.endReason,
    version: r.version, tutor: { id: r.tutorId, display_name: name(r.tutorId), present: p.tutor }, student: { id: r.studentId, display_name: name(r.studentId), present: p.student },
    rate_per_minute: r.ratePerMinute, tick_seconds: r.tickSeconds, demo_speed: r.demoSpeed, demo: r.demo, phone_hint: r.pauseDetail === 'backgrounded',
    call_mode: room?.callMode ?? 'own_call', deposit: deposit ? { state: r.depositState, minutes: r.depositMinutes, covers_minutes: config().DEPOSIT_MINUTES, amount: deposit.amount } : null,
    running_minutes: r.runningMinutes, minutes_paid: r.minutesPaid, total_paid: r.totalPaid, next_boundary_at: nextBoundaryAt(r.id),
    in_progress_tick: open ? { seq: open.seq, status: open.status, attempt: open.attempts } : null,
    recent_ticks: recent.map((t) => ({ id: t.id, seq: t.seq, kind: t.kind, minutes: t.minutes, amount: t.amount, paid_at: t.paidAt, payment_reference: t.paymentHash })),
    student_only: studentOnly, started_at: r.startedAt, ended_at: r.endedAt, finalized_at: r.finalizedAt, pause_count: r.pauseCount,
  }
}

export async function getSession(id: string, viewer: User) {
  const r = await rowOr404(id)
  return sessionView(r, viewer.role === 'operator' ? 'operator' : roleOf(r, viewer.id))
}

export async function createSession(student: User, input: { room_slug?: string; booking_id?: string }): Promise<{ created: boolean; view: Awaited<ReturnType<typeof sessionView>> }> {
  if (student.role !== 'student') throw new AppError('permission', 'not_student')
  let tutorUserId: string, rate: bigint, isDemoTutor: boolean
  let booking = null
  if (input.booking_id) {
    const [b] = await db().execute<{ tutor_id: string; student_id: string }>(sql`select tutor_id, student_id from bookings where id = ${input.booking_id}`).then((r) => r.rows)
    if (!b) throw new AppError('not_found', 'booking_not_found')
    if (b.student_id !== student.id) throw new AppError('permission', 'not_booking_student')
    tutorUserId = b.tutor_id
  } else {
    const t = await getTutorBySlug(input.room_slug ?? '').catch(() => { throw new AppError('not_found', 'room_not_found') })
    tutorUserId = t.tutorUserId
  }
  if (tutorUserId === student.id) throw new AppError('invalid_request', 'self_session')
  const [tutorUser] = await db().select().from(users).where(eq(users.id, tutorUserId))
  isDemoTutor = tutorUser!.isDemo
  const policy = demoPolicy({ isDemo: isDemoTutor }, student)
  if (!policy.allowed) throw new AppError('permission', 'demo_student_real_tutor')
  const [existing] = await db().select().from(sessions).where(and(eq(sessions.tutorId, tutorUserId), eq(sessions.studentId, student.id), ne(sessions.state, 'ended')))
  if (existing) return { created: false, view: await sessionView(existing, 'student') }
  const [busy] = await db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.studentId, student.id), inArray(sessions.state, ['preflight', 'running', 'paused'])))
  if (busy) throw new AppError('conflict', 'student_busy')
  const tutorAcct = await getAccountForUser(tutorUserId).catch(() => { throw new AppError('conflict', 'tutor_not_ready') })
  booking = await findAttachableBooking(tutorUserId, student.id)
  if (input.booking_id && booking?.bookingId !== input.booking_id) throw new AppError('conflict', 'booking_not_attachable')
  const profile = await import('../tutors/service.ts').then((m) => m.profileForUser(tutorUserId))
  rate = booking?.ratePerMinute ?? profile!.ratePerMinute!
  const [room] = await db().select().from(rooms).where(eq(rooms.tutorId, tutorUserId))
  if (!room) throw new AppError('not_found', 'room_not_found')
  const id = newId('ses')
  const row = await db().transaction(async (tx) => {
    const [r] = await tx.insert(sessions).values({
      id, roomId: room.id, tutorId: tutorUserId, studentId: student.id, bookingId: booking?.bookingId ?? null, tutorPayeePubkey: tutorAcct.pubkey,
      ratePerMinute: rate, tickSeconds: policy.tickSeconds, demo: policy.demo, tickAmount: rate, demoSpeed: policy.tickSeconds === c().DEMO_TICK_SECONDS && policy.demo,
      depositState: booking ? 'held' : 'none', studentAbsentSince: new Date(),
    }).returning()
    if (booking) await attachSession(tx, booking.bookingId, id)
    await audit(tx, { actorType: 'user', actorId: student.id, action: 'session.created', subjectId: id, detail: { booking_id: booking?.bookingId ?? null } })
    return r!
  })
  return { created: true, view: await sessionView(row, 'student') }
}

function uniqueToConflict(e: unknown): never {
  const msg = String((e as { cause?: { constraint?: string } }).cause?.constraint ?? (e as Error).message)
  if (msg.includes('sessions_tutor_live')) throw new AppError('conflict', 'tutor_busy')
  if (msg.includes('sessions_student_live')) throw new AppError('conflict', 'student_busy')
  throw e
}

export async function startSession(id: string, student: User, cap: bigint) {
  const r = await rowOr404(id)
  if (roleOf(r, student.id) !== 'student') throw new AppError('permission', 'not_student')
  if (r.state === 'running' || r.state === 'preflight') return { status: r.state === 'running' ? 200 : 202, view: await sessionView(r, 'student') }
  if (r.state !== 'created') throw new AppError('conflict', 'invalid_state')
  const dep = r.bookingId ? await getDeposit(r.bookingId) : null
  const min = minimumCap(r.tickAmount, c().HUB_FEE_PPM, dep ? { amount: dep.amount, fee: dep.fee } : undefined)
  if (cap < min) throw new AppError('invalid_request', 'cap_too_low', undefined, { details: { min_cap_amount: min } })
  const p = presentAt(id)
  if (!p.tutor) throw new AppError('conflict', 'tutor_not_present')
  if (!p.student) throw new AppError('conflict', 'student_not_present')
  if (!(await getReadiness(r.tutorId)).accepting) throw new AppError('conflict', 'tutor_not_ready')
  if ((await accountRow(r.studentId))?.status !== 'ready') throw new AppError('conflict', 'student_not_ready')
  const res = await apply(id, { type: 'start_requested' }, { type: 'user', id: student.id }, () => ({ capAmount: cap, capWarnedFor: null })).catch(uniqueToConflict)
  return { status: 202, view: await sessionView(res.row, 'student') }
}

export async function raiseCap(id: string, student: User, cap: bigint) {
  const r = await rowOr404(id)
  if (roleOf(r, student.id) !== 'student') throw new AppError('permission', 'not_student')
  if (r.state === 'ended') throw new AppError('conflict', 'invalid_state')
  if (r.capAmount !== null && cap <= r.capAmount) throw new AppError('invalid_request', 'cap_not_raised')
  const fee = r.expectedFee > 0n ? r.expectedFee : hubFee(r.tickAmount)
  if (cap < r.totalSpent + r.tickAmount + fee) throw new AppError('invalid_request', 'cap_too_low')
  if (r.state === 'paused' && r.pauseReason === 'cap_reached') {
    const res = await apply(id, { type: 'cap_raised' }, { type: 'user', id: student.id }, () => ({ capAmount: cap, capWarnedFor: null }))
    return sessionView(res.row, 'student')
  }
  const [u] = await db().update(sessions).set({ capAmount: cap, capWarnedFor: null, version: sql`${sessions.version} + 1`, updatedAt: new Date() }).where(eq(sessions.id, id)).returning()
  await audit(db(), { actorType: 'user', actorId: student.id, action: 'session.cap_raised', subjectId: id, detail: { from: r.capAmount, to: cap } })
  return sessionView(u!, 'student')
}

export async function resumeSession(id: string, user: User) {
  const r = await rowOr404(id)
  const role = roleOf(r, user.id)
  if (r.state === 'preflight') return sessionView(r, role)
  if (r.state !== 'paused') throw new AppError('conflict', 'invalid_state')
  if (!['payment_failed', 'preflight_failed', 'operator', 'service_interrupted'].includes(r.pauseReason!)) throw new AppError('conflict', 'not_resumable')
  const p = presentAt(id)
  if (!p.tutor) throw new AppError('conflict', 'tutor_not_present')
  if (!p.student) throw new AppError('conflict', 'student_not_present')
  const res = await apply(id, { type: 'resume_requested' }, { type: 'user', id: user.id })
  return sessionView(res.row, role)
}

export async function capDecline(id: string, student: User) {
  const r = await rowOr404(id)
  if (roleOf(r, student.id) !== 'student') throw new AppError('permission', 'not_student')
  if (r.state === 'ended' && r.endReason === 'cap_declined') return sessionView(r, 'student')
  const res = await apply(id, { type: 'cap_declined' }, { type: 'user', id: student.id })
  return sessionView(res.row, 'student')
}

export async function endSession(id: string, user: User) {
  const r = await rowOr404(id)
  const role = roleOf(r, user.id)
  const res = await apply(id, { type: 'end', reason: role === 'tutor' ? 'ended_by_tutor' : 'ended_by_student' }, { type: 'user', id: user.id })
  return sessionView(res.row, role)
}

export async function roomView(slug: string, viewer: User | null) {
  const card = await getPublicCard(slug).catch(() => { throw new AppError('not_found', 'room_not_found') })
  const t = await getTutorBySlug(slug)
  const [room] = await db().select().from(rooms).where(eq(rooms.tutorId, t.tutorUserId))
  if (!room) throw new AppError('not_found', 'room_not_found')
  const [live] = await db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.tutorId, t.tutorUserId), inArray(sessions.state, ['preflight', 'running', 'paused'])))
  let mine = null, myBooking = null, waiting = null
  if (viewer?.role === 'student') {
    const [s] = await db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.tutorId, t.tutorUserId), eq(sessions.studentId, viewer.id), ne(sessions.state, 'ended')))
    mine = s?.id ?? null
    const b = await findAttachableBooking(t.tutorUserId, viewer.id)
    myBooking = b ? { id: b.bookingId, start_at: b.startAt } : null
  }
  if (viewer?.id === t.tutorUserId) {
    const open = await db().select({ id: sessions.id, studentId: sessions.studentId, state: sessions.state, createdAt: sessions.createdAt, name: users.displayName })
      .from(sessions).innerJoin(users, eq(users.id, sessions.studentId)).where(and(eq(sessions.tutorId, t.tutorUserId), ne(sessions.state, 'ended'))).orderBy(asc(sessions.createdAt))
    waiting = open.map((s) => ({ session_id: s.id, state: s.state, student: { id: s.studentId, display_name: s.name }, present: presentAt(s.id).student, waiting_since: s.createdAt }))
  }
  return {
    room_id: room.id, slug, canonical_slug: card.canonical_slug, tutor: { id: t.tutorUserId, display_name: card.display_name, subject: card.subject, rate_per_minute: card.rate_per_minute, avatar: card.avatar, bio: card.bio, languages: card.languages, is_demo: card.is_demo },
    tutor_ready: card.accepting_sessions, tutor_busy: !!live, call_mode: room.callMode, my_open_session_id: mine, my_open_booking: myBooking, waiting,
  }
}

// Reads for other features
export async function getAttendance(bookingId: string) {
  const [s] = await db().select().from(sessions).where(eq(sessions.bookingId, bookingId))
  if (!s) return { sessionId: null, tutorFirstSeenAt: null, studentFirstSeenAt: null, tutorPresentNow: false, studentPresentNow: false, ownsDeposit: false }
  const first = await db().select({ role: presenceEvents.role, at: sql<Date>`min(${presenceEvents.at})` }).from(presenceEvents).where(and(eq(presenceEvents.sessionId, s.id), eq(presenceEvents.kind, 'joined'))).groupBy(presenceEvents.role)
  const at = (role: Role) => { const f = first.find((x) => x.role === role)?.at; return f ? new Date(f) : null }
  const p = presentAt(s.id)
  return { sessionId: s.id, tutorFirstSeenAt: at('tutor'), studentFirstSeenAt: at('student'), tutorPresentNow: p.tutor, studentPresentNow: p.student, ownsDeposit: !!s.startedAt }
}

export async function listSessionsForUser(userId: string, page: { limit: number; startingAfter?: string; state?: 'ended' | 'live' }) {
  let cursor
  if (page.startingAfter) [cursor] = await db().select({ at: sessions.createdAt }).from(sessions).where(eq(sessions.id, page.startingAfter))
  const rows = await db().select().from(sessions).where(and(
    sql`(${sessions.tutorId} = ${userId} or ${sessions.studentId} = ${userId})`,
    page.state === 'ended' ? eq(sessions.state, 'ended') : page.state === 'live' ? ne(sessions.state, 'ended') : undefined,
    cursor ? lt(sessions.createdAt, cursor.at) : undefined,
  )).orderBy(desc(sessions.createdAt)).limit(page.limit)
  const others = rows.length ? await db().select({ id: users.id, name: users.displayName }).from(users).where(inArray(users.id, rows.flatMap((r) => [r.tutorId, r.studentId]))) : []
  return rows.map((r) => {
    const tutor = r.tutorId === userId
    return {
      id: r.id, role: tutor ? 'tutor' : 'student', other_party: others.find((o) => o.id === (tutor ? r.studentId : r.tutorId))?.name ?? '', state: r.state, started_at: r.startedAt, ended_at: r.endedAt,
      minutes_paid: r.minutesPaid, deposit_minutes: r.depositMinutes, total_paid: r.totalPaid, total_spent: tutor ? null : r.totalSpent, total_fees: tutor ? null : r.totalFees, end_reason: r.endReason, demo: r.demo,
    }
  })
}

export const getTicks = (id: string) => db().select().from(ticks).where(eq(ticks.sessionId, id)).orderBy(asc(ticks.seq))
export async function countActive(): Promise<number> {
  return Number((await db().execute<{ n: string }>(sql`select count(*)::text n from sessions where state in ('preflight','running','paused')`)).rows[0]!.n)
}

// Engine wiring
setPresenceHooks({
  snapshot: async (id, role) => sessionView(await rowOr404(id), role),
  presenceChanged: async (id, role, present) => {
    const [r] = await db().select().from(sessions).where(eq(sessions.id, id))
    if (!r || r.state === 'ended') return
    const p = presentAt(id)
    broadcast(id, r.version, () => ({ type: 'presence', tutor_present: p.tutor, student_present: p.student, changed: role }))
    if (r.state === 'created' && role === 'student') await db().update(sessions).set({ studentAbsentSince: present ? null : new Date() }).where(eq(sessions.id, id))
    if (!present && r.state === 'running') await tryApply(id, { type: 'pause', reason: 'presence_lost' }, { type: 'system' }, () => ({ pauseDetail: phoneHint(id, role) ? 'backgrounded' : null }))
    if (present && bothPresent(id) && r.state === 'paused' && (r.pauseReason === 'presence_lost' || r.pauseReason === 'service_interrupted')) await tryApply(id, { type: 'presence_restored' }, { type: 'system' })
  },
})

subscribe('sessions', ['topup.completed'], async (event) => {
  const [r] = await db().select().from(sessions).where(and(eq(sessions.studentId, String(event.data.user_id)), eq(sessions.state, 'paused'), eq(sessions.pauseReason, 'low_balance')))
  if (r) await tryApply(r.id, { type: 'balance_restored' }, { type: 'system' })
})

let sweeper: NodeJS.Timeout | undefined
export async function startSessionEngine(): Promise<void> {
  startPresenceSweeper()
  await recover()
  sweeper = setInterval(() => { void sweep().catch(() => undefined) }, 15_000)
  sweeper.unref()
}
export const stopSessionEngine = () => { if (sweeper) clearInterval(sweeper) }
export { stateMessage }
