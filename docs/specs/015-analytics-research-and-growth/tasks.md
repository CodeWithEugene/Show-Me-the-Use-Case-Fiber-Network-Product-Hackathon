---

description: "Task list for 015 analytics, research and growth"
---

# Tasks: Analytics, research and growth

**Input**: Design documents from `docs/specs/015-analytics-research-and-growth/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included where a defect would leak personal data, confirm someone without consent, or misstate the numbers the submission quotes (privacy filter, waitlist tokens and states, metric definitions, research consent rules). Tests are written first and must fail before implementation.

**Organization**: Tasks are grouped by user story so each story can be built and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 to US7
- Paths are real paths in `client/` and `server/` from `plan.md`

---

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create the `server/src/growth/` module files from plan.md with empty exports, and `server/test/db/growth/`
- [ ] T002 [P] Add the 015 constants from the registry `docs/specs/constants.md` (names and values exactly as listed there, DR-014) with zod validation to `server/src/config.ts` and placeholders to `server/.env.example`
- [ ] T003 [P] Add the `umami` service (official Umami 3.5.1 Postgres image pinned by digest, `DATABASE_URL` to a separate `umami` database and role, `APP_SECRET` from the vault, `restart: unless-stopped`, healthcheck, on `dakika-net` with no published ports) to `server/infra/docker-compose.yml`, and an init SQL that creates the `umami` database and role
- [ ] T004 [P] Add the public hostname `stats.dakika.codewitheugene.top` routing to `http://umami:3000` on 001's Cloudflare Tunnel and record it in `server/infra/tunnel-hostnames.md`
- [ ] T005 Verify against the Umami 3.5.1 tracker that `data-auto-track`, `data-do-not-track`, `data-exclude-search`, `umami.track(fn)` and `localStorage["umami.disabled"]` behave as research R3 and R5 assume, and record the result in `docs/7. build-steps/04-spikes-and-decisions.md`
- [ ] T006 [P] Add `NEXT_PUBLIC_UMAMI_ORIGIN` and `NEXT_PUBLIC_UMAMI_WEBSITE_ID` to `client/.env.example` and to 001's zod schema in `client/lib/env.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**CRITICAL**: No user story work can begin until this phase is complete

- [ ] T007 Define Drizzle tables `analytics_events`, `waitlist_signups`, `research_participants`, `referrals`, `offer_enrollments` with `text` prefixed primary keys (`anf_`, `wls_`, `rsp_`, `rfl_`, DR-001) and every field, enum, check and index from data-model.md, explicitly data-model.md `AnalyticsEvent.name` (taxonomy check), `AnalyticsEvent.source_event_id` (unique), `AnalyticsEvent.audience` (enum), `AnalyticsEvent.props` (strings at most 40 characters), `WaitlistSignup.email` (unique, lowercased, at most 254), `WaitlistSignup.interest` (enum), `WaitlistSignup.country` (char 2), `WaitlistSignup.status` (enum), `WaitlistSignup.confirm_token_hash` (32 bytes, unique), `WaitlistSignup.converted_role` (enum), `ResearchParticipant.code` (unique, `P` plus two or more digits), `ResearchParticipant.role`, `ResearchParticipant.channel`, `ResearchParticipant.stage` (enums), `ResearchParticipant.contact` and `ResearchParticipant.notes_location` (at most 120), `ResearchParticipant.user_id` (unique), `ResearchParticipant.debrief_payment_feel` (1 to 5), `ResearchParticipant.debrief_confused_screen` (`S1` to `S16`), `ResearchParticipant.debrief_would_use_again` and `ResearchParticipant.debrief_topup_preference` (enums), `ResearchParticipant.version`, `Referral.referred_user_id` (unique), `Referral.status`, `Referral.reward_kind`, `Referral.rejected_reason` (enums) and `OfferEnrollment.user_id` (primary key), in `server/src/db/schema/growth.ts`
- [ ] T008 Generate and commit the migration for T007 in `server/src/db/migrations/`
- [ ] T009 [P] Write the client event names and zod property schemas exactly as listed in contracts/event-taxonomy.md in `client/lib/analytics-taxonomy.ts`
- [ ] T010 [P] Write the server fact names and property schemas from contracts/event-taxonomy.md in `server/src/growth/fact-names.ts`
- [ ] T011 Register `eraseForUser` and `exportForUser` for 015 with 004's registries in `server/src/growth/index.ts`

**Checkpoint**: Schema and taxonomy exist, stories can start

---

## Phase 3: User Story 1 - Privacy safe product analytics with a named event taxonomy (Priority: P1) MVP

**Goal**: Cookieless page views and taxonomy events with no personal data

**Independent Test**: quickstart.md scenarios 1 to 4

### Tests for User Story 1

- [ ] T012 [P] [US1] Write failing tests for `toRoutePattern` over every dynamic route in the master route map, query and fragment removal, `referrerDomain`, campaign allow list mapping to `other`, property allow lists dropping unknown keys, invalid values dropping the event, and the `audience` property in `client/tests/unit/analytics.test.ts`
- [ ] T013 [P] [US1] Write failing tests for the opt out checks (Do Not Track, Global Privacy Control, `umami.disabled`) returning "do not load", and for `AnalyticsToggle` setting and clearing `umami.disabled`, in `client/tests/unit/analytics.test.ts`
- [ ] T014 [P] [US1] Write a failing Playwright test that browses home, a room link with `?ref=`, sign in start and the tutor home, captures requests to the analytics host, and asserts no `@`, `usr_`, `ses_`, `bkg_`, slug or query string appears and no cookie is set in `client/tests/e2e/waitlist.spec.ts`
- [ ] T015 [P] [US1] Write failing tests for fact writing (one row per domain event, idempotent on `source_event_id`, audience from 004 flags and 013 marker, props validated, retention job deletes old rows, `eraseForUser` deletes a user's rows) in `server/test/db/growth/facts.test.ts`

### Implementation for User Story 1

- [ ] T016 [US1] Implement `track()`, `toRoutePattern()`, `referrerDomain()`, the allow list filter and `shouldLoadAnalytics()` in `client/lib/analytics.ts`
- [ ] T017 [US1] Implement the loader (`next/script` with `lazyOnload`, `fetchPriority="low"`, data attributes and nonce from contracts/ui-routes.md) and page view on pathname change in `client/components/analytics/Analytics.tsx`, and the opt out switch in `client/components/analytics/AnalyticsToggle.tsx`
- [ ] T018 [US1] Mount `Analytics` in `client/app/(marketing)/layout.tsx`, `client/app/(app)/layout.tsx` and `client/app/(developers)/layout.tsx`, never in `client/app/(ops)/layout.tsx` (one line each in 001's layouts)
- [ ] T019 [US1] Register the `analytics` subscriber with 001's `subscribe('analytics', [...], handler)` for every server fact in contracts/event-taxonomy.md, derive `tutor_activated` (second paid session of the same tutor and student pair), and register the `growth.facts_retention` job in `server/src/growth/facts.ts`
- [ ] T020 [P] [US1] Add `cta_clicked`, `outbound_link_clicked` (including the `status_page` target) and `fee_calculator_used` call sites to the marketing components of 003 and `signin_started`, `signin_code_resent`, `signin_failed`, `signin_completed`, `signup_completed` call sites to `client/app/(app)/signin/page.tsx` and `client/app/(app)/signin/verify/page.tsx` (coordinate with 003 and 004 owners)
- [ ] T021 [US1] Ask 014 to place `AnalyticsToggle` and the analytics paragraph on the Cookie Notice, and to confirm `NEXT_PUBLIC_UMAMI_ORIGIN` is `https://stats.dakika.codewitheugene.top` in its security headers (DR-016, DR-041, tracked in 014's tasks)

**Checkpoint**: The "consent plus a handful of events" fallback from `docs/specs/README.md` is complete

---

## Phase 4: User Story 2 - Waitlist with double opt-in (Priority: P1) MVP

**Goal**: 003 can collect waitlist signups with provable consent

**Independent Test**: quickstart.md scenarios 5 to 7

### Tests for User Story 2

- [ ] T022 [P] [US2] Write failing tests for the waitlist state machine in data-model.md (identical `202` for every state, resend only after `WAITLIST_RESEND_MIN_MINUTES`, confirm only by POST with a valid unexpired token, `WAITLIST_CONFIRM_TTL_DAYS` expiry, 014 `marketing_email` grant recorded in the confirm transaction, sends skipped when `isGranted` is false, trap field stores nothing, clean up of pending rows after `WAITLIST_PENDING_PURGE_DAYS` and of withdrawn rows, conversion on `account.created`, `waitlistSignupIdForEmail` returning only confirmed signups, token stored only as a SHA-256 hash) in `server/test/db/growth/waitlist.test.ts`

### Implementation for User Story 2

- [ ] T023 [US2] Implement signup (normalising data-model.md `WaitlistSignup.email`, mapping `WaitlistSignup.source_path` to a marketing route pattern and `WaitlistSignup.campaign_source` to the allow list, storing `WaitlistSignup.consent_wording_version`, setting `WaitlistSignup.confirm_expires_at` and `WaitlistSignup.last_confirmation_sent_at`), confirm with 014's `ConsentService.record` (subject `waitlist_signup` with the `wls_` id, capture method `waitlist_form`), the `growth.waitlist_cleanup` job, `waitlistSignupIdForEmail` and `onAccountCreated` conversion setting `WaitlistSignup.converted_user_id` and `WaitlistSignup.converted_at`, in `server/src/growth/waitlist.ts`
- [ ] T024 [US2] Implement `POST /app/waitlist` and `POST /app/waitlist/confirm` with the per address limit `WAITLIST_SIGNUPS_PER_IP_PER_HOUR` in `server/src/growth/routes.ts`
- [ ] T025 [US2] Send `waitlist_confirmation` (010 hackathon scope, DR-031) through 010 with the unsubscribe URL from 014's `unsubscribeUrl(subject, "marketing_email")` pointing at 010's `/unsubscribe` (DR-033) and the one click headers, tracking disabled, per contracts/email-templates.md, in `server/src/growth/waitlist.ts`
- [ ] T026 [P] [US2] Build `WaitlistForm` (email with typo hint, interest fieldset, optional country select, consent checkbox with inline explanation, hidden trap field, live region success) in `client/components/waitlist/WaitlistForm.tsx`
- [ ] T027 [P] [US2] Build the confirm page (token read then removed with `history.replaceState`, `Referrer-Policy: no-referrer`, POST button, expired and invalid states) in `client/app/(marketing)/waitlist/confirm/page.tsx`
- [ ] T028 [P] [US2] Place a link to 010's `/unsubscribe` page (DR-033) in the confirm page's footer text and verify the one click header works end to end with 010 and 014's consent service in `client/tests/e2e/waitlist.spec.ts`
- [ ] T029 [US2] Add the Playwright waitlist flow (submit, confirmation email from the development sink, confirm, resubmit shows the same screen, unsubscribe through 010's `/unsubscribe` page) to `client/tests/e2e/waitlist.spec.ts`

**Checkpoint**: 003 can place `WaitlistForm` on `/waitlist` and any marketing page

---

## Phase 5: User Story 4 - Pilot operations (Priority: P2) MVP

Built before US3 because the pilot starts on day 10 and US3's pilot cohort depends on linked participants.

**Goal**: A consent aware participant registry, pilot tagging, survey links and a results export

**Independent Test**: quickstart.md scenarios 9 and 10

### Tests for User Story 4

- [ ] T030 [P] [US4] Write failing tests for participant rules (sequential `P` codes, consent record completeness, `named_quotes` requires `anonymous_quotes`, approved uses validated against consents, contact rejects phone numbers, `notes_location` rejects content, stages forward only and `withdrawn` terminal, optimistic `version` conflict, withdrawal clears contact and future consents and returns uses to remove, contact purge after `RESEARCH_CONTACT_RETENTION_UNTIL`, link by email stores only the user id and is unique) in `server/test/db/growth/research.test.ts`

### Implementation for User Story 4

- [ ] T031 [US4] Implement the registry service (validating data-model.md `ResearchParticipant.consent_named_quotes` requires `ResearchParticipant.consent_anonymous_quotes`, `ResearchParticipant.consent_recorded_at`, `ResearchParticipant.consent_method` and `ResearchParticipant.consent_script_version` required when any consent is true, `ResearchParticipant.contact` rejecting phone numbers, `ResearchParticipant.notes_location` rejecting `@` and digit runs over 6, `ResearchParticipant.approved_uses` labels at most 40 characters and validated against consents, `ResearchParticipant.pilot_window_start` and `ResearchParticipant.pilot_window_end` defaulting to `PILOT_WINDOW_START` and `PILOT_WINDOW_END`, `ResearchParticipant.withdrawn_at`), link and unlink through 004's user lookup, withdrawal, per participant export and the `growth.research_contact_purge` job in `server/src/growth/research.ts`
- [ ] T032 [US4] Implement the `/ops/research/*` endpoints from contracts/ops-api.md with `requireOperator`, Origin check and 012 audit entries in `server/src/growth/routes.ts`
- [ ] T033 [US4] Implement `GET /ops/research/survey-links` from configured survey addresses and channel source tags in `server/src/growth/routes.ts`
- [ ] T034 [US4] Build the research screen (banner, semantic responsive table, add and edit form, consent section, approved uses, withdraw `<dialog>`, survey links with copy, conflict message) in `client/app/(ops)/ops/research/page.tsx`
- [ ] T035 [US4] Implement the pilot report command printing stages, debrief distributions and pilot metrics as markdown without codes, contacts or ids in `server/scripts/pilot-report.ts`
- [ ] T036 [US4] Import the interview tracker kept by P during days 1 to 8 into the registry (codes, stages and consents only, no notes) using the create endpoint, and confirm the spreadsheet holds no data the registry should not

---

## Phase 6: User Story 3 - North star and supporting metrics (Priority: P2) MVP

**Goal**: The operator console and the submission show the same real numbers

**Independent Test**: quickstart.md scenario 8

### Tests for User Story 3

- [ ] T037 [P] [US3] Write failing tests on fixture data for every metric in contracts/metrics-definitions.md (paid minutes includes deposit minutes, Nairobi week boundaries, activation only at the second paid session of the same pair, exclusions of demo, internal and operator accounts, pilot cohort by linked participant and window, `null` for no data, repeat intent from debriefs) in `server/test/db/growth/metrics.test.ts`

### Implementation for User Story 3

- [ ] T038 [US3] Implement `MetricsService.productMetrics` using the owner reads listed in contracts/metrics-definitions.md in `server/src/growth/metrics.ts`
- [ ] T039 [US3] Implement `GET /ops/metrics/product` in `server/src/growth/routes.ts` and export `MetricsService` from `server/src/growth/index.ts` for 012
- [ ] T040 [US3] Build `ProductMetricsPanel` (cohort toggle, native date inputs, tiles with `<details>` definitions, Recharts weekly bar chart with a captioned data table, "No data yet" states, notes) in `client/components/metrics/ProductMetricsPanel.tsx`
- [ ] T041 [US3] Wire `pilot-report.ts` to `MetricsService` so the export and the console share one computation in `server/scripts/pilot-report.ts`

---

## Phase 7: User Story 5 - Full funnel coverage (Priority: P3) Partial

**Goal**: Booking, session, payment and developer events ship with their screens

**Independent Test**: spec US5 independent test

- [ ] T042 [P] [US5] Add `tutor_setup_completed`, `share_link_clicked` and `topup_started` call sites in the 005 and 006 screens (coordinate with owners) using `track()` from `client/lib/analytics.ts`
- [ ] T043 [P] [US5] Add `waiting_room_opened`, `session_start_clicked`, `cap_extended`, `session_end_clicked`, `receipt_viewed`, `receipt_downloaded`, `withdraw_started` call sites in the 007, 009 and 006 screens (coordinate with owners)
- [ ] T044 [P] [US5] Add `booking_started`, `booking_confirm_clicked`, `booking_cancel_clicked` call sites in the 008 screens (coordinate with owner)
- [ ] T045 [P] [US5] Add developer portal and demo events (`developer_access_enabled`, `docs_search_used`, `code_sample_copied`, `embed_snippet_copied`, `demo_guide_opened`, `demo_signin_copied`) in the 011 and 013 screens (coordinate with owners)
- [ ] T046 [US5] Subscribe to 011's internal events `api_key.created`, `webhook_endpoint.created` and `developer.first_api_call` (never delivered as webhooks, DR-044) and write the facts `api_key_created`, `webhook_endpoint_created` and `first_api_call` in `server/src/growth/facts.ts`

---

## Phase 8: User Story 6 - Founding tutor offer (Priority: P4) Later

- [ ] T047 [US6] Implement `FeeWaivers.activeWaiver` (waiving only the student's 2.5 percent fee, tutors keep 100 percent of their rate, DR-015, data-model.md `OfferEnrollment.enrolled_at`, `OfferEnrollment.waiver_starts_at`, `OfferEnrollment.waiver_ends_at`, `OfferEnrollment.revoked_at`), automatic enrolment on `tutor.ready`, waiver start on first paid session, the 006 request that sets the hub channel toward the tutor to `tlc_fee_proportional_millionths` 0 for the waiver and restores `HUB_FEE_PPM` after, and the `/ops/offers/founding` endpoints from contracts/later-offers-and-referrals.md in `server/src/growth/offers.ts`
- [ ] T048 [US6] Write tests for the `FOUNDING_TUTOR_LIMIT` cap, `FOUNDING_TUTOR_CUTOFF_DATE`, `FOUNDING_TUTOR_WAIVER_MONTHS` end date and fee frozen at session start in `server/test/db/growth/offers.test.ts`

---

## Phase 9: User Story 7 - Referral programme (Priority: P4) Later

- [ ] T049 [US7] Implement code derivation, attribution from 004's signup `referral_code`, qualification on `tutor_activated`, reward once, `REFERRAL_MAX_REWARDS`, self referral and linked account rejection, and the App and Ops endpoints from contracts/later-offers-and-referrals.md in `server/src/growth/referrals.ts`
- [ ] T050 [US7] Write tests for attribution window `REFERRAL_ATTRIBUTION_DAYS`, single reward, cap and rejection rules in `server/test/db/growth/referrals.test.ts`

---

## Phase 10: Polish and Cross-Cutting Concerns

- [ ] T051 [P] Run Lighthouse CI on `/` with and without analytics and confirm the LCP difference is under 100 ms (SC-008)
- [ ] T052 [P] Accessibility check (zero serious issues) and 360 px run for `WaitlistForm`, `/waitlist/confirm`, `/ops/research` and the metrics panel in `client/tests/e2e/waitlist.spec.ts`
- [ ] T053 [P] Run 001's `client/scripts/check-copy.ts` on the `growth` namespace of `client/messages/en.json` and review it against the glossary word list
- [ ] T054 Run the repository hygiene search from quickstart scenario 11 before the freeze
- [ ] T055 Run every quickstart scenario on the hosted testnet deployment and record results in the pull request
- [ ] T056 Write `docs/4. problem/07-research-results.md` from the pilot report output and anonymised summaries (with P, day 11 to 12)
- [ ] T057 [P] [US2] On the hosted testnet deployment, submit 20 waitlist signups to a team test inbox, measure the time from `202` to arrival of each `waitlist_confirmation` email, and record the share under 2 minutes (SC-003) in `docs/7. build-steps/04-spikes-and-decisions.md`
- [ ] T058 [P] [US1] Add a test that the deposit fact `reason` enum in `server/src/growth/fact-names.ts` equals the DR-022 list, that the `session_paused` reason enum equals 007's seven pause reasons, and that no fact is written for an event outside the master map or the requested 011 internal events in `server/test/db/growth/facts.test.ts`
- [ ] T059 [P] [US3] Test that `productMetrics` with the pilot cohort returns the values 013's public snapshot shows as `paid_session_minutes`, `pilot_paid_session_minutes` and `activated_tutors` (DR-042, FR-025) in `server/test/db/growth/metrics-snapshot.test.ts`

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup has no dependencies. T005 must finish before T016 and T017.
- Foundational depends on Setup and on 004's registries (`registerEraser`, `registerExporter`) and 001's event bus and job runner.
- US1 depends on Foundational. Its call sites in T020 need 003 and 004 screens to exist.
- US2 depends on Foundational, 010's waitlist template (requested) and 014's `ConsentService`. 003 depends on US2's `WaitlistForm`.
- US4 depends on Foundational and 004's `requireOperator`, user lookup and 012's ops shell and audit.
- US3 depends on US1 (facts for activation), US4 (pilot cohort) and the owner reads from 004, 005, 007, 008, 012 and 013.
- US5 depends on each owner's screens.
- US6 and US7 are Later and depend on US3's activation fact and 006's fee handling. No constitution amendment is needed (DR-015).

### Story dependency graph

```
Setup ──► Foundational ──► US1 ──┐
                 ├──────► US2    │
                 └──────► US4 ───┴──► US3 ──► US6, US7 (Later)
                                  US5 runs alongside owner screens
```

## Parallel Example: User Story 1

```bash
Task: "T012 privacy filter tests in client/tests/unit/analytics.test.ts"
Task: "T014 network assertion in client/tests/e2e/waitlist.spec.ts"
Task: "T015 fact tests in server/test/db/growth/facts.test.ts"
Task: "T009 client taxonomy in client/lib/analytics-taxonomy.ts"
Task: "T010 server fact names in server/src/growth/fact-names.ts"
```

## Implementation Strategy

### MVP first, matched to `docs/7. build-steps/03-day-by-day-plan.md`

1. Day 1 to 3. Setup, Foundational, US1 and US2, so 003 can go live with analytics and the waitlist ("015 before marketing goes live" in the master build order). Interviews on days 2 to 4 are tracked by P in a private spreadsheet with codes only.
2. Day 8 to 9 (pilot readiness). US4, then T036 imports the interview tracker. Participants for the pilot are linked to their accounts before day 10.
3. Day 10 (pilot). Registry and tagging in use.
4. Day 11. US3 metrics and the pilot report, feeding T056 and the submission on day 12.
5. US5 call sites land with each owner's screens through the two weeks. US6 and US7 after submission.

### If time slips

Keep US1 with the marketing funnel and sign up events and US2. Ship US4 as the registry endpoints plus `pilot-report.ts` without the screen (operators use the API with the documented curl calls). Ship US3 as the export command only, and ask 012 to show its operational metrics. Record the cut in `docs/7. build-steps/04-spikes-and-decisions.md`.

## FR traceability

| FR | Tasks |
|---|---|
| FR-001 to FR-007 | T003 to T006, T012 to T014, T016 to T018, T021 |
| FR-008, FR-009 | T015, T019, T011, T058 |
| FR-010 to FR-012 | T009, T010, T020, T042 to T046 |
| FR-013 to FR-020 | T022 to T029 |
| FR-021 to FR-027 | T019, T035, T037 to T041, T059 |
| FR-028 to FR-034 | T030 to T036 |
| FR-035 to FR-037 | T047, T048 |
| FR-038 to FR-040 | T049, T050 |
| FR-041 | T026 to T028, T034, T052, T053 |
| FR-042 | T035, T040, T056 |

## Success criteria traceability

| SC | Tasks |
|---|---|
| SC-001 | T012, T014, T054 |
| SC-002 | T009, T010, T019, T020 |
| SC-003 | T022, T057 |
| SC-004 | T037, T038 |
| SC-005 | T035, T041 |
| SC-006 | T030, T031, T034 |
| SC-007 | T054 |
| SC-008 | T017, T051 |

## Notes

- Tasks marked [P] touch different files and have no unfinished dependencies.
- Call site tasks in other features' screens are done with the owner, in the owner's pull request where possible.
- Commit after each task or logical group and link task ids in the pull request.
