# Contract: Owner services required by 012

012 reads and acts only through these service functions, typed in `server/src/ops/ports.ts`. Each owner implements them in its own module. Until an owner lands, 012 uses a fake in tests and the console shows "Not available yet" for that panel. Each item is also listed as a cross feature request in the final report.

Population filters take `population: 'pilot' | 'demo' | 'all'` and resolve demo membership through 013.

## 001 Platform foundations

| Function | Returns |
|---|---|
| `checkNode(node)`, `usabilitySnapshot()`, `onUsabilityChange(cb)` | Node usability (`contracts/fiber-infrastructure.md` in 001) |
| `jobStatus()` | Per job last completed, last failure, queued and failed counts |
| `listEvents(q)`, `retryFailedDelivery(eventId, subscriber)`, `failedDeliveries()` | Event bus reads and retry |

## 004 Identity and accounts

| Function | Returns or does |
|---|---|
| `users.findByEmail(email)`, `users.get(usrId)` | `{ id, email, role, status: 'active' \| 'disabled', created_at, display_name }` |
| `users.resendSignInCode(usrId)` | Sends a new code under the normal limits. Never returns the code |
| `users.disable(usrId, { reason, by })` | Revokes all auth sessions, blocks sign in, calls 007 to pause active sessions. Idempotent |
| `users.enable(usrId, { by })` | Re-enables. Idempotent |
| `users.createOperator(email)` | Creates or upgrades an account to role operator (used by the CLI only) |
| `users.isOperator(usrId)` | Boolean, used by the `/ops` guard |

## 005 Tutor workspace

| Function | Returns |
|---|---|
| `tutors.onboardingDurations({ window, population })` | Array of seconds from account creation to profile completed (room link ready) |

## 006 Money layer

| Function | Returns |
|---|---|
| `money.hubStatus()` | `{ version, pubkey, peers: [{ pubkey, address }], channels: ChannelRow[] }` where `ChannelRow = { channel_id, counterparty: { kind: 'public_peer' \| 'user', user_id? }, state, capacity, local_balance, remote_balance, fee_ppm, currency }` |
| `money.paymentAccounts()` | `[{ user_id, role, node_ref, provisioning_status, created_at, ready_at }]` |
| `money.tutorLiquidity()` | `[{ user_id, remaining, currency, rate_per_minute }]`, remaining is the hub's outbound balance toward that tutor |
| `money.treasuryBalance()` | `{ amount, currency, checked_at }` |
| `money.feeTotals({ window, population })` | Sum of fees, if 007 does not provide it |

## 007 Live sessions

| Function | Returns or does |
|---|---|
| `sessions.listForOps({ view: 'live' \| 'recent', page })` | `SessionRow` list as in `ops-api.md` |
| `sessions.getForOps(sesId)` | `SessionRow` plus ticks |
| `sessions.countActive()` | Integer |
| `sessions.recentTicks(limit)` | Paid and failed ticks with `payment_started_at`, `paid_at`, `amount`, `fee`, `payment_hash`, `status`, `error` |
| `sessions.recentErrors(limit)` | Tick and session errors with code and request id |
| `sessions.tickStats({ window, population })` | `{ paid, failed, latencies_ms: number[], fees, paid_minutes, deposit_minutes, last_paid_at }` |
| `sessions.activationPairs({ population })` | Per tutor and student, count of sessions with paid minutes and first and last start time |
| `sessions.pauseByOperator(sesId, { actionId, reason }, tx?)` | Pauses before the next tick with reason `operator`. Shown to participants as "Paused by Dakika support". Idempotent. Requested of 007, which lists only the operator end today |
| `endSession(sesId, { operator: usrId, note })` | Ends with reason `ended_by_operator` (007/FR-022). Exists in 007's service interface |

Requirement on 007's data model. Each tick records `payment_started_at` (when the invoice was requested) so latency can be measured, and the pause reason set includes `operator`. 007 already offers `listLiveSessions()` and `sessionMetrics(window)`, which can back `listForOps` and `tickStats`.

## 008 Bookings and deposits

| Function | Returns or does |
|---|---|
| `unresolved()` | `UnresolvedDeposit[]` with `bookingId`, `status`, `resolutionAt`, `needsReview` and `problem` (`overdue`, `decision_failing`, `needs_review`, `confirm_overdue`), as in 008's internal services |
| `resolutionStats({ window, population })` | `{ due, resolved_correctly, overdue, needs_review }` (requested of 008) |
| `operatorRetryDecision({ bookingId, operatorId })` | Runs the normal resolution rules for one booking. 012 refuses with `deposit_not_overdue` first when it is not overdue |

## 009 Receipts and statements

| Function | Returns or does |
|---|---|
| `reconciliation.lastRun()` | `{ started_at, finished_at, checked, mismatches, status }` |
| `reconciliation.openIssues(page)` | Issues with session, receipt line, database value, node value, detected time |
| `reconciliation.markReviewed(issueId, { note, by })` | Idempotent |

## 013 Demo mode

| Function | Returns or does |
|---|---|
| `demo.enabled()` | Boolean |
| `demo.demoUserIds()` | Set of demo `usr_` ids |
| `demo.isDemoUser(usrId)` | Boolean |
| `demo.liquidityStatus()` | Per demo tutor `{ user_id, remaining, minutes_covered, below_threshold, last_refill_at, last_refill_result }` |
| `demo.refillTutor(usrId, { by })` | Refill. Refuses non demo and active session |
| `demo.runReset({ by, trigger })` | Starts a reset run, returns the `drs_` id |
| `demo.lastReset()` | Last `DemoReset` summary |

## 011 Developer platform

| Function | Returns or does |
|---|---|
| `developers.listForOperator(usrId)` | Keys without secrets and endpoints with `failed_24h` |
| `developers.revokeKey(keyId, actor)` | Revokes, idempotent, audited by 011 |
| `developers.disableEndpoint(endpointId, actor)` | Disables, idempotent, audited by 011 |

## 014 Trust, safety and legal

| Function | Returns or does |
|---|---|
| `/ops/reports/*` routes and `client/app/(ops)/ops/reports/*` pages | Abuse report queue, mounted on 012's ops router and shell |

## 015 Analytics, research and growth

| Function | Returns |
|---|---|
| `MetricsService.productMetrics({ from, to, cohort })` and `GET /ops/metrics/product` | `ProductMetrics` for the panel on `/ops/metrics/product` (DR-042) |
| `ProductMetricsPanel` component and `client/app/(ops)/ops/research/page.tsx` | Placed by 012 inside the ops shell |

015 consumes 012's `operationalMetrics(from, to, population)` for tick success rate and latency.

## 010 Notifications

| Function | Does |
|---|---|
| `email.sendTransactional({ to, template: 'ops_alert', data, idempotencyKey })` | Sends from `noreply@dakika.codewitheugene.top` |
