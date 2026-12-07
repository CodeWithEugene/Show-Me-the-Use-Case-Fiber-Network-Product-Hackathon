# Research: Notifications

Phase 0 decisions for [plan.md](plan.md). Each records the decision, why, and what else was considered. Versions come from the pinned stack in `docs/specs/README.md` and research note H (`docs/_research/notes/H-tech-stack-2026-12.md`).

## R1. Email provider

* **Decision**. Resend through the `resend` SDK 6.41.0, called only from `server/src/notifications/email/provider.ts`. The API key is the existing `EMAIL_PROVIDER_API_KEY`. Every send passes the EmailMessage id as Resend's idempotency key, so a retried request after a timeout cannot produce a second email.
* **Rationale**. Pinned in `docs/specs/README.md`. Simple HTTP API, native React Email support, a free tier that covers the demo, provider side idempotency, and signed delivery events.
* **Alternatives considered**. Postmark 5.1.1 (stronger transactional reputation, noted in research note H as the fallback if inbox placement fails in the day one test). Amazon SES (cheapest at scale, but sandbox approval and more setup than the hackathon allows). Raw SMTP (no delivery events, no idempotency).

## R2. Templates and rendering

* **Decision**. React Email 6.11.18 components in `server/src/notifications/templates/`, rendered on the server to HTML and plain text with React Email's render utilities. On day one, check whether `react-email` 6 re-exports the components and render functions, and drop `@react-email/components` 1.0.12 if it does (research note H). The server adds `react` and `react-dom` 19.3.1 (same version as the client) and `"jsx": "react-jsx"` for `.tsx` files under `src/notifications/templates`.
* **Rationale**. Pinned stack. Same JSX the web team already writes. The preview server lets design check every template without sending.
* **Alternatives considered**. MJML (another language to learn). Handwritten HTML strings (hard to keep accessible and consistent). Plain text only (research note H lists it as a fallback for sign in codes, kept as the emergency path if rendering breaks on day one).

## R3. Plain text alternative

* **Decision**. Generate the plain text part from the same component with React Email's plain text render option, then snapshot test each template's text output so wording changes are reviewed. Buttons render as "Label: URL" lines in text. The sign in code sits on its own line in text.
* **Rationale**. One source for both parts keeps them in step (FR-011). Snapshots catch layout tables leaking into text.
* **Alternatives considered**. Handwritten text templates (twice the copy to maintain and translate).

## R4. Background work and retries

* **Decision**. pg-boss 12.41.0 on the shared Postgres, with four queues.

  | Queue | Job | Retry | Notes |
  |---|---|---|---|
  | `notify-event` | Fan one domain event out to Notification rows and EmailMessage rows | 3 attempts, 10 second delay, backoff | Enqueued by the `notifications` subscriber on 001's event bus |
  | `email-send` | Send one EmailMessage | `EMAIL_SEND_RETRY_LIMIT` attempts, 30 second base delay with exponential backoff (about 15 minutes in total) | Never used for code emails |
  | `email-reminder` | Create reminder notifications for one booking and offset | 3 attempts | Scheduled with `startAfter` at 60 and 10 minutes before `start_at` when `booking.created` is processed, cancelled by booking id on `booking.cancelled`, `deposit.settled` or `deposit.released` (DR-026, DR-030, Later) |
  | `notify-prune` | Delete expired Notification and EmailMessage rows, mask final recipients | Default | Daily cron, run by the leader process only (001/FR-037) |

  Code emails from 004 (sign in, email change, deletion confirmation) skip the queue. `sendCode` renders and calls the provider while 004 waits, with a 5 second timeout, records the EmailMessage, and returns `sent`, `suppressed` or `unavailable`.
* **Rationale**. Research note H says to use pg-boss for email and keep Redis out. Retries, delays and cron come built in. Code emails are synchronous because 004 must not store a usable code when sending fails (004/FR-010), and a person waiting on the sign in screen is better served by an immediate "try again" than a silent retry.
* **Alternatives considered**. Queueing code emails with high priority and retries (004 could not know the outcome, and the code would have to sit encrypted in job data). Sending everything inline (no retry for event emails, slow event handling). BullMQ with Redis (another service to run).

## R5. Consuming domain events and idempotency

* **Decision**. 010 registers one subscriber for the catalogue's events with the event dispatch that 001 provides, and assumes at least once delivery with a stable `evt_` id. The subscriber only enqueues a `notify-event` job with `singletonKey` set to the event id. The real guard is in the database. Notification has a unique key on (`user_id`, `kind`, `source_id`) and EmailMessage has a unique `idempotency_key` of `{source_id}:{template}:{recipient_user_id or email hash}`. Inserts use `on conflict do nothing`, so a duplicate event produces nothing new (FR-003). Direct requests from 004, 011 and 015 pass their own id as `source_id` (for example the SignInCode `sic_` id or the WaitlistSignup `wls_` id).
* **Rationale**. Unique constraints survive restarts, duplicate jobs and races. Job level dedupe alone does not.
* **Alternatives considered**. A processed events table (one more table for what the unique keys already give). Exactly once delivery from the bus (not available, and not needed).

## R6. Keeping codes secret

* **Decision**. 004 passes the plaintext code to `sendCode` once. 010 renders it into the email in memory, sends it, and keeps nothing but the EmailMessage row, which has no body, no props and a subject without the code. pino redaction covers the `code` key as a second line of defence. No job ever carries a code, because code emails are never queued (R4).
* **Rationale**. FR-006 and principle VI with no encryption, no job retention tuning and nothing to clean up.
* **Alternatives considered**. Encrypting the code into queued job data for retries (more moving parts, and 004 already handles failure by asking the person to retry). Putting the code in the subject for convenience (lock screen previews leak it).

## R7. Rate limits, quotas and flood protection

* **Decision**. Three checks in `server/src/notifications/email/rate.ts`.
  1. A token bucket at `EMAIL_MAX_SENDS_PER_SECOND` in front of every provider call. Code emails take a token first and wait at most 1 second for one. A provider 429 reschedules a queued job after the provider's retry time without counting as a failed attempt, and makes a code email return `unavailable`.
  2. A daily count of sent EmailMessage rows compared with `EMAIL_DAILY_QUOTA`. Above 80 percent an operator alert is raised (Later), and optional categories are deferred to the next day. Code emails and money outcome emails are never deferred. When the quota is fully used, code emails return `unavailable`, which is the budget signal 004 relies on.
  3. A per recipient count over the last hour compared with `EMAIL_RECIPIENT_HOURLY_CAP`, excluding sign in codes, which 004 rate limits at 3 per 10 minutes (F01).
* **Rationale**. One VPS runs one worker, so an in process bucket is exact. Counting rows avoids another store.
* **Alternatives considered**. Relying on provider rejections only (burns quota and sender reputation). A distributed limiter (one process, not needed).

## R8. Sender domain and authentication

* **Decision**. Follow "Domains and hosting" in `docs/specs/README.md`. Send from `noreply@dakika.codewitheugene.top` with the display name "Dakika" (`Dakika <noreply@dakika.codewitheugene.top>`), configured as `EMAIL_FROM`. The sending domain `dakika.codewitheugene.top` is verified in Resend, and the SPF, DKIM and DMARC TXT records (plus the MX record Resend asks for on its return path subdomain) are added in Cloudflare in the `codewitheugene.top` zone on day one. These specific records take precedence over the zone's wildcard. DMARC starts at `p=none` with an aggregate report address on `_dmarc.dakika.codewitheugene.top`, and moves to `p=quarantine` once two weeks of reports are clean (after the hackathon). Reply-To is the monitored support address in `EMAIL_REPLY_TO`, so replies to a `noreply` sender still reach a person. Until a support inbox exists the header is omitted and every email links to `/help` and `/contact`. No BIMI.
* **Rationale**. The coordinator's hosting decision and the shared host table. Research note H warns DNS can take hours, so it is a day one task. SPF and DKIM alignment through the provider's records satisfies the major mailbox providers' sender rules.
* **Alternatives considered**. A separate `mail.` subdomain to isolate reputation (rejected in favour of the single agreed host, and the product sends low volume). Starting at `p=reject` (risky before reports show every legitimate sender).

## R9. Tracking and privacy

* **Decision**. Turn off open and click tracking in the provider for the sending domain. Tag each send only with the template and the EmailMessage id. Store the recipient address on EmailMessage only until the message is final plus 7 days, then keep a masked form (`a***@gmail.com`) and the keyed hash.
* **Rationale**. Tracking pixels and rewritten links collect data Dakika does not need (data minimisation, `docs/5. solution/06-security-trust-and-compliance.md`), and rewritten links look suspicious next to a sign in code (FR-019).
* **Alternatives considered**. Keeping tracking for engagement metrics (015 does analytics without email tracking).

## R10. Delivery events from the provider

* **Decision**. Accept the provider's signed delivery events at `POST https://api.dakika.codewitheugene.top/hooks/email`. Resend signs events with Svix, which implements Standard Webhooks, so verify with `standardwebhooks` 1.4.1 after mapping the `svix-id`, `svix-timestamp` and `svix-signature` headers to their `webhook-` equivalents, using `EMAIL_PROVIDER_WEBHOOK_SECRET`. Reject events older than 5 minutes. Look up the EmailMessage by provider message id. Apply status changes only forward along the order in [data-model.md](data-model.md), which makes duplicates and out of order events harmless. Handle `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced` (hard bounce suppresses, soft does not), `email.complained` (suppresses) and `email.failed`. Acknowledge unknown messages with 200 and ignore them.
* **Rationale**. One verification library across the product (011 uses the same one for outgoing webhooks). Forward only status updates remove the need for an event dedupe table.
* **Alternatives considered**. Polling the provider for status (slower, wastes quota). The Svix library (a second library for the same scheme).

## R11. Suppression list

* **Decision**. EmailSuppression stores `HMAC-SHA256(normalised email)` with a key derived by HKDF from `APP_ENCRYPTION_KEY` with the info string `dakika-email-suppression`. Normalisation is trim and lowercase. The send worker checks the hash before every provider call. Reasons are hard bounce, complaint and manual (operator action through 012). A complaint does not block code emails, because the person asked for the code on screen.
* **Rationale**. Survives account deletion without keeping the address in plain text. Provider side suppression also exists, but Dakika needs its own list to tell 004 that a code could not be sent and to stay portable if the provider changes.
* **Alternatives considered**. Plain addresses (personal data kept after deletion). Relying on the provider's list (invisible to 004 and 012).

## R12. Calendar file

* **Decision**. Attach the bytes 008 already produces for `GET /app/bookings/{bkg_id}/calendar.ics` (008 research R13, a hand written RFC 5545 `VCALENDAR` with `METHOD:PUBLISH`, a stable `UID`, UTC times, escaping and folding, no attendees). 010 calls 008's builder through its service export, attaches the result as `dakika-session.ics` with content type `text/calendar; method=PUBLISH; charset=UTF-8`, and adds no calendar code of its own. When cancellation emails arrive (Later), they attach the same builder's cancelled version, which carries the same `UID`.
* **Rationale**. One builder means the downloaded file and the emailed file can never disagree, and 010 stays free of booking knowledge (data ownership in `docs/specs/README.md`).
* **Alternatives considered**. A second builder inside 010 (two places to drift). The `ics` npm package (a dependency for 30 lines). "Add to Google Calendar" links only (leave out Outlook and Apple users).

## R13. WhatsApp share links

* **Decision**. `https://wa.me/?text={encodeURIComponent(sentence + " " + link)}`, built in `server/src/notifications/email/links.ts`. No phone number is included, so the user picks the chat. The sentence comes from the message catalogue, for example "Join my Dakika session here".
* **Rationale**. `wa.me` is WhatsApp's documented universal link and works on phones and desktop. WhatsApp is how Kenyan tutors share links (F04, persona notes in `docs/4. problem/02-personas-and-scenarios.md`).
* **Alternatives considered**. `whatsapp://send` (fails on desktop and in webmail). The WhatsApp Business API (cost, template approval and a verified business, out of scope by FR-053).

## R14. Localisation

* **Decision**. One server side message catalogue per locale under `server/src/notifications/messages/` (`en.ts` now, `sw.ts` and `id.ts` later), typed so a missing English key fails the type check. Plurals use `Intl.PluralRules`, dates and times use `Intl.DateTimeFormat` with the recipient's `timeZone` and `timeZoneName: 'short'`, falling back to UTC. Locale fallback is per key to English, with a single warning log per missing key. In app items are rendered on the server at read time from the stored kind and parameters in the viewer's current locale, so the client shows text it receives and does not carry a second copy of notification strings.
* **Rationale**. One catalogue serves email and in app (one copy table, as `docs/7. build-steps/02-repository-structure.md` asks), and the platform `Intl` APIs cover plurals and time zones without a dependency. Storing kind and parameters keeps FR-036.
* **Alternatives considered**. next-intl messages in the client for in app items (two catalogues of the same sentences). `use-intl` or an ICU library on the server (a dependency before any translation exists, worth revisiting when translators need ICU syntax for F32).

## R15. Money and time formatting in emails

* **Decision**. Emails format amounts with 006's money formatter exported through 001's shared module (shannons, display currency and locale in, labelled string out), and never compute money. The display currency is the one stored on the User by 004, defaulting to KES for tutors and USD for students (DR-010). In app items receive their parameters unformatted and are formatted by the same function at read time. Constitution 1.1.0 principle II names this formatter for server rendered documents.
* **Rationale**. Emails are rendered on the server, so they cannot call a browser module. One formatter shared by name keeps email and screen amounts identical (US4 scenario 2).
* **Alternatives considered**. Leaving amounts out of emails (fails US3 and US4). Copying the formatter into 010 (two places to drift, exactly what principle II tries to prevent).

## R16. Notification centre on the client

Front end guidance checked with Modern Web Guidance (`npx -y modern-web-guidance@latest search "popover menu notifications"` and `search "live region announce updates"`), then `retrieve viewport-aware-dropdowns`, `retrieve dialog` and `retrieve accessibility`.

* **Decision**. The bell is a `<button popovertarget="notifications-panel">` whose accessible name includes the unread count ("Notifications, 3 unread"). The panel is a `<div popover="auto">` with an `<h2>`, a list (`<ul>`) of links, and buttons for "Mark all as read" and "Show older". It is a disclosure of links, so no `role="menu"` and no `aria-haspopup`, as the viewport aware dropdowns guide requires. Positioning uses CSS anchor positioning (`position-area: block-end span-inline-start` with `position-try-fallbacks`) gated in `@supports`, and falls back to a fixed bottom sheet on browsers without anchor positioning and on screens under 480 px, so it never strands at the corner. Light dismiss and Escape come from the popover. Focus returns to the bell on close. A single polite live region announces "{n} new notifications" only when the count rises, never on each refresh, per the accessibility guide's advice against noisy regions. Unread items show an "Unread" text label and a dot icon, not colour alone. Data comes from TanStack Query 5.108.4 with `refetchInterval` 60 seconds and refetch on window focus, invalidated after every mark read.
* **Rationale**. Native popover gives top layer, light dismiss and keyboard behaviour without a library, matching principle V and the pinned stack's "native dialog and popover where enough". Popover has been Baseline since January 2025, which covers the mid range Android Chrome target. Anchor positioning is still missing in Firefox, hence the guarded fallback.
* **Alternatives considered**. shadcn Popover on Radix (fine, but native is enough here). A modal `<dialog>` (blocks the page for a glanceable list). A dedicated `/notifications` page (a new route in the shared map for a list that fits a panel). Server sent events or WebSocket push (no notification needs sub minute delivery, and the session socket is per session).

## R17. Preferences and unsubscribe

* **Decision**. `/account/notifications` is a native `<form>` with a `<fieldset>` per group, each optional category an `<input type="checkbox" role="switch">` with a visible label and a one line description, mandatory categories shown as text "Always on" with the reason, and a Save button that sends `PUT /app/notification-preferences`. Unsubscribe links are built and verified by 014's consent service (`unsubscribeUrl`, `verifyUnsubscribeToken`, signed with `CONSENT_TOKEN_SECRET`), so there is one signing scheme for every unsubscribe (DR-032, DR-033). The MVP purpose is `marketing_email`, used by the waitlist confirmation, and withdrawals are written with 014's `ConsentService.record`. The Later 010 category purposes (`email_category:{category}`) turn a category off in NotificationPreference. Emails carry `List-Unsubscribe: <https://api.dakika.codewitheugene.top/app/unsubscribe?t=...>` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058). The link in the email body opens `https://dakika.codewitheugene.top/unsubscribe?t=...`, which shows what will stop and a confirm button that posts, because link scanners must not unsubscribe people by fetching a URL.
* **Rationale**. Native form plus zod is the pinned default for small forms. RFC 8058 is what mailbox providers expect. A confirm step protects against scanners while the header path stays one click.
* **Alternatives considered**. Saving on every toggle (more requests and harder error states for little gain). Links stored in a table (signed links need no storage and cannot be enumerated). A second signing scheme inside 010 keyed from `SESSION_SECRET` (two schemes for one job, and the waitlist subject has no account, rejected by DR-033).

## R18. Testnet labelling

* **Decision**. The email layout reads the testnet flag from `server/src/config.ts` and renders the DR-037 banner text, "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value.", as the first text in the body and in the plain text, on every email from a testnet deployment. Amounts carry "(demo rate)" next to converted figures. Withdrawal emails also say the M-Pesa transfer is simulated.
* **Rationale**. Principle III and F21. Putting it in the shared layout means no template can forget it.
* **Alternatives considered**. Prefixing subjects with "[Testnet]" (hurts scanning of the inbox and looks like spam, and the body label already satisfies honesty).

## R19. Development and test transports

* **Decision**. `EMAIL_TRANSPORT` is `resend` (default in production) or `file`. The file transport writes the rendered plain text and HTML to `server/tmp/mail/` (git ignored) so a developer can read a local sign in code. The server refuses to start with `EMAIL_TRANSPORT=file` when `NODE_ENV=production`. Tests use an in memory fake of the provider interface. `EMAIL_SENDING_ENABLED=false` marks messages suppressed with reason disabled.
* **Rationale**. Local sign in must work without real email, without printing codes to logs (FR-006).
* **Alternatives considered**. Printing codes to the console (puts codes in logs). A local SMTP catcher container (the provider is an HTTP API, so it would need a second code path anyway).

## R20. Email accessibility and client coverage

* **Decision**. The shared layout sets `<html lang>` from the locale, a `<title>`, `role="presentation"` on layout tables (React Email default), one `<h1>`, body text 16 px with 1.5 line height, buttons as links with at least 44 px height and descriptive text ("View receipt", never "Click here"), the logo as an image with alt "Dakika" plus the word in text, and colours from 002's tokens that pass AA on both light and inverted dark backgrounds. An automated test renders every template and checks language, a single heading, image alternatives, link text and minimum font size. A manual pass before freeze checks Gmail web, Outlook web, Apple Mail on iOS and Gmail on Android in light and dark mode.
* **Rationale**. FR-051, SC-005, SC-009 and principle V.
* **Alternatives considered**. A paid rendering preview service (cost, and four manual checks cover the users we have).

## R21. Demo and reserved addresses

* **Decision**. Before inserting an EmailMessage, ask 013's service whether the user is a demo account, check whether the address is at `DEMO_EMAIL_DOMAIN` (DR-045, which also covers code emails before an account exists), and check the address against reserved domains (`example.com`, `example.net`, `example.org` and the `.test`, `.example`, `.invalid` and `.localhost` top level domains). Either case stores the message as suppressed with reason `demo` or `reserved_domain`. In app notifications are created as normal.
* **Rationale**. Judges' trials must not spend the daily quota or bounce (FR-009), and demo accounts sign in with a fixed code shown on the demo status page (F27).
* **Alternatives considered**. Sending demo emails to a team inbox (quota and noise).

## R22. SMS, WhatsApp messaging and push

* **Decision**. Out of scope (FR-053). Rationale is in the spec's Assumptions. The catalogue's channel field allows adding a channel later without changing triggers.
* **Rationale**. Cost per message, carrier sender registration in Kenya, extra personal data, and no MVP need.
* **Alternatives considered**. Africa's Talking SMS for sign in codes (would help users without reliable email, revisit with pilot evidence).
