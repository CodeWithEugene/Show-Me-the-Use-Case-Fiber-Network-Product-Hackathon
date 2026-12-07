---

description: "Task list for Demo mode and judge experience"
---

# Tasks: Demo mode and judge experience

**Input**: Design documents from `/specs/013-demo-mode-and-judge-experience/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md. Depends on 001 (shared module, jobs, config), 004 (sign in), 005 (tutor profile), 006 (payment accounts and gateway), 007 (sessions), 008 (bookings) and 012 (audit, health, metrics).

**Tests**: Included for the demo policy matrix, fixed code acceptance, guards, refill amounts and maintenance target selection, because they protect pilot users' money and authentication (constitution principle IV), plus the real versus mocked drift test and one end to end judge path. FR ids in brackets show traceability.

**Organization**: Tasks are grouped by user story. User Story 3 (policy and protections) is built before User Story 1 because the judge path depends on it, even though both are P1.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US8)

---

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create the module and route plugin `server/src/demo/routes.ts` mounted at `/app/demo` in `server/src/app.ts`
- [ ] T002 [P] Add the demo settings and validation rules from contracts/demo-configuration.md, with the names and values in `docs/specs/constants.md` (DR-014), to `server/src/config.ts` and `server/.env.example`, forbidden on mainnet [FR-031]
- [ ] T003 [P] Register the 013 error codes from contracts/demo-api.md in `server/src/shared/errors.ts`, the `demo` namespace in `client/messages/en.json`, keeping every technical word under `demo.engineers.*`, the namespace 002's banned word check exempts (DR-038), and reuse 001's `origin_not_allowed` for `POST /app/demo/signin` instead of a new code [FR-022]

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Define `demo_accounts` and `demo_resets` with enums and indexes in `server/src/demo/schema.ts` per data-model.md (DemoAccount.role, DemoAccount.pair_number, DemoAccount.seed_profile, DemoReset.kind, DemoReset.status, DemoReset.results, one running reset index), register in `server/src/db/schema.ts`, generate the migration in `server/src/db/migrations/`
- [ ] T005 [P] Write the seed profiles for pairs 1 to 20 (tutor display names labelled as demo, subjects, slugs prefixed `demo-`) in `server/src/demo/seed-profiles.ts`
- [ ] T006 Implement `isDemoUser`, `demoUserIds` (60 second memo), `isDemoEmail`, `enabled` in `server/src/demo/policy.ts` [FR-001, FR-031]

**Checkpoint**: Demo membership can be queried.

---

## Phase 3: User Story 3 - Demo speed and demo rules never touch pilot users (Priority: P1) 🎯 MVP

**Goal**: One policy decision for 007 and 008, guards for 004, 005, 006 and 011, labels.

**Independent Test**: quickstart.md Scenarios 4 and 5.

### Tests for User Story 3

- [ ] T007 [P] [US3] Unit tests for the full policy matrix in research.md R1, demo mode off, and earliest booking lead in `server/test/unit/demo/policy.test.ts` [FR-007, FR-008, FR-011]
- [ ] T008 [P] [US3] Unit tests for `assertNotDemo` for every locked action and code in `server/test/unit/demo/guards.test.ts` [FR-005]

### Implementation for User Story 3

- [ ] T009 [US3] Implement `demoPolicy(tutorId, studentId)` in `server/src/demo/policy.ts` per contracts/demo-policy-service.md [FR-007, FR-008, FR-011]
- [ ] T010 [US3] Implement `assertNotDemo(usrId, action)` in `server/src/demo/policy.ts` [FR-005]
- [ ] T011 [US3] Integrate with 007 so `sessions.create` calls `demoPolicy`, refuses when not allowed, and freezes `Session.tick_seconds` and `Session.demo_speed` (pull request against 007's `server/src/sessions/service.ts`, reviewed by 007's owner) [FR-007, FR-008, FR-009]
- [ ] T012 [US3] Integrate with 008 so `createBooking` calls `demoPolicy`, refuses with `demo_student_real_tutor` when not allowed, freezes `Booking.grace_minutes` and `Booking.is_demo`, and offers the first start time `earliestBookingLeadMinutes` (2) ahead per DR-025 and 008's T019 (pull request against 008's `server/src/bookings/service.ts`) [FR-007, FR-008, FR-009, FR-011]
- [ ] T013 [US3] Add `assertNotDemo` calls at the call sites listed in contracts/demo-policy-service.md in `server/src/auth/` (004), `server/src/tutors/` (005), `server/src/wallet/` (006) and the webhook endpoint route of 011, each reviewed by the owner [FR-005]
- [ ] T014 [P] [US3] Build `client/components/demo/demo-speed-label.tsx` (icon, words, popover hint) and hand it to 007's session screens and 005's tutor card [FR-010]
- [ ] T015 [P] [US3] Build `client/components/demo/demo-account-banner.tsx` and render it from `client/app/(app)/layout.tsx` when `/app/me` reports `demo: true` (request the `demo` field from 004) [FR-006]

**Checkpoint**: Pilot pairs are provably unaffected.

---

## Phase 4: User Story 4 - Demo accounts are ready before any judge arrives (Priority: P1)

**Goal**: Fixed code sign in, email suppression, idempotent provisioning.

**Independent Test**: quickstart.md Scenarios 0 and 2.

### Tests for User Story 4

- [ ] T016 [P] [US4] Unit tests for `acceptsFixedCode` (demo email and correct code, wrong code, non demo email with the code, demo mode off, mainnet, constant time compare used) in `server/test/unit/demo/fixed-code.test.ts` [FR-003]
- [ ] T017 [P] [US4] Database test that provisioning twice creates each DemoAccount.user_id once and retries a missing step in `server/test/db/demo/provision.test.ts` [FR-002]

### Implementation for User Story 4

- [ ] T018 [US4] Implement `acceptsFixedCode` in `server/src/demo/policy.ts` and integrate it into 004's verify step in `server/src/auth/` (reviewed by 004) [FR-003]
- [ ] T019 [US4] Request and verify 010's suppression of emails to `DEMO_EMAIL_DOMAIN` with a `suppressed_demo` log line in `server/src/notifications/` (owned by 010) [FR-003]
- [ ] T020 [US4] Implement `pnpm demo:provision` in `server/src/demo/cli/provision.ts` per contracts/maintenance-jobs.md, refusing when demo is off or on mainnet, with the result table and audit entries [FR-001, FR-002]
- [ ] T021 [US4] Provision the three demo pairs on the hosted testnet at least three days before judging (owner F, by day 13), and record the output in the pull request [FR-002]

---

## Phase 5: User Story 1 - A judge sees money move in two minutes (Priority: P1)

**Goal**: `/demo` entry page with pair availability, one tap sign in and the account switch dialog.

**Independent Test**: quickstart.md Scenario 1.

### Implementation for User Story 1

- [ ] T022 [US1] Implement `GET /app/demo/accounts` (pairs, availability from 007, suggested pair by DemoAccount.last_assigned_at, emails, fixed code, demo values) in `server/src/demo/routes.ts` [FR-012, FR-015]
- [ ] T023 [US1] Implement `POST /app/demo/signin` (10 per minute per address, 004 `auth.createSessionForUser`, update DemoAccount.last_assigned_at, audit `demo.signin`) in `server/src/demo/routes.ts` [FR-003, FR-004]
- [ ] T024 [P] [US1] Build `client/components/demo/demo-pair-card.tsx` and `client/components/demo/switch-account-dialog.tsx` (native modal dialog per the Modern Web Guidance dialog guide) [FR-012, FR-013]
- [ ] T025 [US1] Build the entry page `client/app/(marketing)/demo/page.tsx` per contracts/ui-routes.md (steps, pairs, links with copy buttons, demo speed note, all busy and demo off states, 10 second availability refresh while visible) [FR-012 to FR-015]
- [ ] T026 [US1] Playwright judge path with two browser contexts (tutor, student), first paid minute within 20 seconds of start, pause within `PRESENCE_TIMEOUT_SECONDS` after closing the student, in `client/tests/e2e/judge-path.spec.ts` [FR-010, FR-012, SC-001]
- [ ] T027 [US1] Register a `demo.judge_path` smoke step (sign in both roles, start, wait for one paid minute, end) in `server/scripts/smoke/demo.ts` with `hostedSafe: true` [FR-012]

---

## Phase 6: User Story 2 - A judge understands what is real and sees the evidence (Priority: P1)

**Goal**: `/demo-status` with the table, guide, live status, snapshot and examples.

**Independent Test**: quickstart.md Scenario 3.

### Tests for User Story 2

- [ ] T028 [P] [US2] Drift test parsing the table in `docs/5. solution/08-real-vs-mocked-and-assumptions.md` and comparing it with `client/content/demo/real-vs-mocked.ts` (DR-047) in `client/tests/unit/real-vs-mocked.test.ts` [FR-017, SC-005]

### Implementation for User Story 2

- [ ] T029 [P] [US2] Create `client/content/demo/real-vs-mocked.ts` with the rows of the document in plain words, the single source for `/demo-status` and 003's `/security` (DR-047) [FR-016, FR-017]
- [ ] T030 [US2] Implement `GET /app/demo/snapshot` from 012's latest health document and `operationalMetrics` for pilot and demo (7 days), and 015's `productMetrics` for the all time pilot figures (DR-042), no personal data, 60 second memo, 60 per minute limit, in `server/src/demo/snapshot.ts` and `server/src/demo/routes.ts` [FR-019]
- [ ] T031 [US2] Implement `GET /app/demo/payments` (recent paid ticks from 007 whose tutor is a demo account, never pilot references, DR-048) in `server/src/demo/payments.ts` [FR-020]
- [ ] T032 [P] [US2] Build `client/components/demo/real-vs-mocked-table.tsx` (responsive table guide, words and icons for status) [FR-016]
- [ ] T033 [P] [US2] Build `client/components/demo/live-status.tsx` (reads `/health` every 30 seconds while visible, status words and icon, last success time on failure, announcement only when the status word changes) [FR-018]
- [ ] T034 [P] [US2] Build `client/components/demo/engineer-snapshot.tsx` (hub public key copy button, figures, health JSON link) rendered inside 002's `ForEngineers` component with `demo.engineers.*` strings (DR-038) [FR-019, FR-022]
- [ ] T035 [P] [US2] Build `client/components/demo/payment-examples.tsx` (table, copy buttons, demo references only) [FR-020]
- [ ] T036 [US2] Build `client/app/(marketing)/demo-status/page.tsx` as a server component with the sections in contracts/ui-routes.md, static content readable without scripts, and the guide telling judges to use one normal and one private window or two devices (DR-049), checked at 360 px [FR-016, FR-021, FR-022]
- [ ] T037 [US2] Confirm with 001 and 003 that the footer of every page links to `/demo-status` and that `/demo-status` is in `client/lighthouserc.json` [FR-021, SC-004]

---

## Phase 7: User Story 5 - Demo accounts keep working unattended through February 2027 (Priority: P2)

**Goal**: Hourly liquidity check, nightly reset, records, heartbeat and console hooks.

**Independent Test**: quickstart.md Scenario 6.

### Tests for User Story 5

- [ ] T038 [P] [US5] Unit tests for refill thresholds and amounts (tutor minutes covered, student threshold including `HUB_FEE_PPM`, target top up) in `server/test/unit/demo/refill-math.test.ts` [FR-025]
- [ ] T039 [P] [US5] Database tests that maintenance selects targets only from `demo_accounts`, re-checks `isDemoUser` before each money call, skips busy pairs, never deletes sessions or receipts, and allows only one running reset (DemoReset.kind, DemoReset.status) in `server/test/db/demo/maintenance.test.ts` [FR-026, FR-027, FR-028]

### Implementation for User Story 5

- [ ] T040 [US5] Implement `refillTutor`, `refillStudent`, `liquidityStatus`, `lastReset` with DemoReset.results entries per data-model.md AccountResult, using 006's `money.demoReturnTutorBalance` and `money.demoRefillStudent` (gateway kind `hub_refill`, demo payees only, DR-046), in `server/src/demo/maintenance.ts` [FR-025, FR-027, FR-029]
- [ ] T041 [US5] Implement `runReset` (011's `developers.closeAccount` for both demo accounts per DR-045, seed profiles via 005, full refills, dry run route, busy pair retries every 10 minutes for 2 hours, final status, audit, heartbeat) in `server/src/demo/maintenance.ts` [FR-026, FR-028, FR-029]
- [ ] T042 [US5] Register `demo.liquidity_check` (`5 * * * *`) and `demo.nightly_reset` (`DEMO_RESET_CRON`) in `server/src/demo/jobs.ts`, both skipped when demo mode is off [FR-025, FR-026, FR-031]
- [ ] T043 [US5] Verify 006's `money.demoReturnTutorBalance` and `money.demoRefillStudent` (already in 006's money service, `hub_refill` limited to demo accounts per DR-046) on fiber-forge, including the `not_demo_account` refusal for a pilot account [FR-025]
- [ ] T044 [US5] Expose `refillTutor` and `runReset` to 012's console actions and `liquidityStatus`, `lastReset` to its alert rules `demo_liquidity_low` and `demo_reset_failed` [FR-029, FR-030]

---

## Phase 8: User Story 6 - A judge checks a payment reference live (Priority: P2)

**Goal**: One tap live check against the tutor's payment account.

**Independent Test**: quickstart.md Scenario 7.

### Tests for User Story 6

- [ ] T045 [P] [US6] Unit tests for reference validation, the not in demo path making no Fiber call, status mapping, rate limit and cache in `server/test/unit/demo/payment-check.test.ts` [FR-023, FR-024]

### Implementation for User Story 6

- [ ] T046 [US6] Implement `GET /app/demo/payments/{payment_reference}` using 007's `sessions.findTickByPaymentHash` (demo tutors only) and 006's `money.invoiceStatusForTutor`, with a 20 per minute limit and 30 second cache, in `server/src/demo/payments.ts` and `server/src/demo/routes.ts` [FR-023, FR-024]
- [ ] T047 [US6] Add "Check this payment live" with a `role="status"` result to `client/components/demo/payment-examples.tsx` [FR-023]

---

## Phase 9: User Story 7 - A judge sees a no-show deposit resolve in minutes (Priority: P2)

**Goal**: The no-show path works within the demo grace and is in the guide.

**Independent Test**: quickstart.md Scenario 8.

- [ ] T048 [US7] Verify with 008 on fiber-forge that a demo booking offers its first start 2 minutes ahead (DR-025) and that student absent settles and tutor absent releases within `DEMO_NO_SHOW_GRACE_MINUTES` plus one minute, and record the run in the pull request [FR-007, FR-011]
- [ ] T049 [US7] Add the optional no-show step with the grace value from `GET /app/demo/accounts` to the guide in `client/app/(marketing)/demo-status/page.tsx` [FR-016]

---

## Phase 10: User Story 8 - A private demo pair for each judge (Priority: P3, Later)

- [ ] T050 [US8] Design private 24 hour demo pairs (creation, browser binding, expiry returning liquidity to the hub) in a follow up spec folder under `specs/` in the `dakika` repository after the hackathon (DR-050)

---

## Phase 11: Polish & Cross-Cutting Concerns

- [ ] T051 Run quickstart.md Scenario 1 with three people who did not build Dakika on fresh profiles before the freeze on 17 December and record the times [SC-001]
- [ ] T052 [P] Accessibility and 360 px pass on `/demo` and `/demo-status` (keyboard only, screen reader for copy buttons and live status, contrast) [SC-004]
- [ ] T053 Confirm with 016 on 15 December that every payment reference in `docs/8. submission/submission/04-hosted-product-and-access.md` comes from a demo account receipt and that no pilot reference is published anywhere, replacing the earlier curated pilot list (DR-048) [FR-020]
- [ ] T054 [P] Hand 016 the judge guide wording for `docs/8. submission/submission/04-hosted-product-and-access.md` (one normal and one private window, or two devices, DR-049) and the `pnpm demo:provision` script name for `server/README.md`
- [ ] T055 [US5] Implement the protected receipts check in `runReset` in `server/src/demo/maintenance.ts` (references from `GET /app/demo/payments` plus 016's evidence list resolve through 007's `sessions.findTickByPaymentHash` to the same amount before and after the run, else status `failed`), with a database test in `server/test/db/demo/maintenance.test.ts` that a reset leaves every listed demo receipt unchanged (009/FR-044, DR-048) [FR-028, FR-032]
- [ ] T056 [P] [US1] Add `POST /app/demo/signin` to the origin check test in `server/test/db/demo/signin.test.ts`, expecting 001's `403 origin_not_allowed` for a foreign `Origin` (DR-006) [FR-004]
- [ ] T057 [P] [US5] Add a database test to `server/test/db/demo/maintenance.test.ts` that a reset calls 011's `developers.closeAccount` once per idle demo account and never for a non demo account or a busy pair (DR-045) [FR-026, FR-027]

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup, Foundational**: Need 001 (config, shared, jobs) and 012's audit service (day 3).
- **US3**: Needs 007's `sessions.create` (day 4) and 008's `bookings.create` (day 6). Policy code and tests can land earlier.
- **US4**: Needs 004 sign in (day 2), 005 profiles (day 3), 006 provisioning (day 3).
- **US1**: Needs US3, US4 and 007's live session screens (day 5).
- **US2**: Needs 012's health (day 4 onward) and metrics (day 11). Static sections can ship first.
- **US5**: Needs 006's demo refill operations and 012's console hooks.
- **US6**: Needs 007 ticks and 006's invoice status read.
- **US7**: Needs 008's resolution job (day 6).
- **US8**: Later.

### User Story Dependency Graph

```
Foundational ─► US3 ─► US4 ─► US1 ─► US7
                         └─► US5
Foundational ─► US2 ─► US6
```

### Parallel Opportunities

- All client components (T014, T015, T024, T032 to T035) in parallel with server routes.
- All test tasks within a story together.
- US2 static content (T028, T029, T032, T036) in parallel with US3 and US4.

---

## Parallel Example: User Story 2

```bash
Task: "Drift test in client/tests/unit/real-vs-mocked.test.ts"
Task: "Content rows in client/content/demo/real-vs-mocked.ts"
Task: "Live status island in client/components/demo/live-status.tsx"
Task: "Engineer snapshot in client/components/demo/engineer-snapshot.tsx"
Task: "Payment examples in client/components/demo/payment-examples.tsx"
```

---

## Implementation Strategy

### MVP first, aligned with `docs/7. build-steps/03-day-by-day-plan.md`

1. **Day 5 to 6.** Setup, Foundational and US3 policy with tests, integrated into 007 and 008 as they land, so demo speed exists for internal testing.
2. **Day 7.** US2 static parts of `/demo-status` (statement, table with drift test, guide skeleton), because F21 is a Must.
3. **Day 9 (F19 day).** US4 fixed code and provisioning on testnet, demo speed visible end to end, so the fallback video on day 10 can use demo speed.
4. **Day 13 (F27 day).** US1 entry page and judge path test, US2 live sections, US5 jobs, US6 payment check, US7 verification. Provision final demo pairs.
5. **Day 14.** Polish with outside testers on fresh profiles.
6. **Day 15 to February.** Jobs keep the demo alive unattended. Only outage fixes are deployed.

### Cut order if time slips

Cut US6 (payment check, keep the static examples), then the engineers snapshot (keep the health JSON link), then one tap sign in (keep the fixed code guide). Never cut demo speed, the policy protections, the real versus mocked table or the nightly reset.

---

## Notes

- Every FR from FR-001 to FR-032 appears in at least one task. FR-032 is covered by T055.
- Tasks that change another feature's files are made as pull requests reviewed by that feature's owner, never as direct writes to its tables.
