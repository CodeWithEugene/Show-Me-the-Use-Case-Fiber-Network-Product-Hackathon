# Internal service contracts for Bookings and deposits

TypeScript interfaces other server modules call. Exported only from `server/src/bookings/index.ts`, as `bookings` (the `BookingService` object) and `deposits` (the same functions that 012's `owner-read-services.md` names under `deposits.*`). Other features never write `bookings` or `deposits` rows directly. Method names follow what 005, 007 and 012 expect in their contracts. Where 008 differs from a caller's draft (state names, reason names, return fields), the decisions in `docs/specs/decisions.md` win and the difference is listed in `analysis.md`.

## Exposed by 008

```ts
type UserId = `usr_${string}`
type BookingId = `bkg_${string}`
type SessionId = `ses_${string}`

export interface BookingService {
  // 007, at session creation. Read only. The pair's earliest open booking
  // (status confirmed, deposit held, session_id null), or null.
  findAttachableBooking(tutorId: UserId, studentId: UserId):
    Promise<{ bookingId: BookingId; durationMinutes: number; startAt: Date; ratePerMinute: bigint; depositAmount: bigint; depositMinutes: number; expectedDepositFee: bigint; isDemo: boolean; demoTickSeconds: number | null; graceMinutes: number } | null>
  // isDemo, demoTickSeconds and graceMinutes are the values frozen on the booking (DR-029), so 007 reuses them instead of asking 013's demoPolicy again

  // 007, in the transaction that creates the session (DR-023). Locks the booking FOR UPDATE,
  // checks it is still open and unlinked, sets bookings.session_id.
  // Throws BookingNotOpenError if another session or the sweep got there first.
  attachSession(tx: Tx, bookingId: BookingId, sessionId: SessionId): Promise<void>

  // 007 cap arithmetic and summary (DR-012). The dry run estimate until settled, then the real fee.
  // States follow DR-021. 'released' replaces the 'cancelled' in 007's draft.
  getDeposit(bookingId: BookingId): Promise<{
    state: 'pending' | 'held' | 'settling' | 'settled' | 'releasing' | 'released' | 'failed'
    amount: bigint
    fee: bigint
    feeIsFinal: boolean
    paymentHash: string
  }>

  // 007, when the tenth billed minute ends with both present. Idempotent.
  // Resolves only when the node shows the invoice Paid and the payment Success.
  // Returns the routing fee paid on the deposit so 007's cap counts it (DR-012).
  // 007 must not issue minute 11 before it resolves. Throws DepositNotSettledError (classified) after retries.
  settleDepositForSession(bookingId: BookingId, sessionId: SessionId): Promise<{ state: 'settled'; paidAt: Date; fee: bigint; paymentHash: string }>

  // 007, when a linked session ends before its tenth billed minute ('ended_early'),
  // or is ended without ever starting ('not_started', which also sets needs_review, DR-024).
  // Reason names follow DR-022. Idempotent. Records the decision synchronously,
  // and the node call completes in the background (the sweep finishes it after a crash).
  releaseDepositForSession(bookingId: BookingId, sessionId: SessionId, reason: 'ended_early' | 'not_started'): Promise<{ state: 'releasing' | 'released' }>

  // 007's waiting room hint and 009 receipts.
  getDepositLine(ref: { sessionId: SessionId } | { bookingId: BookingId }): Promise<DepositLine | null>

  // 005 tutor home.
  listUpcomingForTutor(tutorUserId: UserId, until: Date): Promise<BookingSummary[]>
  countsByStudentForTutor(tutorUserId: UserId, studentIds: UserId[]): Promise<Record<UserId, { upcoming: number; missed: number }>>

  // deposits.unresolved(). 012's alert rules and ops view. Rows with problem 'overdue' feed
  // 012's hold_unresolved rule, rows with needsReview feed 012's deposit_needs_review rule
  // (subject key deposit:<bkg id> for both).
  unresolved(): Promise<UnresolvedDeposit[]>

  // deposits.resolutionStats(). 012 metrics (SC-005). Population membership comes from 013.
  resolutionStats(q: { window: { from: Date; to: Date }; population: 'pilot' | 'demo' | 'all' }):
    Promise<{ due: number; resolved_correctly: number; overdue: number; needs_review: number }>

  // deposits.rerunResolution(). 012's POST /ops/bookings/{bkg_id}/resolve-deposit. Completes an
  // already decided outcome or runs the normal rules for one booking. The operator never chooses
  // the outcome (012/FR-040). This is the only operator action on deposits. There is no force release,
  // and it plays the role the earlier draft called operatorRetryDecision. Throws DepositNotOverdueError (012 code deposit_not_overdue) unless the
  // deposit is held past resolution_at or a decision is still completing. Audited through 012's record().
  rerunResolution(bookingId: BookingId, by: { operatorId: UserId; actionId: string }): Promise<{ status: DepositStatus; outcome: DepositOutcome | null }>
}

// DR-022 reasons, plus hold_not_confirmed for failed bookings only (never in an event).
export type DepositOutcome =
  | 'minute_10' | 'student_no_show' | 'tutor_no_show' | 'neither_present' | 'not_started'
  | 'cancelled_in_time' | 'cancelled_late' | 'ended_early' | 'tutor_cancelled' | 'hold_lost'
  | 'safety_release' | 'hold_not_confirmed'
export type DepositStatus = 'pending' | 'held' | 'settling' | 'settled' | 'releasing' | 'released' | 'failed'

export type DepositLine = {
  depositId: string
  bookingId: BookingId
  sessionId: SessionId | null
  amount: bigint
  currency: 'CKB' | 'RUSD'
  fee: bigint | null
  status: 'pending' | 'held' | 'settling' | 'settled' | 'releasing' | 'released' | 'failed'
  outcome: DepositOutcome | null
  paymentHash: string
  minutesCovered: number          // DEPOSIT_MINUTES when outcome is minute_10, else 0
  heldAt: Date | null
  completedAt: Date | null
  nodeInvoiceStatus: string | null
  nodePaymentStatus: string | null
  tutorId: UserId
  studentId: UserId
}

export type UnresolvedDeposit = {
  bookingId: BookingId
  depositId: string
  tutorId: UserId
  studentId: UserId
  amount: bigint
  currency: 'CKB' | 'RUSD'
  startAt: Date
  status: 'pending' | 'held' | 'settling' | 'releasing'
  resolutionAt: Date
  safetyReleaseAt: Date | null
  attempts: number
  lastError: string | null
  needsReview: boolean
  problem: 'overdue' | 'decision_failing' | 'needs_review' | 'confirm_overdue'
}
```

Errors are typed (`DepositNotSettledError`, `BookingNotOpenError`, `DepositNotOverdueError`) and never carry secrets.

## Heartbeat

`server/src/bookings/sweep.ts` calls 012's heartbeat helper in `server/src/ops/heartbeat.ts` with the key `deposits_sweep` at the end of every completed run. 012 registers that key in `BETTERSTACK_HEARTBEAT_URLS` (expected every minute, suggested grace 5 minutes), so a dead sweep is noticed even when the alert evaluator cannot see it.

## Consumed by 008

| Owner | Call | Use |
|---|---|---|
| 005 | `getTutorBySlug(slug)` returning `tutorId`, `tutorUserId`, `displayName`, `ratePerMinute`, `timeZone`, `acceptingSessions`, `isDemo` | Booking page |
| 005 | `checkBookable(tutorId, startAt, durationMinutes)` | Slot filter and the server check at submit (FR-003). Pure, called per candidate slot |
| 005 | `getPolicySnapshot(tutorId)` returning `lateCancelPolicy`, `ratePerMinute`, `timeZone` | Frozen booking fields (FR-011) |
| 006 | `getPayerStatus(studentId)` and `getReadiness(tutorId)` | Balance check (FR-012), readiness (FR-010) |
| 006 | `getAccountForUser(userId)` returning `account` (`pac_`) and `pubkey` | Gateway calls and the payee guard |
| 006 gateway | `createHoldInvoice(payee, { amount, paymentHash, description, expirySeconds })`, `dryRun(payer, invoice, 'deposit')`, `payInvoice(payer, invoice, 'deposit', guard)`, `paymentStatus`, `invoiceStatus`, `settleHold`, `cancelHold` | R1 to R6. `cancel_unsupported` from `cancelHold` switches `releaseDeposit` to the D3 fallback |
| 007 | `getAttendance(bookingId)` returning first seen times and `ownsDeposit` | No-show decision (R9) |
| 007 | `getSession(sessionId, { operator: true })` | Sweep check of linked sessions |
| 010 | `scheduleBookingReminders({ bookingId, startsAt })`, `cancelBookingReminders(bookingId)` | US6 only. Offsets are 010's `BOOKING_REMINDER_OFFSETS_MINUTES` (DR-026). The parameter name `startsAt` is 010's, the value is `bookings.start_at` |
| 010 | Subscribes to 008's events | All confirmation, cancellation and deposit outcome messages. 008 never calls 010 for them and never sends messages itself (DR-030) |
| 012 | `record(tx, entry)` from `server/src/ops/audit.ts` | Audit of transitions and operator actions (domain events are audited by 012's subscriber) |
| 012 | Alert rules read `unresolved()`, heartbeat helper | `hold_unresolved` with `HOLD_UNRESOLVED_ALERT_MINUTES`, `deposit_needs_review`, and the `deposits_sweep` heartbeat |
| 013 | `demoPolicy(tutorId, studentId)` from `server/src/demo/policy.ts` | Refuse `demo_student_real_tutor`, freeze `noShowGraceMinutes` as `grace_minutes` and `demo` as `is_demo`, first slot `earliestBookingLeadMinutes` ahead (DR-025, DR-029) |
| 001 | `publish(tx, event)` from `server/src/events/bus.ts`, `newId('bkg')`, `newId('dep')`, `registerJob`, `config` | Events, ids, jobs, constants |

## Gateway calls made for one deposit (happy path, student no-show)

| Step | Node | Method | Key params |
|---|---|---|---|
| 1 | tutor | `new_invoice` | `amount`, `currency: "Fibt"`, `description: "dakika-deposit:<bkg_id>"`, `payment_hash`, `hash_algorithm: "sha256"`, `expiry: "0xe10"`, `final_expiry_delta: "0x36ee800"` |
| 2 | student | `parse_invoice` | Gateway guard. Payee, amount, currency |
| 3 | student | `send_payment` | `invoice`, `dry_run: true`, `max_fee_rate: "0x1e"`, `tlc_expiry_limit: "0xa4cb800"` |
| 4 | student | `get_payment`, then `send_payment` | `invoice`, `max_fee_rate: "0x1e"`, `tlc_expiry_limit: "0xa4cb800"`, no `timeout` |
| 5 | tutor | `get_invoice` | Poll until `Received` |
| 6 | student | `get_payment` | Expect `Inflight` while held |
| 7 | tutor | `settle_invoice` | `payment_hash`, `payment_preimage` (decrypted only here) |
| 8 | tutor and student | `get_invoice`, `get_payment` | Until `Paid` and `Success`, read `fee` |

Release replaces steps 7 and 8 with `cancel_invoice` on the tutor node and polling until `Cancelled` and `Failed`.
