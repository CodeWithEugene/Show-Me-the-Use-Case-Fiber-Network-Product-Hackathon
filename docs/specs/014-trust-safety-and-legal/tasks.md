---

description: "Task list for 014 trust, safety and legal"
---

# Tasks: Trust, safety and legal

**Input**: Design documents from `/specs/014-trust-safety-and-legal/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included for the acceptance service, consent tokens, the report state machine, rate limits and the origin guard (constitution IV, guards and authentication related flows), plus end to end checks that protect US1 to US6.

**Organization**: Grouped by user story. US1 to US6 are hackathon MVP. US7 to US11 are Later and are tasked for the roadmap, not for the 18 December submission.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US11)
- Tasks marked "coordinate with NNN" edit a file another feature owns and need that owner's review in the same pull request

## Path Conventions

Web application. `client/` (Next.js App Router) and `server/` (Fastify), per `plan.md`. CI files in `.github/` are owned by 001.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Configuration, content collection, copy keys and the inbound contacts the policies depend on

- [ ] T001 Add the 014 constants (`REPORT_RATE_LIMIT_PER_HOUR`, `REPORT_URGENT_FIRST_RESPONSE_HOURS`, `REPORT_NORMAL_FIRST_RESPONSE_HOURS`, `MATERIAL_CHANGE_NOTICE_DAYS`, `CONSENT_CHANGE_RATE_LIMIT_PER_HOUR`, `SECURITY_TXT_RENEW_DAYS`, `HSTS_MAX_AGE_SECONDS`) and the secrets `CONSENT_TOKEN_SECRET`, `PSEUDONYM_KEY` to `server/src/config.ts` and placeholders to `server/.env.example`
- [ ] T002 [P] Add `NEXT_PUBLIC_UMAMI_ORIGIN`, `NEXT_PUBLIC_SENTRY_ORIGIN`, `NEXT_PUBLIC_CALL_ORIGIN` and `CSP_REPORT_URI` (DR-016 names only, no retired origin names) to `client/.env.example` and the client env validation in `client/lib/env.ts` (coordinate with 001)
- [ ] T003 [P] Create the frontmatter schema for the `legal` collection in `client/content/legal/schema.ts` per `contracts/policy-pages.md` (cites data-model.md `PolicyDocument.slug` including `api-terms`, `PolicyDocument.version`, `PolicyDocument.review_status`, `PolicyDocument.change_summary`) and register the collection in the shared Fumadocs configuration `client/source.config.ts` (DR-054, coordinate with 003 and 011)
- [ ] T004 [P] Add all `legal.*` strings from `contracts/ui-flows.md`, including `legal.testnetBanner` with the DR-037 sentence word for word, `legal.deletion.balanceForfeit`, the API Terms agreement strings, the G2 and G3 deposit sentences and the no-show messages, to `client/messages/en.json` (next-intl, DR-055)
- [ ] T005 [P] Create zod shapes for the agreement, consent and report payloads in `server/src/legal/schemas.ts` and mirror them in `client/lib/legal/schemas.ts`
- [ ] T006 Set up Cloudflare Email Routing for `privacy@`, `safeguarding@`, `security@` and `support@dakika.codewitheugene.top` to the team inbox (DR-053, destination per PD-04) before any page shows them, and record the test emails received in `docs/specs/014-trust-safety-and-legal/compliance/contacts-verified.md` (FR-073)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tables, registry, pseudonymisation and the request guards every 014 endpoint needs

- [ ] T007 Create `policy_documents` in `server/src/db/schema/legal.ts` with a `text` primary key prefixed `pol_` (DR-001) and fields and checks from data-model.md `PolicyDocument.slug`, `PolicyDocument.acceptance_gate`, `PolicyDocument.version`, `PolicyDocument.version_major`, `PolicyDocument.version_minor`, `PolicyDocument.acceptance_kind`, `PolicyDocument.material`, `PolicyDocument.review_status`, `PolicyDocument.effective_at`, `PolicyDocument.content_sha256`, `PolicyDocument.change_summary`, plus the unique `(slug, version)` index and the immutability trigger in a drizzle migration under `server/src/db/migrations/`
- [ ] T008 Create `policy_acceptances` (`pla_` ids) and `consent_records` (`cns_` ids) in `server/src/db/schema/legal.ts` with `text` keys and `text` user references (DR-001) per data-model.md `PolicyAcceptance.user_id`, `PolicyAcceptance.user_ref_hash`, `PolicyAcceptance.kind`, `PolicyAcceptance.attestation`, `PolicyAcceptance.capture_method`, `ConsentRecord.subject_type`, `ConsentRecord.subject_id`, `ConsentRecord.subject_ref_hash`, `ConsentRecord.purpose`, `ConsentRecord.action`, `ConsentRecord.wording_version`, `ConsentRecord.capture_method`, `ConsentRecord.operator_user_id`, `ConsentRecord.evidence_note`, with their indexes and checks
- [ ] T009 [P] Create `abuse_reports` (`rpt_` ids) and `abuse_report_events` (`rpe_` ids) in `server/src/db/schema/safety.ts` with `text` keys and references (DR-001) per data-model.md `AbuseReport.id`, `AbuseReport.source`, `AbuseReport.reporter_contact_email`, `AbuseReport.category`, `AbuseReport.severity`, `AbuseReport.status`, `AbuseReport.description`, `AbuseReport.context_session_id`, `AbuseReport.context_booking_id`, `AbuseReport.context_tutor_id`, `AbuseReport.involves_minor`, `AbuseReport.legal_hold`, `AbuseReport.burst`, `AbuseReport.outcome`, `AbuseReport.external_reference`, `AbuseReport.first_response_due_at`, and the event table fields `abuse_report_events.type`, `abuse_report_events.visible_to_reporter`
- [ ] T010 Generate and apply the migration for T007 to T009 with `pnpm db:generate` and `pnpm db:migrate` in `server/src/db/migrations/`
- [ ] T011 [P] Implement the pseudonym helper `refHash(id)` over the prefixed text id (HMAC SHA-256 with `PSEUDONYM_KEY`, 64 hex characters) in `server/src/security/pseudonym.ts` with a unit test in `server/test/security/pseudonym.test.ts`
- [ ] T012 Create the policy version registry and seed in `server/src/legal/policy-registry.ts` (one entry per published file with `content_sha256`) and seed `policy_documents` from it in `server/src/db/seed/legal.ts`
- [ ] T013 Implement `server/scripts/check-policy-registry.ts` (recompute MDX body hashes, compare with the registry, enforce `material` equals minor 0, fail when `security.txt` `Expires` is within `SECURITY_TXT_RENEW_DAYS`, fail when a document lacks its testnet section) and add the `legal:check-registry` script to `server/package.json`
- [ ] T014 [P] Write failing tests for exact Origin checks against `APP_ORIGINS`, CORS credentials only for `APP_ORIGINS`, rejection of other `*.codewitheugene.top` and Vercel preview origins, Fetch Metadata rules, the exemption for 010's `/app/unsubscribe`, and no CORS headers on `/v1` (DR-052) in `server/test/security/origin.test.ts`
- [ ] T015 Implement the CORS and Fetch Metadata guard in `server/src/security/origin.ts` on top of 001's shared Origin hook and its `origin_not_allowed` code (no second Origin check or error code) per `contracts/security-headers.md` section 5 and register it in the Fastify bootstrap `server/src/app.ts` (coordinate with 001)
- [ ] T016 [P] Implement `CF-Connecting-IP` keying in `server/src/security/client-ip.ts` with a test in `server/test/security/client-ip.test.ts`
- [ ] T017 Implement the named limits `report_submit`, `consent_change`, `unsubscribe` (exported for 010's `/app/unsubscribe`) and `signup_agreement` with `@fastify/rate-limit` in `server/src/security/rate-limits.ts`, with tests including the urgent burst bypass hook in `server/test/security/rate-limits.test.ts`

**Checkpoint**: Tables exist, the registry is checked, and requests are guarded.

---

## Phase 3: User Story 1 - Read the policies (Priority: P1) MVP

**Goal**: Eight documents live at their routes with summaries, versions, draft and testnet notices.

**Independent Test**: Open `/legal` signed out at 360 px and every document per quickstart Scenario 1.

### Tests for User Story 1

- [ ] T018 [P] [US1] Write `client/tests/legal-copy.test.ts` comparing the G2 and G3 sentences in `client/content/legal/deposits-and-refunds.mdx` with `client/messages/en.json`, and the X1 sentence in `client/content/legal/testnet-demo.mdx` with `legal.testnetBanner`, failing on any difference (FR-005, SC-010)
- [ ] T019 [P] [US1] Write `client/tests/e2e/legal-pages.spec.ts` that opens every route in `contracts/policy-pages.md`, checks the draft notice, testnet notice, version, summary first, table of contents, one `h1`, renders with JavaScript disabled and runs an accessibility scan

### Implementation for User Story 1

- [ ] T020 [US1] Build `client/components/legal/PolicyLayout.tsx` with the draft notice, testnet notice, version line, "The short version", table of contents, contacts footer and print styles per `contracts/policy-pages.md` page anatomy
- [ ] T021 [US1] Build the index page `client/app/(marketing)/legal/page.tsx` listing documents with description, version, effective date and draft status
- [ ] T022 [US1] Build `client/app/(marketing)/legal/[slug]/page.tsx` with `generateStaticParams` for the nine slugs, canonical links and 404 for unknown slugs, rendering the version in force by `effective_at`
- [ ] T023 [P] [US1] Build `client/app/(marketing)/legal/[slug]/versions/page.tsx` and `client/app/(marketing)/legal/[slug]/v/[version]/page.tsx` reading `client/content/legal/archive/`, with the earlier version banner and `noindex` (FR-004, FR-011)
- [ ] T024 [P] [US1] Draft Terms of Service v1.0 covering T1 to T17 in `client/content/legal/terms.mdx`
- [ ] T025 [P] [US1] Draft Privacy Notice v1.0 covering P1 to P15, including the retention schedule from data-model.md and rights timelines from research R17, in `client/content/legal/privacy.mdx`
- [ ] T026 [P] [US1] Draft Cookie Notice v1.0 covering C1 to C7 in `client/content/legal/cookies.mdx`
- [ ] T027 [P] [US1] Draft Acceptable Use Policy v1.0 covering A1 to A7 in `client/content/legal/acceptable-use.mdx`
- [ ] T028 [P] [US1] Draft Deposits and Refunds Policy v1.0 covering D1 to D10, using the strings from T004 verbatim and naming `LATE_CANCEL_WINDOW_HOURS` in D6, in `client/content/legal/deposits-and-refunds.mdx`
- [ ] T029 [P] [US1] Draft Safeguarding Policy v1.0 with the tutor code of conduct covering S1 to S10 in `client/content/legal/safeguarding.mdx`
- [ ] T030 [P] [US1] Draft Testnet Demo Disclaimer v1.0 covering X1 to X8 in `client/content/legal/testnet-demo.mdx`
- [ ] T031 [P] [US1] Draft Responsible Disclosure covering R1 to R6 in `client/content/legal/responsible-disclosure.mdx`
- [ ] T032 [US1] Register v1.0 of all nine documents with their hashes in `server/src/legal/policy-registry.ts` and run `legal:check-registry`
- [ ] T033 [US1] Add "Legal", "Privacy", "Terms", "Report a problem" and "What is real in this demo" links to the shared footer in `client/components/layout/Footer.tsx` (coordinate with 002 and 003) (FR-009)
- [ ] T034 [US1] Run a copy review of every summary against the glossary word list and fix crypto words in `client/content/legal/*.mdx` (FR-010)
- [ ] T120 [P] [US1] Draft API Terms v1.0 covering AT1 to AT9 in `client/content/legal/api-terms.mdx` (FR-070, DR-034)
- [ ] T126 [P] [US1] Write `client/tests/legal-banned-words.test.ts` that runs 002's banned word copy check over `client/content/legal/` and every `legal.*` string in `client/messages/en.json` and fails on channel, node, invoice, wallet, token or hash anywhere outside a 002 `ForEngineers` section (FR-010, DR-038, constitution III)

**Checkpoint**: Policies are public and reviewable by the advocate.

---

## Phase 4: User Story 2 - Accept the terms and confirm age at sign up (Priority: P1) MVP

**Goal**: No account exists without an 18 plus attestation and versioned acceptances.

**Independent Test**: Quickstart Scenarios 2 and 3.

### Tests for User Story 2

- [ ] T035 [P] [US2] Write `server/test/legal/acceptance.test.ts` covering missing attestation, missing terms agreement, stale version (409 and no user), rollback of account creation on failure, idempotent double submission, `kind` matching `acceptance_kind`, and `demo_seed` capture
- [ ] T036 [P] [US2] Write `server/test/legal/consent.test.ts` covering append only grants and withdrawals, current state from the newest row, "never given" as no consent, and the operator recorded constraint for `parental_consent_minor`
- [ ] T037 [P] [US2] Write `client/tests/e2e/legal-signup.spec.ts` for the agreement step (errors after interaction, unticked optional consents, stale version reload)

### Implementation for User Story 2

- [ ] T038 [US2] Implement `currentPolicies` and `recordSignupAgreement(tx, ...)` in `server/src/legal/acceptance.service.ts`, validating against the version in force and writing data-model.md `PolicyAcceptance.attestation` and `PolicyAcceptance.capture_method` (FR-013, FR-014, FR-015)
- [ ] T039 [US2] Implement `record`, `isGranted` and current state queries in `server/src/legal/consent.service.ts` (FR-020, FR-021, FR-026)
- [ ] T040 [US2] Expose `LegalService` and `ConsentService` from `server/src/legal/index.ts` per `contracts/legal-and-consent-api.md` section 8
- [ ] T041 [US2] Implement `GET /app/legal/policies` and `GET /app/legal/status` in `server/src/legal/routes.ts`
- [ ] T042 [US2] Build `client/components/legal/SignupAgreement.tsx` with native form, fieldset, required checkboxes, help text and the error copy from `contracts/ui-flows.md` section 1 (FR-016, FR-017, FR-028)
- [ ] T043 [US2] Call `legal.recordSignupAgreement` inside 004's account creation transaction and render `SignupAgreement` for new emails in `server/src/auth/signup.ts` and `client/app/signin/verify/page.tsx`, applying the `signup_agreement` rate limit (coordinate with 004)
- [ ] T044 [US2] Seed demo account acceptances with `capture_method = demo_seed` in 013's seed `server/src/demo/seed.ts` (coordinate with 013)
- [ ] T045 [US2] Document the adults only pilot rule and the parent run account procedure in the pilot onboarding pack `docs/specs/014-trust-safety-and-legal/compliance/pilot-adults-only.md` and link it from `docs/7. build-steps/06-pilot-runbook.md` (FR-027)
- [ ] T121 [P] [US2] Write `server/test/legal/api-terms.test.ts` covering `recordPolicyAcceptance` for `api-terms` (version in force, stale version, wrong gate refused, idempotent retry, rollback with the developer access change) and `hasAcceptedCurrent` (FR-071)
- [ ] T122 [US2] Implement `recordPolicyAcceptance` and `hasAcceptedCurrent` in `server/src/legal/acceptance.service.ts` writing data-model.md `PolicyAcceptance.capture_method` as `developer_access`, and validating `PolicyDocument.acceptance_gate` (FR-070, FR-071)
- [ ] T123 [US2] Build `client/components/legal/ApiTermsAgreement.tsx` per `contracts/ui-flows.md` section 1a and call `legal.recordPolicyAcceptance` inside 004's developer access transaction in `server/src/auth/developer-access.ts` (coordinate with 004, DR-034) (FR-071)

**Checkpoint**: Sign up records age and versions atomically.

---

## Phase 5: User Story 3 - Honest disclaimer wherever money is simulated (Priority: P1) MVP

**Goal**: Every money route, download and email carries the testnet disclaimer.

**Independent Test**: Quickstart Scenario 4.

- [ ] T046 [P] [US3] Create the single money route list in `client/lib/legal/money-routes.ts` from `contracts/ui-flows.md` section 6
- [ ] T047 [P] [US3] Write `client/tests/e2e/legal-disclaimers.spec.ts` that visits every listed route with demo accounts and asserts `legal.testnetBanner` text and both links (FR-067, SC-004)
- [ ] T048 [US3] Add the extra lines for `/wallet/add` and `/wallet/withdraw` and verify the F21 banner on each listed route in `client/app/(app)/wallet/add/page.tsx`, `client/app/(app)/wallet/withdraw/page.tsx` and the other listed pages (coordinate with 006 and the banner owner)
- [ ] T049 [P] [US3] Add the disclaimer line to receipt CSV and PDF headers in `server/src/receipts/export.ts` (coordinate with 009)
- [ ] T050 [P] [US3] Add the disclaimer line and `/legal/testnet-demo` link to every email template that shows an amount in `server/src/notifications/templates/TestnetFooter.tsx` (coordinate with 010)

**Checkpoint**: The honesty rule is enforced by a test.

---

## Phase 6: User Story 4 - Security baseline and responsible disclosure (Priority: P1) MVP

**Goal**: Headers, cookies, origin rules, `security.txt` and CI scanning per `contracts/security-headers.md`.

**Independent Test**: Quickstart Scenario 5.

### Tests for User Story 4

- [ ] T051 [P] [US4] Write `client/tests/csp.test.ts` for the directive builders (Tier A nonce, Tier B, Tier C allow list rejecting wildcards and `http` origins)
- [ ] T052 [P] [US4] Write `server/scripts/check-headers.ts` that asserts every header per tier on sample routes of both hosts and add it to `server/scripts/smoke.sh`

### Implementation for User Story 4

- [ ] T053 [US4] Implement the CSP directive builders in `client/lib/legal/csp.ts`
- [ ] T054 [US4] Implement Tier A per request nonce CSP and the `x-nonce` hand off in `client/proxy.ts` for the routes in `contracts/security-headers.md` section 2 (FR-054)
- [ ] T055 [US4] Add Tier B CSP and the common headers (HSTS from `HSTS_MAX_AGE_SECONDS`, nosniff, Referrer Policy, COOP, CORP, `X-Frame-Options`, Permissions Policy, Reporting Endpoints) in `client/next.config.ts` (FR-053, FR-055)
- [ ] T056 [US4] Implement Tier C for `/embed/[sln_id]` reading the allow list of the API key that created the session link from 011's service in `client/proxy.ts` and omitting `X-Frame-Options` (DR-051, coordinate with 011) (FR-055)
- [ ] T057 [US4] Configure `@fastify/helmet`, `Cache-Control: no-store` and `Vary` for API responses in `server/src/security/headers.ts` and register in `server/src/app.ts` (coordinate with 001) (FR-053)
- [ ] T058 [US4] Verify and test the `__Secure-dakika_session` attributes (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Domain=dakika.codewitheugene.top`, DR-006) and that the partitioned embed cookie is set only inside `/embed/[sln_id]`, in 004's `server/src/auth/session-cookie.ts` with `server/test/auth/session-cookie.test.ts`, and check that sign out sends only `Clear-Site-Data: "cache"` per contracts/security-headers.md section 1 (coordinate with 004 and 011) (FR-056)
- [ ] T059 [US4] Add the WebSocket upgrade Origin check and its test in `server/src/sessions/ws.ts` and `server/test/sessions/ws-origin.test.ts` (coordinate with 007) (FR-057)
- [ ] T060 [P] [US4] Add `client/public/.well-known/security.txt` and the API route `server/src/security/security-txt.ts` with the fields in `contracts/security-headers.md` section 8 (FR-059)
- [ ] T061 [P] [US4] Extend pino `redact` paths and strip the `t` query parameter from logged URLs in `server/src/logger.ts` (coordinate with 001) (FR-060)
- [ ] T062 [P] [US4] Add `.github/dependabot.yml` entries for `/client`, `/server` and GitHub Actions (coordinate with 001) (FR-058)
- [ ] T063 [US4] Add CI jobs `audit-client`, `audit-server`, `secrets` (gitleaks pinned by digest with `.gitleaks.toml`), `policy-registry` and `copy-guarantees` to `.github/workflows/ci.yml` (coordinate with 001) (FR-058)
- [ ] T064 [US4] Deploy with `HSTS_MAX_AGE_SECONDS=300`, confirm both hosts, then set `31536000` before 13 December and record the change in `docs/7. build-steps/04-spikes-and-decisions.md`

**Checkpoint**: An external header scan passes on both hosts.

---

## Phase 7: User Story 5 - Report a problem, and the operator handles it (Priority: P2) MVP

**Goal**: Anyone can report, urgent reports alert an operator within a minute, and the operator records outcomes.

**Independent Test**: Quickstart Scenario 6.

### Tests for User Story 5

- [ ] T065 [P] [US5] Write `server/test/safety/reports-state-machine.test.ts` covering every allowed and refused transition in data-model.md, `first_response_at` on the first move, outcome and note requirements, reopen, and `legal_hold` on escalation
- [ ] T066 [P] [US5] Write `server/test/safety/reports.test.ts` covering description length, context resolution and `unknown_context`, server side `reported_user_id`, honeypot, ten minute dedupe, rate limit with urgent burst, severity derived from category, and reporter views without notes
- [ ] T067 [P] [US5] Write `client/tests/e2e/legal-report.spec.ts` for signed in and signed out submission, emergency guidance, confirmation and the rate limit message

### Implementation for User Story 5

- [ ] T068 [US5] Implement report creation in `server/src/safety/reports.service.ts`, setting data-model.md `AbuseReport.severity`, `AbuseReport.first_response_due_at`, `AbuseReport.involves_minor` and `AbuseReport.burst` (FR-038, FR-039, FR-041, FR-045, FR-047)
- [ ] T069 [US5] Implement transitions, notes and assignment with audit entries through 012's audit service in `server/src/safety/reports.service.ts` (FR-043, FR-046)
- [ ] T070 [US5] Implement `POST /app/reports`, `GET /app/reports` and `GET /app/reports/{rpt_id}` in `server/src/safety/reports.routes.ts` (FR-044)
- [ ] T071 [US5] Implement the ops endpoints in `server/src/safety/reports.ops-routes.ts` and register them on 012's ops router with `reports.read`, `reports.write` and `reports.read_sensitive` permissions (coordinate with 012)
- [ ] T072 [US5] Emit the internal `report.created` event through 001's outbox in `server/src/safety/events.ts`, so 012 raises the urgent alert and 010 sends the operator email by consuming the event, never by a direct call (DR-030, DR-044), with no description text (coordinate with 010 and 012) (FR-042)
- [ ] T073 [US5] Add a pg-boss job that alerts on reports past `first_response_due_at` without a first response in `server/src/safety/jobs.ts` (SC-007)
- [ ] T074 [US5] Build `client/components/legal/ReportForm.tsx` and `client/app/(marketing)/report/page.tsx` per `contracts/ui-flows.md` section 3, including emergency guidance and the payment note (FR-040, FR-048)
- [ ] T075 [US5] Build `client/components/legal/ReportLink.tsx` and place it in the session menu, session summary, receipt, booking detail and tutor card pages (coordinate with 005, 007, 008 and 009) (FR-033)
- [ ] T076 [US5] Render the report queue and detail as plain text with non clickable links at `client/app/(ops)/ops/reports/page.tsx` and `client/app/(ops)/ops/reports/[rpt_id]/page.tsx` (coordinate with 012)

**Checkpoint**: Reports flow end to end during the pilot.

---

## Phase 8: User Story 6 - Manage consents and see agreements (Priority: P2) MVP

**Goal**: View and withdraw consents, one click unsubscribe, export and deletion hooks.

**Independent Test**: Quickstart Scenarios 7 and 8.

### Tests for User Story 6

- [ ] T077 [P] [US6] Write `server/test/legal/consent-token.test.ts` covering `unsubscribeUrl` pointing at `/unsubscribe`, `verifyUnsubscribeToken` signature verification, constant time compare, tampering returning `null`, withdraw only scope and repeated use
- [ ] T078 [P] [US6] Write `server/test/legal/export-and-delete.test.ts` covering `exportForUser` contents, exclusion of reports about the user, and `onUserDeleted` keeping hashes (FR-062, FR-063)
- [ ] T079 [P] [US6] Write `client/tests/e2e/legal-consents.spec.ts` for the `/account/privacy` toggles, the absence of a named quotes choice and the balance forfeit line (010 tests its `/unsubscribe` page)

### Implementation for User Story 6

- [ ] T080 [US6] Implement `unsubscribeUrl(subject, purpose)` and `verifyUnsubscribeToken(t)` with `CONSENT_TOKEN_SECRET` in `server/src/legal/consent-token.ts` and export them from `server/src/legal/index.ts` (FR-023, DR-033)
- [ ] T081 [US6] Implement `GET /app/consents` and `PUT /app/consents/{purpose}` for `marketing_email` and `research_participation` in `server/src/legal/routes.ts` (FR-022)
- [ ] T082 [US6] Implement `exportForUser` and `onUserDeleted` in `server/src/legal/acceptance.service.ts` and `server/src/safety/reports.service.ts`, and call them from 004's export and deletion in `server/src/auth/account-data.ts` (coordinate with 004) (FR-062, FR-063)
- [ ] T083 [US6] Build `client/components/legal/ConsentToggles.tsx` and `client/app/(app)/account/privacy/page.tsx` per `contracts/ui-flows.md` section 4
- [ ] T084 [P] [US6] Wire 010's `/app/unsubscribe` handlers to `verifyUnsubscribeToken` and `ConsentService.record` with `capture_method` `unsubscribe_link` or `one_click` in `server/src/notifications/unsubscribe.ts` (coordinate with 010, DR-033) (FR-023)
- [ ] T085 [US6] Add `List-Unsubscribe` and `List-Unsubscribe-Post` headers and an `isGranted` check at send time for marketing and research sends in `server/src/notifications/send.ts` (coordinate with 010) (FR-024)
- [ ] T086 [US6] Record waitlist consent through `ConsentService.record` and call `carryOverFromWaitlist` at sign up in `server/src/growth/waitlist.ts` and `server/src/auth/signup.ts` (coordinate with 004 and 015) (FR-025)
- [ ] T087 [P] [US6] Implement the operator consent script in `server/scripts/record-consent.ts` with an audit entry (FR-020, FR-027)
- [ ] T124 [US6] Show `legal.deletion.balanceForfeit` on 004's deletion confirmation in `client/app/(app)/account/privacy/page.tsx` and state the forfeit and `RECORD_RETENTION_YEARS` in `client/content/legal/privacy.mdx` P9 and `client/content/legal/testnet-demo.mdx` X6 (coordinate with 004, DR-036) (FR-072)
- [ ] T125 [P] [US6] Write `server/test/notifications/consent-mid-batch.test.ts` that withdraws `marketing_email` during a batch send and asserts every later message skips the subject (coordinate with 010) (FR-024, SC-009)

**Checkpoint**: MVP complete. All hackathon scope stories work.

---

## Phase 9: User Story 7 - Accept a materially changed policy (Priority: P3) Later

- [ ] T088 [P] [US7] Write `server/test/legal/material-change.test.ts` covering pending detection, `policy_acceptance_required` on session start and booking, no effect on running sessions, and export, deletion, withdrawal and consent changes staying available
- [ ] T089 [US7] Implement `assertCurrentAcceptance` and `POST /app/legal/acceptances` in `server/src/legal/acceptance.service.ts` and `server/src/legal/routes.ts` (FR-018)
- [ ] T090 [US7] Call `assertCurrentAcceptance` in session start and booking creation in `server/src/sessions/start.ts` and `server/src/bookings/create.ts` (coordinate with 007 and 008)
- [ ] T091 [US7] Build the material change `dialog` in `client/components/legal/MaterialChangeDialog.tsx` per `contracts/ui-flows.md` section 8
- [ ] T092 [US7] Emit an internal policy change event `MATERIAL_CHANGE_NOTICE_DAYS` ahead from `server/src/legal/jobs.ts` for 010 to consume and send the notice (DR-030) (FR-019)

---

## Phase 10: User Story 8 - Safeguarding in the room (Priority: P3) Later

- [ ] T093 [US8] Create `user_blocks` per data-model.md `UserBlock.blocker_user_id` and `UserBlock.blocked_user_id` in `server/src/db/schema/safety.ts` with a migration
- [ ] T094 [P] [US8] Write `server/test/safety/blocks.test.ts` covering two directional effect, blocker only removal and invisibility
- [ ] T095 [US8] Implement `server/src/safety/blocks.service.ts`, the `/app/blocks` routes and `isBlocked` (FR-035)
- [ ] T096 [US8] Enforce `isBlocked` in room join, session start, booking creation and public API rooms in `server/src/sessions/join.ts`, `server/src/bookings/create.ts` and `server/src/public-api/rooms.ts` (coordinate with 007, 008 and 011)
- [ ] T097 [US8] Add the `safety_report` end reason and "Report or leave" dialog in `server/src/sessions/end.ts` and `client/components/legal/ReportOrLeaveDialog.tsx` (coordinate with 007) (FR-034)
- [ ] T098 [US8] Preserve presence events and session metadata under `legal_hold` in 007's retention in `server/src/sessions/retention.ts` using `SafetyService.hasOpenLegalHold` (coordinate with 007) (FR-037)
- [ ] T099 [US8] Confirm recording is disabled in the embedded call configuration in `client/components/session/CallEmbed.tsx` and document it in the Safeguarding Policy (coordinate with 007) (FR-032)
- [ ] T100 [US8] Specify parent controlled accounts with child profiles, age bands and the in product parental consent flow in a new 004 and 014 spec amendment `docs/specs/014-trust-safety-and-legal/compliance/parent-accounts-proposal.md` after the DPIA (FR-029, FR-030, FR-031)

---

## Phase 11: User Story 9 - Data rights with tracked deadlines and retention (Priority: P3) Later

- [ ] T101 [US9] Create `privacy_requests` per data-model.md `PrivacyRequest.right`, `PrivacyRequest.due_at`, `PrivacyRequest.status`, `PrivacyRequest.refusal_reason` in `server/src/db/schema/safety.ts` with a migration
- [ ] T102 [P] [US9] Write `server/test/safety/privacy-requests.test.ts` covering due dates per right and the three day alert
- [ ] T103 [US9] Implement `server/src/safety/privacy-requests.service.ts` and the ops routes (FR-064)
- [ ] T104 [US9] Implement the retention job for 014 tables and the retention hooks other owners call in `server/src/legal/retention.ts` with `server/test/legal/retention.test.ts` (FR-065)

---

## Phase 12: User Story 10 - Detect fraud and abuse (Priority: P3) Later

- [ ] T105 [US10] Capture a 30 day device signature at sign in in `server/src/auth/device-signature.ts` (coordinate with 004)
- [ ] T106 [US10] Implement self dealing, treasury abuse and account takeover rules from research R22 as pg-boss jobs creating system reports in `server/src/safety/detection.ts` with `server/test/safety/detection.test.ts` (FR-050)
- [ ] T107 [US10] Specify card testing defences with the on ramp partner in `docs/specs/014-trust-safety-and-legal/compliance/card-testing.md` (FR-051)

---

## Phase 13: User Story 11 - Pre launch compliance and mainnet roadmap (Priority: P3) Later

- [ ] T108 [US11] Appoint the data protection lead and safeguarding lead and name them on the policies in `client/content/legal/privacy.mdx` and `client/content/legal/safeguarding.mdx` (FR-036, FR-068)
- [ ] T109 [US11] Commission the Kenyan advocate review of all nine documents, record sign off in `docs/specs/014-trust-safety-and-legal/compliance/advocate-review.md`, and publish reviewed versions with `review_status: advocate_reviewed` (FR-006, FR-068)
- [ ] T110 [US11] Register with the ODPC as a data controller and file evidence in `docs/specs/014-trust-safety-and-legal/compliance/odpc-registration.md` (FR-068, FR-069)
- [ ] T111 [US11] Complete the DPIA on the Third Schedule template in `docs/specs/014-trust-safety-and-legal/compliance/dpia-v1.md`, including the regulation 26 localisation question for minors (FR-068)
- [ ] T112 [US11] Define the Certificate of Good Conduct check for tutors teaching minors in `docs/specs/014-trust-safety-and-legal/compliance/tutor-vetting.md`
- [ ] T113 [US11] Write the mainnet licensing memo (VASP Act, CBK, CMA, anti money laundering, Indonesia OJK and Bank Indonesia) with the advocate and partner shortlist in `docs/specs/014-trust-safety-and-legal/compliance/mainnet-roadmap.md`

---

## Phase 14: Polish & Cross-Cutting Concerns

- [ ] T114 Run the incident tabletop from quickstart Scenario 9 before 13 December and record notes in `docs/specs/014-trust-safety-and-legal/compliance/tabletop-2026-12.md` (FR-066, FR-068)
- [ ] T115 [P] Link `contracts/incident-response.md` from `docs/7. build-steps/09-deploy-and-operations-runbook.md` (FR-066)
- [ ] T116 [P] Confirm the real versus mocked table in `docs/5. solution/08-real-vs-mocked-and-assumptions.md` matches the Testnet Demo Disclaimer X2 and X3
- [ ] T117 Write the testnet purge procedure for 28 February 2027 in `server/scripts/testnet-purge.md` and schedule it in the operations runbook (FR-065)
- [ ] T118 Search marketing, docs and submission drafts for claims of registration, licences or review and remove them in `docs/8. submission/submission/` (FR-069)
- [ ] T119 Run every scenario in `docs/specs/014-trust-safety-and-legal/quickstart.md` against the hosted stack before the freeze on 17 December
- [ ] T127 Run the SC-002 query (every account has an `adult_18_plus` attestation and one acceptance per sign up document at the version in force) and time the sign up step (SC-003) and the report form with at least three people (SC-008), recording results in `docs/specs/014-trust-safety-and-legal/compliance/pilot-checks.md`

---

## Dependencies & Execution Order

### Phase Dependencies

```
Setup (T001-T006)
   └─► Foundational (T007-T017)
          ├─► US1 policies (T018-T034, T120, T126) ──► US2 needs v1.0 registry entries (T032)
          ├─► US2 sign up (T035-T045, T121-T123)
          ├─► US3 disclaimers (T046-T050)   needs the money screens from 006 to 009
          ├─► US4 security (T051-T064)
          ├─► US5 reports (T065-T076)       needs 012 ops router and alerts
          └─► US6 consents (T077-T087, T124, T125)   needs US2 consent service and 010's /unsubscribe
Later: US7 (needs US2), US8 (needs US5), US9 (needs US6), US10 (needs US5), US11 (independent)
Polish (T114-T119, T127) after the MVP stories
```

### User Story Dependencies

- **US1**: After Foundational. No story dependency.
- **US2**: Needs T032 (v1.0 versions registered). Uses T039 consent service.
- **US3**: Independent of other 014 stories, depends on other features' screens existing.
- **US4**: Independent. T015 and T017 from Foundational.
- **US5**: Independent of US1 to US4, needs 012's ops router and alert service.
- **US6**: Needs US2's consent service (T039, T040).

### Within Each User Story

Tests first and failing, then schema, services, routes, UI, integration with other features.

### Parallel Opportunities

- T002 to T005 in parallel. T009, T011, T014 and T016 in parallel.
- All nine policy drafts T024 to T031 and T120 in parallel (different files).
- US3, US4 and US5 can run in parallel with three people once Foundational is done.

---

## Parallel Example: User Story 1

```bash
Task: "Draft Terms of Service v1.0 in client/content/legal/terms.mdx"
Task: "Draft Privacy Notice v1.0 in client/content/legal/privacy.mdx"
Task: "Draft Deposits and Refunds Policy v1.0 in client/content/legal/deposits-and-refunds.mdx"
Task: "Draft Safeguarding Policy v1.0 in client/content/legal/safeguarding.mdx"
Task: "Write client/tests/legal-copy.test.ts"
```

## Parallel Example: User Story 5

```bash
Task: "Write server/test/safety/reports-state-machine.test.ts"
Task: "Write server/test/safety/reports.test.ts"
Task: "Write client/tests/e2e/legal-report.spec.ts"
```

---

## Implementation Strategy

### MVP first, matched to `docs/7. build-steps/03-day-by-day-plan.md`

| Day | Date | 014 work | Owner role |
|---|---|---|---|
| 2 | Sat 5 Dec | T001 to T012 with W's schema work. Registry with v1.0 placeholders marked draft | W |
| 3 | Sun 6 Dec | T035 to T043 with F01 email login, so every account from now on has acceptances | W |
| 3 to 7 | 6 to 10 Dec | T024 to T031 drafts written by P, T006 mail routing | P |
| 7 | Thu 10 Dec | T046 to T050 with F21 banners, T018 copy test | W |
| 8 | Fri 11 Dec | T014 to T017, T051 to T063 security baseline, midpoint review | F |
| 9 | Sat 12 Dec | T020 to T023, T032 to T034, T120, T126 pages live, T121 to T125, T065 to T076 report form, T077 to T087 consents, T064 HSTS raised, T114 tabletop | W, F, P |
| 10 | Sun 13 Dec | Pilot. Legal pages, agreement and report form live. Operator watches the report queue | P, F |
| 12 to 14 | 15 to 17 Dec | T115 to T119, T127, quickstart on the hosted stack, freeze | All |

**Cut order if 014 slips.** First the `/account/privacy` reports list (keep email confirmation), then archived version pages (T023), then the overdue job (T073). Never cut the policy pages, the sign up agreement, the disclaimers, the report form or the security headers.

### Incremental Delivery

1. Setup and Foundational, then US2 early so no account is created without acceptance.
2. US1 and US3 for the pilot and judges.
3. US4 and US5 before the pilot.
4. US6 with the first marketing email.
5. Later stories after the hackathon, US11 before any real money or minors.

---

## Requirement traceability

| Requirement | Tasks |
|---|---|
| FR-001, FR-002, FR-003, FR-004 | T020 to T031, T120 |
| FR-005 | T018, T028, T004 |
| FR-006 | T020, T109 |
| FR-007 | T013, T020, T024 to T031 |
| FR-008 | T019, T020 |
| FR-009 | T033 |
| FR-010 | T034, T126 |
| FR-011 | T007, T023 |
| FR-012 | T003, T013 |
| FR-013, FR-014, FR-015 | T035, T038, T043 |
| FR-016, FR-017 | T037, T042 |
| FR-018 | T088 to T091 |
| FR-019 | T092 |
| FR-020, FR-021 | T008, T036, T039, T087 |
| FR-022 | T079, T081, T083 |
| FR-023 | T077, T080, T084 |
| FR-024 | T085, T125 |
| FR-025 | T086 |
| FR-026 | T039, T025 |
| FR-027 | T042, T045, T087 |
| FR-028 | T042 |
| FR-029, FR-030, FR-031 | T100 |
| FR-032 | T029, T099 |
| FR-033 | T075 |
| FR-034 | T097 |
| FR-035 | T093 to T096 |
| FR-036 | T029, T108 |
| FR-037 | T009, T098 |
| FR-038, FR-039, FR-041 | T066, T068, T070, T074 |
| FR-040 | T074 |
| FR-042 | T072 |
| FR-043 | T065, T069 |
| FR-044 | T070 |
| FR-045 | T017, T068 |
| FR-046 | T069, T071 |
| FR-047 | T068, T076 |
| FR-048 | T074 |
| FR-049 | T017 |
| FR-050 | T106 |
| FR-051 | T107 |
| FR-052 | T027 |
| FR-053, FR-054, FR-055 | T051 to T057 |
| FR-056 | T058 |
| FR-057 | T014, T015, T059 |
| FR-058 | T062, T063 |
| FR-059 | T031, T060 |
| FR-060 | T061 |
| FR-061 | T025 |
| FR-062, FR-063 | T078, T082 |
| FR-064 | T101 to T103 |
| FR-065 | T025, T104, T117 |
| FR-066 | T114, T115 |
| FR-067 | T046 to T050 |
| FR-068 | T108 to T111, T114 |
| FR-069 | T110, T118 |
| FR-070 | T003, T007, T120, T122 |
| FR-071 | T121, T122, T123 |
| FR-072 | T004, T124 |
| FR-073 | T006 |
| SC-002, SC-003, SC-008 | T127 |
| SC-009 | T125 |

---

## Notes

- Tasks marked [P] touch different files and have no unfinished dependencies.
- Tasks that edit another feature's files need that owner's review in the same pull request.
- Legal text tasks produce drafts only. Nothing goes live as "reviewed" before T109.
- Never commit pilot consent forms or personal data. `compliance/` files hold evidence references, not the documents themselves.
