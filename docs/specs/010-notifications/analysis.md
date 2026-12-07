# Analysis of 010 Notifications

**Date**: 2026-12-04
**Procedure**: `speckit-analyze` (Spec Kit 1.4.7) with `SPECIFY_FEATURE_DIRECTORY=docs/specs/010-notifications` and `SPECIFY_FEATURE_NO_PERSIST=1`, plus an alignment pass against `docs/specs/decisions.md` (DR-001 to DR-058), `docs/specs/constants.md`, `docs/specs/README.md` and constitution 1.1.0
**Artifacts**: spec.md, plan.md, research.md, data-model.md, contracts/ (6 files), quickstart.md, tasks.md, checklists/requirements.md
**Extension hooks**: none (`.specify/extensions.yml` is absent)

## Findings before changes

| ID | Category | Severity | Location | Summary |
|---|---|---|---|---|
| A1 | Inconsistency | HIGH | spec.md US7, FR-030, Assumptions, Edge Cases. plan.md constants. contracts/email-templates.md. tasks.md T054. quickstart.md US7 | Reminders at 24 hours and 1 hour (`BOOKING_REMINDER_OFFSETS_MINUTES` 1440, 60) against DR-026 and the registry (60, 10, no 24 hour reminder) |
| A2 | Coverage gap | HIGH | spec.md catalogue, US10, FR-031. tasks.md Phase 12 | DR-031 makes `email_changed`, `account_deletion`, `email_change_address_taken` and `waitlist_confirmation` hackathon scope. The first two were Later and the last two had no requirement, template, contract or task |
| A3 | Inconsistency | HIGH | contracts/app-api.md, contracts/ui.md, research.md R17, plan.md structure, tasks.md T059 to T063 | Unsubscribe at `/account/notifications/unsubscribe` and `/app/email/unsubscribe` with 010's own HKDF from `SESSION_SECRET` signing, against DR-033 (`/unsubscribe` served by 010 with 014's consent service) and DR-032 (consent owned by 014) |
| A4 | Inconsistency | HIGH | data-model.md Notification, EmailMessage, NotificationPreference, EmailSuppression | `uuid` user columns and a hash primary key, against DR-001 (prefixed `text` keys, no uuid columns) |
| A5 | Inconsistency | HIGH | contracts/events-consumed.md, spec.md US3, FR-024, contracts/email-templates.md, tasks.md T033, T034 | Deposit reasons missed `not_started` and `tutor_cancelled` from DR-022, `starts_at` instead of `start_at`, payload paths differed from 008 and 009 event contracts, no rule for unknown reasons |
| A6 | Decision alignment | HIGH | contracts/internal-service.md, spec.md catalogue and FR-030, FR-031, tasks.md T053 | Reminders by direct `scheduleBookingReminders` call and the deletion notice by direct call although `booking.*` and `account.deletion_*` events exist, against DR-030 |
| A7 | Inconsistency | MEDIUM | spec.md FR-009, research.md R21, tasks.md T013, T021 | Demo suppression did not cover `DEMO_EMAIL_DOMAIN` (DR-045), so a code email before an account exists could reach the demo domain |
| A8 | Inconsistency | MEDIUM | spec.md FR-013, contracts/email-templates.md, research.md R18, tasks.md T012 | Testnet line used the short form, not the DR-037 banner wording |
| A9 | Inconsistency | MEDIUM | spec.md Edge Cases, FR-014, Assumptions, research.md R15, tasks.md T010 | Missing display currency fell back to USD for everyone and formatter sharing was left open, against DR-010 (stored on User, KES for tutors, USD for students, 006 formatter through 001) |
| A10 | Constitution alignment | MEDIUM | plan.md Constitution Check II, Complexity Tracking, conflicts C1 to C10 | A principle II exception that constitution 1.1.0 no longer needs, and a conflicts table whose items were already decided |
| A11 | Underspecification | MEDIUM | spec.md FR-018, contracts/email-templates.md, plan.md `EMAIL_REPLY_TO` | Reply-To and help addresses with no dependency on Cloudflare Email Routing (DR-053) |
| A12 | Inconsistency | MEDIUM | tasks.md T005, T074, plan.md constants intro, spec.md Assumptions | Constants described as new and to be listed in `server/README.md`, against DR-014 (single registry in `docs/specs/constants.md`) |
| A13 | Inconsistency | MEDIUM | tasks.md T027 | `/auth/start` instead of `/app/auth/start` (DR-005) |
| A14 | Underspecification | MEDIUM | contracts/app-api.md | `X-Request-Id` (DR-002) and the Origin allow list check (DR-006) not stated for 010's routes |
| A15 | Coverage gap | LOW | tasks.md | SC-002 (60 second event to message bound) had no explicit measurement step |
| A16 | Wording | LOW | tasks.md Format | Story range said US1 to US11 |

Counts before. CRITICAL 0, HIGH 6, MEDIUM 8, LOW 2. A6 conflicted with a binding decision and A10 with the current constitution text, both fixed.

## Changes made

* **Reminders (A1, A6)**. Offsets are 60 and 10 minutes before `start_at` everywhere. Reminders are scheduled from `booking.created` and cancelled from `booking.cancelled`, `deposit.settled` and `deposit.released`. The `scheduleBookingReminders` and `cancelBookingReminders` functions are removed. T053 and T054 rewritten, quickstart US7 row rewritten.
* **DR-031 scope (A2)**. Catalogue, US10 (now P2, security part MVP) and FR-031 cover `email_changed`, `email_change_address_taken` and `account_deletion` (scheduled and cancelled versions from 004's internal events). New US12, FR-054 and FR-055 cover `waitlist_confirmation` and the unsubscribe page. New templates and `sendWaitlistConfirmation` in the contracts. New tasks T077 to T079 (US10) and T080 to T086 (US12). Quickstart scenarios 7 and 8 added.
* **Unsubscribe (A3)**. `/unsubscribe` page and `GET` and `POST /app/unsubscribe?t=` owned by 010, links signed and verified by 014 (`unsubscribeUrl`, `verifyUnsubscribeToken`, `CONSENT_TOKEN_SECRET`), `marketing_email` withdrawals written with 014's `ConsentService.record` using `unsubscribe_link` or `one_click`. 010's own signing scheme is removed. Category unsubscribe stays Later on the same routes (T059 to T063 reworded).
* **Ids (A4)**. All id and user columns are `text` with prefixes. EmailSuppression gains a `sup_` id with a unique `email_hash`. Enums gain the new templates and the mandatory `waitlist` category.
* **Events (A5)**. events-consumed.md rewritten with the owners' payload paths, `start_at`, a DR-022 reason table (including `not_started`, `tutor_cancelled`, and a neutral item for unknown reasons) and the ignored internal events. Copy added for every reason, using 008's sentences where 008 wrote them and `LATE_CANCEL_WINDOW_HOURS` for the window.
* **DR-010, DR-037, DR-045, DR-053 (A7 to A9, A11)**. Demo domain suppression in FR-009, research R21, T013, T021, T086. Banner wording in FR-013, the layout, research R18, T012. Display currency from the User with role defaults and 006's formatter through 001 in FR-014, research R15, T010. Reply-To and `support@` only after routing is verified, in FR-018, the layout contract and new task T087.
* **Plan (A10, A12)**. Constitution Check II passes without exception, Complexity Tracking keeps only React on the server, the conflicts table shows each item's status, the constants table points to `docs/specs/constants.md` and adds the owners' constants 010 quotes. T074 now checks config against the registry.
* **Smaller fixes (A13 to A16)**. T027 path, `X-Request-Id` and Origin rules in app-api.md and provider-webhook.md, T075 now times SC-001 and SC-002 and runs scenarios 7 and 8, story range US1 to US12. Checklist note added.

## Final status

No CRITICAL, HIGH or MEDIUM findings remain inside the folder. Task ids T001 to T076 keep their meaning, reworded only where a decision required it (T005, T007, T053, T054, T059 to T061, T063, T064, T066, T067, T074, T075), and T077 to T088 are appended. Every task uses the strict format.

## Coverage

| Measure | Before | After |
|---|---|---|
| Functional requirements | 53 | 55 (FR-054, FR-055 added) |
| Requirements with at least one task | 53 of 53, but four DR-031 messages had no requirement | 55 of 55 (100 percent) |
| Success criteria needing build work (SC-001 to SC-006, SC-008 to SC-010) with tasks | 8 of 9 | 9 of 9. SC-007 is a pilot outcome and needs no task |
| Total tasks | 76 | 88 |
| User stories | 11 | 12 |
| Ambiguities, duplications, critical issues | 0, 0, 0 | 0, 0, 0 |

## Review follow ups (second pass)

* The deposit outcome template now has an explicit row for every DR-022 reason, including `minute_10`, `ended_early`, `hold_lost` and `safety_release` (no email, the session summary or the neutral in app item covers them), next to the existing `not_started`, `tutor_cancelled` and `cancelled_in_time` rows.
* events-consumed.md was confirmed against 008's final payloads. Fields are read from the nested `booking` and `deposit` objects and booking times are `start_at`. No `starts_at` and no 24 hour or 1 hour reminder remain anywhere in the folder.
* New task T088 confirms 002's banned word copy check, run in CI by 001, scans `server/src/notifications/templates/`.
* The waitlist confirm link in `internal-service.md` uses `?t=` so no banned word shows in the plain text email. Conflict row C14 with 015 is resolved.

## Remaining cross feature issues (outside this folder)

1. `docs/specs/README.md` identifier table should register `sup_` for EmailSuppression (DR-004).
2. 008 still calls `scheduleBookingReminders` and `cancelBookingReminders` (`008/contracts/internal-services.md`, 008/FR-048). Under DR-030 010 now schedules and cancels reminders from 008's events, so 008 should drop the calls. 008 also emits reasons `hold_settled_unexpectedly` and `operator_release`, which DR-022 does not list. 010 treats them as unknown.
3. 014 now exposes `verifyUnsubscribeToken(t)` and `unsubscribeUrl(subject, purpose)` and no longer serves its own unsubscribe (resolved). Later it must also sign `email_category:{category}` purposes for 010.
4. 015 now uses `waitlist_confirmation` and the `?t=` confirm parameter (resolved).
5. 004 now relies on the `account.deletion_*` events and calls `sendSecurityNotice` for `email_changed` and `email_change_address_taken` (resolved). Its contracts use base `/app`. `getEmailForNotification` must keep returning the address while a deletion is scheduled.
6. 001 should export one forbidden word list for client copy checks and email template tests. Until then 010's test keeps its own copy.
7. The Constants paragraph in `docs/specs/README.md` still points to `docs/5. solution/04-fiber-integration-design.md` and `server/README.md`, against DR-014.
8. Event envelopes differ between owners (`occurred_at` and `version` in 004, `created_at` in 008 and 009). 001 should fix one envelope, since 010 validates payloads against 001's schema.
