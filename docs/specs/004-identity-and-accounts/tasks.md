---

description: "Task list for 004 identity and accounts"
---

# Tasks: Identity and accounts

**Input**: Design documents from `docs/specs/004-identity-and-accounts/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Authentication is a mandatory test area under constitution principle IV, so every story that touches codes, sessions, roles or deletion has test tasks. Tests are written first and must fail before the implementation task.

**Organization**: Tasks are grouped by user story so each story can be built and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story the task belongs to (US1 to US7)
- Paths are real paths in `client/` and `server/` from `plan.md`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Module skeleton and configuration

- [ ] T001 Create the `server/src/auth/` module files listed in plan.md (empty exports) and `server/test/db/auth/` folder
- [ ] T002 [P] Add the 15 named constants registered for 004 in `docs/specs/constants.md` (names and values exactly as listed there) with defaults and zod validation to `server/src/config.ts`, read `RECORD_RETENTION_YEARS` from 009's entry rather than defining a copy, and add placeholders to `server/.env.example`
- [ ] T003 [P] Add `@fastify/cookie` (pinned exact) to `server/package.json` and register it in 001's `buildApp()` before the auth routes in `server/src/auth/routes.ts`
- [ ] T004 [P] Add `cookie`, `set-cookie`, `code`, `signup_token` and `email` paths to 001's redaction list in `server/src/platform/logger.ts` and its redaction test, verified by the log grep in T062

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tables, session lookup and guards that every story and every other feature depends on

**CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Define Drizzle tables `users`, `sign_in_codes`, `sign_in_throttles`, `auth_sessions`, `account_deletion_requests`, `data_export_requests` with every field, enum, check constraint and index from data-model.md, using prefixed `text` primary keys (`usr_`, `sic_`, `aus_`, `adr_`, `dxr_`) and no `uuid` columns (DR-001), in `server/src/db/schema/auth.ts`
- [ ] T006 Generate and commit the SQL migration for T005 in `server/src/db/migrations/`
- [ ] T007 [P] Write failing tests for token creation, hash lookup, idle and absolute expiry, shared device and operator limits, touch at most once a minute, revocation, and the cookie attributes (`__Secure-dakika_session`, `Domain=dakika.codewitheugene.top`, `Path=/`, `HttpOnly`, `Secure`, `SameSite=Lax`, cleared with the same `Domain` on sign out) in `server/test/db/auth/sessions.test.ts`
- [ ] T008 Implement session create, lookup by `SHA-256(token)`, touch, revoke one, revoke all with `revoke_reason`, storing data-model.md `auth_sessions.device_label` (at most 60 characters, no version numbers) and `auth_sessions.revoke_reason` (enum values as listed), and cookie options (`__Secure-dakika_session`, `Domain=dakika.codewitheugene.top` omitted on localhost, `Path=/`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Max-Age` rules from contracts/app-api-auth.md, DR-006) in `server/src/auth/sessions.ts`
- [ ] T009 [P] Write failing tests for `requireUser`, `requireRole`, `requireOperator`, `requireDeveloper`, suspended and deletion scheduled handling, and the Origin check (`403 origin_not_allowed`) in `server/test/db/auth/guard.test.ts`
- [ ] T010 Implement the guards (reading data-model.md `users.role` and `users.status`, sign in allowed only from `active` and `deletion_scheduled`) in `server/src/auth/guard.ts`. The Origin check is 001's shared `onRequest` hook with its shared `origin_not_allowed` code. 004 only confirms it covers `/app/*` and `/ops/*` and that the single exemption is 010's `POST /app/unsubscribe` (DR-006, DR-033)
- [ ] T011 Implement `GET /app/me` with the response shape in contracts/app-api-auth.md in `server/src/auth/routes.ts`
- [ ] T012 Export the service interface (`requireUser`, `getUser`, `getUsers`, `authenticateUpgrade`, `isSessionValid`, registries) from contracts/service-interface.md in `server/src/auth/index.ts`
- [ ] T013 [P] Implement the `useMe` TanStack Query hook, `signOut`, `isSafeReturnPath` (relative in app paths only) and a `RequireRole` client gate in `client/lib/auth.ts`
- [ ] T014 [P] Add all auth and account strings and the error code table from contracts/ui-routes.md to the `auth` and `account` namespaces of `client/messages/en.json`

**Checkpoint**: Other features can protect routes with `requireUser` and read users through `getUser`

---

## Phase 3: User Story 1 - Sign in or sign up with an email code (Priority: P1) MVP

**Goal**: Anyone can sign in or create an account with an emailed 6 digit code

**Independent Test**: quickstart.md scenarios 1 to 4

### Tests for User Story 1

- [ ] T015 [P] [US1] Write failing tests for code generation (zero padding, `SIGNIN_CODE_LENGTH`), HMAC binding of purpose and email, constant time compare, any live code accepted, others superseded on success, single use, expiry at `SIGNIN_CODE_TTL_MINUTES` in `server/test/db/auth/codes.test.ts`
- [ ] T016 [P] [US1] Write failing tests for the throttle (`SIGNIN_CODE_MAX_REQUESTS` per window, `SIGNIN_RESEND_COOLDOWN_SECONDS`, lockout after `SIGNIN_MAX_FAILED_ATTEMPTS` for `SIGNIN_LOCKOUT_MINUTES`, codes invalidated on lockout, guesses spread over many addresses still locked) in `server/test/db/auth/codes.test.ts`
- [ ] T017 [P] [US1] Write failing tests for identical `/auth/start` responses for registered and unregistered emails, and for `email_unavailable` storing no code when 010 fails in `server/test/db/auth/codes.test.ts`
- [ ] T018 [P] [US1] Write failing tests for signup token expiry at `SIGNUP_TOKEN_TTL_MINUTES`, 014 agreement errors passed through unchanged (`age_attestation_required`, `terms_agreement_required`, `policy_version_stale`) with no account created, waitlist consent carried over when a waitlist signup exists, account plus acceptances plus session created in one transaction, concurrent signup race returning the existing account, and `account.created` emitted after commit in `server/test/db/auth/signup.test.ts`

### Implementation for User Story 1

- [ ] T019 [US1] Implement email normalisation per data-model.md `users.email` (trim, lowercase, at most 254 characters, shape validation) and code issue, hash, verify and supersede per data-model.md `sign_in_codes.purpose`, `sign_in_codes.code_hmac` and `sign_in_codes.consumed_reason` in `server/src/auth/codes.ts`
- [ ] T020 [US1] Implement the throttle window, cooldown and lockout per data-model.md `sign_in_throttles.request_times`, `sign_in_throttles.failed_attempts` and `sign_in_throttles.locked_until` with `SELECT ... FOR UPDATE` in `server/src/auth/codes.ts`
- [ ] T021 [US1] Implement `POST /app/auth/start` with the per address limit `SIGNIN_IP_MAX_REQUESTS_PER_HOUR` via `@fastify/rate-limit` keyed on 001's client address, sending the code with 010's `sendCode` (purpose `sign_in`, `sourceId` the SignInCode id) and mapping `unavailable` to `email_unavailable` with no usable code stored and 012's `alerts.raise` called (FR-010), per contracts/app-api-auth.md, in `server/src/auth/routes.ts`
- [ ] T022 [US1] Implement `POST /app/auth/verify` returning `signed_in`, `needs_signup` or `deletion_scheduled`, with non digit stripping and the shared device flag in `server/src/auth/routes.ts`
- [ ] T023 [US1] Implement signup token sign and verify (HMAC with `SESSION_SECRET`) and the account creation transaction (user row, 014 `recordSignupAgreement(tx, ...)`, 015 waitlist lookup then 014 `carryOverFromWaitlist(tx, ...)`, session, time zone default and data-model.md `users.display_currency` default of `KES` for tutors and `USD` for students per FR-029 and DR-010, `account.created` through 001's `publish(tx, ...)`) in `server/src/auth/signup.ts`
- [ ] T024 [US1] Implement `POST /app/auth/signup` with the validation and errors in contracts/app-api-auth.md in `server/src/auth/routes.ts`
- [ ] T025 [P] [US1] Add the common misspelt domain list and suggestion function shared by server and client in `server/src/auth/email-domains.ts` and import it in `client/lib/auth.ts`
- [ ] T026 [US1] Build the email step (labelled `type="email"` field with `autocomplete="username"`, typo hint, shared device checkbox, busy state, errors with `aria-describedby`) in `client/app/(app)/signin/page.tsx`
- [ ] T027 [US1] Build the code step (single `inputmode="numeric"` `autocomplete="one-time-code"` field, hint above, resend countdown, lockout state, live region status, focus moves, blocked cookie check) in `client/app/(app)/signin/verify/page.tsx`
- [ ] T028 [US1] Build the new account step (role radio preselected from `as` or `next`, name, guardian fields for students, 014's `SignupAgreement` component) and the role based redirect in `client/app/(app)/signin/verify/page.tsx`
- [ ] T029 [US1] Write the Playwright flow for new tutor sign up, returning sign in with a pasted spaced code, and return to `next` after sign in in `client/tests/e2e/signin.spec.ts`
- [ ] T030 [US1] Write audit entries `auth.code_requested` (domain only), `auth.code_failed`, `auth.locked_out`, `auth.signed_in` through 012's `audit.write` in `server/src/auth/routes.ts`

**Checkpoint**: F01 acceptance criteria pass locally

---

## Phase 4: User Story 2 - Stay signed in safely, sign out and sign out everywhere (Priority: P1) MVP

**Goal**: Sessions last the right time per device type and can be revoked everywhere

**Independent Test**: quickstart.md scenario 5

### Tests for User Story 2

- [ ] T031 [P] [US2] Write failing tests for `POST /app/auth/signout` (idempotent `204`, cookie cleared, only `Clear-Site-Data: "cache"` sent) and `POST /app/auth/signout-everywhere` (all sessions revoked, other cookies get `401`) in `server/test/db/auth/sessions.test.ts`

### Implementation for User Story 2

- [ ] T032 [US2] Implement `POST /app/auth/signout` and `POST /app/auth/signout-everywhere` with the `auth.signed_out_everywhere` audit entry in `server/src/auth/routes.ts`
- [ ] T033 [US2] Implement `authenticateUpgrade` (accepting `__Secure-dakika_session` or `__Host-dakika_embed` and returning `{ userId, embedLinkId? }` from data-model.md `auth_sessions.session_link_id`) and `isSessionValid` for 007's WebSocket (refuse upgrade with `401`, close revoked sockets with `4401`) in `server/src/auth/index.ts`
- [ ] T034 [US2] Add "Sign out" and the "Sign out everywhere" native `<dialog>` confirmation, and clear the TanStack Query cache on sign out in `client/app/(app)/account/page.tsx`
- [ ] T035 [US2] Show "You have been signed out" with a sign in link when any app query returns `401`, preserving the current path as `next`, in `client/lib/auth.ts`
- [ ] T036 [US2] Add the two browser sign out everywhere and shared device cookie checks to `client/tests/e2e/signin.spec.ts`
- [ ] T068 [US2] Implement and test the embed sign in context (FR-054) with data-model.md `auth_sessions.context` and `auth_sessions.session_link_id`, the `__Host-dakika_embed` partitioned cookie, 011's `isEmbedAllowed` check and expiry at link end, in `server/src/auth/sessions.ts`, `server/src/auth/routes.ts` and `server/test/db/auth/embed-session.test.ts`

**Checkpoint**: US1 and US2 together are the MVP identity slice for day 2 of the build plan

---

## Phase 5: User Story 6 - Demo accounts sign in for judges (Priority: P2) MVP

**Goal**: 013 can plug in demo accounts with a fixed code and safe restrictions

**Independent Test**: quickstart.md scenario 9

### Tests for User Story 6

- [ ] T037 [P] [US6] Write failing tests for the demo hook (no email sent for demo emails, fixed code accepted only when demo mode is on and only for demo accounts, per email lockout not applied to the fixed code, per address limit still applied, restricted actions refused with `demo_account_restricted`) in `server/test/db/auth/demo-hook.test.ts`

### Implementation for User Story 6

- [ ] T038 [US6] Implement the `DemoAccounts` interface, default no-op and `registerDemoAccounts` in `server/src/auth/demo-hook.ts`
- [ ] T039 [US6] Call the hook in `/auth/start` and `/auth/verify`, and refuse email change, export, deletion and sign out everywhere for demo users in `server/src/auth/routes.ts`
- [ ] T040 [US6] Hide restricted controls and show the shared demo account note when `is_demo` is true in `client/app/(app)/account/page.tsx` and `client/app/(app)/account/privacy/page.tsx`

---

## Phase 6: User Story 3 - Account settings and email change (Priority: P2) MVP

**Goal**: People manage their name, currency, time zone, language and email

**Independent Test**: quickstart.md scenario 6

### Tests for User Story 3

- [ ] T041 [P] [US3] Write failing tests for `PATCH /app/account` validation (name length and control characters, IANA zone, currency, enabled locale, guardian fields students only, learner name a first name only with surnames and digits refused, learner name erased when the flag is off) in `server/test/db/auth/account.test.ts`
- [ ] T042 [P] [US3] Write failing tests for email change (code to new address through `sendCode`, taken address gets the `email_change_address_taken` notice through `sendSecurityNotice` with an identical response, old address active until confirmed, other sessions revoked, old address gets the `email_changed` notice through `sendSecurityNotice`, `email_taken` race) in `server/test/db/auth/account.test.ts`

### Implementation for User Story 3

- [ ] T043 [US3] Implement `getDisplayCurrency` and `setDisplayCurrency` from contracts/service-interface.md (DR-010) and settings update with the rules for data-model.md `users.display_name`, `users.display_currency`, `users.time_zone`, `users.language` and `users.learner_name` (first name only, DR-035), and email change start and verify using `codes.ts` with purpose `email_change` and 010's `sendSecurityNotice` kinds `email_changed` and `email_change_address_taken` (DR-030, DR-031) in `server/src/auth/account.ts`
- [ ] T044 [US3] Implement `PATCH /app/account`, `POST /app/account/email-change` and `POST /app/account/email-change/verify` in `server/src/auth/routes.ts`
- [ ] T045 [US3] Build the "Your details" form (name, currency, grouped native time zone select, language) and the change email flow in `client/app/(app)/account/page.tsx`

---

## Phase 7: User Story 4 - Operator and developer access (Priority: P2) MVP

**Goal**: Operators are granted by staff only, developers by self service, suspension works

**Independent Test**: quickstart.md scenario 7

### Tests for User Story 4

- [ ] T046 [P] [US4] Write failing tests for operator grant and revoke (role set, internal set, sessions revoked, audit actor recorded), `OPERATOR_SESSION_HOURS`, developer capability refused without a current `api_terms` acceptance and enabled with it in one transaction (DR-034), developer capability idempotency, suspend and unsuspend with `account.suspended` published in `server/test/db/auth/account.test.ts`

### Implementation for User Story 4

- [ ] T047 [US4] Implement role grant, `setInternal` (data-model.md `users.internal`, always true for operators), `suspendUser` (storing data-model.md `users.suspended_reason`, at most 200 characters, and publishing the internal `account.suspended` event), `unsuspendUser` with audit entries in `server/src/auth/admin.ts`
- [ ] T048 [US4] Implement the staff command `--email --grant|--revoke --by` calling `admin.ts` in `server/scripts/grant-operator.ts`
- [ ] T049 [US4] Implement `POST /app/account/developer` requiring the `agreement` for 014's `api_terms`, calling 014's `recordPolicyAcceptance(tx, ...)` and setting data-model.md `users.developer_enabled_at` in one transaction, passing 014's errors through, idempotent and keeping the first timestamp (DR-034, contracts/app-api-account.md) in `server/src/auth/routes.ts`
- [ ] T050 [US4] Add the operator check showing "You do not have access" for non operators to the ops shell `client/app/(ops)/layout.tsx` (001's file, coordinate with 001 and 012)
- [ ] T051 [US4] Add the "Developer access" section with 014's API Terms checkbox and the button disabled until it is ticked in `client/app/(app)/account/page.tsx`

---

## Phase 8: User Story 5 - Export my data and delete my account (Priority: P3) MVP

**Goal**: Data Protection Act access and deletion rights, with payment records kept

**Independent Test**: quickstart.md scenario 8

### Tests for User Story 5

- [ ] T052 [P] [US5] Write failing tests for export (all registered sections present, no secret fields, `DATA_EXPORT_MIN_INTERVAL_HOURS` limit, `data_export_requests` row written) in `server/test/db/auth/export.test.ts`
- [ ] T053 [P] [US5] Write failing tests for deletion (blockers from registered owners refuse with `deletion_blocked`, code confirmation, `ACCOUNT_DELETION_GRACE_DAYS` schedule, sessions revoked, cancel restores `active`, job pseudonymises the user row, calls every eraser once across retries using `erased_steps`, keeps rows referenced by payment records for `RECORD_RETENTION_YEARS`, a student with a testnet balance refused with `balance_forfeit_not_acknowledged` until acknowledged (DR-036), `account.deletion_scheduled`, `account.deletion_cancelled` and `account.deleted` published in the changing transaction with no direct 010 call (DR-030), alerts after 5 failed attempts, old email can sign up as a new account) in `server/test/db/auth/deletion.test.ts`

### Implementation for User Story 5

- [ ] T054 [US5] Implement `registerExporter` and the export assembly (including 014's `exportForUser` acceptances and consents) recording data-model.md `data_export_requests.status`, `data_export_requests.byte_size` and `data_export_requests.sections` in `server/src/auth/export.ts` and `GET /app/account/export` in `server/src/auth/routes.ts`
- [ ] T055 [US5] Implement `registerDeletionBlocker`, `registerEraser`, the state machine for data-model.md `account_deletion_requests.status` with `account_deletion_requests.erased_steps` for retries, the internal events `account.deletion_scheduled`, `account.deletion_cancelled` and `account.deleted` through 001's `publish(tx, ...)`, the balance forfeiture acknowledgement (DR-036), and the `auth.run_deletions` job registered with 001's `registerJob` in `server/src/auth/deletion.ts`
- [ ] T056 [US5] Implement `GET`, `POST` and `DELETE /app/account/deletion` and the restricted session behaviour for `deletion_scheduled` accounts in `server/src/auth/routes.ts`
- [ ] T057 [US5] Build "Download your data" and "Delete your account" (blocker list, explanation `<dialog>` with the retention line from `RECORD_RETENTION_YEARS`, the testnet balance forfeiture warning with a required "I understand" checkbox per DR-036, code step, scheduled banner with "Keep my account") in `client/app/(app)/account/privacy/page.tsx`
- [ ] T058 [US5] Add the daily cleanup job for expired codes, idle throttles and old revoked sessions in `server/src/auth/deletion.ts`

---

## Phase 9: User Story 7 - A parent or guardian pays for a minor (Priority: P3) Partial

**Goal**: Adults hold accounts, parents can pay for a child with only a first name, tutors accept safeguarding first

**Independent Test**: quickstart.md scenario 10

- [ ] T059 [P] [US7] Write failing tests for guardian fields limited to students, the `pays_for_minor OR learner_name IS NULL` constraint, erasure of the learner name when the flag is turned off, and `getUser` exposing `paysForMinor` and `learnerName` in `server/test/db/auth/signup.test.ts`
- [ ] T060 [US7] Expose data-model.md `users.pays_for_minor` and `users.learner_name` as `paysForMinor` and `learnerName` in `UserSummary` from `server/src/auth/index.ts` so 005, 007, 008 and 009 can show the learner name and 014's minor notice
- [ ] T061 [US7] Add the "Child's lessons" section with the erase on untick behaviour in `client/app/(app)/account/page.tsx`

---

## Phase 10: Polish and Cross-Cutting Concerns

- [ ] T062 [P] Run a log grep after the full test suite and the quickstart, confirming no codes, tokens, cookies or full emails appear in pino output, and fix any leak in `server/src/auth/routes.ts`
- [ ] T063 [P] Add the automated accessibility check (zero serious issues) and a 360 px viewport run for `/signin`, `/signin/verify`, `/account` and `/account/privacy` in `client/tests/e2e/account.spec.ts`
- [ ] T064 [P] Run 001's `client/scripts/check-copy.ts` on the `auth` and `account` namespaces and review them against the glossary word list (no key, wallet, seed, node, channel, CKB)
- [ ] T065 Run every scenario in `docs/specs/004-identity-and-accounts/quickstart.md` on the hosted testnet deployment and record the result in the pull request
- [ ] T066 Update `docs/5. solution/05-data-model-and-api.md` users table and auth paths to match data-model.md and contracts, if the docs owner agrees (constitution VII)
- [ ] T067 [P] Apply `@fastify/rate-limit` to every `/app/account/*` endpoint and write the audit entries `account.email_changed`, `account.developer_enabled`, `account.export_downloaded`, `account.deletion_scheduled`, `account.deletion_cancelled` and `account.deleted` through 012's `audit.write` with no codes, tokens or full emails, with tests in `server/test/db/auth/account.test.ts` (FR-051) in `server/src/auth/routes.ts`

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1) has no dependencies.
- Foundational (Phase 2) depends on Setup and blocks every story. It also unblocks 005, 006, 007, 012 and 013, which need `requireUser` and `getUser`.
- US1 needs 010's `sendCode` and 014's `recordSignupAgreement`, `carryOverFromWaitlist` and `SignupAgreement` component.
- US4 developer access needs 014's `api_terms` policy and `recordPolicyAcceptance` (DR-034). Until 014 lands, a stub that records any `api-terms` agreement keeps US4 testable. Until 014 lands, a stub that accepts any agreement with `age_attestation` and `agree_to_terms` keeps US1 testable.
- US2 depends on US1 (a session must exist to revoke).
- US6 depends on US1 and on 013 registering its implementation.
- US3, US4, US5 and US7 depend on US1 and are independent of each other.
- US3 email change notices need 010's `sendSecurityNotice` kinds `email_changed` and `email_change_address_taken`, and US5 needs 010 to consume `account.deletion_scheduled` with the `account_deletion` template. All are hackathon scope in 010 (DR-031).
- US5 erasers and blockers depend on 005, 006, 007, 008, 010, 011, 014 and 015 registering their functions. Missing registrations are skipped with a startup warning so 004 is testable alone.
- Polish depends on all stories in scope.

### Story dependency graph

```
Setup ──► Foundational ──► US1 ──► US2
                             ├──► US6 (needs 013)
                             ├──► US3
                             ├──► US4
                             ├──► US5 (needs owner erasers)
                             └──► US7 (needs 014 safeguarding, 007 check)
```

### Within each story

Tests first and failing, then tables and services, then routes, then client screens.

## Parallel Example: User Story 1

```bash
# Tests together
Task: "T015 code tests in server/test/db/auth/codes.test.ts"
Task: "T018 signup tests in server/test/db/auth/signup.test.ts"
Task: "T025 email domain suggestion list in server/src/auth/email-domains.ts"

# Client screens in parallel with the server routes once contracts are fixed
Task: "T026 email step in client/app/(app)/signin/page.tsx"
Task: "T021 POST /app/auth/start in server/src/auth/routes.ts"
```

## Implementation Strategy

### MVP first, matched to `docs/7. build-steps/03-day-by-day-plan.md`

1. Day 2 (Sat 5 Dec, F01 "Email login and the database schema"). Phases 1 and 2, then US1 and US2. Validate F01 criteria with quickstart scenarios 1 to 5.
2. Day 3 to 7. US3 (display currency is needed for F07 on day 7) and US4 (operator gate before the operator page on day 9).
3. Day 9 (pilot readiness). US5 and US7, because real pilot users and parents arrive on day 10. Run the accessibility and copy review polish tasks.
4. Day 13 (judge demo accounts, F27). US6 together with 013.
5. Day 14 (freeze). T065 on the hosted deployment.

### If time slips

Keep US1, US2, US4 operator gate and US6. Ship US5 export and deletion as an operator assisted process documented in 014's privacy notice, and US7 as the adult confirmation only. Record the cut in `docs/7. build-steps/04-spikes-and-decisions.md`.

## FR traceability

| FR | Tasks |
|---|---|
| FR-001 to FR-011 | T015 to T017, T019 to T022, T025 to T027 (FR-010 alert in T021) |
| FR-012 to FR-018 | T018, T023, T024, T028 (FR-015 internal events in T047, T055) |
| FR-019 to FR-027 | T007, T008, T009, T010, T013, T027, T031 to T036 (FR-024 in T008, T043, T047, T055) |
| FR-028 to FR-032 | T011, T041 to T045 |
| FR-033 to FR-037 | T046 to T051, T067 |
| FR-038 to FR-043 | T052 to T058 |
| FR-044 to FR-046 | T037 to T040 |
| FR-047 to FR-049 | T028, T059 to T061 |
| FR-050 | T023, T028 |
| FR-051 | T004, T030, T062, T067 |
| FR-052 | T026, T027, T063 |
| FR-053 | T014, T064 |
| FR-054 | T068 |

## Notes

- Tasks marked [P] touch different files and have no unfinished dependencies.
- Commit after each task or logical group and link task ids in the pull request.
- Stop at any checkpoint to validate a story on its own.
