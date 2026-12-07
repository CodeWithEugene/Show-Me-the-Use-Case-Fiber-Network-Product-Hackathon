// Session engine (007). Applies transitions under the row lock, runs preflight, arms minute boundaries,
// sweeps abandoned sessions and recovers after a restart. Runs in the leader process.
import { and, eq, inArray, isNull, lt, sql } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { sessions, ticks } from './schema.ts'
import { config } from '../config.ts'
import { AppError } from '../shared/errors.ts'
import { publish } from '../events/bus.ts'
import { audit } from '../ops/audit.ts'
import { log } from '../platform/logger.ts'
import { gateway, GatewayError, type Hex32 } from '../fiber/index.ts'
import { accountRow, canReceive, getPayerStatus, getReadiness } from '../wallet/service.ts'
import { feeFromPpm } from '../shared/money.ts'
import { newId } from '../shared/ids.ts'
import { transition, nextBoundary, type Event, type Next } from './machine.ts'
import { bothPresent, presentAt, phoneHint, broadcast, closeAll } from './presence.ts'
import { payTick, inflightFor, watchTick } from './ticks.ts'

export type SessionRow = typeof sessions.$inferSelect
export type Actor = { type: 'user' | 'system' | 'operator'; id?: string | null }

const timers = new Map<string, { timer: NodeJS.Timeout; at: Date }>()
const preflights = new Set<string>()
export const dryRunNext = new Set<string>() // FR-049: the first minute after a start or failure is dry run first
export const nextBoundaryAt = (id: string): Date | null => timers.get(id)?.at ?? null

export function sessionEventData(r: SessionRow, extra: Record<string, unknown> = {}) {
  return {
    session_id: r.id,
    session: {
      id: r.id, room_id: r.roomId, booking_id: r.bookingId, tutor_id: r.tutorId, student_id: r.studentId, state: r.state,
      rate_per_minute: r.ratePerMinute, tick_seconds: r.tickSeconds, demo_speed: r.demoSpeed, demo: r.demo, minutes_paid: r.minutesPaid,
      deposit_minutes: r.depositMinutes, total_paid: r.totalPaid, total_fees: r.totalFees, total_spent: r.totalSpent, currency: 'CKB',
      pause_reason: r.pauseReason, end_reason: r.endReason, started_at: r.startedAt, ended_at: r.endedAt, version: r.version,
    },
    ...extra,
  }
}

export function stateMessage(r: SessionRow) {
  return {
    type: 'state', state: r.state, pause_reason: r.pauseReason, phone_hint: r.pauseDetail === 'backgrounded', preflight_failure: r.preflightFailure,
    end_reason: r.endReason, next_boundary_at: nextBoundaryAt(r.id), deposit: { state: r.depositState, minutes: r.depositMinutes },
  }
}

export async function lockSession(tx: Tx, id: string): Promise<SessionRow> {
  const [row] = await tx.select().from(sessions).where(eq(sessions.id, id)).for('update')
  if (!row) throw new AppError('not_found', 'session_not_found')
  return row
}

/** Apply one state machine event. Throws invalid_state when the event is not allowed. */
export async function apply(id: string, ev: Event, actor: Actor, extra?: (row: SessionRow) => Partial<SessionRow>, requestId?: string): Promise<{ row: SessionRow; next: Next }> {
  const now = new Date()
  const result = await db().transaction(async (tx) => {
    const row = await lockSession(tx, id)
    const next = transition({ state: row.state, pauseReason: row.pauseReason, started: !!row.startedAt }, ev)
    if (!next) throw new AppError('conflict', 'invalid_state')
    if (next.noop) return { row, next }
    const set: Partial<SessionRow> = { state: next.state, pauseReason: next.pauseReason, version: row.version + 1, updatedAt: now, ...extra?.(row) }
    if (next.state === 'paused' && row.state !== 'paused') Object.assign(set, { pausedAt: row.pausedAt ?? now, pauseCount: row.pauseCount + 1 })
    if (ev.type === 'preflight_failed') set.preflightFailure = ev.code
    if (next.state === 'preflight') Object.assign(set, { preflightFailure: null })
    if (next.state === 'running') Object.assign(set, { segmentStartedAt: now, startedAt: row.startedAt ?? now, pausedAt: null, pauseDetail: null, preflightFailure: null })
    if (next.state === 'ended') Object.assign(set, { endReason: next.endReason, endedAt: now, endedBy: actor.type === 'system' ? null : actor.id ?? null })
    if (next.state !== 'paused' && next.state !== 'ended') set.pauseReason = null
    const [updated] = await tx.update(sessions).set(set).where(eq(sessions.id, id)).returning()
    await audit(tx, { actorType: actor.type, actorId: actor.id, action: `session.${ev.type}`, subjectId: id, detail: { from: row.state, to: next.state, pause_reason: next.pauseReason, end_reason: next.endReason, code: 'code' in ev ? ev.code : undefined }, requestId })
    if (next.emit) await publish(tx, { type: next.emit, data: sessionEventData(updated!, { reason: next.pauseReason }) })
    return { row: updated!, next }
  })
  if (!result.next.noop) afterTransition(result.row, result.next, result.row.state === 'running' && ev.type === 'preflight_passed')
  return result
}

function afterTransition(row: SessionRow, next: Next, startedRunning: boolean): void {
  if (next.state !== 'running') clearBoundary(row.id)
  if (startedRunning) { dryRunNext.add(row.id); armBoundary(row) }
  broadcast(row.id, row.version, () => stateMessage(row))
  if (next.preflight) void runPreflight(row.id)
  if (next.state === 'ended') void finalize(row.id)
}

/** Apply, ignoring invalid_state (the session moved on meanwhile). */
export async function tryApply(id: string, ev: Event, actor: Actor, extra?: (row: SessionRow) => Partial<SessionRow>) {
  try { return await apply(id, ev, actor, extra) } catch (e) {
    if (e instanceof AppError && e.code === 'invalid_state') return null
    throw e
  }
}

// Preflight (FR-034 to FR-041)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

class PreflightFail extends Error {
  readonly code: string
  constructor(code: string) { super(code); this.code = code }
}

async function checks(id: string): Promise<bigint> {
  const c = config()
  const [row] = await db().select().from(sessions).where(eq(sessions.id, id))
  if (!row || row.state !== 'preflight') throw new PreflightFail('cancelled')
  const p = presentAt(id)
  if (!p.tutor) throw new PreflightFail('tutor_not_present')
  if (!p.student) throw new PreflightFail('student_not_present')
  const tutorReady = await getReadiness(row.tutorId)
  if (!tutorReady.accepting) throw new PreflightFail('tutor_not_ready')
  const student = await accountRow(row.studentId)
  const tutor = await accountRow(row.tutorId)
  if (!student || student.status !== 'ready') throw new PreflightFail('student_not_ready')
  await gateway.nodeInfo(tutor!.id).catch(() => { throw new PreflightFail('tutor_unreachable') })
  await gateway.nodeInfo(student.id).catch(() => { throw new PreflightFail('student_unreachable') })
  const fee = row.expectedFee > 0n ? row.expectedFee : feeFromPpm(row.tickAmount, BigInt(c.HUB_FEE_PPM))
  const payer = await getPayerStatus(row.studentId)
  if (!payer.canPay && payer.reason === 'unreachable') throw new PreflightFail('student_unreachable')
  if (payer.available < row.tickAmount + fee) throw new PreflightFail('student_balance_low')
  const rec = await canReceive(row.tutorId, row.tickAmount)
  if (!rec.canReceive) throw new PreflightFail(rec.reason === 'unreachable' ? 'tutor_unreachable' : 'tutor_cannot_receive')
  if (row.capAmount === null || row.capAmount - row.totalSpent < row.tickAmount + fee) throw new PreflightFail('cap_too_low')
  if (row.bookingId && row.depositState === 'held') {
    const { depositHeld } = await import('../bookings/service.ts')
    if (!(await depositHeld(row.bookingId))) throw new PreflightFail('deposit_not_held')
  }
  // Dry run one minute's payment, then withdraw the request (FR-036). Route failures retry with the ladder (FR-039).
  const delays = [0, ...c.TICK_RETRY_DELAYS_SECONDS]
  for (let i = 0; i < delays.length; i++) {
    if (delays[i]) await sleep(delays[i]! * 1000)
    const inv = await gateway.createInvoice(tutor!.id, { amount: row.tickAmount, description: `dakika:${id}:preflight`, expirySeconds: 60 })
    try {
      const { fee: real } = await gateway.dryRun(student.id, inv.invoiceAddress, 'tick')
      return real > row.expectedFee ? real : row.expectedFee
    } catch (e) {
      const code = e instanceof GatewayError ? e.code : 'unknown'
      if (code !== 'route_not_found' || i === delays.length - 1) throw new PreflightFail(code === 'insufficient_balance' ? 'student_balance_low' : code === 'route_not_found' ? 'route_not_found' : 'student_unreachable')
    } finally {
      await gateway.cancelInvoice(tutor!.id, inv.paymentHash as Hex32).catch(() => undefined)
    }
  }
  throw new PreflightFail('route_not_found')
}

export async function runPreflight(id: string): Promise<void> {
  if (preflights.has(id)) return
  preflights.add(id)
  try {
    const timeout = sleep(config().PREFLIGHT_TIMEOUT_SECONDS * 1000).then(() => { throw new PreflightFail('timeout') })
    const fee = await Promise.race([checks(id), timeout])
    await tryApply(id, { type: 'preflight_passed' }, { type: 'system' }, (row) => ({ expectedFee: fee > row.expectedFee ? fee : row.expectedFee }))
  } catch (e) {
    const code = e instanceof PreflightFail ? e.code : 'timeout'
    if (code === 'cancelled') return
    if (!(e instanceof PreflightFail)) log().error({ err: e, session_id: id }, 'preflight error')
    await tryApply(id, { type: 'preflight_failed', code }, { type: 'system' })
  } finally {
    preflights.delete(id)
  }
}

// Minute boundaries (FR-042 to FR-044, FR-059 to FR-060)
function clearBoundary(id: string): void {
  const t = timers.get(id)
  if (t) clearTimeout(t.timer)
  timers.delete(id)
}

export function armBoundary(row: SessionRow): void {
  clearBoundary(row.id)
  if (row.state !== 'running' || !row.segmentStartedAt) return
  const at = nextBoundary(row.segmentStartedAt, row.tickSeconds, new Date())
  const timer = setTimeout(() => { void onBoundary(row.id, at).catch((e) => log().error({ err: e, session_id: row.id }, 'boundary failed')) }, at.getTime() - Date.now())
  timers.set(row.id, { timer, at })
}

async function onBoundary(id: string, dueAt: Date): Promise<void> {
  timers.delete(id)
  const c = config()
  const seen = presentAt(id, dueAt.getTime())
  if (!(seen.tutor && seen.student)) {
    await tryApply(id, { type: 'pause', reason: 'presence_lost' }, { type: 'system' }, () => ({ pauseDetail: phoneHint(id, 'student') || phoneHint(id, 'tutor') ? 'backgrounded' : null }))
    return
  }
  const res = await db().transaction(async (tx) => {
    const row = await lockSession(tx, id)
    if (row.state !== 'running') return null
    // Boundary cut (FR-053). The previous minute is still unresolved.
    const [open] = await tx.select({ id: ticks.id }).from(ticks).where(and(eq(ticks.sessionId, id), inArray(ticks.status, ['created', 'invoiced', 'paying'])))
    if (open) return { row, cut: true as const }
    const running = row.runningMinutes + 1
    const inDeposit = !!row.bookingId && row.depositState === 'held' && row.depositMinutes === 0
    const set: Partial<SessionRow> = { runningMinutes: running, version: row.version + 1, updatedAt: new Date() }
    let tickId: string | null = null
    if (!inDeposit) {
      tickId = newId('tick')
      await tx.insert(ticks).values({ id: tickId, sessionId: id, seq: row.nextSeq, amount: row.tickAmount, dueAt })
      set.nextSeq = row.nextSeq + 1
    }
    const [u] = await tx.update(sessions).set(set).where(eq(sessions.id, id)).returning()
    return { row: u!, cut: false as const, tickId, settleDeposit: inDeposit && running >= c.DEPOSIT_MINUTES }
  })
  if (!res) return
  if (res.cut) {
    await tryApply(id, { type: 'pause', reason: 'payment_failed' }, { type: 'system' })
    return
  }
  armBoundary(res.row)
  if (res.settleDeposit) {
    const { settleForSession } = await import('./deposit.ts')
    void settleForSession(id)
  } else if (res.tickId) void payTick(res.tickId, id)
}

// Finalize (data-model "Finalize end")
const finalizing = new Set<string>()
export async function finalize(id: string): Promise<void> {
  if (finalizing.has(id)) return
  finalizing.add(id)
  try {
    clearBoundary(id)
    await inflightFor(id)
    // The minute 10 settle may be running. Let it finish so the early end path sees the real deposit state.
    await (await import('./deposit.ts')).settlingFor(id)
    const [pre] = await db().select().from(sessions).where(eq(sessions.id, id))
    if (pre?.bookingId && pre.depositState !== 'settled' && pre.depositState !== 'released') {
      const { endBookedEarly } = await import('./deposit.ts')
      await endBookedEarly(id)
    }
    const row = await db().transaction(async (tx) => {
      const r = await lockSession(tx, id)
      if (r.finalizedAt) return null
      const [u] = await tx.update(sessions).set({ finalizedAt: new Date(), version: r.version + 1 }).where(eq(sessions.id, id)).returning()
      await publish(tx, { type: 'session.ended', data: sessionEventData(u!, { reason: u!.endReason }) })
      return u!
    })
    if (!row) return
    const endedBy = row.endedBy === row.tutorId ? 'tutor' : row.endedBy === row.studentId ? 'student' : null
    broadcast(id, row.version, () => ({ type: 'ended', end_reason: row.endReason, ended_by_role: endedBy, finalized: true, summary_url: `/s/${id}/summary`, receipt_url: `/receipts/${id}` }))
    setTimeout(() => closeAll(id, 1000), 2000).unref()
  } catch (e) {
    log().error({ err: e, session_id: id }, 'finalize failed')
  } finally {
    finalizing.delete(id)
  }
}

// Sweeps (FR-019, FR-021) and restart recovery
export async function sweep(): Promise<void> {
  const cutoff = new Date(Date.now() - config().ABANDON_AFTER_MINUTES * 60_000)
  const stale = await db().select({ id: sessions.id, state: sessions.state }).from(sessions)
    .where(sql`(${sessions.state} = 'paused' and ${sessions.pausedAt} < ${cutoff}) or (${sessions.state} = 'created' and ${sessions.studentAbsentSince} < ${cutoff})`)
  for (const s of stale) await tryApply(s.id, { type: s.state === 'paused' ? 'abandon_due' : 'waiting_expired' }, { type: 'system' })
  const unfinished = await db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.state, 'ended'), isNull(sessions.finalizedAt), lt(sessions.endedAt, new Date(Date.now() - 60_000))))
  for (const s of unfinished) void finalize(s.id)
}

export async function recover(): Promise<void> {
  const live = await db().select({ id: sessions.id }).from(sessions).where(inArray(sessions.state, ['preflight', 'running']))
  for (const s of live) await tryApply(s.id, { type: 'pause', reason: 'service_interrupted' }, { type: 'system' })
  const open = await db().select({ id: ticks.id }).from(ticks).where(inArray(ticks.status, ['invoiced', 'paying']))
  for (const t of open) void watchTick(t.id)
  const unfinished = await db().select({ id: sessions.id }).from(sessions).where(and(eq(sessions.state, 'ended'), isNull(sessions.finalizedAt)))
  for (const s of unfinished) void finalize(s.id)
}

export { bothPresent }
