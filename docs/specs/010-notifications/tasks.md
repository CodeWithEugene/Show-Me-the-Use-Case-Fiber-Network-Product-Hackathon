---

description: "Task list for 010 Notifications"
---

# Tasks: Notifications

**Input**: Design documents from `docs/specs/010-notifications/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts), [quickstart.md](quickstart.md)

**Tests**: Included where the constitution requires them (authentication codes, webhook signature verification, unsubscribe link verification through 014) and where they protect a user story (idempotency, fan out rules for money outcomes, send guards, template copy rules, ownership checks on the App API).

**Organization**: Tasks are grouped by user story so each story can be built, tested and demonstrated on its own. Stories marked Later are specified for completeness and are not built before the 18 December submission.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: The user story the task serves (US1 to US12)
- Every task names its file path. Paths follow [plan.md](plan.md) Project Structure

## Path Conventions

- Server module `server/src/notifications/`, schema in `server/src/db/`, tests in `server/test/notifications/`
- Client components in `client/components/notifications/`, screens in `client/app/account/notifications/` and `client/app/unsubscribe/`, e2e tests in `client/tests/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependencies, configuration and the sending domain. The DNS task starts on day 1 because verification can take hours.

- [ ] T001 Verify `dakika.codewitheugene.top` in Resend and add its SPF, DKIM, return path MX and `_dmarc.dakika.codewitheugene.top` (`p=none` with an aggregate report address) records in the Cloudflare zone `codewitheugene.top`, then record the records and verification date in `docs/7. build-steps/09-deploy-and-operations-runbook.md` (research R8)
- [ ] T002 [P] Turn off open and click tracking for the sending domain in the Resend dashboard, create a restricted sending key, store it as `EMAIL_PROVIDER_API_KEY` in the team vault, and note both in `docs/7. build-steps/09-deploy-and-operations-runbook.md` (research R9)
- [ ] T003 Add `resend` 6.41.0, `react-email` 6.11.18, `react` 19.3.1 and `react-dom` 19.3.1 to `server/package.json`, check whether `react-email` 6 re-exports the components and render functions, and add `@react-email/components` 1.0.12 and `@react-email/render` 2.3.1 only if it does not (research R2)
- [ ] T004 Enable `"jsx": "react-jsx"` for `server/src/notifications/templates/**/*.tsx` in `server/tsconfig.json` without changing other server files
- [ ] T005 [P] Add the 010 constants and `EMAIL_*` variables with the names and values in `docs/specs/constants.md` (`EMAIL_FROM`, `EMAIL_REPLY_TO`, `EMAIL_TRANSPORT`, `EMAIL_SENDING_ENABLED`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_PROVIDER_WEBHOOK_SECRET`, `EMAIL_MAX_SENDS_PER_SECOND` 2, `EMAIL_DAILY_QUOTA` 100, `EMAIL_SEND_RETRY_LIMIT` 5, `EMAIL_RECIPIENT_HOURLY_CAP` 20, `EMAIL_LOG_RETENTION_DAYS` 90, `NOTIFICATION_RETENTION_DAYS` 180, `BOOKING_REMINDER_OFFSETS_MINUTES` 60 and 10, `BOOKING_REMINDER_MIN_LEAD_MINUTES` 15) with zod validation to `server/src/config.ts`, reading `APP_URL`, `API_URL` and `DEMO_EMAIL_DOMAIN` from their owners' config, refusing `EMAIL_TRANSPORT=file` when `NODE_ENV=production`
- [ ] T006 [P] Add the new variables with placeholders to `server/.env.example` and `server/tmp/mail/` to `.gitignore`
- [ ] T087 Confirm Cloudflare Email Routing delivers `support@dakika.codewitheugene.top` to the team inbox (DR-053, owned by 003 and the runbook), then set `EMAIL_REPLY_TO` to that address in the server environment and record the check in `docs/7. build-steps/09-deploy-and-operations-runbook.md`, keeping the header and any `support@` text out of templates until then (FR-018)
- [ ] T088 [P] Confirm 002's banned word copy check, run in CI by 001, scans `server/src/notifications/templates/` and every `notifications.*` string in `client/messages/en.json`, and fix any hit (constitution III, DR-038, FR-012)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tables, catalogue, rendering, guarded sending, queues and the event fan out that every story needs.

**CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T007 Define enums (including the MVP `email_template` values `email_change_address_taken`, `account_deletion`, `waitlist_confirmation` and the `waitlist` category) and the four tables in `server/src/db/schema/notifications.ts` exactly as data-model.md, with every id and reference column `text` (DR-001), including `Notification.id` (`ntf_`), `Notification.user_id` (text `usr_`), `EmailMessage.user_id` (text `usr_`, nullable), `NotificationPreference.user_id` (text `usr_`), `EmailSuppression.id` (`sup_`), unique `EmailSuppression.email_hash`, `Notification.params` (jsonb, at most 4 KB), `Notification.href` (relative path check), the unique key on `Notification.user_id`, `Notification.kind` and `Notification.source_id`, the partial unread index on `Notification.read_at`, `EmailMessage.id` (`eml_`), unique `EmailMessage.idempotency_key`, unique `EmailMessage.provider_message_id`, `EmailMessage.subject` (at most 200), `EmailMessage.last_error` (at most 300), `EmailMessage.attempts` (at most `EMAIL_SEND_RETRY_LIMIT`), the check that `EmailMessage.suppress_reason` is set only for `suppressed` and `skipped`, the check on `NotificationPreference.category` (optional categories only) and no uuid column anywhere
- [ ] T008 Generate and commit the migration for T007 in `server/src/db/migrations/` with drizzle-kit and apply it locally with `pnpm db:migrate`
- [ ] T009 [P] Write the catalogue in `server/src/notifications/catalog.ts` (kinds, templates, categories, mandatory flags, channels, recipients rules, params zod schemas, `scope` of `mvp` or `later`, and the event to kind rules from contracts/events-consumed.md), rejecting `later` entries at runtime until enabled
- [ ] T010 [P] Write the English catalogue `server/src/notifications/messages/en.ts` with every string in contracts/email-templates.md, typed so a missing key fails the type check, and the translator in `server/src/notifications/i18n.ts` with `Intl.PluralRules`, `Intl.DateTimeFormat` using the recipient's `timeZone` and `timeZoneName: 'short'`, UTC fallback labelled "UTC", and 006's money formatter imported from 001's shared module for amounts in the User's display currency (KES default for tutors, USD for students, DR-010) with "(demo rate)" on testnet (research R14, R15)
- [ ] T011 [P] Write `server/src/notifications/email/provider.ts` with a `send(message)` interface, the Resend implementation passing `EmailMessage.id` as the idempotency key and tag, the `file` transport writing to `server/tmp/mail/`, and an in memory fake for tests (research R1, R19)
- [ ] T012 [P] Write the shared layout `server/src/notifications/templates/layout.tsx` (lang, title, preview, the DR-037 banner text first on testnet, one heading slot, 16 px body, 44 px buttons, logo with alt text, footer with help link and reason line, 002 colour tokens) and `server/src/notifications/email/render.tsx` returning subject, HTML and plain text (research R2, R3, R18, R20)
- [ ] T013 [P] Write `server/src/notifications/email/suppression.ts` with address normalisation, the HKDF keyed HMAC, `to_email_masked`, reserved domain checks, 013's `isDemoAccount` and any address at `DEMO_EMAIL_DOMAIN` (DR-045), and suppression lookups that let code emails through a `complaint` entry (research R11, R21, FR-009)
- [ ] T014 [P] Write `server/src/notifications/email/rate.ts` with the token bucket at `EMAIL_MAX_SENDS_PER_SECOND`, the daily quota count from `EmailMessage.status` and `EmailMessage.created_at`, and the hourly cap on `EmailMessage.to_email_hash` excluding code emails (research R7, FR-007, FR-008)
- [ ] T015 Write `server/src/notifications/email/send.ts` with the guard order (disabled, demo, reserved domain, suppression, preference when US9 exists, recipient cap, quota), forward only `EmailMessage.status` transitions from data-model.md, permanent versus temporary failure mapping (provider 4xx validation is permanent, 429 reschedules without counting `EmailMessage.attempts`, 5xx and network are temporary), and plain `EmailMessage.last_error` text
- [ ] T016 Write `server/src/notifications/email/queue.ts` creating the `notify-event`, `email-send`, `email-reminder` and `notify-prune` queues with the retry policies in research R4, and the `email-send` worker that re-renders from `EmailMessage.payload_ref` and calls T015
- [ ] T017 Write `server/src/notifications/inapp.ts` insert helper using `on conflict do nothing` on the Notification unique key
- [ ] T018 Write `server/src/notifications/events.ts` registering the `notifications` subscriber on 001's event bus for exactly the event types in contracts/events-consumed.md (including 004's internal `account.deletion_scheduled` and `account.deletion_cancelled`), enqueuing `notify-event` with `singletonKey` equal to the event id, and the worker that validates payloads, reads names, emails, locales, zones and display currency through 004, 008 and 009 services, and inserts Notification and EmailMessage rows in one transaction before enqueuing sends
- [ ] T019 Register the module in `server/src/notifications/index.ts` (Fastify plugin, workers, subscriber) and add pino redaction for the `code` key in the server logger options owned by 001
- [ ] T020 [P] Test in `server/test/notifications/idempotency.test.ts` that delivering any catalogue event twice, and calling any direct request twice, produces one Notification and one EmailMessage per recipient (FR-003, SC-003)
- [ ] T021 [P] Test in `server/test/notifications/send-guards.test.ts` every guard outcome and `EmailMessage.suppress_reason` (including a non demo user whose address is at `DEMO_EMAIL_DOMAIN`), forward only status transitions, permanent versus temporary failures, and that 429 does not consume an attempt
- [ ] T022 [P] Test in `server/test/notifications/fan-out.test.ts` that the subscriber's registered types equal the events-consumed table and that ignored events create nothing
- [ ] T023 [P] Write the template harness in `server/test/notifications/templates.test.ts` that renders every enabled catalogue template with sample params and checks whole word forbidden words (allowing only "tick up"), the testnet line first in HTML and text, `lang`, one `h1`, image alt text, link text not "click here", body font at least 16 px, and a plain text snapshot (FR-011, FR-012, FR-013, FR-051, SC-004, SC-005)

**Checkpoint**: Rows, guards, rendering and fan out work with the fake provider.

---

## Phase 3: User Story 1 - Receive a sign in code by email (Priority: P1) MVP

**Goal**: 004 sends codes through 010 and learns at once whether they went out.

**Independent Test**: Quickstart scenario 1.

- [ ] T024 [US1] Write `server/src/notifications/templates/code.tsx` for the `sign_in`, `email_change` and `deletion` purposes with subjects and previews that never contain the code, and the accessible code line from contracts/email-templates.md (FR-020)
- [ ] T025 [US1] Implement `sendCode` in `server/src/notifications/email/send.ts` and export it from `server/src/notifications/index.ts`, rendering in memory, creating `EmailMessage` in `sending`, waiting at most 1 second for a rate token, a 5 second overall timeout, returning `sent`, `suppressed` or `unavailable`, idempotent on `sourceId`, never queued (contracts/internal-service.md, FR-005, FR-006)
- [ ] T026 [US1] Test in `server/test/notifications/code-email.test.ts` the 5 second bound with a hanging fake provider, the duplicate `sourceId` path, demo and reserved domain suppression, complaint suppressed addresses still receiving codes, `quota_exhausted`, and that neither the database rows nor captured logs contain the code (authentication test area, SC-008)
- [ ] T027 [US1] Run quickstart scenario 1 against the hosted stack with 004's `POST /app/auth/start` and record the Gmail authentication results in `docs/7. build-steps/09-deploy-and-operations-runbook.md`

**Checkpoint**: Sign in works on the hosted stack with a real inbox. Target day 2 (Saturday 5 December), alongside 004's email login.

---

## Phase 4: User Story 2 - Booking confirmed with a calendar file (Priority: P1) MVP

**Goal**: Both parties get a confirmation with their own time, the deposit sentence, the calendar file and a WhatsApp share link.

**Independent Test**: Quickstart scenario 2.

- [ ] T028 [P] [US2] Write `server/src/notifications/email/links.ts` with absolute app links from `APP_URL` and the `wa.me` share link builder (research R13, FR-019, FR-023)
- [ ] T029 [P] [US2] Write `server/src/notifications/templates/booking-confirmed.tsx` with the student and tutor versions and the copy doc deposit sentence (FR-021)
- [ ] T030 [US2] Enable the `booking.created` rule in `server/src/notifications/catalog.ts` and its fan out in `server/src/notifications/events.ts`, reading the zone snapshots, names and room slug through 008's service, and attaching 008's calendar bytes as `dakika-session.ics` in `server/src/notifications/email/queue.ts` (research R12, FR-022)
- [ ] T031 [US2] Add booking confirmation cases to `server/test/notifications/templates.test.ts` covering two time zones, the WhatsApp link containing no email address, and the attachment content type

**Checkpoint**: Booking confirmation arrives for both parties. Target day 6 (Wednesday 9 December), with 008's booking page.

---

## Phase 5: User Story 3 - Know what happened to a deposit (Priority: P1) MVP

**Goal**: Both parties learn where the deposit went, by email and in app, in the copy doc's words.

**Independent Test**: Quickstart scenario 3.

- [ ] T032 [P] [US3] Write `server/src/notifications/templates/deposit-outcome.tsx` with the reason matrix in contracts/email-templates.md (FR-024)
- [ ] T033 [US3] Enable the `deposit.settled`, `deposit.released` and `booking.cancelled` rules in `server/src/notifications/catalog.ts` per the DR-022 reason table in contracts/events-consumed.md, email and in app for `student_no_show`, `tutor_no_show`, `neither_present`, `not_started`, `cancelled_in_time`, `cancelled_late` and `tutor_cancelled`, neutral in app only for `hold_lost`, `safety_release` and unknown reasons, nothing for `minute_10` and `ended_early`, and the cancelled item only to the party who did not cancel (both when `cancelled_by` is `operator`) (FR-024, FR-025)
- [ ] T034 [US3] Test the full DR-022 reason by recipient matrix plus an unknown reason in `server/test/notifications/fan-out.test.ts`, asserting exact copy doc sentences for both no-show cases and that no email is created for `minute_10`, `ended_early`, `hold_lost`, `safety_release` or an unknown reason (money outcome test area)

**Checkpoint**: Both no-show demos produce the right messages. Target day 6.

---

## Phase 6: User Story 4 - Session summary with a receipt link (Priority: P1) MVP

**Goal**: Both parties get a summary that matches the summary screen and links to the receipt.

**Independent Test**: Quickstart scenario 4.

- [ ] T035 [P] [US4] Write `server/src/notifications/templates/session-summary.tsx` with tutor and student versions and the zero minutes case (FR-026)
- [ ] T036 [US4] Enable the `receipt.ready` rule in `server/src/notifications/catalog.ts`, reading duration, minutes, deposit minutes, total, fee and received amount from 009's receipt summary service without recomputing, and storing only ids in `EmailMessage.payload_ref`
- [ ] T037 [US4] Add a test in `server/test/notifications/fan-out.test.ts` that the figures in the rendered summary equal 009's summary values for a fixture session, and that no payment reference appears

**Checkpoint**: Summary emails match S11. Target day 7 (Thursday 10 December), with 009's receipts.

---

## Phase 7: User Story 5 - In app notification centre (Priority: P1) MVP

**Goal**: A bell with an unread count, a list, mark read and mark all read.

**Independent Test**: Quickstart scenario 5 and the Playwright test.

- [ ] T038 [US5] Add list with cursor, unread count, mark read and mark all read with the `before` bound to `server/src/notifications/inapp.ts`, rendering `title` and `body` on read from `Notification.kind` and `Notification.params` in the viewer's language and currency (FR-034, FR-036)
- [ ] T039 [US5] Add the routes in contracts/app-api.md (`GET /app/notifications`, `GET /app/notifications/unread-count`, `POST /app/notifications/{ntf_id}/read`, `POST /app/notifications/read-all`) with zod schemas, session auth and rate limits in `server/src/notifications/routes.ts`
- [ ] T040 [US5] Test in `server/test/notifications/inapp-api.test.ts` ownership (another user's `ntf_` id gives 404), cursor ordering, idempotent mark read, and that read-all leaves items newer than `before` unread (FR-037)
- [ ] T041 [P] [US5] Add typed calls for the four routes to `client/lib/api.ts`
- [ ] T042 [P] [US5] Add the `notifications` namespace (bell labels, empty, error, unread label, live region text) to `client/messages/en.json`
- [ ] T043 [US5] Build `client/components/notifications/notification-list.tsx` with the list, unread labels, relative times in `<time>`, empty, first load skeleton, error with "Try again", "Show older" and "Mark all as read" per contracts/ui.md
- [ ] T044 [US5] Build `client/components/notifications/notification-bell.tsx` with the popover trigger, count in the accessible name, `9+` cap, guarded anchor positioning with the bottom sheet fallback, focus to heading on open and back to the bell on close, one polite live region on count increases, and TanStack Query polling at 60 seconds and on focus (research R16, FR-033, FR-035, FR-052)
- [ ] T045 [US5] Mount the bell in the signed in app header component owned by 002 and 001's app route group layout under `client/app/`, excluding marketing, legal, auth, live room and ops routes
- [ ] T046 [US5] Write `client/tests/notifications.spec.ts` (Playwright) covering 360 px width, keyboard only open, activate and close, focus return, and the badge clearing after "Mark all as read"

**Checkpoint**: The F15 in app deposit message is visible. Target day 7, polish on day 9 with the accessibility pass.

---

## Phase 8: User Story 6 - Emails that arrive and are tracked (Priority: P2) Partial

**Goal**: Operators see every email's fate (MVP). Bounces and complaints suppress addresses (Later).

**Independent Test**: Quickstart scenario 6, then the US6 Later row.

- [ ] T047 [US6] Export `listEmailMessages` and `emailStats` from `server/src/notifications/index.ts` for 012, returning `EmailMessage.to_email_masked` and never `EmailMessage.to_email` (FR-044, SC-010) (MVP)
- [ ] T048 [US6] Write `server/src/notifications/email/provider-events.ts` for `POST /hooks/email` with Svix to Standard Webhooks header mapping, `standardwebhooks` verification with `EMAIL_PROVIDER_WEBHOOK_SECRET`, the 5 minute timestamp window, forward only updates of `EmailMessage.status`, `EmailMessage.bounce_type` and `EmailMessage.delivered_at`, and EmailSuppression inserts with `EmailSuppression.reason` per contracts/provider-webhook.md (FR-045, FR-046) (Later)
- [ ] T049 [US6] Test in `server/test/notifications/provider-events.test.ts` a valid event, a forged signature, a stale timestamp, a duplicate, an out of order event and an unknown message id (webhook signing test area) (Later)
- [ ] T050 [US6] Add `suppressAddress` and `unsuppressAddress` with `EmailSuppression.created_by` to `server/src/notifications/email/suppression.ts` and export them for 012, and `getCodeDeliveryStatus` for 004 to `server/src/notifications/index.ts` (Later)
- [ ] T051 [US6] Raise 012 alerts from `server/src/notifications/email/queue.ts` on a scheduled check for bounce rate over 4 percent, complaint rate over 0.1 percent, clustered failures and quota over 80 percent (FR-047) (Later)

---

## Phase 8b: User Story 12 - Waitlist confirmation and one click unsubscribe (Priority: P2) MVP

**Goal**: 015 can send a waitlist confirmation, and anyone can stop product update emails from `/unsubscribe` without signing in (DR-031, DR-033).

**Independent Test**: Quickstart scenario 8.

- [ ] T080 [P] [US12] Write `server/src/notifications/templates/waitlist-confirmation.tsx` with the 015 copy, the confirm button, the lifetime in days and the unsubscribe footer per contracts/email-templates.md (FR-054)
- [ ] T081 [US12] Implement `sendWaitlistConfirmation` in `server/src/notifications/email/send.ts` and export it from `server/src/notifications/index.ts`, with the confirm link held only in memory, idempotent on the `wls_` `sourceId`, the 5 second bound, and quota deferral like optional categories (contracts/internal-service.md, FR-054)
- [ ] T082 [US12] Write `server/src/notifications/email/unsubscribe.ts` with the `GET` and `POST /app/unsubscribe` handlers (verify with 014's `ConsentService.verifyUnsubscribeToken`, record `marketing_email` withdrawals with 014's `ConsentService.record` and `captureMethod` `unsubscribe_link` or `one_click`, RFC 8058 form body, no Origin check on the `POST`, 10 requests per minute per address) and register them in `server/src/notifications/routes.ts` per contracts/app-api.md (FR-055)
- [ ] T083 [US12] Add `List-Unsubscribe` and `List-Unsubscribe-Post` headers and the footer unsubscribe link from 014's `unsubscribeUrl` for `waitlist_confirmation` in `server/src/notifications/email/links.ts` (FR-018, FR-054)
- [ ] T084 [P] [US12] Build the signed out `client/app/unsubscribe/page.tsx` (native form, polite status region, `Referrer-Policy: no-referrer`) per contracts/ui.md and add its strings to the `unsubscribe` namespace in `client/messages/en.json` (FR-055)
- [ ] T085 [US12] Test in `server/test/notifications/unsubscribe.test.ts` with a fake of 014's consent service a valid link, a tampered link, an unknown purpose, a repeated `POST`, the RFC 8058 form body recording `one_click`, and `GET` never changing state (FR-055)
- [ ] T086 [US12] Test in `server/test/notifications/waitlist-confirmation.test.ts` one email per `sourceId`, the unsubscribe headers present, no tracking, the confirm link absent from EmailMessage rows, job data and captured logs, and suppression at `DEMO_EMAIL_DOMAIN` (FR-054, SC-008)

**Checkpoint**: The waitlist can open before the marketing site goes live, with a working unsubscribe.

---

## Phase 9: User Story 7 - Booking reminders (Priority: P2) Later

**Goal**: Reminders at the agreed offsets, never after a cancellation.

**Independent Test**: Quickstart US7 row.

- [ ] T052 [P] [US7] Write `server/src/notifications/templates/booking-reminder.tsx`
- [ ] T053 [US7] Schedule `email-reminder` jobs keyed `{bkg_id}:{offset}` from the `booking.created` rule in `server/src/notifications/events.ts` at each `BOOKING_REMINDER_OFFSETS_MINUTES` offset (60, 10) before `start_at`, skipping offsets whose send time is under `BOOKING_REMINDER_MIN_LEAD_MINUTES` away, cancel them on `booking.cancelled`, `deposit.settled` and `deposit.released`, and add the worker in `server/src/notifications/email/queue.ts` that re-reads the booking through 008 and marks rows `skipped` when it is no longer confirmed at the same `start_at` (FR-030, DR-026, DR-030)
- [ ] T054 [US7] Test in `server/test/notifications/fan-out.test.ts` a booking 90 minutes ahead (jobs at 60 and 10 minutes, none at 24 hours), a booking 20 minutes ahead (both offsets too close, no job), a demo slot 2 minutes ahead (no job), a cancelled booking (jobs removed, nothing sent), a redelivered `booking.created` (no duplicate jobs) and a changed `start_at` (row `skipped`)

---

## Phase 10: User Story 8 - Account and money lifecycle emails (Priority: P2) Later

**Goal**: Welcome, ready to get paid, money added and withdrawal sent, all labelled as testnet.

**Independent Test**: Quickstart US8 row.

- [ ] T055 [P] [US8] Write `server/src/notifications/templates/welcome.tsx` (tutor and student versions) and `server/src/notifications/templates/tutor-ready.tsx` with the WhatsApp share link (FR-027, FR-028)
- [ ] T056 [P] [US8] Write `server/src/notifications/templates/money-added.tsx` and `server/src/notifications/templates/withdrawal-sent.tsx` with the masked phone and the simulated M-Pesa sentence (FR-029, FR-017)
- [ ] T057 [US8] Enable the `account.created`, `tutor.ready`, `topup.completed` and `withdrawal.completed` rules in `server/src/notifications/catalog.ts` and extend `server/test/notifications/fan-out.test.ts` for them

---

## Phase 11: User Story 9 - Choose which emails to get (Priority: P2) Later

**Goal**: Optional categories can be turned off in settings or by one click.

**Independent Test**: Quickstart US9 row.

- [ ] T058 [US9] Write `server/src/notifications/preferences.ts` reading and upserting `NotificationPreference.email_enabled` and `NotificationPreference.updated_via`, refusing mandatory categories, and add the preference guard to `server/src/notifications/email/send.ts` (FR-039, FR-040)
- [ ] T059 [US9] Add the `email_category:{category}` purpose branch to `server/src/notifications/email/unsubscribe.ts` (links from 014's `unsubscribeUrl`, verified with 014's `verifyUnsubscribeToken`, mandatory categories refused) and `List-Unsubscribe` and `List-Unsubscribe-Post` headers for optional categories in `server/src/notifications/email/links.ts` (FR-041, FR-042)
- [ ] T060 [US9] Add `GET` and `PUT /app/notification-preferences` to `server/src/notifications/routes.ts` and route category purposes of `GET` and `POST /app/unsubscribe` to `server/src/notifications/preferences.ts` per contracts/app-api.md
- [ ] T061 [US9] Extend `server/test/notifications/unsubscribe.test.ts` with a valid category link, a mandatory category link, the RFC 8058 form body for a category, and that a turned off category still creates the in app item
- [ ] T062 [P] [US9] Build the preferences form in `client/app/account/notifications/page.tsx` per contracts/ui.md
- [ ] T063 [P] [US9] Extend `client/app/unsubscribe/page.tsx` with the category wording "Stop {category name} emails" per contracts/ui.md

---

## Phase 12: User Story 10 - Security and developer notices (Priority: P2) Partial, security notices MVP

**Goal**: Email change, taken address and deletion notices (MVP, DR-031), then API key and webhook failure notices (Later), all without secrets.

**Independent Test**: Quickstart scenario 7, then the US10 developer row.

- [ ] T064 [P] [US10] Write `server/src/notifications/templates/email-changed.tsx` (old and new versions) and `server/src/notifications/templates/account-deletion.tsx` (scheduled and cancelled versions, quoting `RECORD_RETENTION_YEARS`) per contracts/email-templates.md (FR-031) (MVP)
- [ ] T065 [P] [US10] Write `server/src/notifications/templates/api-key-created.tsx` and `server/src/notifications/templates/webhook-failing.tsx` (Later)
- [ ] T066 [US10] Implement `sendSecurityNotice` (`email_changed`, `email_change_address_taken`) in `server/src/notifications/index.ts` (MVP) and `sendDeveloperNotice` with the one per endpoint per day key for `webhook_failing` (Later) (FR-031, FR-032)
- [ ] T067 [US10] Test in `server/test/notifications/idempotency.test.ts` that a repeated `sendSecurityNotice` with the same `sourceId` sends nothing (MVP), that the API key notice never contains more than the visible prefix and that a second webhook failing request on the same day sends nothing (Later)
- [ ] T077 [P] [US10] Write `server/src/notifications/templates/email-change-address-taken.tsx` with no detail about the other account per contracts/email-templates.md (FR-031) (MVP)
- [ ] T078 [US10] Enable the `account.deletion_scheduled` and `account.deletion_cancelled` rules in `server/src/notifications/catalog.ts` and their fan out in `server/src/notifications/events.ts`, reading the address with 004's `getEmailForNotification` and sending the matching `account_deletion` version (FR-031, DR-030) (MVP)
- [ ] T079 [US10] Test in `server/test/notifications/security-notices.test.ts` both `email_changed` recipients, the taken address notice having no `user_id`, no Notification and no account detail, both deletion versions from events, and a redelivered deletion event sending nothing (MVP)

---

## Phase 13: User Story 11 - Ready for Kiswahili and Bahasa Indonesia (Priority: P3) Later

**Goal**: A new language needs strings only.

**Independent Test**: Quickstart US11 row.

- [ ] T068 [US11] Add per key English fallback with one warning per missing key to `server/src/notifications/i18n.ts` and a test locale fixture in `server/test/notifications/fixtures/xx.ts` (FR-050)
- [ ] T069 [US11] Test in `server/test/notifications/templates.test.ts` that every MVP template and in app kind renders fully from the test locale, plural rules included

---

## Phase 14: Polish & Cross-Cutting Concerns

- [ ] T070 Implement `eraseForUser` and `exportForUser` in `server/src/notifications/index.ts` per data-model.md retention and erasure (delete Notification and NotificationPreference rows, clear `EmailMessage.to_email`, mark queued rows `skipped` with reason `erased`) and test them in `server/test/notifications/idempotency.test.ts` (FR-048) (MVP, 004 calls it)
- [ ] T071 Register the daily `notify-prune` cron in `server/src/notifications/email/queue.ts` deleting Notification rows after `NOTIFICATION_RETENTION_DAYS`, EmailMessage rows after `EMAIL_LOG_RETENTION_DAYS`, and clearing `EmailMessage.to_email` at final status plus 7 days (FR-038, FR-049)
- [ ] T072 [P] Add `server/scripts/notifications-replay.ts` and the `notifications:replay` script in `server/package.json` that re-delivers a stored event by `evt_` id to the `notifications` subscriber only, refused in production, for quickstart scenario 2
- [ ] T073 [P] Run the manual rendering check of the four MVP emails in Gmail web, Gmail Android, Outlook web and Apple Mail iOS in light and dark mode, and a mail tester run for a sign in code, recording results in `docs/7. build-steps/05-testing-plan.md` (SC-009)
- [ ] T074 [P] Check that every 010 name and value in `server/src/config.ts` and `server/.env.example` matches the 010 section and environment table of `docs/specs/constants.md` (DR-014), and fail review on any retired name
- [ ] T075 Run the full quickstart MVP scenarios on the hosted testnet stack including scenarios 7 and 8, timing the 60 second event to message bound, and the secret search from "Before the freeze" in quickstart.md (SC-001, SC-002, SC-008)
- [ ] T076 Update `docs/specs/010-notifications/` artifacts for any divergence found while building, per principle VII

---

## Dependencies & Execution Order

### Phase Dependencies

```
Setup (T001 to T006)
   └─► Foundational (T007 to T023)
          ├─► US1 sign in code ──────────────── day 2
          ├─► US2 booking confirmed ─┐
          ├─► US3 deposit outcome ───┼──────── day 6 (needs 008 events)
          ├─► US4 session summary ───┘──────── day 7 (needs 009 receipt.ready)
          ├─► US5 notification centre ──────── day 7, polished day 9
          ├─► US12 waitlist and unsubscribe ─── with 015's waitlist, before the marketing site goes live
          ├─► US6 MVP part (T047) ──────────── with 012, day 9
          ├─► US10 MVP part (T064, T066, T067, T077 to T079) with 004's account settings, day 9
          └─► Later stories US6 rest, US7, US8, US9, US10 developer part, US11 (after the submission)
Polish T070 with 004 deletion, T071 to T075 days 11 to 14
```

### User Story Dependencies

* **US1** depends only on Foundational and 004's `/auth/start`. T018 (event fan out) is not needed for US1, so US1 can start as soon as T007 to T016 and T019 are done.
* **US2, US3, US4** depend on Foundational (including T018) and on the owning features emitting their events (008 for US2 and US3, 009 for US4). They are independent of each other.
* **US5** depends on T017 and on at least one of US2 to US4 producing items to show. Its client tasks can be built against fixtures earlier.
* **US12** depends on Foundational and 014's `ConsentService` (`unsubscribeUrl`, `verifyUnsubscribeToken`, `record`). 015's waitlist depends on T081.
* **US10 MVP part** depends on Foundational (including T018 for the deletion events) and on 004 calling `sendSecurityNotice` and emitting the deletion events.
* **US6 Later** depends on US1 being live. **US7** depends on US2 and the `booking.created` rule (no call from 008). **US9** must land before any optional email is sent to pilot users at volume. **US10** depends on 004 settings and 011 keys and webhooks.

### Within Each User Story

* Templates and links before catalogue rules, catalogue rules before tests that assert fan out.
* Server routes before client calls.

### Parallel Opportunities

* Setup T002, T005, T006 together after T001 is started.
* Foundational T009 to T014 together, then T020 to T023 together.
* Templates T029, T032, T035 can be written in parallel once T012 exists.
* Client T041 and T042 in parallel with server T038 and T039.

## Parallel Example: Foundational

```text
Task: "T009 catalogue in server/src/notifications/catalog.ts"
Task: "T010 English catalogue and translator in server/src/notifications/messages/en.ts and server/src/notifications/i18n.ts"
Task: "T011 provider in server/src/notifications/email/provider.ts"
Task: "T012 layout and render in server/src/notifications/templates/layout.tsx and server/src/notifications/email/render.tsx"
Task: "T013 suppression in server/src/notifications/email/suppression.ts"
Task: "T014 rate limits in server/src/notifications/email/rate.ts"
```

## Parallel Example: User Story 5

```text
Task: "T041 typed calls in client/lib/api.ts"
Task: "T042 notifications namespace in client/messages/en.json"
Task: "T038 list and render on read in server/src/notifications/inapp.ts"
```

## Implementation Strategy

### MVP first (matches `docs/7. build-steps/03-day-by-day-plan.md`)

1. Day 1. T001 and T002, because DNS verification can take hours.
2. Day 2. T003 to T016, T019, then US1 (T024 to T027) together with 004's email login. Stop and validate quickstart scenario 1 on the hosted stack.
3. Days 3 to 5. T017, T018, T020 to T023 while the money layer and sessions are built.
4. Day 6. US2 and US3 with 008's booking page and no-show job. Validate scenarios 2 and 3.
5. Day 7. US4 with 009's receipts, US5 server and client. Validate scenarios 4 and 5.
6. Before the marketing site opens the waitlist. US12 (T080 to T086) with 015, and T087 as soon as DR-053 routing is verified.
7. Day 9. US5 accessibility polish (T046), T047 for 012's delivery log, T070 for 004 deletion, US10 MVP part (T064, T066, T067, T077 to T079) with 004's account settings.
8. Days 11 to 14. T071 to T075, then freeze.

### Cut order if time slips

1. T046 Playwright test (keep the manual keyboard check).
2. Calendar attachment in T030 (the booking page download from 008 remains).
3. Never cut. US1, the deposit outcome in app message (F15 criterion 6), the testnet line, code secrecy tests, the waitlist unsubscribe (Data Protection Act).

### After the submission

US6 Later tasks first (sender reputation before pilot growth), then US9 (choice before more optional email), then US7, US8, the US10 developer part and US11.

## Requirement Traceability

| Requirement | Tasks |
|---|---|
| FR-001, FR-002 | T009, T018, T022 |
| FR-003 | T017, T018, T020 |
| FR-004 | T015, T016, T021 |
| FR-005, FR-006 | T019, T025, T026 |
| FR-007, FR-008 | T014, T021 |
| FR-009 | T013, T021, T026, T086 |
| FR-010 | T005, T015 |
| FR-011, FR-012, FR-013 | T010, T012, T023 |
| FR-014, FR-015 | T010, T031 |
| FR-016 | T012, T023 |
| FR-017 | T037, T056, T067 |
| FR-018 | T012, T059, T083, T087 |
| FR-019 | T002, T028 |
| FR-020 | T024 |
| FR-021, FR-022, FR-023 | T028, T029, T030, T031 |
| FR-024, FR-025 | T032, T033, T034 |
| FR-026 | T035, T036, T037 |
| FR-027, FR-028, FR-029 | T055, T056, T057 |
| FR-030 | T052, T053, T054 |
| FR-031 | T064, T066, T067, T077, T078, T079 |
| FR-032 | T065, T066, T067 |
| FR-033 to FR-037 | T038 to T046 |
| FR-038 | T071 |
| FR-039 to FR-042 | T058 to T063, T082, T085 |
| FR-043 | T001, T027 |
| FR-044 | T007, T047 |
| FR-045, FR-046 | T048, T049, T050 |
| FR-047 | T051 |
| FR-048 | T070 |
| FR-049 | T071 |
| FR-050 | T010, T068, T069 |
| FR-051 | T012, T023, T073 |
| FR-052 | T044, T046 |
| FR-053 | T009 (no other channels in the catalogue) |
| FR-054 | T080, T081, T083, T086 |
| FR-055 | T082, T084, T085 |
