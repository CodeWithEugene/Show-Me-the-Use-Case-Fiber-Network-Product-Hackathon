# Contract: Internal service interfaces

Data ownership in `docs/specs/README.md` says other features use 007's data only through 007's service, and 007 uses theirs only through their services. This file lists both directions. TypeScript signatures are the contract. Implementations live in `server/src/sessions/service.ts` (exposed) and the owners' modules (consumed). Names on the consumed side are copied from the owners' contracts (005, 006, 008, 011, 012, 013) so both sides agree.

## Exposed by 007 (`server/src/sessions/service.ts`)

```ts
type SessionId = `ses_${string}`
type RoomId = `room_${string}`
type UserId = `usr_${string}`
type BookingId = `bkg_${string}`
type SessionLinkId = `sln_${string}`

// 005 calls this when a tutor profile is published. Idempotent
ensureRoom(tutorId: UserId): Promise<{ roomId: RoomId }>

// 008, 009, 011, 012, 013 read sessions
getSession(id: SessionId, viewer: { userId: UserId } | { operator: true }): Promise<SessionView>
// 005 tutor home (limit 5, ended sessions) and 009 history. Each summary has id, other party, ended_at,
// minutes_paid, deposit_minutes, total_paid (tutor received), total_spent (student only), end_reason
listSessionsForUser(userId: UserId, page: { limit: number; startingAfter?: SessionId; state?: 'ended' | 'live' }): Promise<SessionSummary[]>
getTicks(id: SessionId): Promise<TickRecord[]> // all ticks incl. superseded hashes and payment_started_at, for 009 receipts and reconciliation

// 008's no-show job and booking screens
getAttendance(bookingId: BookingId): Promise<{
  sessionId: SessionId | null
  tutorFirstSeenAt: Date | null
  studentFirstSeenAt: Date | null
  tutorPresentNow: boolean
  studentPresentNow: boolean
  ownsDeposit: boolean // true once the session is running or has run, so the job must skip (FR-066)
}>

// 011 public API and embed wrap the same operations
createSession(input: { studentId: UserId; sessionLinkId?: SessionLinkId } & ({ roomSlug: string } | { bookingId: BookingId }), idempotencyKey?: string): Promise<SessionView>
startSession(id: SessionId, studentId: UserId, capAmount: bigint, idempotencyKey?: string): Promise<SessionView>
raiseCap(id: SessionId, studentId: UserId, capAmount: bigint, idempotencyKey?: string): Promise<SessionView>
resumeSession(id: SessionId, userId: UserId): Promise<SessionView>
endSession(id: SessionId, actor: { userId: UserId; reason?: 'safety_report' } | { operator: UserId; note: string }): Promise<SessionView>

// 012 operator console, names from 012 contracts/owner-read-services.md (called as sessions.*)
listForOps(q: { view: 'live' | 'recent'; page: { limit: number; startingAfter?: SessionId } }): Promise<SessionRow[]>
getForOps(id: SessionId): Promise<SessionRow & { ticks: TickRow[] }>
countActive(): Promise<number>
recentTicks(limit: number): Promise<TickRow[]>          // paid and failed, with payment_started_at, paid_at, amount, fee, payment_hash, status, error
recentErrors(limit: number): Promise<ErrorRow[]>        // codes guard_rejected, tick_stuck, late_boundary, early_end_payment_failed, deposit_settle_failed, plus tick error codes
tickStats(q: { window: { from: Date; to: Date }; population: 'pilot' | 'demo' | 'all' }): Promise<{ paid: number; failed: number; latencies_ms: number[]; fees: bigint; paid_minutes: number; deposit_minutes: number; last_paid_at: Date | null }>
activationPairs(q: { population: 'pilot' | 'demo' | 'all' }): Promise<Array<{ tutorId: UserId; studentId: UserId; paidSessions: number; firstStartAt: Date; lastStartAt: Date }>>
pauseByOperator(id: SessionId, input: { actionId: string; reason: string; operatorId: UserId }, tx?: Tx): Promise<{ noop: boolean }> // pause reason operator, before the next minute. Idempotent

// 013 demo mode (called as sessions.*)
activeForTutor(tutorId: UserId): Promise<SessionId | null>
hasActiveSession(userId: UserId): Promise<boolean>
recentPaidTicks(q: { tutorIds: UserId[]; limit: number }): Promise<TickRow[]>
findTickByPaymentHash(paymentHash: string): Promise<TickRow | null>

// 014 and 015
getRiskFlags(id: SessionId): Promise<string[]>
sessionSummaries(from: Date, to: Date): Promise<Array<{ sessionId: SessionId; tutorId: UserId; studentId: UserId; endedAt: Date; minutesPaid: number; depositMinutes: number; booked: boolean; demo: boolean; riskFlags: string[] }>>
```

All amounts are `bigint`. `SessionView` matches `contracts/rest-api.md`. `SessionRow`, `TickRow` and `ErrorRow` follow 012's `contracts/ops-api.md`. Errors are thrown as 001's typed `AppError` with the codes in `rest-api.md`.

## Consumed by 007

### 004 Identity and accounts

```ts
requireUser(request): Promise<{ userId: UserId; role: 'tutor' | 'student' | 'operator' }>
authenticateUpgrade(request): Promise<{ userId: UserId; embedSessionLinkId?: SessionLinkId } | null> // 004 session cookie, or the partitioned embed cookie bound to a link
```

### 005 Tutor workspace (`contracts/internal-service.md` in 005)

```ts
getTutorBySlug(slug: string): Promise<TutorForSession & { canonicalSlug: string }> // tutorUserId, ratePerMinute, acceptingSessions, isDemo. Resolves previous slugs
getPublicCard(slug: string): Promise<PublicTutorCard>                               // room page card (name, subjects, rate, readiness)
```

### 006 Money layer and Fiber gateway (`contracts/gateway.md` and `contracts/money-service.md` in 006)

```ts
// FiberGateway
createInvoice(payee: AccountId, args: { amount: bigint; description: string; expirySeconds: number }): Promise<Invoice>
dryRun(payer: AccountId, invoiceAddress: string, kind?: 'tick'): Promise<{ fee: bigint }>
payInvoice(payer: AccountId, invoiceAddress: string, kind: 'tick', guard: PaymentGuard): Promise<PaymentResult> // status, fee, failedError, reused
paymentStatus(payer: AccountId, paymentHash: Hex32): Promise<{ status: 'Created' | 'Inflight' | 'Success' | 'Failed'; fee: bigint; failedError?: GatewayErrorCode }>
invoiceStatus(payee: AccountId, paymentHash: Hex32): Promise<'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired'>
cancelInvoice(payee: AccountId, paymentHash: Hex32): Promise<{ status: InvoiceStatus }> // withdraws preflight and superseded tick invoices

// MoneyService
getAccountForUser(userId: UserId): Promise<{ account: AccountId; pubkey: string; role: 'tutor' | 'student'; ready: boolean }> // freeze payee
getReadiness(userId: UserId): Promise<{ state: Readiness; since: Date; accepting: boolean }>
getPayerStatus(userId: UserId): Promise<{ canPay: boolean; available: bigint; account: AccountId; reason?: 'not_ready' | 'empty' | 'unreachable' }>
canReceive(tutorUserId: UserId, amount: bigint): Promise<{ canReceive: boolean; inboundRemaining: bigint; reason?: 'not_ready' | 'low_inbound' | 'unreachable' }>
```

How 007's earlier requests were resolved by 006.

| Request | Resolution in 006 |
|---|---|
| Payment account, spendable balance, can receive | `getAccountForUser`, `getPayerStatus`, `canReceive` |
| Classified error codes | `GatewayErrorCode` on `PaymentResult.failedError` and `paymentStatus` |
| Tick options `STUDENT_MAX_FEE_RATE` and `TICK_PAYMENT_TIMEOUT_SECONDS` | `payInvoice` kind `tick` (006 gateway RPC mapping) |
| `expectedCurrency` and `sessionState` on the guard | Currency is always checked against `FIBER_CURRENCY`. Session state and presence go in `guard.precondition`, run under the payer's send lock |
| Per node single flight with 429 backoff | 006/FR-046, per payer and per node queues |
| Cancel any `Open` invoice | `cancelInvoice` (006/FR-041) |
| `topup.completed` and a readiness change event | `topup.completed` and the internal `money.readiness_changed` (006/FR-059) |

### 008 Bookings and deposits (`contracts/internal-services.md` in 008)

```ts
findAttachableBooking(tutorId: UserId, studentId: UserId): Promise<{ bookingId: BookingId; durationMinutes: number; startAt: Date; ratePerMinute: bigint; depositAmount: bigint; depositMinutes: number; expectedDepositFee: bigint } | null>
attachSession(tx: Tx, bookingId: BookingId, sessionId: SessionId): Promise<void> // locks the booking FOR UPDATE, throws BookingNotOpenError
getDeposit(bookingId: BookingId): Promise<{ state: 'pending' | 'held' | 'settling' | 'settled' | 'releasing' | 'released' | 'failed'; amount: bigint; fee: bigint; feeIsFinal: boolean; paymentHash: string }>
settleDepositForSession(bookingId: BookingId, sessionId: SessionId): Promise<{ state: 'settled'; paidAt: Date; fee: bigint; paymentHash: string }> // idempotent, throws DepositNotSettledError
releaseDepositForSession(bookingId: BookingId, sessionId: SessionId, reason: 'ended_early' | 'not_started'): Promise<{ state: 'releasing' | 'released' }> // idempotent, reasons from DR-022
getDepositLine(ref: { sessionId: SessionId } | { bookingId: BookingId }): Promise<DepositLine | null> // waiting room hint
```

`fee` is the routing fee recorded when the student paid the hold invoice, the dry run estimate until `feeIsFinal`, counted in total spend once settled (FR-029, DR-012). `ratePerMinute` is the booking's frozen rate, used as the session rate (DR-011). The deposit's terminal states are `settled` and `released` (DR-021). The release reasons are DR-022's `ended_early` and `not_started`. `findAttachableBooking` is a read, and `attachSession(tx, ...)` runs in 007's create transaction, so lock and attach are atomic (DR-023).

### 011 Developer platform (`contracts/services.md` in 011)

```ts
redeemSessionLink(tx: Tx, input: { sessionLinkId: string; studentId: string; tutorId: string; sessionId: string }): Promise<{ ok: true; suggestedCapMinutes: number | null; clientReferenceId: string | null; metadata: Record<string, string> } | { ok: false; code: string }>
getSessionLinkForRoom(sessionLinkId: string): Promise<{ state: string; tutorId: string; roomId: string; expiresAt: string; suggestedCapMinutes: number | null } | null>
isEmbedAllowed(sessionLinkId: string, origin: string): Promise<boolean> // WebSocket handshake for embedded sessions
```

### 012 Operator console

```ts
record(tx: Tx, entry: AuditEntryInput): Promise<Id<'aud'>> // server/src/ops/audit.ts. Actions session.preflight_failed, session.cap_raised, tick.invoiced, tick.paying, tick.failed
```

012 raises alerts from its own rules by reading `recentErrors` and `tickStats`. 007 does not push alerts.

### 013 Demo mode (`contracts/demo-policy-service.md` in 013)

```ts
demoPolicy(tutorId: UserId, studentId: UserId): Promise<
  | { allowed: false; code: 'demo_student_real_tutor' }
  | { allowed: true; demo: boolean; tickSeconds: number; noShowGraceMinutes: number; earliestBookingLeadMinutes: number; label: 'demo_speed' | null }>
```

### 001 Platform foundations

`newId(prefix)`, `AppError`, the outbox `publish(tx, event)` and `subscribe` from `server/src/events/bus.ts`, `feeFromPpm` from `server/src/shared/money.ts`, config loading, pino logger with redaction, the advisory lock helper if 001 provides one.
