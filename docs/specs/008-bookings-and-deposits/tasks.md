---

description: "Task list for 008 bookings and deposits"
---

# Tasks: Bookings and deposits

**Input**: Design documents from `/specs/008-bookings-and-deposits/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (rest-app-api, internal-services, events, ui-booking), quickstart.md

**Tests**: Required by constitution principle IV for deposit resolution, both state machines, guards, preimage secrecy and idempotency. Write each test task before its implementation and see it fail. UI gets one Playwright flow.

**Organization**: Tasks are grouped by user story so each story can be built and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US8)
- Every task names its file path. Requirement ids (FR-xxx) show traceability.

## Path Conventions

- Server code in `server/src/bookings/`, schema in `server/src/db/`, tests in `server/test/`.
- Client code in `client/app/b/[slug]/`, `client/app/bookings/`, `client/components/booking/`, `client/lib/`, strings in `client/messages/en.json` (DR-055), Playwright in `client/tests/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Constants, module skeleton and copy, so 007 and the client can integrate early.

- [ ] T001 Add every 008 constant from `docs/specs/constants.md` (`BOOKING_DURATIONS_MINUTES`, `BOOKING_MAX_LEAD_HOURS`, `BOOKING_SLOT_MINUTES`, `DEPOSIT_CONFIRM_TIMEOUT_SECONDS`, `DEPOSIT_MINUTES`, `HOLD_FINAL_EXPIRY_MS`, `HOLD_SAFETY_RELEASE_MINUTES`, `LATE_CANCEL_WINDOW_HOURS`, `NO_SHOW_GRACE_MINUTES`, `OPEN_BOOKINGS_MAX_PER_STUDENT`, `TLC_EXPIRY_LIMIT_MS`) with the registry values to the zod parsed config in `server/src/config.ts` and `server/.env.example` (DR-013, DR-014)
- [ ] T002 [P] Create `server/src/bookings/index.ts` exporting the `BookingService` interface from `contracts/internal-services.md`, with `attachSession` and `findAttachableBooking` returning `null` until US3, so 007 can wire walk in sessions now
- [ ] T003 [P] Add every `booking.*` and `deposit.*` key from `contracts/ui-booking.md` to `client/messages/en.json` (DR-055)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tables, pure rules, preimage handling and gateway orchestration that every story uses.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Define `bookings` and `deposits` tables and the enums `booking_status`, `booking_outcome`, `deposit_status`, `deposit_outcome`, `late_cancel_policy`, `booking_actor` in `server/src/db/schema/bookings.ts`, with every field, check and nullability from `data-model.md` (for example `duration_minutes IN (20,30,45,60,90)`, `payment_hash` pattern, `session_id` unique)
- [ ] T005 Generate the migration in `server/src/db/migrations/` and append raw SQL for `CREATE EXTENSION IF NOT EXISTS btree_gist`, the `bookings_no_overlap` exclusion constraint, the `bookings_one_open_per_slot` partial unique index and the partial indexes `bookings_pair_open`, `deposits_open`, `deposits_safety` (FR-018, FR-019, R10, R11)
- [ ] T006 [P] Write `server/test/bookings/preimage.test.ts` first. 32 byte preimage, `sha256` hash as `0x` hex, seal and open round trip, open fails with a different deposit id (AAD), sealed bytes never equal the preimage
- [ ] T007 [P] Implement `server/src/bookings/preimage.ts` (R2). `newPreimage()`, `seal(preimage, depositId)`, `open(sealed, depositId)` with AES-256-GCM under `APP_ENCRYPTION_KEY` (FR-013)
- [ ] T008 [P] Write `server/test/bookings/rules.test.ts` first. Slot generation (interval, earliest slot, window end at `BOOKING_MAX_LEAD_HOURS`, availability filter, overlap filter, DST change in `Europe/London`), resolution time with normal and demo grace, cancel outcome (timely, late with each policy, after start, tutor), no-show decision for every J5 row and the not started wait
- [ ] T009 [P] Implement the pure functions in `server/src/bookings/rules.ts`. `buildSlots`, `resolutionAt`, `lateCancelAt`, `cancelOutcome`, `noShowDecision` (FR-002 to FR-005, FR-008, FR-025 to FR-027, FR-035, FR-036, FR-039)
- [ ] T010 [P] Write `server/test/bookings/deposit-state.test.ts` first. Every allowed transition in the Booking and Deposit state machines in `data-model.md` succeeds, every other transition is rejected, `settling` never reaches `releasing` and the reverse (FR-021, FR-022)
- [ ] T011 Implement the transition tables and `assertTransition` in `server/src/bookings/rules.ts` (FR-021, FR-022)
- [ ] T012 [P] Define zod request and response shapes from `contracts/rest-app-api.md` in `server/src/bookings/schemas.ts`, and add a test in `server/test/bookings/rules.test.ts` that no response schema has a key matching `/preimage/i` (FR-013)
- [ ] T013 [P] Add `preimage`, `payment_preimage`, `preimage_enc` and `*.payment_preimage` to the shared pino redact list in `server/src/logger.ts` (owned by 001, coordinate in the PR) (FR-013)
- [ ] T014 Write `server/test/bookings/deposit.test.ts` first, against a fake gateway. Hold invoice params (R1), guard rejects wrong payee, amount, currency or payment hash (R3), pay call has no `timeout` and has `tlc_expiry_limit`, confirm path (R4) including cancel before fail, settle and release error mapping tables (R5, R6)
- [ ] T015 Implement `server/src/bookings/deposit.ts`. `createHold`, `guardAndPay`, `pollConfirmation`, `settleDeposit` (decrypts the preimage only here), `releaseDeposit` (single place to swap in the D3 fallback), all through the gateway in `server/src/fiber` (FR-014, FR-015, R1 to R6)
- [ ] T016 Write `server/test/fiber/deposits.fiber.test.ts` on fiber-forge. Hold reaches `Received` with the student payment `Inflight`, settle reaches `Paid` and `Success` with a `fee`, cancel on `Received` reaches `Cancelled` with the student payment `Failed` and the student's balance restored (spike D3, assumption A5). Record the result in `docs/7. build-steps/04-spikes-and-decisions.md`

**Checkpoint**: Rules, transitions, secrecy and node orchestration are proven. Stories can start.

---

## Phase 3: User Story 1 - Student books a lesson and holds a deposit (Priority: P1) 🎯 MVP

**Goal**: A student books from `/b/[slug]` and the booking is confirmed only once the deposit is held.

**Independent Test**: Quickstart scenario 1 and scenario 9.

### Tests for User Story 1

- [ ] T017 [P] [US1] Write `server/test/bookings/service.test.ts` (test database) for creation. Happy path to `confirmed` with `booking.created` and `deposit.held` in `domain_events` in the same transaction, `insufficient_balance` before any node call, duplicate submit returns the same booking, two concurrent bookings for one slot give one `slot_taken`, `own_profile`, `tutor_not_ready`, `deposit_changed`, the 3 open booking limit, and timeout leading to `cancel_invoice` then `failed`
- [ ] T018 [P] [US1] Write `client/tests/booking.spec.ts` (Playwright, demo accounts). Book a 20 minute demo slot at 360 px and see "Deposit held. See you at {time}."

### Implementation for User Story 1

- [ ] T019 [US1] Implement `createBooking` in `server/src/bookings/service.ts`. Load tutor from 005, readiness and spendable balance from 006, call 013's `demoPolicy(tutorId, studentId)` and refuse `demo_student_real_tutor` before any hold (FR-053), freeze `is_demo` and `grace_minutes` from it, `rate_per_minute`, `late_cancel_policy`, `grace_minutes`, `late_cancel_at`, `resolution_at`, time zone snapshots, insert booking and deposit, call `createHold` and `guardAndPay`, map the exclusion and unique violations to `slot_taken` and the existing booking (FR-009 to FR-012, FR-018 to FR-020)
- [ ] T020 [US1] Implement `confirmDeposit` in `server/src/bookings/service.ts`. Background poll per R4, on `Received` set booking `confirmed` and deposit `held` with `held_at`, `hold_expires_at`, `safety_release_at` and emit `booking.created` and `deposit.held` through 001's event bus (`publish`) in one transaction, on failure or `confirm_deadline_at` cancel first then mark `failed` with `hold_not_confirmed` (FR-016, FR-017, FR-046)
- [ ] T021 [US1] Implement `GET /app/booking-pages/{slug}`, `POST /app/bookings` and `GET /app/bookings/{bkg_id}` in `server/src/bookings/routes.ts` with the error codes and rate limits in `contracts/rest-app-api.md`, participant check returning `404` (FR-001, FR-006, FR-043)
- [ ] T022 [P] [US1] Add `formatSlot`, `formatInZone` and `viewerTimeZone` with `Intl.DateTimeFormat` to `client/lib/time.ts` (FR-007)
- [ ] T023 [P] [US1] Add `getBookingPage`, `createBooking`, `getBooking` to `client/lib/api.ts` using the shared zod shapes
- [ ] T024 [P] [US1] Build `client/components/booking/deposit-state.tsx`, icon plus words for every `deposit.state` and `outcome` in `contracts/ui-booking.md`, student and tutor variants (FR-044)
- [ ] T025 [US1] Build `client/app/b/[slug]/page.tsx` as a server component rendering 005's tutor card, the testnet banner and the first paint of the form (FR-001)
- [ ] T026 [US1] Build `client/app/b/[slug]/booking-form.tsx`. Duration radios, start time `<select>` with day `<optgroup>`s, other zone hint, live estimate, deposit policy and fee note, cancel policy line, sign in redirect that returns to the same choice, `<progress>` holding state, polling until confirmed or failed, every error copy, focus to the result heading (FR-001 to FR-007, US1 scenarios 1 to 7)

**Checkpoint**: Booking with a held deposit works on testnet. Demoable on its own.

---

## Phase 4: User Story 2 - The deposit resolves fairly when someone does not show (Priority: P1)

**Goal**: The sweep resolves every held deposit by the J5 rules, exactly once, and alerts on stuck holds.

**Independent Test**: Quickstart scenarios 2, 3, 4 and 10.

### Tests for User Story 2

- [ ] T027 [P] [US2] Write `server/test/bookings/sweep.test.ts` (test database, fake gateway and fake presence). Student no-show settles, tutor no-show releases, neither releases, both present without a session waits `ABANDON_AFTER_MINUTES` then releases with `needs_review`, a linked session is skipped, two sweeps in parallel resolve once, a crash after the decision completes the same outcome on the next run, a node error keeps `settling` and counts attempts, `unresolved()` reports the deposit as overdue once `HOLD_UNRESOLVED_ALERT_MINUTES` pass, safety release at `safety_release_at`, a pending deposit past its deadline is failed (FR-022 to FR-030, SC-003, SC-004)

### Implementation for User Story 2

- [ ] T028 [US2] Implement `decide(bookingId, outcome)` and `complete(depositId)` in `server/src/bookings/service.ts` following R7. Step 1 under `SELECT ... FOR UPDATE` with status guards writes `settling` or `releasing`, booking terminal status, `outcome` and `decided_at`. Step 3 writes `settled` or `released`, `fee`, `completed_at`, node statuses and the `deposit.settled` or `deposit.released` event (FR-021 to FR-023, FR-046)
- [ ] T029 [US2] Implement `resolveDue` in `server/src/bookings/service.ts` using 007's `getAttendance(bookingId)` (present means first seen at or before `resolution_at`) and `noShowDecision` from `rules.ts` (FR-026 to FR-028)
- [ ] T030 [US2] Implement the `deposits-sweep` pg-boss cron job (every minute, singleton) in `server/src/bookings/sweep.ts` with the selectors in R8, `FOR UPDATE SKIP LOCKED` batches of 50 in `resolution_at` order, skipping bookings attached to a running session (DR-023), and a ping of 012's `deposits_sweep` heartbeat through `server/src/ops/heartbeat.ts` at the end of each completed run (FR-024, FR-029)
- [ ] T031 [US2] Implement the safety release in `server/src/bookings/sweep.ts` and `deposits.unresolved()` in `server/src/bookings/service.ts` returning the `UnresolvedDeposit` shape in `contracts/internal-services.md` (tutor, student, amount, `start_at`, `resolution_at`, `problem`, `needsReview`) for 012's `hold_unresolved` and `deposit_needs_review` rules, setting `needs_review` where the spec says (FR-029, FR-030)
- [ ] T032 [US2] Add a payload test to `server/test/bookings/sweep.test.ts` that every `deposit.settled` and `deposit.released` event carries `reason` from the DR-022 list only, `amount`, `currency`, `fee` and both user ids, that `booking.cancelled` carries `cancelled_by` and `start_at`, as `contracts/events.md` lists, and that no code path in `server/src/bookings/` calls 010 except the reminder calls (FR-046, FR-047, DR-030)
- [ ] T033 [US2] Write an audit entry through 012's `record` for every transition and every node call in `server/src/bookings/deposit.ts` and `server/src/bookings/service.ts`, never including the preimage (FR-049)

**Checkpoint**: No-shows resolve on testnet in demo time. With US1 this is the full F14 and F15 demo.

---

## Phase 5: User Story 3 - A booked lesson uses the deposit for its first minutes (Priority: P1)

**Goal**: Sessions link to open bookings, the deposit settles at minute 10 or releases on an earlier end.

**Independent Test**: Quickstart scenarios 5, 6 and 7.

### Tests for User Story 3

- [ ] T034 [P] [US3] Extend `server/test/bookings/service.test.ts`. `attachSession` picks the earliest open booking, never links two sessions to one booking under concurrency, returns the frozen rate, `settleDepositForSession` is idempotent and only resolves after `Paid`, `releaseDepositForSession` is idempotent and records `ended_early` or `not_started` (with `needs_review`), `settleDepositForSession` returns the deposit `fee`, a booking with a linked session is skipped by the sweep (FR-031 to FR-034, SC-004)

### Implementation for User Story 3

- [ ] T035 [US3] Implement `attachSession` and `findAttachableBooking` in `server/src/bookings/service.ts` using the `bookings_pair_open` index and `FOR UPDATE`, returning `ratePerMinute`, `depositAmount`, `depositMinutes` and the fee estimate (FR-031, FR-032)
- [ ] T036 [US3] Implement `settleDepositForSession` in `server/src/bookings/service.ts` on top of `decide` and `complete`, waiting for the node confirmation and returning `fee` and `paymentHash` (FR-033)
- [ ] T037 [US3] Implement `releaseDepositForSession(bookingId, sessionId, 'ended_early' | 'not_started')` in `server/src/bookings/service.ts`, recording the decision synchronously and completing in the background (FR-034, DR-022, DR-024)
- [ ] T038 [US3] Add the linked session check to `server/src/bookings/sweep.ts`. If 007 reports the session ended before minute 10 and no release was recorded, release it
- [ ] T039 [P] [US3] Implement `getDepositLine` and `getDeposit` in `server/src/bookings/service.ts` and export them from `server/src/bookings/index.ts` for 009 and 007 (data-model read models)

**Checkpoint**: Booked sessions show "Covered by deposit", settle at minute 10, and release on early end.

---

## Phase 6: User Story 4 - Either person cancels under a clear policy (Priority: P2)

**Goal**: Cancellation with the exact deposit outcome shown first and re-checked on the server.

**Independent Test**: Quickstart scenario 8.

### Tests for User Story 4

- [ ] T040 [P] [US4] Extend `server/test/bookings/service.test.ts`. Timely cancel releases, late cancel settles or releases per the frozen policy, tutor cancel releases, policy change after booking has no effect, `cancel_outcome_changed` when the window passed, `session_started`, `already_resolved`, repeated cancel returns the same result (FR-035 to FR-039)

### Implementation for User Story 4

- [ ] T041 [US4] Implement `cancelBooking` in `server/src/bookings/service.ts` using `cancelOutcome`, `decide` and `booking.cancelled` (FR-035 to FR-039, FR-046)
- [ ] T042 [US4] Add `POST /app/bookings/{bkg_id}/cancel` and the `actions` block (`can_cancel`, `cancel_outcome_now`) of `BookingView` in `server/src/bookings/routes.ts` (FR-037)
- [ ] T043 [US4] Build `client/components/booking/cancel-dialog.tsx` as a native `<dialog>` with `command="show-modal"`, `aria-labelledby`, autofocus on "Keep booking", the outcome sentence and the changed outcome message (FR-037)

**Checkpoint**: Cancellation works for both roles with both policies.

---

## Phase 7: User Story 5 - Both people see and manage their bookings (Priority: P2)

**Goal**: Lists, detail, calendar file and the tutor home widget.

**Independent Test**: Quickstart scenarios 11 and 12.

### Tests for User Story 5

- [ ] T044 [P] [US5] Write `server/test/bookings/calendar.test.ts`. UTC `DTSTART` and `DTEND`, stable `UID`, `SEQUENCE` 0 then 1 with `STATUS:CANCELLED`, escaping of commas, semicolons and newlines, folding at 75 octets, no crypto vocabulary in the text

### Implementation for User Story 5

- [ ] T045 [US5] Implement `server/src/bookings/calendar.ts` per R13 (FR-042)
- [ ] T046 [US5] Add `GET /app/bookings` (scopes, cursor pagination) and `GET /app/bookings/{bkg_id}/calendar.ics` to `server/src/bookings/routes.ts`, participants only with `404` otherwise (FR-040, FR-042, FR-043)
- [ ] T047 [P] [US5] Build `client/app/bookings/page.tsx` with upcoming and past lists, status labels and deposit states (FR-040)
- [ ] T048 [US5] Build `client/app/bookings/[bkg_id]/page.tsx` with polling every 2 seconds while holding or updating, one polite live region for state changes, payment reference with a copy button and a verify link to 009, room link copy button, calendar download and the cancel dialog (FR-040, FR-041, FR-045)
- [ ] T049 [P] [US5] Build `client/components/booking/upcoming-bookings.tsx` for 005's tutor home and implement `listUpcomingForTutor` and `countsByStudentForTutor` in `server/src/bookings/service.ts`
- [ ] T050 [US5] Implement `deposits.rerunResolution(bookingId, by)` (refuses with `deposit_not_overdue` unless overdue or completing, never lets the operator choose the outcome) and `deposits.resolutionStats({ window, population })` returning `due`, `resolved_correctly`, `overdue` and `needs_review` in `server/src/bookings/service.ts` for 012, each action audited (FR-050)

**Checkpoint**: All MVP stories work and are independently testable.

---

## Phase 8: User Story 6 - Reminders before a booked lesson (Priority: P3)

**Goal**: Reminders through 010 at 60 and 10 minutes before the start.

**Independent Test**: Book more than an hour ahead and see both reminders. Cancel another and see none.

- [ ] T051 [US6] Add a test to `server/test/bookings/service.test.ts` that confirming, cancelling and resolving a booking publish `booking.created` (with `start_at`), `booking.cancelled`, `deposit.settled` or `deposit.released` in the same transaction, and that `server/src/bookings/` imports nothing from 010, so reminders are scheduled and cancelled by 010 from events only (FR-048, DR-030)

---

## Phase 9: User Story 7 - Rescheduling a booking (Priority: P4, later)

**Goal**: Propose, accept or decline a new time, keeping or replacing the deposit.

**Independent Test**: Propose a time 1 hour later, accept, and see the booking move with the deposit held.

- [ ] T052 [US7] (Later) Add a `reschedule_proposals` table to `server/src/db/schema/bookings.ts`, relax `deposits.booking_id` to one active deposit per booking, implement propose, accept and decline in `server/src/bookings/service.ts` and the routes in `server/src/bookings/routes.ts`, keeping the hold when `safety_release_at` is after the new `resolution_at` and otherwise holding a new deposit before releasing the old one (FR-051)

---

## Phase 10: User Story 8 - Booking further ahead with a deferred deposit (Priority: P5, later)

**Goal**: Bookings up to 14 days ahead with the deposit taken `BOOKING_MAX_LEAD_HOURS` before the start.

**Independent Test**: Book 3 days ahead, see "Deposit will be held on {date}", and see it held at that time.

- [ ] T053 [US8] (Later) Add a `scheduled` deposit status and `hold_at` field in `server/src/db/schema/bookings.ts`, take the hold from `server/src/bookings/sweep.ts` at `hold_at`, notify through 010 when the balance is short, and cancel at the cutoff with no charge (FR-052)

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Proof on the hosted stack, secrecy scan, docs alignment.

- [ ] T054 Add a step to `server/scripts/smoke.sh` that books a demo slot, waits for the demo grace, and checks the student no-show settlement end to end
- [ ] T055 [P] Add a log scan to `server/test/bookings/service.test.ts` that captures pino output during the happy path and asserts no preimage hex appears (SC-007)
- [ ] T056 [P] Manual accessibility and 360 px pass on `/b/[slug]`, `/bookings` and `/bookings/[bkg_id]` with keyboard, screen reader and 200 percent zoom, results noted in the PR (SC-009)
- [ ] T057 Check that `server/src/config.ts` and `server/.env.example` match the 008 rows of `docs/specs/constants.md`, and that `docs/5. solution/04-fiber-integration-design.md` points to the registry for 008 constants (DR-014) and uses `released` for the deposit terminal state (DR-021) (constitution VII)
- [ ] T058 Run every scenario in `docs/specs/008-bookings-and-deposits/quickstart.md` on the hosted testnet stack and record results in the PR
- [ ] T059 [P] [US1] Extend `server/test/bookings/service.test.ts` with a fake 013 `demoPolicy`. A demo student and a real tutor get `demo_student_real_tutor` before any gateway call, a demo tutor freezes `grace_minutes` to `DEMO_NO_SHOW_GRACE_MINUTES` and `is_demo` true, a real tutor with a real student gets `NO_SHOW_GRACE_MINUTES`, toggling demo mode afterwards leaves the booking unchanged, and the first demo slot is 2 minutes ahead (FR-025, FR-053, DR-025, DR-029)
- [ ] T060 [P] [US2] Extend `server/test/bookings/sweep.test.ts`. `deposits.unresolved()` returns rows in the contract shape with `problem` and `needsReview` for overdue, `not_started`, `hold_lost` and safety release cases, and the `deposits_sweep` heartbeat helper is called once per completed run and not after a failed run (FR-029, DR-024)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: depends on Setup. Blocks all stories. T016 depends on T015 and a running fiber-forge.
- **US1 (Phase 3)**: depends on Phase 2.
- **US2 (Phase 4)**: depends on Phase 2 and on US1's `createBooking` to have held deposits to resolve. Needs 007's `getAttendance`.
- **US3 (Phase 5)**: depends on US2's `decide` and `complete` (T028). Needs 007 to call the service.
- **US4 (Phase 6)**: depends on T028.
- **US5 (Phase 7)**: depends on US1. T050 depends on T028.
- **US6 (Phase 8)**: depends on US1 and 010.
- **US7, US8**: later, depend on everything above.
- **Polish**: after the desired stories. T059 runs with US1 tests, T060 with US2 tests.

### Dependency graph

```
T001 ─┬─ T004 ── T005 ─┬─ T019 ── T020 ── T021 ── T026 (US1 done)
T002 ─┤                │
T003 ─┘  T006 ── T007 ─┤
         T008 ── T009 ─┤
         T010 ── T011 ─┤
         T012, T013 ───┤
         T014 ── T015 ─┴─ T016
                          │
US1 ── T028 ─┬─ T029 ── T030 ── T031 (US2 done)
             ├─ T035 ── T036 ── T037 ── T038 (US3 done)
             ├─ T041 ── T042 ── T043 (US4 done)
             └─ T050
US1 ── T045 ── T046 ── T047, T048, T049 (US5 done)
```

### Within Each User Story

- Tests first, and they fail before the implementation.
- Service before routes, routes before client pages.

### Parallel Opportunities

- T002 and T003 alongside T001.
- T006 and T007, T008 and T009, T010 and T011, T012, T013 can run in parallel pairs once T004 is in.
- In US1, T022, T023 and T024 run in parallel with the server tasks T019 to T021.
- US4 and US5 can run in parallel after T028.

---

## Parallel Example: User Story 1

```bash
# Tests together
Task: "Write server/test/bookings/service.test.ts creation cases"
Task: "Write client/tests/booking.spec.ts demo booking flow"

# Client pieces together while the server service is built
Task: "client/lib/time.ts Intl helpers"
Task: "client/lib/api.ts booking calls"
Task: "client/components/booking/deposit-state.tsx"
```

---

## Implementation Strategy

### MVP First (matches `docs/7. build-steps/03-day-by-day-plan.md`)

1. Day 6 morning (Wed 9 Dec). Phase 1 and Phase 2, with T016 run as spike D3 by midday.
2. Day 6 afternoon. US1 server (T017 to T021, T059) and US2 (T027 to T033, T060). Done when a student no-show settles to the tutor and a tutor no-show returns the deposit on testnet, the day 6 exit criterion.
3. Day 6 evening, W in parallel. Booking page T022 to T026.
4. Day 7 (Thu 10 Dec). US3 with 007 (T034 to T039), then US5 (T044 to T050) alongside receipts.
5. Day 8 checkpoint. US4 (T040 to T043) if on track. It is fourth on the cut list, the default policy keeps working without the dialog.
6. Day 11. T054 to T056 with the other tests. US6 only if time remains.
7. Day 14 freeze. T057, T058.

### Incremental Delivery

1. Setup and Foundational. Deposits can be held and resolved in tests.
2. US1. Bookings with held deposits (demoable).
3. US2. No-shows resolve (F15 done).
4. US3. Booked sessions use the deposit.
5. US4 and US5. Cancellation, lists, calendar.
6. US6. Reminders.

### Cut order if the day slips

Follow the plan's cut list. US4's dialog and US5's calendar file go first. Never cut US1, US2 or US3.

---

## Notes

- Tasks marked [P] touch different files and have no unfinished dependencies.
- Every FR maps to at least one task. FR-001 T021, T025, T026. FR-002 to FR-005 T008, T009, T026. FR-006, FR-007 T021, T022, T026. FR-008 T009. FR-009 to FR-012 T019. FR-013 T006, T007, T012, T013, T055. FR-014, FR-015 T014, T015. FR-016, FR-017 T020. FR-018 to FR-020 T005, T019. FR-021 to FR-023 T010, T011, T028. FR-024 T030. FR-025 to FR-028 T009, T029. FR-029, FR-030 T031. FR-031 to FR-034 T035 to T038. FR-035 to FR-039 T041. FR-040 to FR-045 T024, T046 to T048. FR-046 T020, T028, T041. FR-047 T032. FR-048 T051. FR-049 T033. FR-050 T050. FR-051 T052. FR-052 T053. FR-053 T019, T059. FR-025 also T059. FR-029 also T060.
- Commit after each task or logical group, and link task ids in the PR.
- [ ] T061 [P] [US1] Return the booking's frozen `isDemo`, `demoTickSeconds` and `graceMinutes` from `findAttachableBooking` in `server/src/bookings/service.ts` and cover it in `server/test/bookings/service.test.ts`, so 007 reuses them (DR-029, contracts/internal-services.md)
