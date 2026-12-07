# Contract: Ops API

Base `https://api.dakika.codewitheugene.top/ops`. Every route requires a session cookie for an account with role `operator` (004), otherwise `authentication` (401) or `permission` (403) with the shared envelope. CORS credentialed from `https://dakika.codewitheugene.top` only. Writes from another origin get 001's shared 403 `origin_not_allowed` from its Origin hook. 012 defines no origin code of its own. Rate limit 300 per minute per operator. `Cache-Control: no-store`. Lists use 001 pagination. Money fields are decimal strings with `currency`. Times are UTC instants.

## Reads

| Method and path | Returns | Source |
|---|---|---|
| `GET /ops/overview` | `{ alerts: Alert[], hub: HubStatus, nodes: NodeCounts, treasury: { amount, currency, low_threshold, checked_at, stale }, overdue_holds: OverdueHold[], reconciliation: { open_issues, last_run_at, last_run_result }, recent_ticks: TickRow[50], recent_errors: ErrorRow[20] }` | Latest health checks, owner services, alerts |
| `GET /ops/nodes` | `{ hub: HubDetail, accounts: PaymentAccountRow[] }`, where each row has `user_id`, `role`, `demo`, `provisioning_status`, `version`, `usable`, `reason`, `checked_at`, `channels: ChannelRow[]`, and for tutors `liquidity: { remaining, currency, minutes_covered, low }` | 006, 001 version check, 013 |
| `GET /ops/sessions?view=live\|recent&limit&starting_after` | `list` of `SessionRow` (`id`, `tutor { id, display_name }`, `student { id, display_name }`, `state`, `reason`, `minutes_paid`, `deposit_minutes`, `total_spent`, `total_paid`, `total_fees`, `currency`, `last_paid_at`, `presence { tutor, student }`, `demo`, `started_at`, `ended_at`) | 007, 013 |
| `GET /ops/sessions/{ses_id}` | `SessionRow` plus `ticks: TickRow[]`, `deposit: DepositRow \| null` | 007, 008 |
| `GET /ops/ticks?limit` | Last paid and failed minutes, newest first, default 50 | 007 |
| `GET /ops/errors?limit` | Recent error rows (time, feature, code, message, request id), default 20 | 007 tick errors, failed jobs and deliveries (001), audit failures |
| `GET /ops/reconciliation` | `{ last_run, issues: list of ReconciliationIssueRow }` | 009 |
| `GET /ops/deposits/overdue` | `list` of `OverdueHold` (`booking_id`, `tutor`, `student`, `amount`, `currency`, `start_at`, `resolution_at`, `overdue_minutes`) | 008 |
| `GET /ops/users?email=&id=` | Matching users (exact email case insensitive, or exact id) | 004 |
| `GET /ops/users/{usr_id}` | `{ user: { id, email, role, status, demo, created_at }, payment_account, recent_sessions, actions: OperatorAction[], developer: { keys, endpoints } \| null }`. `developer` lists keys without secrets and endpoints with `failed_24h` | 004, 006, 007, 011, 013 |
| `GET /ops/metrics?window=24h\|7d\|30d\|all&population=pilot\|demo\|all` | Operational `MetricSnapshot` per `contracts/metrics.md` | metrics.ts |
| `GET /ops/alerts?state=open\|acknowledged\|resolved` | `list` of `Alert` | alerts |
| `GET /ops/audit?subject_id=&actor_id=&action_prefix=&from=&to=&limit&starting_after` | `list` of `AuditLogEntry` | audit |
| `GET /ops/events/failed` | Failed deliveries (`event_id`, `type`, `subscriber`, `failed_at`, `last_error`) | 001 |
| `GET /ops/jobs` | 001 `jobStatus()` | 001 |

Email addresses appear only in `/ops/users` responses, never in other Ops API responses or logs.

## Routes mounted by other features

Registered on 012's ops router, so they share the operator guard, rate limit, `Cache-Control: no-store` and audit service. Their contracts belong to the owners.

| Prefix | Owner | Contract |
|---|---|---|
| `/ops/reports/*`, `/ops/privacy-requests/*` | 014 | `docs/specs/014-trust-safety-and-legal/contracts/abuse-report-api.md` |
| `/ops/research/*` | 015 | `docs/specs/015-analytics-research-and-growth/contracts/ops-api.md` |
| `/ops/metrics/product` | 015 | Same file, `ProductMetrics` shape in its `metrics-definitions.md` |

## Public route

`GET /app/public/stats` is public, has no cookie and no operator guard. Its contract is in `contracts/metrics.md`.

## Actions

All actions are `POST`, require header `Idempotency-Key` (8 to 64 characters) and body `{ "reason": string }` (10 to 500 characters after trimming) unless noted. Response is the `OperatorAction` record. A repeated key returns the stored record with status 200. A different body with a reused key returns `conflict` with code `idempotency_key_reused`.

| Method and path | Effect | Guards and error codes |
|---|---|---|
| `POST /ops/sessions/{ses_id}/pause` | 007 `sessions.pauseByOperator(ses_id, { actionId, reason })` | `session_not_active` (conflict) if ended, `session_already_paused` returns succeeded with `result.noop = true` |
| `POST /ops/sessions/{ses_id}/end` | 007 `endSession(ses_id, { operator: usr_id, note: reason })`, end reason `ended_by_operator` (007/FR-022) | Already ended returns succeeded with `result.noop = true` |
| `POST /ops/users/{usr_id}/resend-code` | 004 `users.resendSignInCode(usr_id)` | `demo_account_fixed_code` (permission) for demo accounts, `rate_limited` passes through from 004 |
| `POST /ops/users/{usr_id}/disable` | 004 `users.disable(usr_id, { reason })`, which pauses active sessions through 007 | `cannot_disable_self` (permission), `demo_account_protected` (permission), already disabled is a noop |
| `POST /ops/users/{usr_id}/enable` | 004 `users.enable(usr_id)` | Already enabled is a noop |
| `POST /ops/demo/tutors/{usr_id}/refill` | 013 `demo.refillTutor(usr_id, { by })` | `not_demo_account` (permission), `demo_pair_busy` (conflict) |
| `POST /ops/demo/reset` | 013 `demo.runReset({ by, trigger: 'operator' })` | `reset_in_progress` (conflict) |
| `POST /ops/bookings/{bkg_id}/resolve-deposit` | 008 `operatorRetryDecision({ bookingId, operatorId })`, which applies 008's normal rules. 012 never calls `operatorForceRelease`, because the operator must not choose the outcome (FR-040) | `deposit_not_overdue` (conflict) if not held past resolution time |
| `POST /ops/reconciliation/issues/{issue_id}/review` | 009 `reconciliation.markReviewed(issue_id, { note: reason, by })` | Already reviewed is a noop |
| `POST /ops/alerts/{alt_id}/acknowledge` | Sets `acknowledged_at`, `acknowledged_by` | Resolved alerts return `alert_resolved` (conflict) |
| `POST /ops/events/{evt_id}/retry` | 001 `retryFailedDelivery(evt_id, subscriber)`, body adds `subscriber` | `delivery_not_failed` (conflict) |
| `POST /ops/developers/keys/{key_id}/revoke` | 011 `developers.revokeKey(key_id, actor)` | Already revoked is a noop |
| `POST /ops/developers/webhooks/{whe_id}/disable` | 011 `developers.disableEndpoint(whe_id, actor)` | Already disabled is a noop |

Each action, in order. Validate operator role and input. Insert or fetch `operator_actions` by idempotency key. Call the owner. Record `audit.record` with action `operator.<kind>`, subject, outcome and `{ reason, action_id }`. Update the action status. The owner call and the audit entry share the transaction when the owner accepts `tx`.

## Error codes registered by 012

| code | type | Message |
|---|---|---|
| `operator_required` | permission | This page is for the Dakika team. |
| `idempotency_key_missing` | invalid_request | Please try that again. |
| `idempotency_key_reused` | conflict | This request was already sent with different details. |
| `reason_too_short` | invalid_request | Please give a reason of at least 10 characters. |
| `session_not_active` | conflict | That session has already ended. |
| `cannot_disable_self` | permission | You cannot disable your own account. |
| `demo_account_protected` | permission | Demo accounts cannot be disabled. They reset every night. |
| `demo_account_fixed_code` | permission | Demo accounts use the fixed code shown on the demo page. |
| `not_demo_account` | permission | Only demo tutors can be refilled. |
| `deposit_not_overdue` | conflict | That deposit is not overdue. |
| `alert_resolved` | conflict | That alert has already been resolved. |
| `delivery_not_failed` | conflict | That delivery has not failed. |
| `reset_in_progress` | conflict | A demo reset is already running. |
