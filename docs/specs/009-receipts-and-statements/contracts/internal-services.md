# Internal service contracts for Receipts and statements

Exported only from `server/src/receipts/index.ts`, as `receipts` (the `ReceiptsService` object) and `reconciliation` (the functions 012's `owner-read-services.md` names under `reconciliation.*`). 012 builds its reconciliation view and ops endpoints on these. 011 builds public receipt endpoints on `getReceipt` with its own scopes.

## Exposed by 009

```ts
export interface ReceiptsService {
  // Receipt for a participant. Throws NotFound for anyone else.
  getReceipt(viewerId: string, id: string): Promise<Receipt>

  // Same for operators (012). Writes an audit entry with the operator id.
  getReceiptForOperator(operatorId: string, id: string): Promise<Receipt>

  // History, earnings
  listHistory(viewerId: string, filters: HistoryFilters): Promise<Page<HistoryEntry>>
  earnings(tutorId: string, weeks: number): Promise<Earnings>
  // 005 tutor home ("Earned today"). Sum of received over final receipts and deposit only entries in [from, to).
  earnedBetween(tutorUserId: string, from: Date, to: Date): Promise<{ received: bigint; minutes: number; sessions: number }>
  // 005 students list (005 US8). Totals per student for one tutor over final receipts, most recent first.
  totalsByStudent(tutorUserId: string, page: PageArgs): Promise<Page<{ studentId: string; sessions: number; minutes: number; received: bigint; lastSessionAt: string }>>

  // Verification (user, R8) and operator re-check
  verifyLine(viewerId: string, receiptId: string, paymentHash: string): Promise<Verification>

  // 012 reconciliation view. Names match 012's owner-read-services.md.
  // reconciliation.lastRun(). checked is lines_checked, mismatches is issues_opened.
  lastRun(): Promise<{ started_at: string; finished_at: string | null; checked: number; mismatches: number; status: 'running' | 'completed' | 'failed' } | null>
  listRuns(limit: number): Promise<ReconciliationRun[]>
  // reconciliation.openIssues(). Open and acknowledged issues, critical first. Read by 012's reconciliation_issue alert rule.
  openIssues(page: PageArgs): Promise<Page<ReconciliationIssue>>
  listIssues(filter: { status?: IssueStatus[]; severity?: IssueSeverity; receiptId?: string }, page: PageArgs): Promise<Page<ReconciliationIssue>>
  triggerRun(input: { operatorId: string; sessionId?: string }): Promise<{ runId: string }>
  // reconciliation.markReviewed(). Moves open to acknowledged. Idempotent, audited.
  markReviewed(issueId: string, input: { note: string; by: string }): Promise<void>
  resolveIssue(input: { issueId: string; operatorId: string; note: string }): Promise<void>

  // 015 and 012 metrics
  metrics(range: { from: Date; to: Date }): Promise<{ paidMinutes: number; depositMinutes: number; received: bigint; fees: bigint; receiptsFinal: number; linesMatchedRatio: number }>
}
```

## Consumed by 009

| Owner | Call | Use |
|---|---|---|
| 007 | `getTicks(sessionId)` (007's `TickRecord`) returning every tick with `seq`, `kind` (`minute`, `early_end_bundle`), `minutes`, `amount`, `fee`, `payment_hash`, `superseded_payment_hashes`, `status`, `attempts`, `paid_at` | Lines and the hashes to reconcile |
| 007 | `getSession(sessionId, { operator: true })` returning participants, state, `rate_per_minute`, `tick_seconds`, totals, `end_reason`, `booking_id`, demo flag, node refs | Header, totals comparison |
| 007 | `listSessionsForUser(userId, page)` filtered to running sessions | History first page |
| 008 | `bookings.getDepositLine({ sessionId } or { bookingId })` | Deposit line |
| 004 | `users.displayNames(ids)` returning "Deleted user" for deleted accounts | Names |
| 005 | `getTutorByUserId(userId).timeZone` | Earnings and statements |
| 006 | `verifyInvoice(payeeUserId, hash)` returning status and amount, `verifyPayment(payerUserId, hash)` returning status, amount and fee | Reconciliation (R5) |
| 012 | `record(tx, entry)` from `server/src/ops/audit.ts`, heartbeat helper in `server/src/ops/heartbeat.ts`. 012's `reconciliation_issue` alert rule reads `openIssues` | Operator actions audited, alerts pulled by 012, `reconciliation_run` heartbeat pinged after each completed run |
| 001 | `publish(tx, event)` and `subscribe` from `server/src/events/bus.ts`, `registerJob`, `enqueue`, `newId(prefix)`, `config` | Events, jobs, ids, constants |

## Events consumed

| Event | Owner | Action |
|---|---|---|
| `session.ended` | 007 | Queue `receipt-finalise` for the session |
| `deposit.settled`, `deposit.released` | 008 | Queue `receipt-finalise` for the booking when it has no session, or for its session when it has one. Payload nested under `deposit`, `reason` from DR-022, `fee` present (`"0"` when released) |
| `session.minute_paid` | 007 | None (the receipt reads live). Listed so nobody adds a copy |

## Jobs (pg-boss)

| Job | Schedule | Singleton key | Purpose |
|---|---|---|---|
| `receipt-finalise` | On events, retry every 10 seconds up to 30 times | source id | R4 |
| `reconciliation-run` | Every `RECONCILE_INTERVAL_MINUTES` | `reconciliation` | R5, R6 |
| `receipts-retention` | Weekly | `retention` | R13. The only job that deletes receipts (FR-044) |
| `statements-finalise` (later) | Daily | `statements` | R12 |

## Heartbeat

After each completed `reconciliation-run`, `server/src/receipts/reconcile.ts` calls 012's heartbeat helper with the key `reconciliation_run`. 012 registers that key in `BETTERSTACK_HEARTBEAT_URLS` with a grace of three `RECONCILE_INTERVAL_MINUTES` intervals.

## Demo resets

013 calls nothing in 009 during resets and refills. Demo receipts stay readable by the demo participants, and a judge can open and verify every reference listed on `/demo-status` (DR-048).
