---

description: "Task list for the tutor workspace (005)"
---

# Tasks: Tutor workspace

**Input**: Design documents from `/specs/005-tutor-workspace/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included where constitution principle IV asks for them (rate and money adjacent logic, the rule that edits never touch created sessions) and where they protect a user story (slug rules, availability, onboarding e2e). Trivial UI has none.

**Organization**: Tasks are grouped by user story so each can be built and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 to US9 from spec.md
- Paths follow plan.md, `client/README.md` and `server/README.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Module folders, dependency and config wiring for this feature. Assumes 001 has scaffolded `client/` and `server/`.

- [ ] T001 Create `server/src/tutors/` with empty `schemas.ts`, `slug.ts`, `rate.ts`, `availability.ts`, `service.ts`, `share-kit.ts`, `home.ts`, `students.ts`, `routes.ts`, and register `routes.ts` in the Fastify app under `/app` (file from 001, `server/src/app.ts`)
- [ ] T002 [P] Add `uqr` 0.1.3 to `client/package.json` with an exact pin and record it in the plan's Complexity Tracking (already listed)
- [ ] T003 [P] Add `TESTNET_RATE_MIN_USD_PER_MINUTE` and `TESTNET_RATE_MAX_USD_PER_MINUTE` from `docs/specs/constants.md`, and reads of 006's `DEMO_USD_PER_CKB` and `DEMO_KES_PER_USD`, 008's `LATE_CANCEL_WINDOW_HOURS` and `BOOKING_MAX_LEAD_HOURS`, and 001's `APP_URL`, to `server/src/config.ts` with validation at startup (coordinate with 001, which owns the file)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The table, shared schemas and the service skeleton every story uses.

- [ ] T004 Define the `tutor_profiles` table with every field, enum, default and check constraint from data-model.md TutorProfile in `server/src/db/schema/tutors.ts`
- [ ] T005 Generate the migration with drizzle-kit, including the `lower(slug)` and `lower(previous_slug)` partial unique indexes and the publish completeness check, in `server/src/db/migrations/`
- [ ] T006 [P] Write zod schemas for the owner view, PATCH body, public card, slug and `AvailabilitySchema` per contracts/rest-api.md in `server/src/tutors/schemas.ts`, exported for the client through 001's shared schema mechanism
- [ ] T007 [P] Write unit tests for rate bounds and hourly rounding (R-002, R-003) covering exact bounds, one shannon outside, hourly 15 USD to 2,500,000,000 shannons a minute, and values that do not divide by 60, in `server/test/unit/tutors/rate.test.ts`
- [ ] T008 Implement `rateBounds()` (shannon bounds from config) and `perMinuteFromHourly()` (round half up) in `server/src/tutors/rate.ts` so T007 passes
- [ ] T009 Implement the `TutorService` interface with `getTutorByUserId` and `getTutorBySlug` reading `tutor_profiles` and 006 readiness, in `server/src/tutors/service.ts`, per contracts/internal-service.md
- [ ] T010 [P] Add the typed client for every endpoint in contracts/rest-api.md in `client/lib/api/tutor.ts`
- [ ] T011 [P] Add every string from contracts/ui-routes.md to `client/messages/en.json` under `tutor.*` (DR-055) and run the banned word check from `docs/6. features/03-screens-and-copy.md` against the additions

**Checkpoint**: Table migrated, schemas shared, service readable. Stories can start.

---

## Phase 3: User Story 1 - Set up my tutor profile and get my links (Priority: P1) 🎯 MVP

**Goal**: A new tutor completes a four step wizard and sees working room and booking links (FR-001 to FR-020).

**Independent Test**: quickstart.md Scenarios 1 and 2.

### Tests for User Story 1

- [ ] T012 [P] [US1] Unit tests for slug generation and validation (pattern, accents, emoji only names, reserved words from R-005, collision numbering, random fallback) in `server/test/unit/tutors/slug.test.ts`
- [ ] T013 [P] [US1] Integration test for PATCH then publish (draft restore, `profile_incomplete`, idempotent publish calls 006 `activateTutor` exactly once, concurrent publishes of two "Amina" profiles get distinct slugs) in `server/test/integration/tutors/profile.test.ts`

### Implementation for User Story 1

- [ ] T014 [US1] Implement `generateSlug`, `validateSlug` and the reserved word list in `server/src/tutors/slug.ts` (data-model.md `slug`, `previous_slug`)
- [ ] T015 [US1] Implement `GET /app/tutor/profile` and `PATCH /app/tutor/profile` with draft creation, per field validation codes, `wizard_step`, `version` and `expected_version` handling in `server/src/tutors/routes.ts`
- [ ] T016 [US1] Implement `POST /app/tutor/profile/publish` with completeness check, slug assignment inside one transaction with retry on unique violation, `status = published`, `published_at`, and the call to 006 `activateTutor` (006/FR-010) in `server/src/tutors/routes.ts` and `server/src/tutors/service.ts`
- [ ] T017 [US1] Implement `GET /app/tutor/slug-availability` with suggestions and a 30 per minute per user rate limit in `server/src/tutors/routes.ts`
- [ ] T018 [US1] Build the wizard shell with step routing by hash, progress text and native `<progress>`, draft restore and redirect rules (FR-001, FR-012) in `client/app/tutor/setup/page.tsx`
- [ ] T019 [P] [US1] Build step 1 (display name, subjects combobox up to 3) with native validation after interaction in `client/components/tutor/wizard/step-name-subjects.tsx`
- [ ] T020 [P] [US1] Build step 2 (unit radio, amount, live per minute and per hour line via `client/lib/money.ts`, currency radio, bounds line) in `client/components/tutor/wizard/step-rate.tsx`
- [ ] T021 [P] [US1] Build step 3 (bio with counter, languages, time zone prefilled from `Intl.DateTimeFormat().resolvedOptions().timeZone` with Africa/Nairobi fallback, initials preview, Skip for now) in `client/components/tutor/wizard/step-extras.tsx`
- [ ] T022 [US1] Build step 4 (TutorCard preview, summary with edit links, Create my room with pending state and double submit protection) and the completion state with links in `client/components/tutor/wizard/step-review.tsx`
- [ ] T023 [P] [US1] Build `InitialsAvatar` (two letters, deterministic accessible background from `avatar_seed`) in `client/components/tutor/initials-avatar.tsx` (FR-051)
- [ ] T024 [US1] Write the Playwright onboarding test at 360 px that times the flow and fails above 120 seconds in `client/tests/e2e/tutor-onboarding.spec.ts` (SC-001)
- [ ] T025 [US1] Record audit `tutor.profile_published` and analytics `tutor_setup_step_completed` and `tutor_setup_published` per contracts/events.md in `server/src/tutors/routes.ts`

**Checkpoint**: A tutor can publish and see their links. Readiness shows whatever 006 returns.

---

## Phase 4: User Story 2 - See when I am ready to get paid (Priority: P1)

**Goal**: Readiness from 006 shown in words and icons, updating within 10 seconds (FR-021 to FR-023).

**Independent Test**: quickstart.md Scenario 3.

- [ ] T026 [US2] Embed 006 `getReadiness(userId)` in the owner view and map readiness to `accepting_sessions` for the public card in `server/src/tutors/service.ts`
- [ ] T027 [US2] Build `ReadinessStatus` with the state to icon and copy table, a `role="status"` text node and an indeterminate native `<progress>` in `client/components/tutor/readiness-status.tsx`
- [ ] T028 [US2] Poll `GET /app/tutor/profile` every 5 seconds until ready with a TanStack Query `refetchInterval` that returns false once `ready` or `low_capacity`, in `client/app/tutor/setup/page.tsx` and `client/app/tutor/page.tsx`
- [ ] T029 [US2] Emit analytics `tutor_ready_seen` once per tutor in `client/components/tutor/readiness-status.tsx`

**Checkpoint**: US1 and US2 deliver journey J1 end to end with a stubbed or real 006.

---

## Phase 5: User Story 3 - Share my links (Priority: P1)

**Goal**: Copy, WhatsApp, native share, QR and email signature (FR-024 to FR-029).

**Independent Test**: quickstart.md Scenario 4.

- [ ] T030 [US3] Implement `buildShareKit(profile, appUrl)` returning the fields in data-model.md ShareKit, with messages from contracts/ui-routes.md and `DEPOSIT_MINUTES` in the booking message, in `server/src/tutors/share-kit.ts`
- [ ] T031 [P] [US3] Unit test that share kit messages contain the link, the name, no banned words and no email address, and that `wa.me` URLs are correctly encoded, in `server/test/unit/tutors/share-kit.test.ts`
- [ ] T032 [US3] Implement `GET /app/tutor/share-kit` in `server/src/tutors/routes.ts`
- [ ] T033 [P] [US3] Build `CopyButton` with Invoker Commands `command="--copy"`, Async Clipboard, sibling `role="status"` bubble and the failure fallback, per research R-012, in `client/components/tutor/copy-button.tsx`
- [ ] T034 [P] [US3] Build `QrCode` rendering SVG with `uqr`, showing the URL as text, with SVG download and PNG download through canvas where supported, in `client/components/tutor/qr-code.tsx`
- [ ] T035 [US3] Build `ShareKit` (link text, copy, WhatsApp, native share gated by `navigator.canShare`, QR in `<details>`, email signature rich and plain copy) and emit `tutor_share_clicked`, in `client/components/tutor/share-kit.tsx`

**Checkpoint**: Tutors can share by every channel in the pilot.

---

## Phase 6: User Story 4 - Students see a clear tutor card (Priority: P1)

**Goal**: Public card on `/r/[slug]` and `/b/[slug]` without sign in (FR-030 to FR-034).

**Independent Test**: quickstart.md Scenario 5.

- [ ] T036 [US4] Implement `GET /app/tutors/{slug}/public` with the PublicTutorCard fields in contracts/rest-api.md (including `subject`, `display_currency`, `ready`, `card_version` for 003), previous slug resolution to `canonical_slug`, identical not found for unknown, draft and deleted, `Cache-Control` and `X-Robots-Tag: noindex`, and a 120 per minute per IP rate limit, in `server/src/tutors/routes.ts`
- [ ] T037 [US4] Build `TutorCard` with container queries, initials or photo, subjects, rate per minute and per hour via `client/lib/money.ts`, languages, bio, promise line, demo badge, not ready and bookings paused notes, and the currency toggle defaulting to KES for Africa/Nairobi, in `client/components/tutor/tutor-card.tsx`
- [ ] T038 [US4] Build the link preview image component in `client/components/tutor/og-card.tsx` and hand 007 and 008 the two `opengraph-image.tsx` files to place in `client/app/r/[slug]/` and `client/app/b/[slug]/` (Should scope)
- [ ] T039 [US4] Add `export const metadata` with `robots: { index: false }` guidance and the permanent redirect for `canonical_slug` to the 007 and 008 page owners as a shared helper `client/lib/tutor-page.ts`
- [ ] T040 [P] [US4] Add a Lighthouse CI assertion for the tutor card page (LCP under 2.5 seconds on the mobile preset) in `client/lighthouserc.json` (file owned by 001)

**Checkpoint**: The four P1 stories make the onboarding and first student contact complete.

---

## Phase 7: User Story 5 - My home screen at a glance (Priority: P2)

**Goal**: Tutor home with independent panels and empty states (FR-035 to FR-038).

**Independent Test**: quickstart.md Scenario 9 steps 1 and 2.

- [ ] T041 [US5] Implement `composeHome(userId)` calling 006 `getReadiness` and `getBalance`, 008 `listUpcomingForTutor`, 007 `listSessionsForUser` (limit 5, ended) and 009 `earnedBetween` (local midnight in the profile `time_zone` to now), each wrapped so a failure yields `{ status: "error" }`, in `server/src/tutors/home.ts`
- [ ] T042 [P] [US5] Unit test that local midnight is computed correctly for Africa/Nairobi, a UTC minus zone and a zone on a daylight saving change day, in `server/test/unit/tutors/home.test.ts`
- [ ] T043 [US5] Implement `GET /app/tutor/home` in `server/src/tutors/routes.ts`
- [ ] T044 [US5] Build the home panels with loading, empty and per panel error states and the "Try again" refetch in `client/components/tutor/home-panels.tsx`
- [ ] T045 [US5] Build the tutor home page composing ReadinessStatus, ShareKit and panels, single column on mobile and two columns from 768 px, in `client/app/tutor/page.tsx`

---

## Phase 8: User Story 6 - Edit my profile safely (Priority: P2)

**Goal**: Edits with no effect on created sessions or bookings, optimistic concurrency, one slug change (FR-018, FR-019, FR-047 to FR-050).

**Independent Test**: quickstart.md Scenarios 6 and 7.

- [ ] T046 [P] [US6] Integration test that changing `rate_per_minute` after a session (007 test double) and a booking (008 test double) froze the old rate leaves both unchanged and that a new `getTutorBySlug` returns the new rate, in `server/test/integration/tutors/edit-isolation.test.ts`
- [ ] T047 [P] [US6] Integration test for `PUT /app/tutor/slug` (success, `slug_taken` against current and previous slugs, `slug_change_used`, `version_conflict`) in `server/test/integration/tutors/slug-change.test.ts`
- [ ] T048 [US6] Implement `PUT /app/tutor/slug` setting `previous_slug` and `slug_changed_at` in one transaction, and audit entries `tutor.rate_changed` and `tutor.slug_changed`, in `server/src/tutors/routes.ts`
- [ ] T049 [US6] Build the profile edit page with sections, per section save, rate note, link name change with availability check and a native `<dialog>` confirmation, and the conflict message, in `client/app/tutor/profile/page.tsx`

---

## Phase 9: User Story 7 - Availability and late cancel policy (Priority: P3, Partial)

**Goal**: Taking bookings switch, one daily window, policy choice and snapshot for 008 (FR-042 to FR-046). Per weekday windows are Later.

**Independent Test**: quickstart.md Scenario 8.

- [ ] T050 [P] [US7] Unit tests for `checkBookable` (inside window, ending after window, crossing local midnight, paused, not ready, beyond `BOOKING_MAX_LEAD_HOURS`, next bookable start in 15 minute steps) in `server/test/unit/tutors/availability.test.ts`
- [ ] T051 [US7] Implement `checkBookable` and `nextBookableStart` using `Intl.DateTimeFormat` with the profile `time_zone` in `server/src/tutors/availability.ts`
- [ ] T052 [US7] Expose `checkBookable` and `getPolicySnapshot` on `TutorService` and add audit entries `tutor.policy_changed` and `tutor.availability_changed` in `server/src/tutors/service.ts`
- [ ] T053 [US7] Add the Bookings section (switch, one window for every day, policy radio with the `LATE_CANCEL_WINDOW_HOURS` sentence from 008, DR-013) to `client/app/tutor/profile/page.tsx`
- [ ] T054 [US7] (Later) Per weekday windows up to 3 ranges a day in `client/app/tutor/profile/page.tsx` and `AvailabilitySchema` in `server/src/tutors/schemas.ts` (FR-044)

---

## Phase 10: User Story 8 - See the students I have taught (Priority: P3, Should)

**Goal**: One row per student with totals, no contact details (FR-039 to FR-041).

**Independent Test**: quickstart.md Scenario 9 step 3.

- [ ] T055 [US8] Implement `listStudents(userId, limit, startingAfter)` joining 009 `totalsByStudent` with 008 `countsByStudentForTutor`, producing an HMAC `student_ref`, in `server/src/tutors/students.ts`
- [ ] T056 [US8] Implement `GET /app/tutor/students` with cursor pagination in `server/src/tutors/routes.ts`
- [ ] T057 [US8] Build the students page (table from 600 px, stacked cards below, Show more, empty state) in `client/app/tutor/students/page.tsx`

---

## Phase 11: User Story 9 - Upload a photo (Priority: P4, Later)

**Goal**: Square, resized, metadata free photo avatars (FR-052). Not built in the hackathon.

- [ ] T058 [US9] (Later) Add the `tutor_avatars` table per data-model.md TutorAvatar in `server/src/db/schema/tutors.ts` and request the ownership row in `docs/specs/README.md`
- [ ] T059 [US9] (Later) Implement `PUT` and `DELETE /app/tutor/avatar` and the public avatar route with re-encoding and metadata stripping in `server/src/tutors/avatar.ts`
- [ ] T060 [US9] (Later) Add upload, crop preview and remove to step 3 and the profile page in `client/components/tutor/wizard/step-extras.tsx`

---

## Phase 12: Polish & Cross-Cutting Concerns

- [ ] T061 Implement `upsertDemoProfile` (idempotent, bypasses the demo lock for the system caller only) and `deleteForUser` (tombstone keeping slugs) on `TutorService` for 013 and 004 in `server/src/tutors/service.ts`
- [ ] T062 [P] Integration test that a deleted profile's slugs stay reserved and its card returns not found in `server/test/integration/tutors/deletion.test.ts`
- [ ] T063 [P] Accessibility pass with keyboard only and screen reader on the wizard, home and card, fixing focus order and announcements in `client/components/tutor/`
- [ ] T064 [P] Mobile pass at 360 px and 200 percent text on every workspace screen in `client/app/tutor/`
- [ ] T065 Copy review of every new `tutor.*` string in `client/messages/en.json` against the banned word list
- [ ] T066 Run every quickstart.md scenario on the hosted testnet stack and record results in the pull request

---

## Phase 13: Alignment additions (appended 4 December 2026 after the consistency review)

Appended with new ids so existing ids stay stable.

- [ ] T067 [US1] Call 007 `ensureRoom(user_id)` after publish in the same idempotent step as 006 `activateTutor`, and assert one call per publish in `server/test/integration/tutors/profile.test.ts`, in `server/src/tutors/service.ts` (FR-014)
- [ ] T068 [US6] Call 013 `assertNotDemo(usrId, 'edit_profile' | 'change_rate' | 'change_slug')` before `PATCH /app/tutor/profile` and `PUT /app/tutor/slug`, mapping to `403 permission / demo_account_locked`, with a route test, in `server/src/tutors/routes.ts` (FR-057)
- [ ] T069 [P] [US5] Implement `onboardingDurations({ window, population })` for 012 from `published_at` and 004's account creation time, population resolved through 013, in `server/src/tutors/service.ts` (FR-058)
- [ ] T070 [US1] Read and write the display currency through 004's account service in the wizard step 2 save, defaulting to KES for tutors with 006's `defaultDisplayCurrency`, in `server/src/tutors/routes.ts` (FR-008, DR-010)

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1) has no dependencies inside this feature. It needs 001's scaffold.
- Foundational (Phase 2) depends on Setup and blocks every story.
- US1 needs 004 sign in and a 006 `activateTutor` that at least records the request (a stub is enough).
- US2 needs 006 readiness (stub first, real on day 3).
- US3 and US4 depend on US1 (a published profile).
- US5 needs 006 balance, 007 recent sessions, 008 upcoming bookings and 009 earnings. Panels degrade independently, so it can ship with some sources stubbed.
- US6 depends on US1. Its isolation test needs 007 and 008 freezing rates.
- US7 depends on US1. 008 consumes it.
- US8 depends on 009 totals.
- Polish depends on the stories in scope.

### Story dependency graph

```text
Setup ─► Foundational ─► US1 ─┬─► US2
                              ├─► US3
                              ├─► US4 ─► (007 /r, 008 /b pages)
                              ├─► US6
                              ├─► US7 ─► (008 booking checks)
                              ├─► US5 (needs 006, 007, 008, 009)
                              ├─► US8 (needs 009)
                              └─► US9 (Later)
```

### Requirement traceability

| Requirements | Tasks |
|---|---|
| FR-001, FR-002, FR-012 | T018, T019 to T022 |
| FR-003, FR-004, FR-009, FR-010, FR-011, FR-054 | T006, T015, T019, T021 |
| FR-005 to FR-008 | T007, T008, T015, T020 |
| FR-013, FR-014 | T013, T016 |
| FR-015 to FR-020 | T012, T014, T016, T017, T047, T048, T049 |
| FR-021 to FR-023 | T026 to T028 |
| FR-024 to FR-029 | T030 to T035 |
| FR-030 to FR-034 | T036 to T040 |
| FR-035 to FR-038 | T041 to T045 |
| FR-039 to FR-041 | T055 to T057 |
| FR-042 to FR-046 | T050 to T054 |
| FR-047 to FR-050 | T009, T046, T049 |
| FR-051 | T023 |
| FR-052 | T058 to T060 |
| FR-053 | T063, T064 |
| FR-055 | T025, T029, T035, T048, T052 |
| FR-014 (`ensureRoom`) | T016, T067 |
| FR-056 | T036 |
| FR-057 | T061, T068 |
| FR-058 | T069 |
| FR-008, FR-031 (DR-010) | T020, T037, T070 |

### Parallel Opportunities

- T002, T003 in Setup. T006, T007, T010, T011 in Foundational.
- In US1, T012 and T013 (tests), then T019, T020, T021, T023 (separate component files).
- US3 T033 and T034 alongside the server task T030.
- After US1, US3, US4, US6 and US7 can be built by different people.

## Parallel Example: User Story 1

```bash
Task: "Unit tests for slug generation and validation in server/test/unit/tutors/slug.test.ts"
Task: "Integration test for PATCH then publish in server/test/integration/tutors/profile.test.ts"
Task: "Build step 1 in client/components/tutor/wizard/step-name-subjects.tsx"
Task: "Build step 2 in client/components/tutor/wizard/step-rate.tsx"
Task: "Build step 3 in client/components/tutor/wizard/step-extras.tsx"
```

## Implementation Strategy

Aligned with `docs/7. build-steps/03-day-by-day-plan.md`.

### MVP first

1. Day 2 (with 004 sign in and the schema). Phase 1 and Phase 2.
2. Day 3 ("Tutor setup screen and profile (F02)"). US1 and US2 against 006's node provider, so "signing up as a tutor automatically produces a ready tutor node with inbound" is visible in the UI.
3. Day 4. US4 card for the room page (S5) built with 007's room page.
4. Day 7. US3 share kit and US6 edits alongside the money display work.
5. Day 9 ("Polish and pilot readiness"). US5 home, mobile and accessibility passes, the 2 minute onboarding check on a phone.
6. Day 9 to 11 if time allows. US7 policy and window (F25 Should), US8 students list.
7. Later. US7 per weekday windows, US9 photos.

### Cut order if the plan slips

Email signature snippet, link preview image, students list, availability window (keep the default window and policy), in that order. Never cut US1, US2, the copy and WhatsApp share, or the public card.

## Notes

- Tasks marked [P] touch different files and have no unfinished dependencies.
- Every task names its file. Files owned by other features (`server/src/config.ts`, `client/messages/en.json`, `client/lighthouserc.json`, the 007 and 008 route folders) are edited in coordination with their owners.
- Commit after each task or small group, with the task id in the pull request.
