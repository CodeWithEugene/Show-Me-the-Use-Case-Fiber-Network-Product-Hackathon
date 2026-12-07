// Receipts (009). Derived from 007 sessions and ticks and 008 deposits; node truth checked by reconciliation.
import { and, desc, eq, gte, inArray, isNotNull, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, ticks } from '../sessions/schema.ts'
import { bookings, deposits } from '../bookings/schema.ts'
import { users } from '../auth/schema.ts'
import { reconciliationRuns, reconciliationIssues } from './schema.ts'
import { config } from '../config.ts'
import { AppError } from '../shared/errors.ts'
import { newId } from '../shared/ids.ts'
import { gateway, type Hex32 } from '../fiber/index.ts'
import { accountRow } from '../wallet/service.ts'
import { log } from '../platform/logger.ts'
import type { User } from '../auth/service.ts'

const money = (a: bigint) => ({ amount: a, currency: 'CKB' as const })
type Line = { ref: string; kind: 'deposit' | 'minute' | 'early_end_bundle'; minute_from: number; minute_to: number; status: string; counted: boolean; amount: ReturnType<typeof money>; fee: ReturnType<typeof money> | null; payment_reference: string | null; paid_at: Date | null; attempt: number; check: string }

async function issuesFor(refs: string[]) {
  if (!refs.length) return new Set<string>()
  const rows = await db().select({ ref: reconciliationIssues.lineRef }).from(reconciliationIssues).where(and(inArray(reconciliationIssues.lineRef, refs), eq(reconciliationIssues.status, 'open')))
  return new Set(rows.map((r) => r.ref))
}
async function lastRun() {
  const [r] = await db().select().from(reconciliationRuns).where(eq(reconciliationRuns.status, 'done')).orderBy(desc(reconciliationRuns.startedAt)).limit(1)
  return r ?? null
}
const names = async (ids: string[]) => Object.fromEntries((await db().select({ id: users.id, n: users.displayName }).from(users).where(inArray(users.id, ids))).map((x) => [x.id, x.n]))

export async function sessionReceipt(sessionId: string, viewer: User) {
  const [s] = await db().select().from(sessions).where(eq(sessions.id, sessionId))
  if (!s || (s.tutorId !== viewer.id && s.studentId !== viewer.id)) throw new AppError('not_found', 'receipt_not_found')
  const role = s.tutorId === viewer.id ? 'tutor' : 'student'
  const ts = await db().select().from(ticks).where(eq(ticks.sessionId, s.id)).orderBy(ticks.seq)
  const [dep] = s.bookingId ? await db().select().from(deposits).where(eq(deposits.bookingId, s.bookingId)) : []
  const run = await lastRun()
  const bad = await issuesFor([...ts.map((t) => t.id), ...(dep ? [dep.id] : [])])
  const check = (ref: string, paidAt: Date | null) => bad.has(ref) ? 'mismatch' : run && paidAt && paidAt < run.startedAt ? 'matched' : 'unchecked'
  const lines: Line[] = []
  if (dep) lines.push({
    ref: dep.id, kind: 'deposit', minute_from: 1, minute_to: config().DEPOSIT_MINUTES, status: dep.status === 'settled' ? 'paid' : dep.status === 'released' ? 'released' : 'held',
    counted: dep.status === 'settled' && dep.outcome === 'minute_10', amount: money(dep.amount), fee: dep.fee !== null && role === 'student' ? money(dep.fee) : null,
    payment_reference: dep.paymentHash, paid_at: dep.completedAt, attempt: 1, check: check(dep.id, dep.completedAt),
  })
  for (const t of ts) {
    const from = t.kind === 'early_end_bundle' ? 1 : t.seq
    lines.push({
      ref: t.id, kind: t.kind, minute_from: from, minute_to: from + t.minutes - 1, status: t.status === 'paid' ? 'paid' : t.status === 'failed' ? 'failed' : 'paying',
      counted: t.status === 'paid', amount: money(t.amount), fee: t.fee !== null && role === 'student' ? money(t.fee) : null, payment_reference: t.paymentHash,
      paid_at: t.paidAt, attempt: t.attempts, check: check(t.id, t.paidAt),
    })
  }
  lines.sort((a, b) => Number(b.counted) - Number(a.counted) || a.minute_from - b.minute_from)
  const n = await names([s.tutorId, s.studentId])
  const c = config()
  return {
    id: s.id, kind: 'session', state: s.finalizedAt ? 'final' : s.state === 'ended' ? 'finalising' : 'in_progress', viewer_role: role,
    tutor: { id: s.tutorId, display_name: n[s.tutorId] ?? '' }, student: { id: s.studentId, display_name: n[s.studentId] ?? '' },
    type: s.bookingId ? 'booked' : 'walk_in', booking_id: s.bookingId, outcome: s.endReason ?? s.state, started_at: s.startedAt, ended_at: s.endedAt,
    rate_per_minute: money(s.ratePerMinute), tick_seconds: s.tickSeconds, is_demo: s.demo, lines,
    totals: { received: money(s.totalPaid), fees: money(role === 'student' ? s.totalFees : 0n), total_paid: money(role === 'student' ? s.totalSpent : s.totalPaid), minutes: s.minutesPaid + s.depositMinutes },
    check: { status: bad.size ? 'under_review' : run && s.finalizedAt && s.finalizedAt < run.startedAt ? 'matched' : 'unchecked', checked_at: run?.finishedAt ?? null },
    network: c.DAKIKA_ENV === 'mainnet' ? 'mainnet' : 'testnet', display_rate: c.DAKIKA_ENV === 'mainnet' ? null : { usd_per_ckb: c.DEMO_USD_PER_CKB, kes_per_usd: c.DEMO_KES_PER_USD, label: 'Demo rate' },
    finalised_at: s.finalizedAt,
  }
}

const GROUP: Record<string, string> = {
  ended_by_student: 'completed', ended_by_tutor: 'completed', cap_declined: 'completed', ended_by_operator: 'completed', abandoned: 'abandoned', not_started: 'missed', error: 'completed', safety_report: 'completed',
  student_no_show: 'student_no_show', tutor_no_show: 'tutor_no_show', neither_present: 'missed', cancelled_in_time: 'cancelled', cancelled_late: 'cancelled', tutor_cancelled: 'cancelled', hold_lost: 'missed', safety_release: 'missed',
}

export async function history(viewer: User, q: { from?: Date; to?: Date; with?: string; outcome?: string; type?: 'booked' | 'walk_in'; limit: number }) {
  const mine = sql`(${sessions.tutorId} = ${viewer.id} or ${sessions.studentId} = ${viewer.id})`
  const ss = await db().select().from(sessions).where(and(mine, q.from ? gte(sessions.createdAt, q.from) : undefined, q.to ? sql`${sessions.createdAt} < ${q.to}` : undefined)).orderBy(desc(sessions.createdAt)).limit(200)
  // Deposit only entries: bookings that resolved without a session (no-shows, late cancels, missed).
  const bs = await db().select().from(bookings).innerJoin(deposits, eq(deposits.bookingId, bookings.id))
    .where(and(sql`(${bookings.tutorId} = ${viewer.id} or ${bookings.studentId} = ${viewer.id})`, sql`${bookings.sessionId} is null`, inArray(deposits.status, ['settled', 'released']))).limit(200)
  const ids = [...new Set([...ss.flatMap((s) => [s.tutorId, s.studentId]), ...bs.flatMap((b) => [b.bookings.tutorId, b.bookings.studentId])])]
  const n = ids.length ? await names(ids) : {}
  const tutor = viewer.role === 'tutor'
  const rows = [
    ...ss.map((s) => {
      const other = s.tutorId === viewer.id ? s.studentId : s.tutorId
      return { id: s.id, kind: 'session', state: s.finalizedAt ? 'final' : s.state === 'ended' ? 'finalising' : 'in_progress', occurred_at: s.startedAt ?? s.createdAt, other: { id: other, display_name: n[other] ?? '' }, type: s.bookingId ? 'booked' : 'walk_in', outcome: s.state === 'ended' ? GROUP[s.endReason!] ?? 'completed' : 'in_progress', minutes: s.minutesPaid + s.depositMinutes, amount: money(tutor ? s.totalPaid : s.totalSpent), check_status: 'unchecked', href: `/receipts/${s.id}` }
    }),
    ...bs.map(({ bookings: b, deposits: d }) => {
      const other = b.tutorId === viewer.id ? b.studentId : b.tutorId
      const paid = d.status === 'settled'
      return { id: b.id, kind: 'deposit_only', state: 'final', occurred_at: b.startAt, other: { id: other, display_name: n[other] ?? '' }, type: 'booked', outcome: GROUP[d.outcome!] ?? 'missed', minutes: 0, amount: money(paid ? (tutor ? d.amount : d.amount + (d.fee ?? 0n)) : 0n), check_status: 'unchecked', href: `/bookings/${b.id}` }
    }),
  ].filter((r) => (!q.with || r.other.id === q.with) && (!q.outcome || r.outcome === q.outcome) && (!q.type || r.type === q.type))
    .sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime())
  const people = [...new Map(rows.map((r) => [r.other.id, r.other])).values()]
  return { data: rows.slice(0, q.limit), has_more: rows.length > q.limit, people }
}

/** Ask both nodes about one payment reference on a receipt (FR verify). Raw node states never leave this function. */
export async function verify(receiptId: string, viewer: User, ref: string) {
  if (!/^0x[0-9a-f]{64}$/.test(ref)) throw new AppError('invalid_request', 'invalid_reference')
  const r = await sessionReceipt(receiptId, viewer)
  const line = r.lines.find((l) => l.payment_reference === ref)
  if (!line) throw new AppError('not_found', 'line_not_found')
  const tutor = await accountRow(r.tutor.id), student = await accountRow(r.student.id)
  const inv = tutor ? await gateway.invoiceStatus(tutor.id, ref as Hex32).catch(() => null) : null
  const [own] = await db().select({ id: deposits.id }).from(deposits).where(and(eq(deposits.paymentHash, ref), eq(deposits.payer, 'own_node')))
  // A deposit paid from the student's own node is not on any node we run, so the tutor's invoice stands for both sides.
  const pay = own ? { status: inv === 'Paid' ? 'Success' as const : inv === 'Received' ? 'Inflight' as const : 'Failed' as const, fee: null }
    : student ? await gateway.paymentStatus(student.id, ref as Hex32).catch(() => null) : null
  const tState = inv === null ? 'unknown' : inv === 'Paid' ? 'received' : inv === 'Received' ? 'held' : inv === 'Cancelled' ? 'returned' : 'not_received'
  const sState = pay === null ? 'unknown' : pay.status === 'Success' ? 'sent' : pay.status === 'Inflight' ? 'holding' : 'not_sent'
  const expectPaid = line.status === 'paid'
  const verdict = inv === null || pay === null ? 'unavailable' : (expectPaid ? tState === 'received' && sState === 'sent' : tState !== 'received') ? 'confirmed' : 'not_matching'
  return { verdict, payment_reference: ref, checked_at: new Date(), tutor_side: { state: tState, amount: line.amount }, student_side: { state: sState, fee: viewer.id === r.student.id && pay?.fee != null ? money(pay.fee) : null, paid_from_own_node: !!own }, last_matched_at: r.check.checked_at }
}

export async function earnings(viewer: User, weeks: number) {
  if (viewer.role !== 'tutor') throw new AppError('permission', 'not_a_tutor')
  const tz = viewer.timeZone
  const since = new Date(Date.now() - weeks * 7 * 86_400_000)
  const paid = await db().select({ at: ticks.paidAt, amount: ticks.amount, minutes: ticks.minutes, sid: ticks.sessionId }).from(ticks).innerJoin(sessions, eq(sessions.id, ticks.sessionId))
    .where(and(eq(sessions.tutorId, viewer.id), eq(ticks.status, 'paid'), gte(ticks.paidAt, since)))
  const deps = await db().select({ at: deposits.completedAt, amount: deposits.amount, outcome: deposits.outcome }).from(deposits).innerJoin(bookings, eq(bookings.id, deposits.bookingId))
    .where(and(eq(bookings.tutorId, viewer.id), eq(deposits.status, 'settled'), isNotNull(deposits.completedAt), gte(deposits.completedAt, since)))
  const day = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d)
  const weekStart = (d: Date) => { const x = new Date(`${day(d)}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10) }
  const now = new Date(), thisWeek = weekStart(now), thisMonth = day(now).slice(0, 7)
  const agg = (pred: (d: Date) => boolean) => {
    const t = paid.filter((p) => pred(p.at!)), d = deps.filter((x) => pred(x.at!))
    return {
      received: money(t.reduce((a, x) => a + x.amount, 0n) + d.reduce((a, x) => a + x.amount, 0n)),
      minutes: t.reduce((a, x) => a + x.minutes, 0) + d.filter((x) => x.outcome === 'minute_10').length * config().DEPOSIT_MINUTES,
      sessions: new Set(t.map((x) => x.sid)).size, deposit_income: money(d.filter((x) => x.outcome !== 'minute_10').reduce((a, x) => a + x.amount, 0n)),
    }
  }
  const byWeek = new Map<string, { received: bigint; minutes: number }>()
  for (const p of paid) { const k = weekStart(p.at!); const w = byWeek.get(k) ?? { received: 0n, minutes: 0 }; w.received += p.amount; w.minutes += p.minutes; byWeek.set(k, w) }
  for (const d of deps) { const k = weekStart(d.at!); const w = byWeek.get(k) ?? { received: 0n, minutes: 0 }; w.received += d.amount; byWeek.set(k, w) }
  return {
    time_zone: tz, this_week: agg((d) => weekStart(d) === thisWeek), this_month: agg((d) => day(d).slice(0, 7) === thisMonth),
    weeks: [...byWeek.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([k, w]) => ({ week_start: k, received: money(w.received), minutes: w.minutes })),
  }
}

/** Tutor home "earned today" (005 FR-036). */
export async function earnedBetween(tutorUserId: string, from: Date, to: Date): Promise<bigint> {
  const r = await db().execute<{ t: string | null; d: string | null }>(sql`
    select (select coalesce(sum(t.amount),0)::text from ticks t join sessions s on s.id = t.session_id where s.tutor_id = ${tutorUserId} and t.status = 'paid' and t.paid_at >= ${from} and t.paid_at < ${to}) t,
           (select coalesce(sum(d.amount),0)::text from deposits d join bookings b on b.id = d.booking_id where b.tutor_id = ${tutorUserId} and d.status = 'settled' and d.completed_at >= ${from} and d.completed_at < ${to}) d`)
  return BigInt(r.rows[0]!.t ?? '0') + BigInt(r.rows[0]!.d ?? '0')
}

/** Every RECONCILE_INTERVAL_MINUTES: recent paid lines must show Paid on the tutor node and Success on the student node. */
export async function reconcile(): Promise<void> {
  const runId = newId('rrn')
  const since = new Date(Date.now() - 2 * 86_400_000)
  await db().insert(reconciliationRuns).values({ id: runId, startedAt: new Date(), status: 'running' })
  let checked = 0, matched = 0, issues = 0
  try {
    const paid = await db().select({ id: ticks.id, hash: ticks.paymentHash, sid: ticks.sessionId, tutor: sessions.tutorId, student: sessions.studentId }).from(ticks).innerJoin(sessions, eq(sessions.id, ticks.sessionId))
      .where(and(eq(ticks.status, 'paid'), gte(ticks.paidAt, since)))
    const deps = await db().select({ id: deposits.id, hash: deposits.paymentHash, bid: deposits.bookingId, status: deposits.status, payer: deposits.payer, tutor: bookings.tutorId, student: bookings.studentId }).from(deposits).innerJoin(bookings, eq(bookings.id, deposits.bookingId))
      .where(and(inArray(deposits.status, ['settled', 'released']), gte(deposits.completedAt, since)))
    const lines = [...paid.map((p) => ({ ref: p.id, hash: p.hash!, sessionId: p.sid, bookingId: null as string | null, paid: true, tutor: p.tutor, student: p.student, own: false })),
      ...deps.map((d) => ({ ref: d.id, hash: d.hash, sessionId: null as string | null, bookingId: d.bid, paid: d.status === 'settled', tutor: d.tutor, student: d.student, own: d.payer === 'own_node' })), ]
    for (const l of lines) {
      checked++
      const t = await accountRow(l.tutor), s = await accountRow(l.student)
      const inv = await gateway.invoiceStatus(t!.id, l.hash as Hex32).catch(() => null)
      const pay = l.own ? (inv === null ? null : { status: inv === 'Paid' ? 'Success' : 'Failed' }) : await gateway.paymentStatus(s!.id, l.hash as Hex32).catch(() => null)
      if (inv === null || pay === null) continue
      const ok = l.paid ? inv === 'Paid' && pay.status === 'Success' : inv !== 'Paid' && pay.status !== 'Success'
      if (ok) { matched++; continue }
      const [open] = await db().select({ id: reconciliationIssues.id }).from(reconciliationIssues).where(and(eq(reconciliationIssues.lineRef, l.ref), eq(reconciliationIssues.status, 'open')))
      if (!open) {
        issues++
        await db().insert(reconciliationIssues).values({ id: newId('rci'), runId, sessionId: l.sessionId, bookingId: l.bookingId, lineRef: l.ref, kind: l.paid ? 'paid_not_on_node' : 'released_but_paid', detail: { invoice: inv, payment: pay.status } })
      }
    }
    await db().update(reconciliationRuns).set({ finishedAt: new Date(), checked, matched, issues, status: 'done' }).where(eq(reconciliationRuns.id, runId))
  } catch (e) {
    log().error({ err: e }, 'reconciliation failed')
    await db().update(reconciliationRuns).set({ finishedAt: new Date(), checked, matched, issues, status: 'failed' }).where(eq(reconciliationRuns.id, runId))
  }
}
