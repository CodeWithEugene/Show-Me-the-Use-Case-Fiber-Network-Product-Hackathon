# Implementation Plan: Notifications

**Branch**: `010-notifications` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `docs/specs/010-notifications/spec.md`

## Summary

Dakika tells people what happened, by email and in the app, in the same plain voice as the screens. The hackathon slice delivers the sign in code, booking confirmed with a calendar file, deposit outcome and session summary emails, the security notices (email changed, email change to a taken address, account deletion scheduled and cancelled) and the waitlist confirmation (DR-031), the signed out `/unsubscribe` page for product update emails (DR-033), and an in app notification centre with a bell, unread count, list and mark read. Later slices add welcome, ready to get paid, money added, withdrawal sent, reminders at 60 and 10 minutes (DR-026), developer notices, per category preferences and unsubscribe, delivery event handling with a suppression list, and translations.

Technically it is one server module, `server/src/notifications`, plus a bell component in the client. Code emails from 004 are rendered and sent while 004 waits, so 004 knows at once whether a code went out. Direct calls exist only for messages no event carries (codes, email change notices, the waitlist confirmation). Everything else is driven by the `notifications` subscriber on 001's domain event bus (DR-030), which fans each event out into Notification and EmailMessage rows guarded by unique idempotency keys, then sends email through pg-boss with retries. Templates are React Email components rendered to HTML and plain text, sent through Resend from `noreply@dakika.codewitheugene.top`. In app items store a kind and parameters and are rendered on read from one server side message catalogue, so email and in app text never drift and new languages need only strings.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict) on Node.js 26.14.0, pnpm 12.26.0. Server `.tsx` files only under `server/src/notifications/templates` (`"jsx": "react-jsx"`).

**Primary Dependencies**: Server. Fastify 5.12.8 with fastify-type-provider-zod 7.0.0, zod 4.6.7, Drizzle ORM 0.45.4 on pg 8.23.1, pg-boss 12.41.0, `resend` 6.41.0, `react-email` 6.11.18 (plus `@react-email/components` 1.0.12 and `@react-email/render` 2.3.1 only if 6.x does not re-export them, checked on day one), `react` and `react-dom` 19.3.1, `standardwebhooks` 1.4.1 (provider delivery events, Later), @fastify/rate-limit 11.3.0, pino 10.4.0, `node:crypto` (HMAC, HKDF for the suppression hash). From other features. 006's money formatter through 001's shared module (DR-010), 014's `ConsentService` (`unsubscribeUrl`, `verifyUnsubscribeToken`, `record`) for unsubscribe links and withdrawals (DR-033), 013's `isDemoAccount` and `DEMO_EMAIL_DOMAIN` (DR-045). Client. Next.js 16.5.0, React 19.3.1, Tailwind CSS 4.3.5, TanStack Query 5.108.4, lucide-react 1.87.0, next-intl 4.16.3 for the static strings of the bell and preferences screens.

**Storage**: PostgreSQL 18.7. Tables `notifications`, `email_messages`, `notification_preferences`, `email_suppressions` (see [data-model.md](data-model.md)). pg-boss queues in the same database.

**Testing**: Vitest 5.1.2 for idempotency, fan out rules, suppression and quota guards including demo suppression, the unsubscribe routes against a fake of 014's consent service, provider event verification, template rendering (forbidden words, testnet line, accessibility checks, plain text snapshots). Playwright 1.65.2 for the bell at 360 px and keyboard only. Manual inbox and rendering checks per [quickstart.md](quickstart.md).

**Target Platform**: API and workers on the VPS (Docker Compose, reached through the Cloudflare Tunnel at `api.dakika.codewitheugene.top`). Client on Vercel at `dakika.codewitheugene.top`. Email clients: Gmail web and Android, Outlook web, Apple Mail on iOS.

**Project Type**: Web application with `client/` and `server/`.

**Performance Goals**: Code emails handed to the provider within 5 seconds (FR-005). Event to in app item and email handoff within 60 seconds at the 95th percentile (SC-002). Unread count query under 10 ms with the partial index.

**Constraints**: No code, secret, payment reference or rendered body is stored or logged. No crypto words in any template. Provider request rate `EMAIL_MAX_SENDS_PER_SECOND` and daily quota `EMAIL_DAILY_QUOTA` respected. Every testnet email carries the testnet line. WCAG 2.2 AA in emails and the bell. No open or click tracking.

**Scale/Scope**: Hackathon. Tens of users, a few hundred emails a day at most, inside the provider free tier because demo accounts are suppressed (PD-05 default). 17 templates (9 in MVP), 12 notification kinds in app (5 in MVP).

### Constants and configuration

Names and values come from the 010 section and the environment table of [`docs/specs/constants.md`](../constants.md) (DR-014), mirrored in `server/src/config.ts` and `server/.env.example`. This table repeats them for convenience and must not differ.

| Name | Default | Meaning |
|---|---|---|
| `EMAIL_FROM` | `Dakika <noreply@dakika.codewitheugene.top>` | Sender, per "Domains and hosting" in `docs/specs/README.md` |
| `EMAIL_REPLY_TO` | empty | Set to `support@dakika.codewitheugene.top` once Cloudflare Email Routing delivers it (DR-053). Header omitted while empty |
| `EMAIL_TRANSPORT` | `resend` | `resend` or `file`. `file` refused in production |
| `EMAIL_SENDING_ENABLED` | `true` | `false` logs every email as suppressed with reason `disabled` |
| `EMAIL_PROVIDER_API_KEY` | secret | Already in `server/.env.example` |
| `EMAIL_PROVIDER_WEBHOOK_SECRET` | secret | Verifies provider delivery events (Later) |
| `EMAIL_MAX_SENDS_PER_SECOND` | 2 | Provider request rate. Confirm the account's limit on day one |
| `EMAIL_DAILY_QUOTA` | 100 | Provider plan's daily cap. Confirm on day one |
| `EMAIL_SEND_RETRY_LIMIT` | 5 | Attempts for queued sends |
| `EMAIL_RECIPIENT_HOURLY_CAP` | 20 | Per recipient flood limit, excluding code emails |
| `EMAIL_LOG_RETENTION_DAYS` | 90 | EmailMessage rows deleted after this |
| `NOTIFICATION_RETENTION_DAYS` | 180 | Notification rows deleted after this |
| `BOOKING_REMINDER_OFFSETS_MINUTES` | 60, 10 | Reminder points before a booking's `start_at` (DR-026, Later) |
| `BOOKING_REMINDER_MIN_LEAD_MINUTES` | 15 | An offset closer than this when scheduling is skipped |
| `APP_URL` | `https://dakika.codewitheugene.top` | Owned by 001 (DR-016). Base for every link in emails |
| `API_URL` | `https://api.dakika.codewitheugene.top` | Owned by 001. Base for `List-Unsubscribe` targets |
| `DEMO_EMAIL_DOMAIN` | `demo.dakika.codewitheugene.top` | Owned by 013. Every address at it is suppressed (DR-045) |
| `RECORD_RETENTION_YEARS` | 5 | Owned by 009. Quoted in the `account_deletion` email (DR-036) |
| `LATE_CANCEL_WINDOW_HOURS` | 2 | Owned by 008. Quoted in the late cancel copy (DR-013) |

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How this plan meets it |
|---|---|---|
| I. The four guarantees are invariants | Pass | Notifications only report outcomes that owning features already committed. Deposit and summary messages are built from event payloads and 009's receipt, never recomputed, so they cannot claim money moved when it did not. The deposit copy uses the exact G3 sentences from the copy document |
| II. Fiber correctness over cleverness | Pass | No Fiber calls. Amounts arrive as integer shannons and are only formatted, by 006's money formatter through 001's shared module, which constitution 1.1.0 names for server rendered documents such as emails (DR-010) |
| III. Honest by default | Pass | The shared email layout prints the DR-037 banner text on every testnet email. The banned word rule covers every email (DR-038). Converted amounts are labelled demo rate. The withdrawal email says the M-Pesa transfer is simulated. A test renders every template and fails on any forbidden word |
| IV. Smallest complete change, tested where it matters | Pass | One module, no new service. Calendar bytes reused from 008. No ICU library, no push channel, no rendered body storage. Tests cover idempotency, suppression, quota, the unsubscribe routes and provider event verification (authentication and webhook signing are mandatory test areas). Unsubscribe links are signed by 014, so 010 keeps no second signing scheme |
| V. Accessible, mobile first, fast | Pass | Native popover for the bell with a guarded anchor positioning fallback, text unread state, one polite live region, 44 px targets, 360 px layout. Emails meet FR-051 and are checked automatically and by hand |
| VI. Secure and private by design | Pass | Codes and waitlist confirm links exist only in memory. Provider events are signature verified. Unsubscribe links are HMAC signed by 014 with `CONSENT_TOKEN_SECRET`. Demo accounts are never emailed (DR-045). Suppression stores keyed hashes. Recipients are masked after delivery and on erasure. No tracking. Provider key and webhook secret come from the vault |
| VII. Documentation is the contract | Pass | Spec, plan, research, data model, contracts, quickstart and tasks are complete. Requested changes to shared files are listed below rather than edited here |

Post design re-check. Still passing against constitution 1.1.0 and `docs/specs/decisions.md`. The design added no dependency beyond the pinned stack. The only complexity entry left is React on the server.

## Project Structure

### Documentation (this feature)

```text
docs/specs/010-notifications/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── internal-service.md       functions other features call
│   ├── events-consumed.md        domain events, payload fields used, fan out rules
│   ├── app-api.md                /app/notifications, preferences, unsubscribe
│   ├── provider-webhook.md       POST /hooks/email (Later)
│   ├── email-templates.md        every template, subject, content, category, scope
│   └── ui.md                     bell, list, preferences and unsubscribe screens
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── notifications/
│   │   ├── index.ts              service exports (internal-service.md) and Fastify plugin registration
│   │   ├── catalog.ts            kinds, templates, categories, mandatory flags, channels, scope, event to kind rules
│   │   ├── events.ts             notifications subscriber and notify-event worker (fan out)
│   │   ├── inapp.ts              Notification inserts, list, unread count, mark read, render on read
│   │   ├── preferences.ts        NotificationPreference reads and writes, category checks (Later)
│   │   ├── routes.ts             App API routes in app-api.md
│   │   ├── i18n.ts               translator, plurals, date and time with time zone, fallback logging
│   │   ├── messages/
│   │   │   └── en.ts             the English catalogue for every email and in app string
│   │   ├── email/
│   │   │   ├── send.ts           sendCode (synchronous) and email-send worker, guards, status updates
│   │   │   ├── queue.ts          pg-boss queue creation, enqueue helpers, cron registration
│   │   │   ├── provider.ts       Resend client and the development file transport
│   │   │   ├── render.tsx        HTML and plain text rendering
│   │   │   ├── links.ts          app links, WhatsApp share links, unsubscribe links and headers from 014's unsubscribeUrl
│   │   │   ├── rate.ts           token bucket, daily quota, recipient hourly cap
│   │   │   ├── suppression.ts    address hashing, suppression checks, demo and reserved domain checks
│   │   │   ├── unsubscribe.ts    /app/unsubscribe handlers using 014's ConsentService (MVP for marketing_email)
│   │   │   └── provider-events.ts  POST /hooks/email verification and status updates (Later)
│   │   └── templates/
│   │       ├── layout.tsx        shared shell, testnet line, footer, accessibility defaults
│   │       ├── code.tsx          sign in, email change and deletion confirmation codes
│   │       ├── booking-confirmed.tsx
│   │       ├── deposit-outcome.tsx
│   │       ├── session-summary.tsx
│   │       ├── welcome.tsx       tutor and student versions (Later)
│   │       ├── tutor-ready.tsx   (Later)
│   │       ├── money-added.tsx   (Later)
│   │       ├── withdrawal-sent.tsx (Later)
│   │       ├── booking-reminder.tsx (Later)
│   │       ├── email-changed.tsx           old and new versions
│   │       ├── email-change-address-taken.tsx
│   │       ├── account-deletion.tsx        scheduled and cancelled versions
│   │       ├── waitlist-confirmation.tsx
│   │       ├── api-key-created.tsx (Later)
│   │       └── webhook-failing.tsx (Later)
│   ├── db/
│   │   ├── schema/notifications.ts
│   │   └── migrations/            drizzle-kit output for the four tables
│   └── config.ts                  constants in the table above
├── test/
│   └── notifications/
│       ├── idempotency.test.ts
│       ├── fan-out.test.ts
│       ├── send-guards.test.ts
│       ├── code-email.test.ts
│       ├── templates.test.ts
│       ├── inapp-api.test.ts
│       ├── unsubscribe.test.ts
│       ├── security-notices.test.ts
│       ├── waitlist-confirmation.test.ts
│       └── provider-events.test.ts (Later)
├── tmp/mail/                      git ignored, file transport output in development
└── .env.example                   new variables, placeholders only

client/
├── components/notifications/
│   ├── notification-bell.tsx      bell button, popover panel, live region
│   └── notification-list.tsx      list, empty, error and load more states
├── app/account/notifications/
│   └── page.tsx                   preferences form (Later)
├── app/unsubscribe/page.tsx       signed out unsubscribe confirmation (MVP, DR-033)
├── lib/api.ts                     typed calls for app-api.md
├── messages/en.json               `notifications` namespace for the static labels of the bell and preferences
└── tests/notifications.spec.ts    Playwright, bell at 360 px and keyboard only
```

**Structure Decision**: Two code folders as fixed by the constitution. All server work sits in one new module under `server/src/notifications`, following the module per feature layout of `server/README.md`. Client work is two components mounted in the signed in app header (owned by 002 and 001's app route group), the preferences screen at `/account/notifications` and the signed out `/unsubscribe` page, both assigned to 010 in `docs/specs/README.md`. Exact names of 001's app header, encryption helper, event bus and shared module are taken from 001 when its plan lands, and tasks reference them by role.

### Integration points with other features

| Feature | 010 uses | 010 provides |
|---|---|---|
| 001 | Event bus subscriber registration (001/FR-042), pg-boss, config, error envelope, `req_` ids, i18n framework, leader election for cron (001/FR-037), shared module | Subscriber named `notifications` |
| 002 | Colour and type tokens for the email layout, the app header slot for the bell | Email layout that applies the tokens |
| 004 | User email (`getEmailForNotification`), role, `language`, `time_zone` and display currency through its service, session auth (`__Secure-dakika_session`, DR-006) for App API routes, `account.deletion_scheduled` and `account.deletion_cancelled` events | `sendCode`, `sendSecurityNotice` (`email_changed`, `email_change_address_taken`), `eraseForUser`, `exportForUser`, code delivery status for the verify screen |
| 006 | Money formatter through 001's shared module (DR-010), balances in top up and withdrawal payloads | Notifications for `tutor.ready`, `topup.completed`, `withdrawal.completed` (Later) |
| 008 | Booking details with zone snapshots and the calendar builder through its service, `booking.*` and `deposit.*` events with DR-022 reasons and `start_at` | Booking confirmation, deposit outcome and reminder messages, all from events (DR-030) |
| 009 | Receipt summary through its service on `receipt.ready` | Session summary messages |
| 011 | Key and endpoint details passed in direct requests | `sendDeveloperNotice` (Later) |
| 012 | Alert service, audit service | `listEmailMessages` and `emailStats` for the delivery log, manual suppression |
| 013 | `isDemoAccount`, `DEMO_EMAIL_DOMAIN` | Demo suppression so judges never spend the quota (DR-045) |
| 014 | `ConsentService.unsubscribeUrl`, `verifyUnsubscribeToken` and `record` (DR-032, DR-033), privacy notice wording about transactional email | The `/unsubscribe` page and routes that write `marketing_email` withdrawals |
| 015 | Nothing read. Emails carry no analytics identifiers | `sendWaitlistConfirmation` (DR-031) |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Server gains `react`, `react-dom` and JSX for templates | React Email is the pinned template stack and renders on the server | Handwritten HTML strings are harder to keep accessible and consistent across 17 templates |

The earlier principle II exception is gone, because constitution 1.1.0 and DR-010 name 006's formatter, shared through 001, for server rendered documents.

## Cross feature conflicts and requested changes

Status after aligning with `docs/specs/decisions.md` on 4 December 2026.

| # | With | Issue | Status |
|---|---|---|---|
| C1 | Constitution II | Server rendered emails format money | Resolved by constitution 1.1.0 and DR-010 |
| C2 | 006 | 010 needs the formatter on the server | Resolved by DR-010 (006 exports it through 001's shared module) |
| C3 | 008 | Reminder offsets | Resolved by DR-026, 60 and 10 minutes, no 24 hour reminder |
| C4 | 008 | 008 called 010 directly for outcomes and reminders | Resolved by DR-030 for outcomes. 010 now also schedules reminders from `booking.created` and cancels them from the cancel and deposit events, so 008/FR-048 and 008's `scheduleBookingReminders` call should be removed (open, 008) |
| C5 | 008 | Deposit reasons | Resolved by DR-022. 008 still lists `hold_settled_unexpectedly` and `operator_release`, which 010 treats as unknown (open, 008 or decisions) |
| C6 | `docs/specs/README.md` | `EmailSuppression` ownership | Resolved, listed under 010. Its `sup_` prefix still needs registering under DR-004 (open) |
| C7 | `docs/specs/README.md` | Inbound `/hooks/*` path | Resolved, in the API surface table |
| C8 | `docs/specs/README.md` | Unsubscribe route | Resolved by DR-033, `/unsubscribe` |
| C9 | `docs/specs/README.md` | `eml_` prefix | Resolved by DR-004 |
| C10 | `docs/specs/constants.md` | Constants registry | Resolved by DR-014, the 010 rows are present with matching values |
| C11 | 004 | Code delivery status for the verify screen | Open, Later with provider events (`getCodeDeliveryStatus`) |
| C12 | 001 | One shared forbidden word list | Open. Until 001 exports it, 010's template test holds its own copy |
| C13 | 014 | Unsubscribe link signing for 010 category purposes (`email_category:{category}`) and `verifyUnsubscribeToken` | Open, needed for the Later category unsubscribe. The `marketing_email` purpose is what the MVP uses |
| C14 | 015 | Template name | DR-031 names it `waitlist_confirmation`. 010 and 015 both use it (resolved) |
| C15 | 004 | Deletion notices | 004 asks for a direct `sendSecurityNotice` kind `account_deletion` and a completed notice. 010 sends the scheduled and cancelled notices from events (DR-030), and no completed notice because the address is erased by then (open, 004) |
