---

description: "Task list for 009 receipts and statements"
---

# Tasks: Receipts and statements

**Input**: Design documents from `/specs/009-receipts-and-statements/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (rest-app-api, internal-services, events, ui-receipts, downloads), quickstart.md

**Tests**: Required by constitution principle IV for money logic (receipt totals) and for the reconciliation rules that check money against the nodes. Permission tests protect privacy. Write each test task first and see it fail.

**Organization**: Tasks are grouped by user story so each story can be built and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US8)
- Every task names its file path. Requirement ids (FR-xxx) show traceability.

## Path Conventions

- Server code in `server/src/receipts/`, schema in `server/src/db/`, tests in `server/test/`.
- Client code in `client/app/receipts/[ses_id]/`, `client/app/sessions/`, `client/app/tutor/earnings/`, `client/components/receipts/`, `client/lib/`, strings in `client/messages/en.json` (DR-055), tests in `client/tests/`.

---

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Add `RECONCILE_INTERVAL_MINUTES` and `RECORD_RETENTION_YEARS` with the values in `docs/specs/constants.md` to the zod parsed config in `server/src/config.ts` and to `server/.env.example` (DR-014, DR-036)
- [ ] T002 [P] Create `server/src/receipts/index.ts` exporting the `ReceiptsService` interface from `contracts/internal-services.md` so 012 can build against it
- [ ] T003 [P] Add every `receipt.*`, `history.*`, `verify.*` and `earnings.*` key from `contracts/ui-receipts.md` to `client/messages/en.json` (DR-055)

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Define `receipts`, `reconciliation_checks`, `reconciliation_runs`, `reconciliation_issues` and their enums in `server/src/db/schema/receipts.ts` with every field and constraint in `data-model.md` (for example the `total_paid = received + fees` check and the unique partial index on open issues)
- [ ] T005 Generate the migration in `server/src/db/migrations/` and add the partial and composite indexes from `data-model.md`
- [ ] T006 [P] Write `server/test/receipts/totals.test.ts` first. Property test over random line sets (deposit settled or released, single minutes, combined minutes, fee lines, failed attempts) asserting `received`, `fees`, `total_paid` and `minutes` equal the sums of counted lines only (FR-006 to FR-008, SC-001)
- [ ] T007 [P] Implement `computeTotals(lines)` in `server/src/receipts/totals.ts` per research R2 with `bigint` only (FR-006 to FR-008)
- [ ] T008 [P] Write `server/test/receipts/lines.test.ts` first. Walk in session, booked past minute 10, booked ended at minute 6 (combined line), retried minute (failed attempt listed, not counted), zero minute session, ordering
- [ ] T009 [P] Implement `assembleLines(sessionId)` and `assembleDepositOnly(bookingId)` in `server/src/receipts/lines.ts` from 007's `getTicks` and 008's `getDepositLine`, joining the latest `reconciliation_checks.result` per line (FR-002 to FR-005)
- [ ] T010 [P] Define zod shapes from `contracts/rest-app-api.md` in `server/src/receipts/schemas.ts`, with display names only and no email or node identifiers (FR-042)
- [ ] T011 Write `server/test/receipts/permissions.test.ts` first, then implement `assertParticipant(viewerId, receipt)` in `server/src/receipts/index.ts` returning `NotFound` for non participants on every read, verify and history path (FR-039, SC-008)

**Checkpoint**: Totals and lines are proven. Stories can start.

---

## Phase 3: User Story 1 - See a receipt for every session (Priority: P1) 🎯 MVP

**Goal**: Participants see live and final receipts whose totals equal the sum of their lines.

**Independent Test**: Quickstart scenarios 1 and 2.

### Tests for User Story 1

- [ ] T012 [P] [US1] Write `server/test/receipts/finalise.test.ts` first. Not final while a tick is `paying` or the deposit is `settling` or `releasing`, final once all are terminal, `receipt.ready` exactly once under duplicate jobs, totals frozen equal `computeTotals`, `finalise_timeout` issue after 30 retries
- [ ] T013 [P] [US1] Write `client/tests/receipt.spec.ts` (Playwright, demo accounts). Run a 3 minute demo session, see three lines appear live, see "Final receipt" and matching totals at 360 px

### Implementation for User Story 1

- [ ] T014 [US1] Implement the `receipt-finalise` pg-boss job in `server/src/receipts/finalise.ts`, queued on `session.ended`, with the readiness checks, conditional insert into `receipts` and, for session receipts only, `receipt.ready` through 001's event bus (`publish`) in the same transaction (FR-011, FR-012)
- [ ] T015 [US1] Implement `getReceipt` and `GET /app/sessions/{ses_id}/receipt` in `server/src/receipts/routes.ts`, returning `state` `in_progress`, `finalising` or `final` with cache headers from the contract (FR-001 to FR-005, FR-010)
- [ ] T016 [P] [US1] Add `getReceipt` to `client/lib/api.ts`
- [ ] T017 [P] [US1] Add exact CKB string formatting from shannons and total conversion from exact totals with banker's rounding to `client/lib/money.ts` on top of 006's formatter from 001's shared module (DR-010, coordinate with 006), with a test in `client/tests/money.test.ts` (FR-009)
- [ ] T018 [US1] Build `client/app/receipts/[ses_id]/page.tsx` as a server component with the heading, state banner, summary `<dl>` with role specific totals first, and the small print (FR-002, FR-007, FR-009)
- [ ] T019 [US1] Build `client/app/receipts/[ses_id]/receipt-lines.tsx` with the payment details `<details>` and `<table>`, stacked layout under 600 px container width, "Not charged" group, "Show all {n} minutes", the rounding note, refetch every 5 seconds while not final, and one polite live region (FR-003 to FR-006, FR-010)
- [ ] T020 [P] [US1] Build `client/components/receipts/check-status.tsx` with icon and words for `matched`, `unchecked` and `under_review` (FR-026)

**Checkpoint**: Receipts work end to end for walk in and booked sessions.

---

## Phase 4: User Story 2 - Every receipt line is checked against the payment records (Priority: P1)

**Goal**: Reconciliation every interval, deduplicated issues for 012, receipt check status.

**Independent Test**: Quickstart scenarios 3 and 4.

### Tests for User Story 2

- [ ] T021 [P] [US2] Write `server/test/receipts/reconcile.test.ts` first. Every row of research R5 (paid tick matched, missing on each side, status, amount and fee mismatch, `paid_not_recorded`, each deposit state), `totals_mismatch`, `fee_unexpected` beyond 1 shannon, unreachable gives no issue, unchecked over an hour gives `unverifiable` (FR-013, FR-016 to FR-019, FR-022)
- [ ] T022 [P] [US2] Write `server/test/receipts/issues.test.ts` first. One open issue per line and kind with `occurrences` counting, auto close on match, acknowledge and resolve with note, never reopen, `reconciliation.issue` emitted once, open critical issues returned by `listIssues` for 012 (FR-020, FR-021)

### Implementation for User Story 2

- [ ] T023 [US2] Implement the pure `compareLine(recorded, tutorSide, studentSide)` and `compareTotals(receipt, session)` in `server/src/receipts/reconcile.ts` per research R5 (FR-013, FR-016 to FR-019)
- [ ] T024 [US2] Implement `server/src/receipts/issues.ts`. Upsert, auto close, acknowledge, resolve, the `reconciliation.issue` event, and `listIssues` for 012's `reconciliation_issue` alert rule (FR-020, FR-021)
- [ ] T025 [US2] Implement the `reconciliation-run` pg-boss cron in `server/src/receipts/reconcile.ts`. Selection order and 500 line limit from research R6, calls through 006's `verifyInvoice` and `verifyPayment` grouped by node and sequential per node, including each superseded payment reference, 4 minute stop, `reconciliation_checks` upserts, `reconciliation_runs` record (FR-015, FR-022 to FR-024)
- [ ] T026 [US2] Update `receipts.check_status` and `checked_at` at the end of each run in `server/src/receipts/reconcile.ts` (FR-026)
- [ ] T027 [US2] In `server/src/receipts/reconcile.ts`, finalise any ended session without a receipt row as a backstop, and ping 012's `reconciliation_run` heartbeat through `server/src/ops/heartbeat.ts` after each completed run, never after a failed run (FR-011, FR-025)
- [ ] T028 [US2] Implement `reconciliation.lastRun`, `listRuns`, `reconciliation.openIssues`, `listIssues`, `triggerRun` (including one session scope), `reconciliation.markReviewed` and `resolveIssue` in `server/src/receipts/index.ts` with the shapes in `contracts/internal-services.md` for 012, each operator action audited (FR-020, FR-021, FR-024)
- [ ] T029 [US2] Write `server/test/fiber/reconcile.fiber.test.ts` on fiber-forge. A real 3 minute session reconciles as matched, then a planted amount change opens an issue and reverting closes it

**Checkpoint**: F13 is complete. Every receipt line is verified against both nodes.

---

## Phase 5: User Story 3 - Verify a payment myself (Priority: P2)

**Goal**: "Verify this payment" with a plain verdict in under 5 seconds.

**Independent Test**: Quickstart scenario 5.

- [ ] T030 [US3] Implement `verifyLine` and `POST /app/receipts/{id}/verify` in `server/src/receipts/routes.ts` reusing `compareLine`, storing a `user` check, mapping node states to the contract's side states, rate limited to 10 per user per minute, with tests in `server/test/receipts/reconcile.test.ts` (FR-027, FR-028)
- [ ] T031 [US3] Build `client/components/receipts/verify-dialog.tsx` as a native `<dialog>` with the verdict copy, check time and a copy button for the full reference, used by `receipt-lines.tsx` and exported for 008's booking detail (FR-027)

---

## Phase 6: User Story 4 - Session history for both roles (Priority: P2)

**Goal**: `/sessions` with filters, including deposit only entries.

**Independent Test**: Quickstart scenario 6.

- [ ] T032 [P] [US4] Write `server/test/receipts/history.test.ts` first. Role specific amounts, deposit only entries, each filter, cursor pagination without duplicates, in progress sessions first, outcome grouping
- [ ] T033 [US4] Queue `receipt-finalise` for bookings without a session on `deposit.settled` and `deposit.released` in `server/src/receipts/finalise.ts`, creating `deposit_only` receipts (FR-014)
- [ ] T034 [US4] Implement `listHistory` and `GET /app/receipts` in `server/src/receipts/history.ts` and `server/src/receipts/routes.ts` per research R11 (FR-029 to FR-031)
- [ ] T035 [P] [US4] Build `client/components/receipts/history-filters.tsx` inside `<search><form method="get">` with labelled controls and Apply and Clear buttons (FR-030)
- [ ] T036 [US4] Build `client/app/sessions/page.tsx` with filters from search params, entries linking to `/receipts/[ses_id]` or `/bookings/[bkg_id]`, empty states for each role and for filters, "Show more" pagination (FR-029 to FR-031)

---

## Phase 7: User Story 5 - Download a receipt as CSV or PDF (Priority: P2)

**Goal**: Exact CSV and a clean print to PDF.

**Independent Test**: Quickstart scenario 7.

- [ ] T037 [P] [US5] Write `client/tests/receipt-csv.test.ts` first. Columns in `contracts/downloads.md`, total row equals the sum of counted rows, RFC 4180 quoting, BOM and CRLF, injection guard on `=`, `+`, `-`, `@`, tab and carriage return, non ASCII names (FR-032, FR-033)
- [ ] T038 [US5] Implement `client/lib/receipt-csv.ts` and the "Download CSV" action with `Blob` and `<a download>` in `client/app/receipts/[ses_id]/receipt-lines.tsx`, disabled until final with the reason shown (FR-032, FR-033)
- [ ] T039 [US5] Add `client/app/receipts/[ses_id]/print.css` per `contracts/downloads.md` and the "Save as PDF" action calling `window.print()` with the document title set (FR-034)

---

## Phase 8: User Story 6 - Tutor earnings view (Priority: P3)

**Goal**: Week and month earnings in the tutor's zone with an accessible chart.

**Independent Test**: Quickstart scenario 8.

- [ ] T040 [US6] Implement `earnings` and `earnedBetween` (for 005's tutor home) with SQL sums over `receipts` grouped by Monday weeks and calendar months in the tutor's zone, and `GET /app/tutor/earnings`, in `server/src/receipts/history.ts` and `server/src/receipts/routes.ts`, with a test in `server/test/receipts/history.test.ts` for a Nairobi evening session at a week boundary (FR-035)
- [ ] T041 [US6] Build `client/app/tutor/earnings/page.tsx` with this week and this month cards, deposit income, a Recharts bar chart and a "Show as a table" toggle, and the empty state (FR-035)

---

## Phase 9: User Story 7 - Monthly earnings statement (Priority: P4, later)

**Goal**: Draft and final monthly statements with CSV and PDF.

**Independent Test**: Open last month's statement and see it final with totals equal to its receipts.

- [ ] T042 [US7] (Later) Add `statements` to `server/src/db/schema/receipts.ts`, a `statements-finalise` daily job and statement endpoints in `server/src/receipts/statements.ts`, a statement view under `client/app/tutor/earnings/page.tsx` with CSV in `client/lib/receipt-csv.ts` and print styles, and tests that a final statement never changes (FR-036 to FR-038)

---

## Phase 10: User Story 8 - Shareable receipt link for a parent (Priority: P5, later)

**Goal**: Revocable, expiring, read only links.

**Independent Test**: Create, open in a private window, revoke, reopen.

- [ ] T043 [US8] (Later) Add `receipt_share_links` to `server/src/db/schema/receipts.ts`, the share link endpoints in `server/src/receipts/routes.ts` with hashed tokens and constant time compare, and the noindex page `client/app/receipts/shared/[token]/page.tsx` (FR-043)

---

## Phase 11: Polish & Cross-Cutting Concerns

- [ ] T044 Implement the weekly `receipts-retention` job in `server/src/receipts/retention.ts` per research R13, and a test in `server/test/receipts/history.test.ts` that a deleted user's receipts show "Deleted user" with amounts unchanged (FR-040, FR-041)
- [ ] T045 [P] Implement `getReceiptForOperator` with an audit entry and `metrics` for 012 and 015 in `server/src/receipts/index.ts` (FR-039)
- [ ] T046 [P] Add a receipt check to `server/scripts/smoke.sh`. After the smoke session, the receipt is final, its totals equal the sum of lines, and the next run marks it matched
- [ ] T047 [P] Manual accessibility and 360 px pass on `/receipts/[ses_id]`, `/sessions` and `/tutor/earnings` with keyboard, screen reader and 200 percent zoom, and print previews on Android Chrome and iOS Safari, results in the PR (SC-009)
- [ ] T048 Check `server/src/config.ts` and `server/.env.example` match the 009 rows of `docs/specs/constants.md` (DR-014), and that the receipts row of 013's `client/content/demo/real-vs-mocked.ts` (DR-047) mentions CSV and print to PDF (constitution VII)
- [ ] T049 Run every scenario in `docs/specs/009-receipts-and-statements/quickstart.md` on the hosted testnet stack and record results in the PR
- [ ] T050 [P] Add a test to `server/test/receipts/history.test.ts` that `receipts-retention` deletes nothing younger than `RECORD_RETENTION_YEARS`, that no other exported function deletes `receipts` or `reconciliation_checks` rows, and that a demo receipt read before and after a simulated 013 reset is identical (FR-040, FR-044, DR-048)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup**: none.
- **Foundational**: depends on Setup. T009 needs 007's `getTicks` and 008's `getDepositLine` (stubs are fine for tests).
- **US1**: depends on Foundational and on 007 emitting `session.ended`.
- **US2**: depends on US1 (final receipts) and on 006's `verifyInvoice` and `verifyPayment` hooks.
- **US3**: depends on T023.
- **US4**: depends on US1. T033 depends on 008's deposit events.
- **US5**: depends on US1.
- **US6**: depends on US4's `receipts` data (T033 for deposit income).
- **US7, US8**: later.
- **Polish**: after the desired stories.

### Dependency graph

```
T001 ─┬─ T004 ── T005 ─┬─ T014 ── T015 ── T018 ── T019 (US1 done)
T002 ─┤                │
T003 ─┘  T006 ── T007 ─┤
         T008 ── T009 ─┤
         T010, T011 ───┘
US1 ── T023 ── T024 ── T025 ── T026, T027, T028 (US2 done)
          └── T030 ── T031 (US3 done)
US1 ── T033 ── T034 ── T035, T036 (US4 done) ── T040 ── T041 (US6 done)
US1 ── T037 ── T038 ── T039 (US5 done)
```

### Within Each User Story

- Tests first, failing before implementation.
- Pure rules before jobs, jobs before routes, routes before pages.

### Parallel Opportunities

- T006 and T007, T008 and T009, T010 run in parallel after T004.
- In US1, T016, T017 and T020 run alongside the server tasks.
- After US1, US2 (server), US4 (server and client) and US5 (client only) can run in parallel.

---

## Parallel Example: User Story 1

```bash
Task: "Write server/test/receipts/finalise.test.ts"
Task: "Write client/tests/receipt.spec.ts"
Task: "client/lib/api.ts getReceipt"
Task: "client/lib/money.ts exact CKB formatting and total conversion"
Task: "client/components/receipts/check-status.tsx"
```

---

## Implementation Strategy

### MVP First (matches `docs/7. build-steps/03-day-by-day-plan.md`)

1. Day 5 evening or day 6 (8 to 9 Dec). Setup and Foundational in parallel with 008, since receipts only need ticks.
2. Day 7 (Thu 10 Dec). US1 (T012 to T020), US2 (T021 to T029) and US4 (T032 to T036). Done when every receipt line reconciles with the tutor node, the day 7 exit criterion.
3. Day 8 and 9. US3 and US5 if the midpoint review is green.
4. Day 11. Tests green, T046 smoke step. US6 only if time remains.
5. Day 14 freeze. T047 to T050.

### Incremental Delivery

1. Foundational. Totals proven.
2. US1. Receipts visible (demoable).
3. US2. Receipts verified against nodes (submission evidence).
4. US4. History.
5. US3 and US5. Verify and downloads.
6. US6. Earnings.

### Cut order if the day slips

US5 downloads, then US4 beyond the last session, following the day plan. Never cut US1 or US2.

---

## Notes

- Tasks marked [P] touch different files and have no unfinished dependencies.
- Every FR maps to at least one task. FR-001 to FR-005 T009, T015, T018, T019. FR-006 to FR-008 T006, T007. FR-009 T017, T018. FR-010 T015, T019. FR-011, FR-012 T014, T027. FR-013 T023. FR-014 T033. FR-015 T025. FR-016 to FR-019 T021, T023. FR-020, FR-021 T022, T024, T028. FR-022 to FR-024 T025, T028. FR-025 T027. FR-026 T020, T026. FR-027, FR-028 T030, T031. FR-029 to FR-031 T034 to T036. FR-032, FR-033 T037, T038. FR-034 T039. FR-035 T040, T041. FR-036 to FR-038 T042. FR-039 T011, T045. FR-040, FR-041 T044. FR-042 T010. FR-043 T043. FR-044 T050.
- Commit after each task or logical group, and link task ids in the PR.
- [ ] T051 [P] Implement `receipts.totalsByStudent(tutorUserId, page)` in `server/src/receipts/service.ts` for the 005 students list, with a test in `server/test/receipts/history.test.ts` that totals match final receipts and are visible only to the tutor (contracts/internal-services.md)
