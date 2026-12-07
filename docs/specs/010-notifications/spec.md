# Feature Specification: Notifications

**Feature Branch**: `010-notifications`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Transactional email with templates (sign in code, welcome for tutor and student, tutor ready to get paid, top up done, booking confirmed with a calendar file, booking reminders 24 hours and 1 hour before, deposit outcomes, session summary with receipt link, withdrawal done (mock), account email change, account deletion, developer key created, webhook endpoint failing), an in app notification centre (bell, unread count, list, mark read) fed by the domain events in docs/specs/README.md, notification preferences (mandatory transactional versus optional), templates and copy that follow the screens and copy tone and the no crypto words rule, localisation readiness, deliverability (sender authentication, bounces, complaints, suppression), idempotent sending keyed by event id, retries, rate limits, plain text alternatives, accessible emails, testnet labelling, WhatsApp share links, SMS out of scope, and observability through the delivery log in 012. Hackathon scope is the sign in code, booking confirmation, deposit outcome and session summary. The rest comes later."

**Alignment note**: Aligned on 2026-12-04 with `docs/specs/decisions.md`. Reminders are 60 and 10 minutes before `start_at` (DR-026), security notices, the taken address notice and the waitlist confirmation are hackathon scope (DR-031), and `/unsubscribe` is served by 010 (DR-033).

## User Scenarios & Testing *(mandatory)*

**Notification catalogue and hackathon scope.** Every notification kind, its trigger, its channels and whether it is built for the 18 December submission.

| Notification | Email | In app | Trigger | Hackathon scope |
|---|---|---|---|---|
| Sign in code (also the confirmation codes for email change and deletion) | Yes | No | Direct request from 004 | **MVP** |
| Booking confirmed, with calendar file | Yes, tutor and student | Yes, tutor and student | `booking.created` | **MVP** |
| Deposit outcome (no-show or cancellation) | Yes, tutor and student | Yes, tutor and student | `deposit.settled`, `deposit.released` | **MVP** |
| Session summary with receipt link | Yes, tutor and student | Yes, tutor and student | `receipt.ready` | **MVP** |
| Booking cancelled | No (the deposit outcome email covers it) | Yes, the other party | `booking.cancelled` | **MVP** (in app only) |
| Welcome (tutor and student versions) | Yes | Yes | `account.created` | Later |
| Ready to get paid (tutor) | Yes | Yes | `tutor.ready` | Later |
| Money added (top up done) | Yes | Yes | `topup.completed` | Later |
| Withdrawal sent (mock) | Yes | Yes | `withdrawal.completed` | Later |
| Booking reminders, 60 and 10 minutes before `start_at` (DR-026) | Yes, tutor and student | Yes | Scheduled by 010 on `booking.created`, cancelled on `booking.cancelled`, `deposit.settled` and `deposit.released` (DR-030) | Later |
| Account email changed | Yes, old and new address | Yes | Direct request from 004 (no event exists) | **MVP** (DR-031) |
| Email change to an address that already has an account | Yes, to that address | No | Direct request from 004 | **MVP** (DR-031) |
| Account deletion scheduled and cancelled | Yes | No | `account.deletion_scheduled`, `account.deletion_cancelled` (004 internal events) | **MVP** (DR-031) |
| Waitlist confirmation (double opt in) | Yes, to the signup address | No | Direct request from 015 (no event exists) | **MVP** (DR-031) |
| One click unsubscribe from product update emails at `/unsubscribe` | Not applicable | Not applicable | User action, consent written through 014 | **MVP** (DR-033) |
| Developer key created | Yes | Yes | Direct request from 011 | Later |
| Webhook endpoint failing | Yes | Yes | Direct request from 011 | Later |
| Notification preferences and per category unsubscribe | Not applicable | Not applicable | User action | Later |
| Bounce, complaint and suppression handling | Not applicable | Not applicable | Email provider events | Later (sender authentication is MVP) |
| Kiswahili and Bahasa Indonesia translations | Not applicable | Not applicable | Not applicable | Later (English catalogue and locale plumbing are MVP) |

Events that never notify users, on purpose, are `session.started`, `session.minute_paid`, `session.paused`, `session.resumed`, `session.ended`, `deposit.held`, `reconciliation.issue`, `account.deleted` and `account.suspended`. The live session screen already shows the first five in real time, `booking.created` covers `deposit.held`, reconciliation issues are for operators in 012, the address is already erased when `account.deleted` arrives, and suspension is communicated by operators in 012.

Notifications are driven only by domain events (DR-030). Direct requests exist only where no event carries the message, which are code emails, the email change notices and the waitlist confirmation.


### User Story 1 - Receive a sign in code by email (Priority: P1, hackathon MVP)

A tutor or student types their email on the sign in screen and receives a short, clear email with a 6 digit code within seconds, so they can sign in without a password.

**Why this priority**: Nobody can use Dakika without it. F01 and journeys J1 and J2 depend on it, and it is the first email every judge and pilot user sees.

**Independent Test**: Request a code for a fresh address on the hosted stack, confirm the email arrives with the code, a plain text part, the testnet line, and no crypto words, and confirm that sign in with that code succeeds.

**Acceptance Scenarios**:

1. **Given** a valid email address, **When** 004 asks for a sign in code to be sent, **Then** an email with the 6 digit code, how long it is valid and a "did not ask for this" line is handed to the provider within 5 seconds, and 004 is told it was sent.
2. **Given** a sign in code email, **When** the recipient reads it on a phone lock screen preview, **Then** the subject and preview text do not contain the code.
3. **Given** the provider is unavailable or the daily quota is used up, **When** 004 asks for a code to be sent, **Then** 010 answers within 5 seconds that the email could not be sent, so 004 stores no usable code and the person can try again. Sign in codes are never retried in the background.
4. **Given** 004 asks for the same code to be sent twice with the same request id, **When** both requests are processed, **Then** exactly one email is sent.
5. **Given** the address belongs to a demo account (013), **When** a code is requested, **Then** no email is sent and the attempt is logged as suppressed.
6. **Given** any sign in code email, **When** the delivery log is inspected, **Then** the code itself appears nowhere in stored records or logs.

---

### User Story 2 - Booking confirmed with a calendar file (Priority: P1, hackathon MVP)

When a student books a session and the deposit is held, both the student and the tutor get an email that confirms the time in their own time zone, the deposit amount and what happens to it, the room link, a calendar file they can add in one tap, and a button to share the room link on WhatsApp. Both also see the booking in the notification centre.

**Why this priority**: Journey J3 step 3 promises a calendar style confirmation to both parties. It makes the deposit feel safe and reduces no-shows, which serves guarantee G3.

**Independent Test**: Create a booking on the hosted stack and confirm both parties receive the email with a calendar attachment that imports into a common calendar app at the right time, and that the in app list shows a new booking item.

**Acceptance Scenarios**:

1. **Given** a booking becomes confirmed with a held deposit, **When** `booking.created` is processed, **Then** the student and the tutor each receive one confirmation email and one in app notification.
2. **Given** the student's time zone is Europe/London and the tutor's is Africa/Nairobi, **When** both read the email, **Then** each sees the start time in their own time zone with the zone named.
3. **Given** the confirmation email, **When** the recipient opens the calendar attachment, **Then** the event has the correct start, the planned duration, the room link and the title "Dakika session with {name}".
4. **Given** the confirmation email, **When** the recipient taps "Share on WhatsApp", **Then** WhatsApp opens with a prefilled message containing the room link and no email address.
5. **Given** the student's email copy, **When** it describes the deposit, **Then** it uses the deposit sentence from the screens and copy document with the deposit amount and the tutor's name.
6. **Given** `booking.created` is delivered twice, **When** both deliveries are processed, **Then** each party still receives exactly one email and one in app item.

---

### User Story 3 - Know what happened to a deposit (Priority: P1, hackathon MVP)

When a booked session ends in a no-show or a cancellation, both people get a plain explanation of where the deposit went, by email and in the notification centre. F15 acceptance criterion 6 requires the in app message.

**Why this priority**: Guarantee G3 only feels fair if people are told, in words they trust, what happened to the money. Judges check no-show handling.

**Independent Test**: Run the student no-show and tutor no-show scenarios in demo mode and confirm both parties receive the matching message within one minute of resolution.

**Acceptance Scenarios**:

1. **Given** a student no-show settles the deposit to the tutor, **When** `deposit.settled` with reason student no-show is processed, **Then** the tutor reads "{student} missed the session. You received the {amount} deposit." and the student reads "You missed your session with {tutor}. Your deposit went to {tutor}."
2. **Given** a tutor no-show releases the deposit, **When** `deposit.released` with reason tutor no-show is processed, **Then** the student reads "{tutor} did not join. Your deposit has been released back to you." and the tutor reads "You missed a booked session with {student}. Their deposit was returned."
3. **Given** neither person joined, **When** the deposit is released, **Then** both are told the booking lapsed and the deposit went back to the student.
4. **Given** a cancellation released or settled the deposit (reasons `cancelled_in_time`, `cancelled_late`, `tutor_cancelled`), **When** the deposit event is processed, **Then** both are told who cancelled and where the deposit went, consistent with the tutor's late cancel policy.
5. **Given** a deposit settled at minute 10 of a session (`minute_10`) or released because the session ended before minute 10 (`ended_early`), **When** the event is processed, **Then** no separate deposit message is sent, because the session summary covers it.
6. **Given** the student reached the waiting room but the lesson never started (`not_started`, DR-024), **When** the release is processed, **Then** both are told the lesson did not start and the deposit went back to the student.
7. **Given** a deposit released for an operational reason (`safety_release` or `hold_lost`), or a reason 010 does not know, **When** the event is processed, **Then** both get a neutral in app item ("Your deposit was returned" for the two operational reasons, "There is an update about your deposit" for an unknown reason), and no email.
8. **Given** the email mentions an amount, **When** it is rendered on testnet, **Then** the amount shows in the recipient's display currency with the demo rate label and the testnet line.

---

### User Story 4 - Session summary with a receipt link (Priority: P1, hackathon MVP)

After a session ends and its receipt is final, both people get a short summary by email and in the notification centre. Duration, minutes paid, deposit minutes, totals, and for the tutor the amount received, with a link to the full receipt.

**Why this priority**: It closes journey J4 and J6, gives tutors a durable record outside the app, and is the proof of guarantees G1 and G2 that people keep.

**Independent Test**: Complete a short demo speed session and confirm both parties receive a summary whose numbers match the on screen summary card and whose link opens the receipt after sign in.

**Acceptance Scenarios**:

1. **Given** a receipt becomes final, **When** `receipt.ready` is processed, **Then** the tutor and the student each receive one summary email and one in app item.
2. **Given** the summary email, **When** compared with the summary screen S11, **Then** duration, minutes, deposit minutes, total, fee and the tutor's received amount match exactly.
3. **Given** the summary email, **When** the recipient taps "View receipt", **Then** the receipt page opens, asking them to sign in first if needed.
4. **Given** a session that ended before any minute was paid, **When** the receipt is final, **Then** the summary says no minutes were charged.
5. **Given** the summary email, **When** it is reviewed against the word list, **Then** it contains no payment hashes and no crypto words.

---

### User Story 5 - In app notification centre (Priority: P1, hackathon MVP)

A signed in tutor or student sees a bell in the app header with an unread count. Opening it lists recent notifications, newest first, each with a short message, a time, and a link to the related booking, receipt or screen. Opening an item marks it read, and "Mark all as read" clears the count.

**Why this priority**: F15 requires an in app message about the deposit, and people who mistype or ignore email still need to know about bookings and outcomes.

**Independent Test**: Trigger a booking and a no-show in demo mode, confirm the unread count rises, the items read correctly at 360 px wide and with a screen reader, and that marking read updates the count on every open tab within one minute.

**Acceptance Scenarios**:

1. **Given** unread notifications exist, **When** the user views any app screen, **Then** the bell shows the unread count in text that is also announced as "{n} unread notifications".
2. **Given** the user opens the notification list, **When** it loads, **Then** the latest 20 items show newest first, with a way to load older items.
3. **Given** an unread item, **When** the user activates it, **Then** it is marked read and the user is taken to its link.
4. **Given** several unread items, **When** the user activates "Mark all as read", **Then** all become read and the count disappears.
5. **Given** no notifications, **When** the list opens, **Then** a friendly empty state says there is nothing yet.
6. **Given** the list fails to load, **When** the user opens it, **Then** a plain message with a retry action appears and the rest of the screen keeps working.
7. **Given** a user tries to read or mark another user's notification, **When** the request is made, **Then** it is refused as not found.

---

### User Story 6 - Emails that arrive and are tracked (Priority: P2, partial MVP)

Dakika's emails come from an authenticated sender domain, so they reach inboxes instead of spam. Every email is recorded with its status so operators can see in 012 whether a message was sent, delivered, bounced or suppressed. Addresses that hard bounce or complain stop receiving email.

**Why this priority**: Without sender authentication the sign in code lands in spam and the demo fails. Tracking and suppression protect the sender reputation once real pilot users sign up.

**Independent Test**: Check sender authentication results in a received message's headers, send to the provider's bounce test address and confirm the address becomes suppressed and the delivery log shows the bounce.

**Acceptance Scenarios**:

1. **Given** any Dakika email, **When** a mailbox provider checks it, **Then** sender authentication and alignment pass for the sending domain. (MVP)
2. **Given** an email is created, sent, fails or is suppressed, **When** an operator opens the delivery log in 012, **Then** the message's template, recipient (masked), status, attempts and time are visible. (MVP)
3. **Given** the provider reports a hard bounce or a spam complaint, **When** the report is received, **Then** the address is added to the suppression list and later emails to it are not sent, except sign in codes to an address suppressed for a complaint, which the person asked for on screen. (Later)
4. **Given** a forged provider report, **When** it is received, **Then** it is rejected and nothing changes. (Later)
5. **Given** the bounce or complaint rate crosses its threshold, **When** the check runs, **Then** an operator alert is raised in 012. (Later)

---

### User Story 7 - Booking reminders (Priority: P2, later)

Both people get two reminders before a booked session, 60 minutes and 10 minutes before `start_at` (`BOOKING_REMINDER_OFFSETS_MINUTES`, DR-026). There is no 24 hour reminder while bookings are limited to `BOOKING_MAX_LEAD_HOURS` ahead. The reminder carries the room link and the time in the recipient's time zone.

**Why this priority**: Reminders reduce no-shows (F29, a Could). They matter more once bookings can be made more than `BOOKING_MAX_LEAD_HOURS` ahead.

**Independent Test**: In demo mode, book a session about 90 minutes ahead and confirm both parties receive the 60 minute and the 10 minute reminders at the expected times, and none after a cancellation.

**Acceptance Scenarios**:

1. **Given** `booking.created` for a booking whose `start_at` is more than 60 plus `BOOKING_REMINDER_MIN_LEAD_MINUTES` minutes away, **When** 60 minutes before `start_at` arrives, **Then** both receive the 60 minute reminder.
2. **Given** a booking whose `start_at` is less than 60 plus `BOOKING_REMINDER_MIN_LEAD_MINUTES` minutes away when `booking.created` is processed, **When** it is processed, **Then** the 60 minute reminder is not scheduled.
3. **Given** a confirmed booking whose `start_at` is more than 10 plus `BOOKING_REMINDER_MIN_LEAD_MINUTES` minutes away when it is created, **When** 10 minutes before `start_at` arrives, **Then** both receive the 10 minute reminder.
4. **Given** a booking was cancelled or already resolved, **When** a reminder becomes due, **Then** it is not sent.
5. **Given** a user turned off reminders, **When** a reminder becomes due, **Then** only the in app item is created.

---

### User Story 8 - Account and money lifecycle emails (Priority: P2, later)

New tutors and students get a welcome email in the tone of the home page. A tutor is told when their payments are ready, with their room and booking links and a WhatsApp share button. Students are told when money was added. Tutors are told when a withdrawal was sent. Every money email says clearly that it is a testnet demo and no real money moved.

**Why this priority**: These help onboarding (J1, J2, J7) but the app already shows each state on screen, so they are not needed for the demo.

**Independent Test**: Sign up a tutor, wait for ready, top up a student and withdraw as the tutor, then confirm the four emails arrive with the right copy and testnet labels.

**Acceptance Scenarios**:

1. **Given** `account.created` for a tutor, **When** processed, **Then** the tutor receives the tutor welcome email with the three steps from the home page.
2. **Given** `account.created` for a student, **When** processed, **Then** the student receives the student welcome email with the promise "Pay only for the minutes you get. Stop any time."
3. **Given** `tutor.ready`, **When** processed, **Then** the tutor receives "Ready to get paid" with the room link, booking link and a WhatsApp share button.
4. **Given** `topup.completed`, **When** processed, **Then** the student receives "Money added" with the new balance and the testnet line.
5. **Given** `withdrawal.completed`, **When** processed, **Then** the tutor receives "Sent to M-Pesa" with the masked phone number, the amount and the line "Testnet demo. No real money moves."

---

### User Story 9 - Choose which emails to get (Priority: P2, later)

A user opens Account, Notifications and turns optional email categories on or off. Mandatory emails are listed as always on, with the reason. Every optional email has a one click unsubscribe that works without signing in.

**Why this priority**: Respecting choice is required under Kenya's Data Protection Act 2019 and by mailbox providers, but in the hackathon every email is triggered by the user's own action.

**Independent Test**: Turn off session summaries, finish a session, confirm only the in app item appears, then use the unsubscribe link in a reminder email from a signed out browser and confirm the category turns off.

**Acceptance Scenarios**:

1. **Given** the preferences screen, **When** it loads, **Then** each optional category shows a labelled switch and mandatory categories show "Always on" with a one line reason.
2. **Given** an optional category is turned off, **When** an email of that category is due, **Then** no email is sent and the in app item is still created.
3. **Given** an optional email, **When** the recipient uses the unsubscribe link, **Then** the `/unsubscribe` confirmation screen turns off that category in one action, without sign in.
4. **Given** a mailbox provider's one click unsubscribe, **When** it is used, **Then** the category turns off without any page view.
5. **Given** a tampered unsubscribe link, **When** used, **Then** nothing changes and a plain error is shown.

---

### User Story 10 - Security and developer notices (Priority: P2, security notices hackathon MVP, developer notices later)

A user who changes their account email is told at both the old and the new address. Someone who tries to change their email to an address that already has an account is told at that address, without the screen revealing it. A user who asks to delete their account gets a confirmation of what will be deleted and when, and a second email if they cancel. A developer is told when an API key is created on their account, and when a webhook endpoint keeps failing or has been disabled.

**Why this priority**: These protect accounts and integrations. DR-031 moves the security notices into the hackathon scope because 004 ships email change and deletion before the pilot. The developer notices arrive with 011's developer platform, which is partial in the hackathon.

**Independent Test**: Change an account email, try a change to a taken address, request and cancel deletion, then (later) create an API key and break a webhook endpoint in the sandbox, and confirm each notice arrives with the right content and no secret.

**Acceptance Scenarios**:

1. **Given** an email change is confirmed, **When** 004 asks for the notice, **Then** the old address gets "Your Dakika email was changed" with a way to get help, and the new address gets a confirmation. (MVP)
2. **Given** `account.deletion_scheduled`, **When** it is processed, **Then** the user receives what will be deleted, what is kept for `RECORD_RETENTION_YEARS` and why, and the date it completes, with how to cancel. (MVP)
3. **Given** `account.deletion_cancelled`, **When** it is processed, **Then** the user receives "Your account will not be deleted". (MVP)
4. **Given** 004 reports an email change to an address that already has an account, **When** it asks for the notice, **Then** that address receives `email_change_address_taken` saying someone tried to move another Dakika account to it, with no detail about the other account. (MVP)
5. **Given** an API key is created, **When** 011 asks for the notice, **Then** the account email receives the key name, its visible prefix, the time, and how to revoke it, and never the secret. (Later)
6. **Given** a webhook endpoint crosses 011's failure threshold, **When** 011 asks for the notice, **Then** the developer receives the endpoint address, the last error in plain words and a link to the webhooks screen, at most once per endpoint per day. (Later)
7. **Given** these are security notices, **When** the user views preferences, **Then** they are listed as always on.

---

### User Story 11 - Ready for Kiswahili and Bahasa Indonesia (Priority: P3, later)

Every email and in app message is written from a message catalogue keyed by locale, so adding Kiswahili or Bahasa Indonesia (F32) needs only translated strings, not code changes.

**Why this priority**: The regional story matters for judges and the roadmap, but translations are a Could.

**Independent Test**: Add a test locale with marked strings, set a user's locale to it, trigger each MVP notification and confirm every visible string comes from the test locale, with English used for any missing key.

**Acceptance Scenarios**:

1. **Given** a user with locale English, **When** any notification renders, **Then** all text comes from the English catalogue.
2. **Given** a user with a locale that lacks a key, **When** a notification renders, **Then** English is used for that key and the gap is logged once.
3. **Given** numbers of minutes, **When** rendered, **Then** plural forms follow the locale's rules.

---

### User Story 12 - Waitlist confirmation and one click unsubscribe (Priority: P2, hackathon MVP)

A visitor who joins the waitlist (015) gets a confirmation email with one "Confirm" button. Every email that asks for or carries marketing consent has an unsubscribe link and mailbox provider one click headers. The link opens `/unsubscribe`, which works signed out and stops product update emails in one action, recorded in 014's consent store (DR-031, DR-032, DR-033).

**Why this priority**: 015 cannot open the waitlist before the marketing site goes live without a confirmation email, and the Data Protection Act requires an easy way to withdraw consent.

**Independent Test**: Join the waitlist with a real inbox, confirm the email arrives with the button and the unsubscribe headers, then use the unsubscribe link from a signed out browser and Gmail's unsubscribe button, and confirm 014 records a `marketing_email` withdrawal both times.

**Acceptance Scenarios**:

1. **Given** 015 asks for a waitlist confirmation, **When** it is processed, **Then** one `waitlist_confirmation` email goes to the signup address with the confirm link 015 supplies, the link lifetime in days, and the testnet line, with no tracking and no rewritten links.
2. **Given** 015 asks twice for the same signup id, **When** both requests are processed, **Then** one email is sent.
3. **Given** the recipient opens the unsubscribe link, **When** `/unsubscribe` loads, **Then** it says what will stop and offers one "Stop these emails" button, and nothing changes until it is pressed.
4. **Given** the button is pressed, or the mailbox provider's one click unsubscribe is used, **When** the request reaches 010, **Then** a `marketing_email` withdrawal is recorded through 014's consent service and the page confirms it. Repeating it changes nothing further.
5. **Given** a tampered or unknown link, **When** it is used, **Then** nothing changes and a plain message offers sign in to manage emails.

### Edge Cases

* **Duplicate events.** The same domain event delivered twice never produces a second email or in app item. Idempotency is keyed by event id, template or kind, and recipient.
* **Out of order events.** `deposit.released` arrives before `booking.created` has been processed. Each notification is independent, so both are delivered, and the deposit message does not assume a prior confirmation.
* **Stale scheduled reminders.** A booking is cancelled, rescheduled or resolved after a reminder was scheduled. The reminder checks the booking state and `start_at` when it runs and is skipped if they changed.
* **Bookings inside the reminder window.** An offset in `BOOKING_REMINDER_OFFSETS_MINUTES` (60, 10) is scheduled only when `start_at` is more than that offset plus `BOOKING_REMINDER_MIN_LEAD_MINUTES` away when `booking.created` is processed. Demo slots that start 2 minutes ahead (DR-025) get no reminder.
* **Unknown deposit reason.** A deposit event with a reason outside the fixed list in DR-022 produces only the neutral in app item and a warning log, never an email that could misstate where money went.
* **Missing time zone.** A user whose time zone is unknown sees times in UTC with "UTC" written next to them, never an unlabelled time.
* **Missing display currency.** Display currency is stored on the User (004, DR-010). If it is absent, tutors see KES and students see USD, with the demo rate label.
* **Invalid or undeliverable address.** The provider rejects an address as malformed. The message is marked failed with a plain reason and not retried.
* **Provider outage.** Background sends are retried with backoff for up to about 15 minutes. Code emails are not retried, and 004 tells the person to try again. After retries are exhausted the message is marked failed and an operator alert is raised when failures cluster.
* **Provider rate limit or daily quota reached.** Sends wait and retry within the limit. Sign in codes go first. When the daily quota is close, optional emails are deferred and an operator alert is raised.
* **Recipient flooding.** A recipient never receives more than `EMAIL_RECIPIENT_HOURLY_CAP` emails in an hour, except sign in codes, which 004 rate limits.
* **Demo and judge accounts.** Emails to demo accounts, to any address at `DEMO_EMAIL_DOMAIN` and to reserved test domains are never sent and are logged as suppressed, so judges' trials cannot exhaust the quota (DR-045). In app items are still created.
* **Deleted accounts.** Pending emails for a user who has been erased are cancelled, their in app items and preferences are deleted, and logged recipients are masked. The suppression list keeps only a keyed hash of the address.
* **Email change in flight.** An email queued before an address change goes to the address that was current when the email was created, except security notices, which are addressed explicitly.
* **Suppressed address signs in.** Sign in codes are still attempted to an address suppressed for a complaint, because the person asked for it on screen. Hard bounced addresses are not retried and the sign in screen says the code could not be delivered.
* **Very long names or subjects.** Names are truncated with an ellipsis in subjects and previews, never in bodies, and all user text is escaped.
* **Hostile names.** A display name containing markup or a link is shown as plain text in every email and in app item.
* **Concurrent mark read.** Marking read from two tabs at once ends in the same state without errors. Marking an already read item read again succeeds.
* **Slow networks and offline.** The bell keeps showing the last known count while a refresh fails, and never blocks the page.
* **Many notifications.** The list pages with a cursor. Items older than `NOTIFICATION_RETENTION_DAYS` are removed.
* **Mobile.** Emails render in a single column, readable at 320 px, with buttons at least 44 px tall. The list works at 360 px wide.
* **Dark mode email clients.** Logos and buttons stay legible when a client inverts colours. No text is placed in images.
* **Screen readers.** Emails declare their language, use real headings and descriptive link text, and keep layout tables hidden from assistive tech.
* **Testnet problems.** A deposit outcome or receipt can be delayed by testnet issues. Notifications follow the events, so they are late rather than wrong, and never claim an outcome that has not happened.
* **Provider reports for unknown messages.** A delivery report for a message Dakika does not know is acknowledged and ignored.
* **Clock skew in calendar files.** Calendar files use UTC times with a stable identifier, so a corrected booking time updates the same calendar event.

## Requirements *(mandatory)*

### Functional Requirements

**Sending and catalogue**

* **FR-001**: The system MUST deliver notifications on two channels, email and in app. Every notification kind MUST be defined once in a catalogue that states its trigger, recipients, channels, category, whether email is mandatory, and its hackathon scope, as in the Scope at a glance table.
* **FR-002**: The system MUST create notifications only from the domain events in `docs/specs/README.md` that the catalogue lists (DR-030), and from direct requests for messages no event carries (004 for code emails, email change notices and the taken address notice, 011 for developer key and webhook failure notices, 015 for the waitlist confirmation). Domain events not listed in the catalogue MUST produce no notification.
* **FR-003**: Each email and each in app notification MUST be created at most once per source event or request id, notification kind and recipient, however many times the source is delivered or retried.
* **FR-004**: Emails MUST be sent in the background with automatic retries and increasing delays for temporary failures, for up to `EMAIL_SEND_RETRY_LIMIT` attempts. Permanent failures (malformed or rejected address) MUST NOT be retried.
* **FR-005**: Code emails requested by 004 (sign in, email change confirmation, deletion confirmation) MUST be sent while 004 waits, ahead of all other email, and MUST return within 5 seconds whether the email was sent, suppressed (with the reason) or could not be sent. They MUST NOT be retried in the background, because 004 keeps no usable code when sending fails (004/FR-010).
* **FR-006**: A code MUST NOT appear in the subject, the preview text, stored records, job records or logs. It exists only in memory for the duration of the send.
* **FR-007**: The system MUST respect the email provider's request rate and daily quota, sending sign in codes first and deferring optional emails when the daily quota is close.
* **FR-008**: The system MUST NOT send more than `EMAIL_RECIPIENT_HOURLY_CAP` emails to one recipient in an hour, excluding sign in codes, and MUST log any email held back by this cap.
* **FR-009**: The system MUST NOT send email to demo accounts (013), to addresses at `DEMO_EMAIL_DOMAIN` (DR-045), to reserved test domains, to addresses suppressed for a hard bounce, or to addresses suppressed for a complaint except sign in codes. It MUST log each such message as suppressed with the reason, and MUST tell 004 when a sign in code could not be sent so the sign in screen can say so.
* **FR-010**: Email sending MUST be switchable off for an environment by configuration, in which case messages are logged as suppressed with reason disabled and in app notifications still work.

**Content and copy**

* **FR-011**: Every email MUST include an HTML part and a plain text part with the same information, a subject, and preview text.
* **FR-012**: All email and in app copy MUST follow the tone and wording of `docs/6. features/03-screens-and-copy.md`, reuse its exact sentences where one exists (deposit, no-show messages, testnet banner, readiness), and use only glossary vocabulary. No email or in app message may contain channel, node, invoice, wallet, token, hash, tick, HTLC, TLC, liquidity, faucet or devnet, and CKB may appear only as small print where a receipt figure is quoted.
* **FR-013**: Every email sent from a testnet deployment MUST carry the banner text of DR-037, "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value.", as its first body text, and every email that states an amount MUST label converted amounts as using the demo rate.
* **FR-014**: Amounts MUST be shown in the recipient's display currency stored on the User (004), formatted by 006's money formatter exported through 001's shared module (DR-010, constitution II), from integer amounts supplied by the owning feature. Notifications MUST NOT compute money values beyond formatting.
* **FR-015**: Times MUST be shown in the recipient's time zone with the zone named. When the time zone is unknown, times MUST be shown in UTC labelled "UTC".
* **FR-016**: User supplied text (names, subjects, bios) MUST be escaped in every channel and truncated with an ellipsis where a length limit applies, never in a way that changes meaning in the body.
* **FR-017**: Emails MUST NOT include payment references, account secrets, API key secrets, deposit secrets or full phone numbers. Phone numbers MUST be masked to the last 3 digits.
* **FR-018**: Every email MUST include the sender's identity (Dakika), a way to get help (the `/help` link, and `support@dakika.codewitheugene.top` only once Cloudflare Email Routing delivers it to the team inbox, DR-053), and for marketing consent emails and optional categories a working unsubscribe link and the matching mailbox provider unsubscribe headers.
* **FR-019**: Links in emails MUST point to Dakika's app host `https://dakika.codewitheugene.top`, MUST NOT be rewritten for click tracking, and emails MUST NOT contain open tracking pixels.

**Specific notifications**

* **FR-020**: When 004 requests a sign in code email, the system MUST send the code, its validity of 10 minutes (from F01), and a line telling the reader to ignore the email if they did not ask for it.
* **FR-021**: On `booking.created`, the system MUST send the student and the tutor a confirmation email and create an in app notification for each, containing the other party's name, start time, planned duration, deposit amount, the room link, and the student or tutor version of the deposit explanation.
* **FR-022**: The booking confirmation email MUST attach the booking's calendar file as produced by 008 (008/FR-042), with a stable identifier per booking, absolute start and end, a title naming the other person, the room link, and no attendee email addresses.
* **FR-023**: Booking confirmation and tutor ready emails MUST include a "Share on WhatsApp" link that opens WhatsApp with a prefilled message containing only the relevant link and a short sentence. No WhatsApp messages are sent by Dakika.
* **FR-024**: On `deposit.settled` or `deposit.released`, the system MUST notify both parties by email and in app with the message for the event's `reason` from DR-022 (`student_no_show`, `tutor_no_show`, `neither_present`, `not_started`, `cancelled_in_time`, `cancelled_late`, `tutor_cancelled`), MUST create only a neutral in app item for `hold_lost`, `safety_release` and any unknown reason, and MUST send nothing for `minute_10` and `ended_early`, which the session summary covers.
* **FR-025**: On `booking.cancelled`, the system MUST create an in app notification for the party who did not cancel. The email for a cancellation is the deposit outcome email.
* **FR-026**: On `receipt.ready`, the system MUST send each participant a summary email and create an in app notification with duration, minutes paid, deposit minutes, total, fee, and for the tutor the amount received, matching the summary screen, and a link to the receipt.
* **FR-027**: (Later) On `account.created`, the system MUST send the tutor or student welcome email matching the role.
* **FR-028**: (Later) On `tutor.ready`, the system MUST notify the tutor with "Ready to get paid", the room link, the booking link and a WhatsApp share link.
* **FR-029**: (Later) On `topup.completed` and `withdrawal.completed`, the system MUST notify the user with the amount, the new balance where supplied, and the testnet line. The withdrawal message MUST state that the M-Pesa transfer is simulated on testnet.
* **FR-030**: (Later) On `booking.created`, the system MUST schedule reminders for both parties at each offset in `BOOKING_REMINDER_OFFSETS_MINUTES` (60, 10) before `start_at`, skipping any offset whose send time is less than `BOOKING_REMINDER_MIN_LEAD_MINUTES` away. On `booking.cancelled`, `deposit.settled` or `deposit.released` for the booking, pending reminders MUST be cancelled. Before sending, the system MUST re-check that the booking is still confirmed with the same `start_at`. There is no 24 hour reminder (DR-026).
* **FR-031**: When 004 requests an email change notice, the system MUST send a notice to both the old and the new address. When 004 reports an email change to an address that already has an account, the system MUST send `email_change_address_taken` to that address only. On `account.deletion_scheduled` and `account.deletion_cancelled`, the system MUST send the matching `account_deletion` email to the address on file (DR-031).
* **FR-032**: (Later) When 011 requests a developer key notice, the system MUST send the key name, visible prefix, creation time and revoke instructions. When 011 requests a webhook failing notice, the system MUST send at most one per endpoint per 24 hours.

**In app notification centre**

* **FR-033**: Signed in users MUST see a notification bell on every app screen with the unread count shown as text and exposed to assistive tech, capped at "9+".
* **FR-034**: Users MUST be able to list their notifications newest first in pages of 20 with a cursor, open one (which marks it read and navigates to its link), mark one read, and mark all read.
* **FR-035**: The unread count MUST refresh at least once a minute while the app is open and immediately after any mark read action, without full page reloads.
* **FR-036**: In app notifications MUST store the kind and its parameters rather than rendered text, so they render in the viewer's current language and currency.
* **FR-037**: A user MUST only ever see and change their own notifications. Requests for another user's notification MUST return not found.
* **FR-038**: In app notifications older than `NOTIFICATION_RETENTION_DAYS` MUST be deleted automatically.

**Preferences and unsubscribe (Later)**

* **FR-039**: Email categories MUST be security (sign in code, email change, taken address, deletion, developer key), money outcomes (booking confirmed, deposit outcome) and waitlist (the waitlist confirmation, sent only on the person's own request), which are mandatory, and account (welcome, ready to get paid), receipts (session summary, money added, withdrawal sent), reminders and developer (webhook failing), which are optional and on by default.
* **FR-040**: Users MUST be able to turn each optional email category on or off at `/account/notifications`. In app notifications are not affected by these switches.
* **FR-041**: Every optional email MUST carry a signed unsubscribe link for its category that opens `/unsubscribe` and works without sign in through a confirmation step, and mailbox provider one click unsubscribe headers that turn the category off directly in 010's preferences.
* **FR-042**: Unsubscribe links MUST be unguessable and tamper evident, signed and verified by 014's consent service, and a tampered link MUST change nothing.

**Deliverability and tracking**

* **FR-043**: Email MUST be sent from `noreply@dakika.codewitheugene.top` with sender authentication (SPF and DKIM) passing and aligned for that domain, and a DMARC policy published, before any pilot user signs up.
* **FR-044**: The system MUST record every email with its template, category, masked recipient, locale, source, status (queued, sending, sent, delivered, delivery delayed, bounced, complained, failed, suppressed, skipped), attempts, plain reason for failure and timestamps, and expose this record to 012's delivery log. The record MUST NOT contain the rendered body.
* **FR-045**: (Later) The system MUST accept signed delivery reports from the email provider, reject unsigned or forged reports, ignore duplicates, and update the matching email's status.
* **FR-046**: (Later) A hard bounce or a complaint MUST add the address to the suppression list, stored as a keyed hash. A soft bounce MUST NOT suppress.
* **FR-047**: (Later) The system MUST raise an operator alert through 012 when the bounce rate over the last 24 hours exceeds 4 percent, the complaint rate exceeds 0.1 percent, failed sends cluster, or the daily quota passes 80 percent.

**Privacy, localisation and accessibility**

* **FR-048**: When 004 erases a user, the system MUST delete that user's in app notifications and preferences, cancel their pending emails, and mask the recipient on their email records. When 004 exports a user's data, the system MUST supply their notifications and preferences.
* **FR-049**: Email records MUST be deleted after `EMAIL_LOG_RETENTION_DAYS`.
* **FR-050**: All notification text MUST come from a message catalogue keyed by locale with English as the fallback, with plural rules per locale, so adding a language needs no code change.
* **FR-051**: Emails MUST declare their language, use one main heading, real paragraphs and descriptive link text, have text contrast of at least WCAG 2.2 AA, a body font of at least 16 px, buttons at least 44 px tall, alternative text on every image, layout tables hidden from assistive tech, and no information conveyed by colour or images alone.
* **FR-052**: The notification centre MUST meet WCAG 2.2 AA, work at 360 px wide, be fully keyboard operable, return focus to the bell when closed, and convey read and unread state in words and not colour alone.

**Waitlist and unsubscribe (MVP)**

* **FR-054**: When 015 requests a waitlist confirmation for a signup id, the system MUST send one `waitlist_confirmation` email to the signup address with the confirm link and lifetime 015 supplies, an unsubscribe link and RFC 8058 one click headers from 014's `unsubscribeUrl`, and no tracking. A repeat request with the same signup id MUST send nothing.
* **FR-055**: The system MUST serve `/unsubscribe` and its App API (`GET` and `POST /app/unsubscribe`) without sign in (DR-033). The page MUST show what will stop and change nothing until the person confirms. The `POST`, from the page or a mailbox provider's one click request, MUST verify the link with 014's consent service and record a `marketing_email` withdrawal through 014's `ConsentService.record`. Repeating it MUST be safe, and a tampered link MUST change nothing.

**Out of scope**

* **FR-053**: The system MUST NOT send SMS, WhatsApp, push or browser notifications in this release. WhatsApp is used only through share links the user taps.

### Key Entities *(include if feature involves data)*

* **Notification**: One in app message for one user (`ntf_` id). Kind, parameters, link, source event or request id, created time, read time.
* **EmailMessage**: The record of one email to one recipient. Template, category, locale, recipient (masked once final or erased), idempotency key, source, status, attempts, provider message id, failure reason and timestamps. No rendered body.
* **NotificationPreference**: One user's choice for one optional email category. Absent means the default (on).
* **Template**: A catalogue entry defined in code, not in the database. Kind, category, mandatory flag, channels, subject and copy keys, scope.
* **EmailSuppression**: A keyed hash of an address that must not receive email (`sup_` id, prefix requested for registration under DR-004), with the reason (hard bounce, complaint, manual) and when it was added. Owned by 010 as listed in `docs/specs/README.md`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

* **SC-001**: 95 percent of sign in code emails reach the recipient's inbox (not spam) at a major mailbox provider within 30 seconds of the request, measured across 20 test sign ins on the hosted stack.
* **SC-002**: Booking confirmation, deposit outcome and session summary notifications appear in the app within 60 seconds of their triggering event in 95 percent of cases, and the emails are handed to the provider within the same time.
* **SC-003**: Zero duplicate emails or in app items across a test that delivers every MVP trigger event twice.
* **SC-004**: Zero forbidden words found when every template is rendered with sample data and checked against the word list.
* **SC-005**: 100 percent of emails have a plain text part and pass an automated accessibility check for language, headings, contrast and image alternatives.
* **SC-006**: A first time user can find and open the notification about their deposit outcome in under 15 seconds from any app screen, on a 360 px wide phone.
* **SC-007**: Hard bounce rate stays under 2 percent and complaint rate under 0.1 percent across the pilot.
* **SC-008**: Zero sign in codes or other secrets found in a search of the database, job tables and logs after a full test run.
* **SC-009**: Every MVP email renders without layout breakage in the two most used webmail clients and the default mail apps on Android and iOS, in light and dark mode.
* **SC-010**: Operators can tell for any email in the last 90 days whether it was sent, delivered, bounced, suppressed or failed, and why, in under 1 minute.

## Assumptions

* **Email provider and templates** are Resend with React Email, as pinned in `docs/specs/README.md`. The provider's free tier daily quota is enough for the hackathon only because demo accounts are suppressed. A paid plan is needed before a larger pilot.
* **Sending domain** is `dakika.codewitheugene.top`, sender `noreply@dakika.codewitheugene.top`, with SPF, DKIM and DMARC records in Cloudflare (zone `codewitheugene.top`) as set out in "Domains and hosting" in `docs/specs/README.md`. DNS is set on day one because verification can take hours (research note H). Replies go to a monitored support address when one exists.
* **Domain events** are delivered at least once with a stable `evt_` id and the payload fields listed in `contracts/events-consumed.md`. Delivery of events is provided by 001 and the owning features, and 010 only consumes (DR-030).
* **Deposit events carry a reason** from the fixed list in DR-022, plus `amount`, `currency` and `fee`. Booking times are named `start_at`.
* **Users have a language and a time zone**. 004 stores `language` (default `en`) and an IANA `time_zone` (browser zone or `Africa/Nairobi`) on User, and 008 snapshots each participant's zone on the booking. Booking emails use the snapshot, other emails use the User value, and UTC with a label is only a defensive fallback.
* **Money formatting** on the server uses 006's formatter through 001's shared module, the same code as `client/lib/money.ts` (DR-010, constitution II).
* **Codes** are generated, hashed, rate limited and expired by 004, for sign in, email change and deletion confirmation. 010 only delivers them, synchronously, and reports the result. Code validity of 10 minutes comes from F01.
* **Reminder timings** use `BOOKING_REMINDER_OFFSETS_MINUTES` (60 and 10) and `BOOKING_REMINDER_MIN_LEAD_MINUTES` (15) from `docs/specs/constants.md` (DR-026).
* **Other constants** are `EMAIL_SEND_RETRY_LIMIT`, `EMAIL_RECIPIENT_HOURLY_CAP`, `NOTIFICATION_RETENTION_DAYS`, `EMAIL_LOG_RETENTION_DAYS`, `EMAIL_DAILY_QUOTA` and `EMAIL_MAX_SENDS_PER_SECOND`, with the values in the 010 section of `docs/specs/constants.md` (DR-014).
* **Mandatory versus optional** follows common practice for transactional services. Security and money outcome emails cannot be turned off because they protect the account and explain money movement. Everything else can.
* **Preferences screen** sits at `/account/notifications` as in the route map. The signed out unsubscribe confirmation is `/unsubscribe`, served by 010 with 014's consent service (DR-033).
* **Inbound mail** for `support@` and the other contact addresses is routed by Cloudflare Email Routing to the team inbox (DR-053). Templates show those addresses and set Reply-To only after routing is verified.
* **No real time push** for the bell. A refresh once a minute and on focus is enough, because no notification needs to arrive faster than a minute and the session screen already pushes live state.
* **SMS is out of scope** because it costs per message in every market, needs sender registration with Kenyan carriers, adds a phone number to the personal data Dakika keeps (against the data minimisation goal in `docs/5. solution/06-security-trust-and-compliance.md`), and every hackathon notification already reaches users by email and in app. WhatsApp Business messaging is out of scope for the same cost and registration reasons, and share links cover the main need of sending a room link.
* **Push and browser notifications** are out of scope until the installable web app on the roadmap.
* **Operators' alerts** (uptime, failures) are owned by 012 and are not user notifications.
