---

description: "Task list for Operator console and observability"
---

# Tasks: Operator console and observability

**Input**: Design documents from `/specs/012-operator-console/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md. Depends on 001 (shared module, event bus, jobs, version check, ops route group) being in place.

**Tests**: Included for health status rules, alert rules and hysteresis, audit immutability and atomicity, action guards and idempotency, and metric formulas, because they protect deposits (overdue holds), money reporting and operator safety. FR ids in brackets show traceability.

**Organization**: Tasks are grouped by user story. Among the P1 stories, User Story 4 (audit) is placed first because every other feature writes to it from day 3.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US8)

---

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create the module folder and route plugin registration `server/src/ops/routes.ts` mounted under `/ops` and `/health` in `server/src/app.ts`
- [ ] T002 [P] Add the 012 settings (`OPS_ALERT_EMAILS`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `BETTERSTACK_HEARTBEAT_URLS`, `HEALTH_PROBE_SECONDS`, `ALERT_REMIND_MINUTES`, `TREASURY_LOW_CKB`, `NODE_NOT_READY_ALERT_MINUTES`, `HOLD_UNRESOLVED_ALERT_MINUTES`, `PAYMENTS_STALE_ALERT_MINUTES`, `TICK_SUCCESS_TARGET_PERCENT`, `TICK_LATENCY_P50_TARGET_SECONDS`, `TICK_LATENCY_P95_TARGET_SECONDS`) to `server/src/config.ts` and `server/.env.example` per contracts/alerts.md
- [ ] T003 [P] Register the 012 error codes from contracts/ops-api.md in `server/src/shared/errors.ts` and the `ops` namespace in `client/messages/en.json`, and add `ops.*` to the copy check exemption in `client/scripts/check-copy.ts` [FR-009]

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Define `audit_log_entries`, `operator_actions`, `alerts` and `health_checks` with their enums and indexes in `server/src/ops/schema.ts` per data-model.md, register them in `server/src/db/schema.ts`, and generate the migration in `server/src/db/migrations/`
- [ ] T005 Add the append only triggers `audit_log_entries_no_change` and `audit_log_entries_no_truncate` to the same migration in `server/src/db/migrations/` [FR-021]
- [ ] T006 [P] Define the typed owner service interfaces and in memory fakes in `server/src/ops/ports.ts` and `server/test/fakes/ops-ports.ts` per contracts/owner-read-services.md
- [ ] T007 Implement the operator guard (`requireOperator` preHandler using 004's `users.isOperator`, `operator_required` error, rate limit 300 per minute, `Cache-Control: no-store`) in `server/src/ops/routes.ts` [FR-006, FR-008]
- [ ] T008 [P] Implement the `(ops)` role check and "This page is for the Dakika team" state in `client/app/(ops)/layout.tsx`, and shared components `client/components/ops/status-label.tsx`, `client/components/ops/responsive-table.tsx` and `client/components/ops/copy-value.tsx` per contracts/ui-routes.md [FR-006, FR-008]
- [ ] T009 [P] Implement TanStack Query hooks with `refetchIntervalInBackground: false` in `client/lib/ops-api.ts` [FR-015]

**Checkpoint**: Ops module, tables and guarded routes exist.

---

## Phase 3: User Story 4 - Every feature writes to one append only audit log (Priority: P1) 🎯 MVP (day 3)

**Goal**: `record(tx, entry)`, the `audit` subscriber and the audit read API.

**Independent Test**: quickstart.md Scenario 5.

### Tests for User Story 4

- [ ] T010 [P] [US4] Database tests for atomicity (rolled back entry absent), immutability (update, delete, truncate refused), idempotent event auditing and paging in `server/test/db/ops/audit.test.ts` [FR-020, FR-021, FR-022, FR-025]
- [ ] T011 [P] [US4] Unit tests for action pattern validation, redaction of secret keys at any depth, string truncation and the 8 KiB limit in `server/test/unit/ops/audit-redaction.test.ts` [FR-024]

### Implementation for User Story 4

- [ ] T012 [US4] Implement `record(tx, entry)` validating data-model.md AuditLogEntry.action, AuditLogEntry.subject_type and AuditLogEntry.details limits and applying 001's redaction list in `server/src/ops/audit.ts` [FR-020, FR-024]
- [ ] T013 [US4] Implement the `audit` subscriber on 001's bus setting AuditLogEntry.event_id in `server/src/ops/audit.ts` [FR-022]
- [ ] T014 [US4] Implement `listAudit` and `GET /ops/audit` with filters and cursor paging in `server/src/ops/audit.ts` and `server/src/ops/routes.ts` [FR-025]
- [ ] T015 [US4] Publish the audit action naming table and the minimum events to audit (contracts/audit-service.md) as a short section in `server/README.md` so 004, 006, 007, 008 and 013 call `record` consistently [FR-023, FR-026]
- [ ] T016 [P] [US4] Build the audit search page `client/app/(ops)/ops/audit/page.tsx` [FR-025]

**Checkpoint**: Other features can audit their changes.

---

## Phase 4: User Story 1 - Anyone can see that Dakika is healthy (Priority: P1)

**Goal**: Probe job and public `/health`.

**Independent Test**: quickstart.md Scenarios 1 and 2.

### Tests for User Story 1

- [ ] T017 [P] [US1] Unit tests for the status rules (down, degraded triggers, stale, success rate threshold with fewer than 20 attempts, null figures before first payment) and for the absence of personal data in the document in `server/test/unit/ops/health-status.test.ts` [FR-001, FR-002, FR-004]

### Implementation for User Story 1

- [ ] T018 [US1] Implement `ops.health_probe` as a leader timer every `HEALTH_PROBE_SECONDS` with at most 5 concurrent node checks and 3 second timeouts, writing HealthCheck rows (data-model.md HealthCheck.component, HealthCheck.status, HealthCheck.details) in `server/src/ops/probe.ts` [FR-005]
- [ ] T019 [P] [US1] Implement Better Stack heartbeat pings in `server/src/ops/heartbeat.ts` and call it from the probe at most every 5 minutes [FR-005, FR-031]
- [ ] T020 [US1] Implement `GET /health` and `HEAD /health` (latest checks, 10 second memo, 60 per minute limit, 503 when down, database failure fallback body) in `server/src/ops/health.ts` per contracts/health.md [FR-001, FR-002, FR-003]
- [ ] T021 [P] [US1] Implement `ops.prune_health_checks` (14 days) in `server/src/ops/prune.ts`
- [ ] T022 [US1] Replace 001's placeholder `platform.health` smoke step expectations with the real shape in `server/scripts/smoke/platform.ts` [FR-001]

**Checkpoint**: Health is live for judges, the deploy script and monitors.

---

## Phase 5: User Story 2 - The operator sees the whole system at a glance (Priority: P1)

**Goal**: Overview, nodes and reconciliation pages with their API.

**Independent Test**: quickstart.md Scenario 3.

### Implementation for User Story 2

- [ ] T023 [US2] Implement `GET /ops/overview`, `GET /ops/ticks`, `GET /ops/errors` in `server/src/ops/routes.ts` composing health checks, alerts and owner services, with per panel error isolation [FR-010, FR-016]
- [ ] T024 [US2] Implement `GET /ops/nodes` with liquidity minutes covered and the low flag (`DEMO_TUTOR_REFILL_BELOW_MINUTES` for demo tutors, `TUTOR_INBOUND_LOW_MINUTES` otherwise), plus `GET /ops/jobs` and `GET /ops/events/failed`, in `server/src/ops/routes.ts` [FR-011, FR-012]
- [ ] T025 [US2] Implement `GET /ops/reconciliation` and `GET /ops/deposits/overdue` in `server/src/ops/routes.ts` [FR-013, FR-014]
- [ ] T026 [P] [US2] Build the overview page `client/app/(ops)/ops/page.tsx` (alerts first, hub, nodes, treasury, overdue holds, reconciliation summary, last 50 paid minutes, last 20 errors, 10 second refresh, alert change announcements) [FR-010, FR-015, FR-016]
- [ ] T027 [P] [US2] Build `client/app/(ops)/ops/nodes/page.tsx` [FR-011, FR-012]
- [ ] T028 [P] [US2] Build `client/app/(ops)/ops/reconciliation/page.tsx` [FR-013, FR-014]
- [ ] T069 [US2] Provide the mount point on the ops router for 014's `/ops/reports/*` and 015's `/ops/research/*` and `/ops/metrics/product` in `server/src/ops/routes.ts`, and add Reports, Research and Product metrics to the navigation in `client/app/(ops)/layout.tsx` [FR-045, FR-046, FR-049]

---

## Phase 6: User Story 3 - The operator watches live sessions and can pause or end one (Priority: P1)

**Goal**: Sessions list and detail, pause and end actions.

**Independent Test**: quickstart.md Scenario 4.

### Tests for User Story 3

- [ ] T029 [P] [US3] Database tests for operator actions (idempotency by OperatorAction.operator_id and OperatorAction.idempotency_key, reused key with a different body is `idempotency_key_reused`, reason length bounds, audit written in the same transaction, already paused is a noop) in `server/test/db/ops/actions.test.ts` [FR-019, FR-042]

### Implementation for User Story 3

- [ ] T030 [US3] Implement the action runner (validate, insert or fetch OperatorAction per data-model.md OperatorAction.reason and OperatorAction.status, call owner, audit, complete) in `server/src/ops/actions.ts` [FR-042]
- [ ] T031 [US3] Implement `GET /ops/sessions`, `GET /ops/sessions/{ses_id}` and `POST /ops/sessions/{ses_id}/pause` in `server/src/ops/routes.ts` [FR-017, FR-018, FR-019]
- [ ] T032 [P] [US3] Build `client/components/ops/confirm-action-dialog.tsx` (native modal dialog, reason textarea with counter, idempotency key created on open, in flight state, errors with request id) per research.md R9 [FR-042]
- [ ] T033 [P] [US3] Build `client/app/(ops)/ops/sessions/page.tsx` (live and recent, 5 second refresh) and `client/app/(ops)/ops/sessions/[ses_id]/page.tsx` [FR-017, FR-018]
- [ ] T034 [US3] Confirm with 007 that `sessions.pauseByOperator` stops the next tick and shows "Paused by Dakika support", and record the cross feature check in this feature's pull request [FR-019]
- [ ] T063 [US3] Implement `POST /ops/sessions/{ses_id}/end` through 007's `endSession` with an operator actor (end reason `ended_by_operator`) in `server/src/ops/actions.ts` and `server/src/ops/routes.ts`, and the End button on `client/app/(ops)/ops/sessions/page.tsx` and `client/app/(ops)/ops/sessions/[ses_id]/page.tsx` [FR-047]
- [ ] T064 [P] [US3] Database tests for the end action (one OperatorAction per idempotency key, already ended is a noop, audit `operator.session_end` in the same transaction) in `server/test/db/ops/actions.test.ts` [FR-047, FR-042]

---

## Phase 7: User Story 5 - The team is alerted when something goes wrong (Priority: P1)

**Goal**: Alert rules, evaluation, notifications, external monitoring.

**Independent Test**: quickstart.md Scenarios 6 and 7.

### Tests for User Story 5

- [ ] T035 [P] [US5] Unit tests for every rule in contracts/alerts.md with fixtures for firing and not firing in `server/test/unit/ops/alert-rules.test.ts` [FR-027]
- [ ] T036 [P] [US5] Database tests for deduplication (Alert.rule plus Alert.subject_key unique while open), resolve after two clean evaluations (Alert.clear_streak), reopen within 60 minutes, reminders every `ALERT_REMIND_MINUTES` for unacknowledged critical alerts, and combined messages in `server/test/db/ops/alerts.test.ts` [FR-028, FR-029]

### Implementation for User Story 5

- [ ] T037 [US5] Implement the pure rule functions, including `deposit_needs_review` from 008's `unresolved()` (DR-024), in `server/src/ops/alerts/rules.ts` [FR-027]
- [ ] T038 [US5] Implement `ops.evaluate_alerts` (cron every minute, leader only, upsert, hysteresis, reminders, audit `ops.alert_opened` and `ops.alert_resolved`) in `server/src/ops/alerts/evaluate.ts` [FR-027, FR-028]
- [ ] T039 [P] [US5] Implement the Telegram sender with a 5 second timeout in `server/src/ops/alerts/telegram.ts` [FR-029]
- [ ] T040 [P] [US5] Implement the email sender using 010's `email.sendTransactional` with template `ops_alert` in `server/src/ops/alerts/email.ts`, and request the template from 010 [FR-029]
- [ ] T041 [US5] Implement message combination, post commit sending, Alert.notify_failures recording and retry on the next evaluation in `server/src/ops/alerts/notify.ts` [FR-029, FR-030]
- [ ] T042 [US5] Implement `GET /ops/alerts` and `POST /ops/alerts/{alt_id}/acknowledge` in `server/src/ops/routes.ts` and the acknowledge button on `client/app/(ops)/ops/page.tsx` [FR-041]
- [ ] T043 [US5] Subscribe `ops_alerts` to `reconciliation.issue` and `session.paused` on 001's bus in `server/src/ops/alerts/evaluate.ts` so those alerts fire without waiting for the next minute [FR-027]
- [ ] T044 [US5] Create the Better Stack monitors and the five heartbeats (`health_probe`, `pg_backup`, `demo_reset`, `deposits_sweep`, `reconciliation_run`) in contracts/alerts.md, connect email and Telegram, store heartbeat URLs in the vault and `/srv/dakika/server/.env` (owner F, day 9) [FR-031]
- [ ] T070 [US5] Forward the `deposits_sweep` and `reconciliation_run` heartbeats from the probe using 001's `jobStatus()` in `server/src/ops/heartbeat.ts`, with tests in `server/test/unit/ops/heartbeat.test.ts` [FR-031]

---

## Phase 8: User Story 6 - The operator and judges can see the numbers that matter (Priority: P2)

**Goal**: Metric formulas, API and charts.

**Independent Test**: quickstart.md Scenario 8.

### Tests for User Story 6

- [ ] T045 [P] [US6] Unit tests with a seeded fixture for every operational metric in contracts/metrics.md across each window and population, including empty windows, demo exclusion and the absence of product metrics, in `server/test/unit/ops/metrics.test.ts` [FR-032, FR-033, FR-035]

### Implementation for User Story 6

- [ ] T046 [US6] Implement the operational metric formulas and the 30 second memo in `server/src/ops/metrics.ts` [FR-032, FR-033]
- [ ] T047 [US6] Implement `GET /ops/metrics` in `server/src/ops/routes.ts` [FR-032]
- [ ] T048 [P] [US6] Build `client/components/ops/metric-card.tsx` and `client/components/ops/metrics-chart.tsx` (Recharts plus "Show as table") and the operational metrics section with window and population selectors on `client/app/(ops)/ops/page.tsx` [FR-032, FR-035]
- [ ] T065 [US6] Implement `GET /app/public/stats` (60 second memo, `Cache-Control: public, max-age=60`, per address limit, last good figures on owner failure, no ids or amounts) in `server/src/ops/public-stats.ts`, registered in `server/src/ops/routes.ts`, with tests in `server/test/unit/ops/public-stats.test.ts` [FR-044]
- [ ] T066 [US6] Export `operationalMetrics(from, to, population)` from `server/src/ops/metrics.ts` for 015's panel and 013's snapshot [FR-034]
- [ ] T067 [P] [US6] Build `client/app/(ops)/ops/metrics/product/page.tsx` that places 015's `ProductMetricsPanel` inside the ops shell, with a link from the overview [FR-034]

---

## Phase 9: User Story 7 - The operator resolves support requests safely (Priority: P2)

**Goal**: User search and every support action.

**Independent Test**: quickstart.md Scenario 9.

### Tests for User Story 7

- [ ] T049 [P] [US7] Unit tests for action guards (self disable refused, demo account disable refused, demo resend refused, refill refused for non demo and active session, deposit re-run refused when not overdue) in `server/test/unit/ops/action-guards.test.ts` [FR-037, FR-038, FR-039, FR-040]

### Implementation for User Story 7

- [ ] T050 [US7] Implement `GET /ops/users` and `GET /ops/users/{usr_id}` in `server/src/ops/routes.ts` [FR-036]
- [ ] T051 [US7] Implement `resend-code`, `disable` and `enable` actions in `server/src/ops/actions.ts` and routes in `server/src/ops/routes.ts` [FR-037, FR-038, FR-042]
- [ ] T052 [US7] Implement `POST /ops/demo/tutors/{usr_id}/refill` and `POST /ops/demo/reset` delegating to 013 in `server/src/ops/actions.ts` [FR-039, FR-043]
- [ ] T053 [US7] Implement `POST /ops/bookings/{bkg_id}/resolve-deposit` (008 `operatorRetryDecision`, never `operatorForceRelease`), `POST /ops/reconciliation/issues/{issue_id}/review` and `POST /ops/events/{evt_id}/retry` in `server/src/ops/actions.ts` [FR-040, FR-041]
- [ ] T054 [P] [US7] Build `client/app/(ops)/ops/users/page.tsx` and `client/app/(ops)/ops/users/[usr_id]/page.tsx` with the action buttons [FR-036 to FR-039]
- [ ] T055 [P] [US7] Add Refill, Retry delivery, Re-run resolution, Mark reviewed and Run demo reset buttons to `client/app/(ops)/ops/nodes/page.tsx`, `client/app/(ops)/ops/reconciliation/page.tsx` and `client/app/(ops)/ops/page.tsx` [FR-039 to FR-043]
- [ ] T056 [P] [US7] Implement `pnpm ops:grant-operator <email>` in `server/src/ops/cli/grant-operator.ts` calling 004's `users.createOperator` [FR-007]
- [ ] T068 [US7] Implement the developer section of `GET /ops/users/{usr_id}` through 011's `listForOperator`, and `POST /ops/developers/keys/{key_id}/revoke` and `POST /ops/developers/webhooks/{whe_id}/disable` through 011's `revokeKey` and `disableEndpoint` in `server/src/ops/actions.ts` and `server/src/ops/routes.ts`, with the controls on `client/app/(ops)/ops/users/[usr_id]/page.tsx` [FR-048]

---

## Phase 10: User Story 8 - Tamper evident audit and public status page (Priority: P3, Later)

- [ ] T057 [US8] Add `prev_hash` and `hash` columns with a serialised insert path and a `pnpm ops:verify-audit` command in `server/src/ops/audit.ts` (after the hackathon)
- [ ] T058 [US8] Publish the Better Stack status page on `status.dakika.codewitheugene.top` with a Cloudflare CNAME (after the hackathon)

---

## Phase 11: Polish & Cross-Cutting Concerns

- [ ] T059 [P] Playwright test that signs in as an operator, opens every console page at 360 px and checks there is no horizontal overflow and every status has text, in `client/tests/e2e/ops.spec.ts` [SC-008]
- [ ] T060 [P] Accessibility pass (keyboard only through pause and acknowledge, screen reader check of tables and dialog, contrast) on all console pages [SC-008]
- [ ] T061 Run quickstart.md scenarios on the hosted stack before the pilot on 13 December, set `PAYMENTS_STALE_ALERT_MINUTES=60` for the pilot days, and reset it to 0 after
- [ ] T062 [P] Record the open cross feature requests from the consistency review report (route `/ops/metrics/product`, 007 `pauseByOperator`, 008 `resolutionStats`, 013 snapshot source) in the pull request description for the master map owner

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup, Foundational**: Need 001 Phases 2, 3 and 7 (shared module, event bus, jobs).
- **US4 (audit)**: First, on day 3, because 006 and 007 call `record` from day 3 and 4.
- **US1 (health)**: Needs 001's version check and 006's `money.hubStatus`. Can ship early with fakes for later owners.
- **US2, US3**: Need US4 (actions audit) and the owner services as they land (007 by day 4, 008 by day 6, 009 by day 7).
- **US5 (alerts)**: Needs US1 (health checks feed the rules). Must be live before the pilot on day 10.
- **US6 (metrics)**: Needs 007, 008 and 013 read services for operational metrics and public stats, and 015's `ProductMetricsPanel` for `/ops/metrics/product`. Before the submission write up on day 12.
- **US7 (actions)**: Needs 004 and 013 services.
- **US8**: After the hackathon.

### User Story Dependency Graph

```
Foundational ─► US4 ─┬─► US3 ─► US7
                     └─► US2
Foundational ─► US1 ─► US5
US2 + US1 ─► US6
```

### Parallel Opportunities

- Client pages (T016, T026 to T028, T033, T048, T054, T055) can be built in parallel with server routes using the fakes in `server/test/fakes/ops-ports.ts` and recorded responses.
- All test tasks within a story can be written together.
- Telegram and email senders (T039, T040) in parallel.

---

## Parallel Example: User Story 5

```bash
Task: "Unit tests for every alert rule in server/test/unit/ops/alert-rules.test.ts"
Task: "Database tests for alert lifecycle in server/test/db/ops/alerts.test.ts"
Task: "Telegram sender in server/src/ops/alerts/telegram.ts"
Task: "Email sender in server/src/ops/alerts/email.ts"
```

---

## Implementation Strategy

### MVP first, aligned with `docs/7. build-steps/03-day-by-day-plan.md`

1. **Day 3 (Sun 6 Dec).** Setup, Foundational and US4 so the gateway (006) and session engine (007) audit from their first commit.
2. **Day 4 to 8.** US1 health with fakes, then real owners as they land, so the smoke test and deploy script use it.
3. **Day 9 (Sat 12 Dec), the F18 day.** US2, US3 and US5, plus Better Stack setup (T044), so the on call engineer has the console and alerts for the pilot.
4. **Day 10 to 11 (pilot).** Watch the console. Fix what the pilot shows.
5. **Day 11 to 12.** US6 metrics for the submission numbers, US7 support actions.
6. **Day 14.** Polish and the hosted quickstart run.
7. **Later.** US8.

### Cut order if time slips

Cut US7 actions except pause (US3) and demo refill, then the metrics chart (keep the cards), then the audit search page (keep per subject history on detail pages). Never cut health, overdue hold alerts or the audit service.

---

## Notes

- Every FR from FR-001 to FR-049 appears in at least one task.
- Owner services not yet built are faked in tests and shown as "Not available yet" in the console, never faked in production.
- [ ] T071 [P] Add the `session_payment_anomaly` rule (007 error codes) and the `money_signal` rule (006 `money.*` signals) to `server/src/ops/alerts/rules.ts`, with tests in `server/test/ops/alerts.test.ts` for dedupe and severity (contracts/alerts.md)
