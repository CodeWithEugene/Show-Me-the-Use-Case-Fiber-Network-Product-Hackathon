# Quickstart: Validate notifications

How to prove 010 works, locally and on the hosted testnet stack. Interfaces are in [contracts/](contracts), fields in [data-model.md](data-model.md).

## Prerequisites

* Server and client running locally per `server/README.md` and `client/README.md`, with 004 sign in working.
* `server/.env` with `EMAIL_TRANSPORT=file` for local runs (emails land in `server/tmp/mail/`), or `EMAIL_TRANSPORT=resend` with a test key for the inbox checks.
* For hosted checks, the Resend domain `dakika.codewitheugene.top` shows Verified, and the SPF, DKIM and DMARC records exist in Cloudflare.
* Two real inboxes you control (one Gmail, one Outlook) and a phone with WhatsApp.
* Demo mode on (013) for the deposit scenarios, so `DEMO_NO_SHOW_GRACE_MINUTES` applies.

## Automated checks

```bash
cd server && pnpm test -- notifications
```

Expected. All suites pass, including idempotency (every MVP event delivered twice gives one row per recipient), fan out (ignored events register no handler, every DR-022 reason maps to the right messages), send guards (demo account, `DEMO_EMAIL_DOMAIN`, reserved domain, suppression, recipient cap, quota), unsubscribe (valid, tampered and repeated links, one click form body, GET never changes state, withdrawal recorded through a fake of 014's consent service), code email (returns within 5 seconds with a fake provider that hangs, no code in the database or captured logs), templates (no forbidden words, testnet line present, one heading, `lang` set, alt text, 16 px body, plain text snapshot) and the App API (another user's `ntf_` id gives 404).

```bash
cd client && pnpm test:e2e -- notifications
```

Expected. The bell works at 360 px, opens and closes with the keyboard, returns focus, and "Mark all as read" clears the badge.

## Scenario 1. Sign in code (US1, MVP)

1. Open `/signin`, enter a fresh address at your Gmail inbox, request a code.
2. Expected. Email arrives within 30 seconds in the inbox, not spam. Subject "Your Dakika sign in code" without digits. The DR-037 testnet banner text first. Code on its own line. Plain text part present (Show original).
3. In Gmail, Show original. Expected. `SPF: PASS`, `DKIM: PASS` with domain `dakika.codewitheugene.top`, `DMARC: PASS`.
4. Sign in with the code. Expected. Success.
5. Run `psql "$DATABASE_URL" -c "select template, status, to_email_masked, subject from email_messages order by created_at desc limit 1"`. Expected. One `code` row, `sent`, masked address, no code anywhere. Search the server log for the code. Expected. No match.
6. Sign in as a demo account from the demo status page. Expected. No email, a `suppressed` row with reason `demo`. The same happens for any address at `DEMO_EMAIL_DOMAIN` (DR-045).
7. Set `EMAIL_PROVIDER_API_KEY` to an invalid value and restart, request a code. Expected. The sign in screen shows 004's `email_unavailable` message within 5 seconds and the row is `failed`.

## Scenario 2. Booking confirmed (US2, MVP)

1. As a student with a London time zone, book a demo tutor whose zone is Nairobi.
2. Expected within 60 seconds. Both inboxes get one confirmation. The student sees the London time with its zone, the tutor sees the Nairobi time. The deposit sentence matches the copy doc. The calendar attachment imports into Google Calendar and Outlook at the correct instant with the room link.
3. Tap "Share on WhatsApp" on the phone. Expected. WhatsApp opens with the room link and no email address.
4. Open the app as each person. Expected. The bell shows 1 unread with "Session booked".
5. Replay the `booking.created` event from 001's event read service (or the test helper `pnpm notifications:replay evt_...`). Expected. No new email or in app item.

## Scenario 3. Deposit outcomes (US3, MVP)

1. Book in demo mode and let only the tutor join. Wait `DEMO_NO_SHOW_GRACE_MINUTES`.
2. Expected within 1 minute of resolution. Tutor gets "{student} missed the session. You received the {amount} deposit." Student gets "You missed your session with {tutor}. Your deposit went to {tutor}." Both by email and in app.
3. Repeat with only the student joining. Expected. The tutor no-show sentences from the copy doc.
4. Book and complete 10 demo minutes. Expected. No deposit email (the summary covers it).
5. Cancel a booking more than 2 hours ahead. Expected. One deposit email per person with the in time cancellation copy, and an in app "Booking cancelled" only for the other party.

## Scenario 4. Session summary (US4, MVP)

1. Run a short demo speed session and end it.
2. Expected after the receipt is final. Both get "Your session with {other} on {date}". Figures equal the S11 summary card exactly. "View receipt" opens `/receipts/{ses_id}`, after sign in when signed out.
3. End a session before the first minute completes. Expected. "No minutes were charged."

## Scenario 5. Notification centre (US5, MVP)

1. With three unread items, open the app on a 360 px wide phone or emulator.
2. Expected. Badge "3". Screen reader announces "Notifications, 3 unread".
3. Open the panel with Enter. Expected. Focus on the "Notifications" heading, items newest first, unread items labelled "Unread".
4. Activate an item. Expected. Navigation to its link and the badge shows "2".
5. Open in a second tab, mark all read in the first. Expected. The second tab's badge clears within 60 seconds or on focus.
6. Block the API in devtools and open the panel. Expected. Error message with "Try again", the page keeps working.

## Scenario 6. Delivery log (US6, MVP part)

1. As an operator open 012's delivery log.
2. Expected. The emails from scenarios 1 to 4 with template, masked recipient, status, attempts and times, and the demo row as suppressed.

## Scenario 7. Security notices (US10 MVP part)

1. Signed in at your Gmail address, change the account email to your Outlook address and confirm the code.
2. Expected. Gmail gets "Your Dakika email was changed" with the masked new address and the help link. Outlook gets "This is now your Dakika email". The bell shows "Email changed".
3. As a second account, try to change its email to the first account's address. Expected. The screen says to check the inbox, as for any address. That inbox gets "Someone tried to use this email on Dakika" with nothing about the other account.
4. Request deletion of a test account and confirm the code. Expected. "Your Dakika account will be deleted" with the completion date in your zone, what is kept for `RECORD_RETENTION_YEARS` years, and "Keep my account". Cancel the deletion. Expected. "Your Dakika account will not be deleted".

## Scenario 8. Waitlist confirmation and unsubscribe (US12, MVP)

1. Join the waitlist on `/waitlist` with your Gmail address.
2. Expected. "Confirm you want to hear from Dakika" arrives with one "Confirm" button, the link lifetime in days, the testnet banner text and an unsubscribe link. Show original lists `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Links are not rewritten.
3. Submit the same address again within `WAITLIST_RESEND_MIN_MINUTES`. Expected. No second email.
4. Open the unsubscribe link in a private window. Expected. `/unsubscribe` asks "Stop product update emails?" and nothing changes until "Stop these emails" is pressed. After pressing, the confirmation appears and 014's consent history shows a `marketing_email` withdrawal with `unsubscribe_link`.
5. Join again with a fresh address, confirm, then use Gmail's unsubscribe button. Expected. A withdrawal with `one_click`, with no page view.
6. Change one character of the link and open it. Expected. "This link does not work." and no consent change.

## Later scenarios

| Story | Check |
|---|---|
| US6 provider events | Send to `bounced@resend.dev`. Expected. Row `bounced` with `hard`, an EmailSuppression row, and the next send to it `suppressed`. A request to `/hooks/email` with a wrong signature returns 401 |
| US7 reminders | Book about 90 minutes ahead. Expected. A 60 minute and a 10 minute reminder to each, none at 24 hours. Book a demo slot 2 minutes ahead. Expected. No reminder. Cancel another booking. Expected. No reminder |
| US8 lifecycle | Sign up a tutor and wait for ready, top up a student, withdraw. Expected. Four emails with the testnet line and the simulated M-Pesa sentence |
| US9 preferences | Turn off session summaries, finish a session. Expected. In app only. Use a reminder's unsubscribe link on `/unsubscribe` signed out, then Gmail's unsubscribe button. Expected. Category off both times |
| US10 developer | Create an API key. Expected. Prefix shown, no secret. Break a sandbox webhook endpoint. Expected. One failing notice per day |
| US11 locale | Add a test locale with marked strings, set it on a user, trigger each MVP notification. Expected. Every string marked, missing keys in English with one warning each |

## Before the freeze

* Render each MVP email in Gmail web, Gmail Android, Outlook web and Apple Mail iOS, light and dark. Expected. Readable, buttons at least 44 px, testnet line visible (SC-009).
* Mail tester score of at least 9 out of 10 for a sign in code.
* `grep` the database dump and logs from a full run for six digit codes sent during the run. Expected. None (SC-008).
