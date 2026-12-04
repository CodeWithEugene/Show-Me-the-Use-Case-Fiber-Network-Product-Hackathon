# Contract: Email templates and in app copy

Every email is rendered from `server/src/notifications/templates/` and the English catalogue `server/src/notifications/messages/en.ts`. The copy below is the English source. Sentences marked **(copy doc)** are quoted from `docs/6. features/03-screens-and-copy.md` and must not drift. Placeholders in braces are filled from params. `{amount}` is formatted in the recipient's display currency (stored on the User by 004) by 006's formatter exported through 001's shared module (DR-010), and followed by "(demo rate)" on testnet. Every template is user facing, so the banned word rule applies in full (DR-038).

## Shared layout (every email)

| Part | Content |
|---|---|
| Sender | `Dakika <noreply@dakika.codewitheugene.top>` (`EMAIL_FROM`), Reply-To `EMAIL_REPLY_TO` when set. It is set to `support@dakika.codewitheugene.top` only after Cloudflare Email Routing delivers that address to the team inbox (DR-053) |
| Headers | `X-Entity-Ref-ID: {eml_id}` (stops threading of codes). `waitlist_confirmation` (MVP) and optional categories (Later) add `List-Unsubscribe: <https://api.dakika.codewitheugene.top/app/unsubscribe?t=...>` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` from 014's `unsubscribeUrl` |
| `<html lang>` | Recipient locale |
| Preview text | Per template, never a code |
| Testnet line | First body text on testnet. "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037 banner wording) |
| Heading | One `<h1>` per email |
| Buttons | Links styled as buttons, at least 44 px tall, descriptive text |
| Footer | "Dakika. Get paid by the minute while you teach." **(copy doc headline)**, "Questions? Visit https://dakika.codewitheugene.top/help", the reason for the email ("You get this email because you booked a session on Dakika."), and, where the headers above apply, "Unsubscribe from these emails" linking to `https://dakika.codewitheugene.top/unsubscribe?t=...` plus "Manage emails" for optional categories (Later). Contact addresses such as `support@` appear only once DR-053 routing is verified |
| Plain text | Same content, buttons as "Label: URL" lines, testnet line first |
| Images | Logo only, alt "Dakika", the word also in text. No text in images |
| Tracking | None |

## Forbidden in every template

channel, node, invoice, wallet, token, hash, tick, HTLC, TLC, liquidity, faucet, devnet, escrow, fund, payment reference values, CKB (allowed only in receipt small print, which no email currently contains). Words match whole words, case insensitive. The verb phrase "tick up" from the copy doc's home steps is the one allowed exception. Checked by `server/test/notifications/templates.test.ts` against rendered HTML and text for every template with sample params.

## MVP templates

### `code` (category security, mandatory)

| Purpose | Subject | Preview |
|---|---|---|
| `sign_in` | Your Dakika sign in code | Use it within 10 minutes to sign in. |
| `email_change` | Confirm your new Dakika email | Use the code within 10 minutes to confirm this address. |
| `deletion` | Confirm deleting your Dakika account | Use the code within 10 minutes to confirm. |

Body. Heading "Your code". The code on its own line in large monospaced digits with letter spacing, inside a `<p>` with `aria-label` reading the digits separated by spaces. "It works for 10 minutes." "If you did not ask for this, you can ignore this email. Nobody can sign in without the code." No buttons, no links except help, so nothing tempts a phishing comparison.

### `booking_confirmed` (category money_outcomes, mandatory)

Subject student. "Booked with {tutor} for {date_short}". Subject tutor. "New booking with {student} on {date_short}". Preview "Deposit held. See you at {time}." **(copy doc)**

Body student.

* Heading "Deposit held. See you at {time}." **(copy doc)**
* Facts list. With {tutor}. {weekday}, {date}, {time} {zone_name}. {duration} minutes planned. Deposit {amount}.
* Deposit sentence **(copy doc)**. "We hold a 10 minute deposit of {amount}. If you both stay 10 minutes, it pays for those minutes. If the lesson ends sooner, it comes back and you only pay for the minutes you had. It only goes to {tutor} without a lesson if you miss the session, and comes straight back to you if {tutor} does not join."
* Button "Open your room" to `{APP_URL}/r/{slug}`. Link "See booking" to `/bookings/{bkg_id}`.
* "Add it to your calendar with the attached file."
* Link "Share on WhatsApp", `https://wa.me/?text=` with "Our Dakika lesson is at {time} {zone_name}. Join here {room_url}".

Body tutor. Same structure, heading "{student} booked a session", deposit line "{student} has a {amount} deposit held. If they miss the session, it comes to you."

Attachment. 008's calendar file as `dakika-session.ics`.

### `deposit_outcome` (category money_outcomes, mandatory)

| reason | To tutor | To student |
|---|---|---|
| `student_no_show` | Subject "{student} missed the session". Body "{student} missed the session. You received the {amount} deposit." **(copy doc)** | Subject "You missed your session with {tutor}". Body "You missed your session with {tutor}. Your deposit went to {tutor}." **(copy doc)** |
| `tutor_no_show` | Subject "You missed a booked session". Body "You missed a booked session with {student}. Their deposit was returned." **(copy doc)** | Subject "Your deposit was released". Body "{tutor} did not join. Your deposit has been released back to you." **(copy doc)** |
| `neither_present` | Subject "Your session with {student} did not happen". Body "Neither of you joined the session on {date}. {student}'s deposit was returned to them." | Subject "Your deposit was released". Body "Neither of you joined the session on {date}. Your {amount} deposit has been released back to you." |
| `cancelled_in_time` | Subject "Booking cancelled". Body "{who} cancelled the session on {date}. The deposit went back to {student}." | Same subject. Body "{who} cancelled the session on {date}. Your {amount} deposit has been released back to you." |
| `not_started` | Subject "Your session with {student} did not start". Body "The lesson did not start, so {student}'s deposit was released." **(008 copy)** | Subject "Your deposit was released". Body "The lesson did not start, so your deposit was released back to you." **(008 copy)** |
| `tutor_cancelled` | Subject "Booking cancelled". Body "You cancelled the lesson. {student}'s deposit was released." **(008 copy)** | Subject "{tutor} cancelled your session". Body "{tutor} cancelled the lesson. Your deposit was released back to you." **(008 copy)** |
| `cancelled_late`, settled | Subject "Booking cancelled late". Body "{student} cancelled less than {window} hours before the session. Under your late cancel policy you received the {amount} deposit." | Same subject. Body "You cancelled less than {window} hours before the session. Under {tutor}'s policy the {amount} deposit went to {tutor}." |
| `cancelled_late`, released | Subject "Booking cancelled late". Body "{student} cancelled late. Your policy returns their deposit." **(008 copy)** | Subject "Booking cancelled". Body "Booking cancelled. Your deposit was released back to you." **(008 copy)** |
| `minute_10` | No email. The session summary shows the settled deposit | No email. The session summary shows the settled deposit |
| `ended_early` | No email. The session summary explains the release | No email. The session summary explains the release |
| `hold_lost` | No email. In app only, "Your deposit was returned" | No email. In app only, "Your deposit was returned" |
| `safety_release` | No email. In app only, "Your deposit was returned" | No email. In app only, "Your deposit was returned" |

`{window}` is `LATE_CANCEL_WINDOW_HOURS` (DR-013). `cancelled_in_time` is a cancellation by the student, since a tutor's cancellation carries `tutor_cancelled`. `minute_10` and `ended_early` send nothing, and `hold_lost`, `safety_release` and unknown reasons create only the neutral in app item (see [events-consumed.md](events-consumed.md)).

`{who}` is "You" or the other person's name. Button "See booking". Preview repeats the body's first sentence.

### `email_changed_old` and `email_changed_new` (category security, mandatory, DR-031)

| Template | Subject | Body essentials |
|---|---|---|
| `email_changed_old` | Your Dakika email was changed | "Your Dakika email was changed" **(004 copy)** to {new_masked}. "If this was not you, get help at once." with the help link, and `support@` once DR-053 routing is verified |
| `email_changed_new` | This is now your Dakika email | "From now on you sign in to Dakika with this address." Button "Sign in" to `/signin` |

### `email_change_address_taken` (category security, mandatory, DR-031)

Subject "Someone tried to use this email on Dakika". Body "Someone asked to move a Dakika account to this address, but this address already has an account. Nothing has changed. If this was you, sign in with this address instead. If it was not you, you can ignore this email." Button "Sign in" to `/signin`. No detail about the other account and no name.

### `account_deletion` (category security, mandatory, DR-031)

| Version | Trigger | Subject | Body essentials |
|---|---|---|---|
| scheduled | `account.deletion_scheduled` | Your Dakika account will be deleted | What is deleted (email, names, settings, notifications), what is kept for `RECORD_RETENTION_YEARS` years and why (payment records, DR-036), that any remaining testnet balance is forfeited, the completion date `{scheduled_for}` in the recipient's zone, and a "Keep my account" button to `/account/privacy` |
| cancelled | `account.deletion_cancelled` | Your Dakika account will not be deleted | "You cancelled the deletion. Your account stays as it is." |

### `waitlist_confirmation` (category waitlist, mandatory, DR-031)

Requested by 015 for a pending waitlist signup. Subject "Confirm you want to hear from Dakika" **(015 copy)**. Preview "One tap to confirm." Body "Tap the button to confirm you want emails about Dakika, the way tutors get paid by the minute. If you did not sign up, ignore this email and we will not contact you." **(015 copy)** Button "Confirm" to the `confirmUrl` 015 supplies (`/waitlist/confirm?...`). "This link works for {days} days." Footer unsubscribe link and the one click headers. No tracking, no rewritten links, no account links.

### `session_summary` (category receipts, optional, on by default)

Subject "Your session with {other} on {date_short}". Preview tutor "You earned {received} for {minutes} minutes." Preview student "{minutes} minutes, {total} in total."

Body. Heading "Session summary". Facts list matching S11 and F12. Duration {duration}. Minutes paid {minutes} (with "{deposit_minutes} covered by the deposit" when non zero). Total {total}. Dakika fee {fee}. For the tutor "You received {received}". Zero minutes case "No minutes were charged." Button "View receipt" to `/receipts/{ses_id}`. Line "Every minute on your receipt can be checked against our records."

## Later templates

| Template | Category | Subject | Body essentials |
|---|---|---|---|
| `welcome_tutor` | account | Welcome to Dakika | Heading "Get paid by the minute while you teach." Steps "1. Set your rate. 2. Share your link. 3. Watch your earnings tick up while you teach." **(copy doc)** Button "Finish setting up" to `/tutor/setup` |
| `welcome_student` | account | Welcome to Dakika | "Pay only for the minutes you get. Stop any time." **(copy doc)** Button "Add money" to `/wallet/add` |
| `tutor_ready` | account | You are ready to get paid | "Ready to get paid." **(copy doc)** Room and booking links, "Share on WhatsApp" with "Book a lesson with me on Dakika {booking_url}" |
| `money_added` | receipts | Money added to your balance | "{amount} was added. Your balance is now {balance}." Testnet line already at top |
| `withdrawal_sent` | receipts | Sent to M-Pesa | "{amount} sent to M-Pesa number ending {phone_last3}." Plus "This is a testnet demo. No M-Pesa transfer took place." |
| `booking_reminder` | reminders | Your session with {other} starts in {offset} minutes | Sent 60 and 10 minutes before `start_at` (DR-026). Time in zone, room button, WhatsApp share **(008 copy)** "Your lesson with {other} starts at {time}." |
| `api_key_created` | security | A new API key was created | Key name, prefix, time, "Revoke it" button to `/developers/keys`. Never the secret |
| `webhook_failing` | developer | Your webhook endpoint is failing | Endpoint URL, last error in plain words, disabled or still retrying, button to `/developers/webhooks` |

## In app copy

| Kind | Title | Body | href |
|---|---|---|---|
| `booking_confirmed` | Session booked | Student "Deposit held. See you at {time}." **(copy doc)** Tutor "{student} booked {date_short} at {time}." | `/bookings/{bkg_id}` |
| `booking_cancelled` | Booking cancelled | "{who} cancelled the session on {date_short}." | `/bookings/{bkg_id}` |
| `deposit_outcome` | Per reason, as the email subjects | The email body sentence | `/bookings/{bkg_id}` |
| `session_summary` | Session summary ready | Tutor "You earned {received} for {minutes} minutes." Student "{minutes} minutes, {total} in total." | `/receipts/{ses_id}` |
| `welcome` (Later) | Welcome to Dakika | Role line from the welcome email | `/tutor/setup` or `/wallet/add` |
| `tutor_ready` (Later) | Ready to get paid | "Share your link to start." | `/tutor` |
| `money_added` (Later) | Money added | "{amount} added. Testnet demo." | `/wallet` |
| `withdrawal_sent` (Later) | Sent to M-Pesa | "{amount} sent. Testnet demo, no real money moved." | `/wallet` |
| `booking_reminder` (Later) | Session soon | "With {other} at {time}." | `/r/{slug}` |
| `email_changed` (MVP) | Email changed | "Your account email is now {new_masked}." | `/account` |
| `api_key_created` (Later) | API key created | "{key_name} ({key_prefix})" | `/developers/keys` |
| `webhook_failing` (Later) | Webhook failing | "{endpoint_host} is not accepting events." | `/developers/webhooks` |

Plural forms (`{minutes} minute` and `{minutes} minutes`) come from `Intl.PluralRules` per locale.
