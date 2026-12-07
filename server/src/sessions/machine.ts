// Session state machine (007 data-model.md). Pure: no I/O, so every transition is unit tested.
export type State = 'created' | 'preflight' | 'running' | 'paused' | 'ended'
export type PauseReason = 'presence_lost' | 'cap_reached' | 'low_balance' | 'payment_failed' | 'preflight_failed' | 'service_interrupted' | 'operator'
export type EndReason = 'ended_by_student' | 'ended_by_tutor' | 'abandoned' | 'cap_declined' | 'not_started' | 'ended_by_operator' | 'safety_report' | 'error'

export type Event =
  | { type: 'start_requested' }
  | { type: 'preflight_passed' }
  | { type: 'preflight_failed'; code: string }
  | { type: 'pause'; reason: Exclude<PauseReason, 'preflight_failed'> }
  | { type: 'presence_restored' }
  | { type: 'cap_raised' }
  | { type: 'balance_restored' }
  | { type: 'resume_requested' }
  | { type: 'cap_declined' }
  | { type: 'abandon_due' }
  | { type: 'waiting_expired' }
  | { type: 'end'; reason: EndReason }

export interface Snapshot { state: State; pauseReason: PauseReason | null; started: boolean }
export interface Next { state: State; pauseReason: PauseReason | null; endReason?: EndReason; emit?: 'session.started' | 'session.resumed' | 'session.paused'; preflight?: boolean; noop?: boolean }

const paused = (s: Snapshot, reason: PauseReason): Next => ({ state: 'paused', pauseReason: reason, emit: s.state === 'paused' ? undefined : 'session.paused' })
const ended = (reason: EndReason): Next => ({ state: 'ended', pauseReason: null, endReason: reason })
const toPreflight: Next = { state: 'preflight', pauseReason: null, preflight: true }

/** Returns the next state, or null when the event is not allowed from this state (invalid_state). */
export function transition(s: Snapshot, e: Event): Next | null {
  if (s.state === 'ended') return { state: 'ended', pauseReason: null, noop: true } // row 23
  if (e.type === 'end') return ended(e.reason) // rows 20 to 22
  switch (s.state) {
    case 'created':
      if (e.type === 'start_requested') return toPreflight
      if (e.type === 'waiting_expired') return ended('not_started')
      return null
    case 'preflight':
      if (e.type === 'start_requested' || e.type === 'resume_requested') return { ...toPreflight, preflight: false, noop: true } // repeat returns 202
      if (e.type === 'preflight_passed') return { state: 'running', pauseReason: null, emit: s.started ? 'session.resumed' : 'session.started' }
      if (e.type === 'preflight_failed') return s.started ? paused(s, 'preflight_failed') : { state: 'created', pauseReason: null }
      if (e.type === 'pause' && (e.reason === 'service_interrupted' || e.reason === 'operator')) return paused(s, e.reason)
      return null
    case 'running':
      if (e.type === 'pause') return paused(s, e.reason)
      if (e.type === 'start_requested') return { state: 'running', pauseReason: null, noop: true }
      return null
    case 'paused': {
      const r = s.pauseReason
      if (e.type === 'pause' && e.reason === 'operator') return { state: 'paused', pauseReason: r, noop: true }
      if (e.type === 'presence_restored' && (r === 'presence_lost' || r === 'service_interrupted')) return toPreflight
      if (e.type === 'cap_raised' && r === 'cap_reached') return toPreflight
      if (e.type === 'balance_restored' && r === 'low_balance') return toPreflight
      if (e.type === 'resume_requested' && (r === 'payment_failed' || r === 'preflight_failed' || r === 'operator' || r === 'service_interrupted')) return toPreflight
      if (e.type === 'cap_declined' && r === 'cap_reached') return ended('cap_declined')
      if (e.type === 'abandon_due') return ended('abandoned')
      return null
    }
  }
}

/** Default cap (FR-026): planned minutes times the tick amount plus the hub fee on it, rounded up. */
export function defaultCap(tickAmount: bigint, minutes: number, feePpm: number): bigint {
  const base = tickAmount * BigInt(minutes)
  return base + (base * BigInt(feePpm) + 999_999n) / 1_000_000n
}
/** Minimum cap (FR-027): one minute and its fee, plus the deposit and its fee for booked sessions. */
export function minimumCap(tickAmount: bigint, feePpm: number, deposit?: { amount: bigint; fee: bigint }): bigint {
  return defaultCap(tickAmount, 1, feePpm) + (deposit ? deposit.amount + deposit.fee : 0n)
}
/** Whole minutes left (FR-033): smaller of cap and balance, and which one limits. */
export function minutesLeft(cap: bigint, spent: bigint, balance: bigint, perMinute: bigint): { minutes: number; limitedBy: 'cap' | 'balance' } {
  const byCap = (cap - spent) / perMinute, byBal = balance / perMinute
  return byBal < byCap ? { minutes: Number(byBal < 0n ? 0n : byBal), limitedBy: 'balance' } : { minutes: Number(byCap < 0n ? 0n : byCap), limitedBy: 'cap' }
}
/** Next boundary of the current running stretch (FR-044, FR-105). */
export function nextBoundary(segmentStart: Date, tickSeconds: number, now: Date): Date {
  const k = Math.floor((now.getTime() - segmentStart.getTime()) / (tickSeconds * 1000)) + 1
  return new Date(segmentStart.getTime() + k * tickSeconds * 1000)
}
