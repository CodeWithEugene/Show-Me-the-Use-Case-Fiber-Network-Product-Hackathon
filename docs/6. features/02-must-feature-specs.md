# Must feature specifications

Each Must feature as a user story with testable acceptance criteria. A feature is done only when every criterion passes on the hosted testnet deployment, not just locally. Constants come from `docs/5. solution/04-fiber-integration-design.md`.

## F01. Email login

**Story.** As a tutor or student, I sign in with my email and a code, so I never handle passwords or wallets.

Acceptance criteria.
1. Given a valid email, when I request a code, then I receive a 6 digit code that expires in 10 minutes.
2. Given a correct code, when I submit it, then I am signed in with an `HttpOnly`, `Secure` session cookie.
3. Given 5 wrong codes, then further attempts for that email are blocked for 15 minutes.
4. Code requests are limited to 3 per email per 10 minutes.
5. No screen in the flow mentions keys, wallets, seeds or CKB.

## F02. Tutor profile

**Story.** As a tutor, I set my name, subject and rate per minute, so students know what they will pay.

1. Rate is entered per hour or per minute, and the other value is shown live.
2. Rate is stored in shannons using the demo exchange rate on testnet, and displayed in my chosen currency.
3. Rate must be between $0.05 and $0.50 per minute on testnet (to protect demo liquidity) and up to $5.00 in production (configurable).
4. Changing the rate never affects sessions already created.
5. A unique slug is generated and editable once.

## F03. Tutor node and inbound channel

**Story.** As a tutor, my payment account is ready to receive without me doing anything technical.

1. After sign up, a tutor node is provisioned, the treasury sends it `TUTOR_ONCHAIN_RESERVE_CKB` on chain for its channel reserve, and the hub opens a channel of `TUTOR_INBOUND_CKB` toward it with the hub fee set.
2. The tutor sees "Getting your payments ready", then "Ready to get paid" once the channel is `ChannelReady` and a dry run route from the hub succeeds.
3. If the channel is not ready in 15 minutes, the system retries once and alerts the operator page.
4. Sessions cannot start while the tutor is not ready, and the room says so plainly.
5. The tutor node's version is checked to be 0.10.1.

## F04. Room and booking links

1. Each tutor has `/r/{slug}` (instant session) and `/b/{slug}` (booking).
2. Both pages show the tutor's name, subject, rate in the visitor's currency, and "You only pay for the minutes you get".
3. A WhatsApp share button opens WhatsApp with a prefilled message and the link.
4. Links work on mobile browsers without sign in until the student needs to act.

## F05. Student account and node

1. A student node is provisioned at sign up and peers with the hub.
2. Until topped up, the student sees a zero balance and an "Add money" call to action.

## F06. Mock top up

**Story.** As a student on the testnet demo, I add money in one step.

1. A banner states "Testnet demo. No real money moves" on the top up screen.
2. Choosing an amount sends testnet CKB from the treasury to the student node and opens a channel to the hub of at least `MIN_CHANNEL_CKB`.
3. The balance updates when the channel is `ChannelReady`, with a progress state until then.
4. Limits of 3 top ups per student per day and a maximum amount per top up protect the treasury.
5. A second top up when a channel exists opens an additional channel (MVP) and the balance shows the total spendable.

## F07. Balances in USD and KES

1. All amounts in the interface show the user's display currency, with the conversion based on `DEMO_USD_PER_CKB` and a configured KES rate.
2. A small "Demo rate" label links to the real versus mocked page.
3. Receipts show both the display currency amount and the CKB amount.

## F08. Session preflight

1. Before the first tick and before resuming, the system checks both nodes respond, the student channel and tutor channel are `ChannelReady`, and a dry run payment of one tick amount succeeds.
2. The fee is shown to the student before starting as "plus Dakika's fee of {fee per hour} an hour" (per hour, because per minute fees round to almost nothing).
3. If preflight fails, the user sees which side is not ready, in plain language, and a retry button.

## F09. Live per minute payments

**Story.** As a tutor, I see money arrive every minute while I teach. As a student, I see what I am spending.

1. Ticks are issued only in `running` state, at the end of every `tick_seconds`, by the server. Each tick bills one minute's price. A partial final minute is not billed. For booked sessions, ticks start after the deposit settles at minute 10.
2. Each tick creates one invoice on the tutor node, passes the guards, is paid by the student node, and is confirmed `Paid` on the tutor node before the counter moves.
3. The tutor's counter shows minutes paid and money earned. The student's shows minutes used, money spent and money left under the cap.
4. Each confirmed tick appears as a receipt line within 2 seconds of confirmation.
5. A minute index is never paid twice (unique constraint).
6. Median time from tick start to `Paid` is under 5 seconds on testnet, measured and shown on the operator page.

## F10. Presence, pause and resume

1. Each browser sends a heartbeat every `PRESENCE_HEARTBEAT_SECONDS`.
2. If either participant is missing for `PRESENCE_TIMEOUT_SECONDS`, the server pauses the session before the next tick.
3. The other participant sees "Paused, waiting for {name} to reconnect".
4. On return, preflight runs and the session resumes automatically.
5. Paused for `ABANDON_AFTER_MINUTES` ends the session with reason `abandoned`.
6. Closing the laptop or the tab never results in a charge for time after the pause.

## F11. Spending cap

1. The student must confirm a cap before starting. The cap covers everything the student pays in the session, including the deposit and Dakika's fee. The default is the booked duration (or 60 minutes) times the rate, plus the 2.5 percent fee.
2. At 80 percent of the cap, the student sees a warning with the minutes left.
3. When the next tick plus its fee would exceed the cap, the session pauses and the student is asked to extend.
4. Only the student can raise the cap. Nobody can lower the rate or change the payee.

## F12. End session and summary

1. Either participant can end the session in one tap with a confirmation.
2. Both see a summary with duration, minutes paid, deposit minutes, total, fee, and for the tutor the amount received.
3. The summary links to the receipt.

## F13. Receipts

1. One line per paid minute with time, amount, fee and payment reference.
2. Deposit line showing held, settled or cancelled.
3. Totals match the sum of lines exactly.
4. A reconciliation job confirms every receipt line against the tutor node (`get_invoice`) and flags mismatches on the operator page.

## F14. Booking with a deposit

**Story.** As a tutor, a student who books puts down a deposit, so no-shows do not cost me. As a student, my deposit is safe if the tutor does not show.

1. The booking page lets a student choose a start time within `BOOKING_MAX_LEAD_HOURS` and a duration.
2. The deposit equals 10 minutes at the tutor's rate and is shown before confirming, with the policy in one sentence. If both stay 10 minutes it pays for those minutes. If the session ends sooner it is released and completed minutes are billed normally.
3. The system generates a preimage, stores it encrypted, and the tutor node creates a hold invoice with its hash and `final_expiry_delta` of 16 hours.
4. The booking is confirmed only when the tutor node reports `Received`.
5. The preimage is never sent to any browser or written to logs.

## F15. No-show resolution

1. At start plus `NO_SHOW_GRACE_MINUTES`, a job resolves every held deposit.
2. Student absent and tutor present means settle to the tutor. Tutor absent means cancel. Neither present means cancel. Both present means the session engine owns the deposit (settle at minute 10 or cancel on an early end), and the job skips it.
3. A session opened from the room link by a pair with an open booking is attached to that booking, so the deposit is never resolved twice.
4. A cancelled deposit returns to the student's balance (verified by the student's spendable balance going back up).
5. Any hold still `Received` 30 minutes after resolution time triggers an operator alert.
6. Both parties get an in app message explaining what happened to the deposit.

## F16. Payment failure handling

1. A failed tick is retried after 2, 5 and 10 seconds.
2. While retrying, the counter shows "Retrying payment" and does not count the minute.
3. After the last retry fails, the session pauses with a plain language reason for both sides.
4. Failures are recorded with the error text in the tick and audit log.
5. A demo of a failure and recovery (for example stopping the tutor node briefly) works end to end and appears in the video.

## F17. Mock withdrawal

1. The tutor can enter an amount and a phone number and tap "Withdraw to M-Pesa".
2. A banner states "Testnet demo. No real money moves".
3. The withdrawal is recorded as a mock wallet event with status done.
4. The withdrawn amount is paid from the tutor node to a hub invoice, refilling the hub's capacity toward that tutor. The tutor's displayed balance drops by the amount.

## F18. Health and operator pages

1. `GET /health` returns JSON with the hub version, number of ready channels, time of the last successful payment and an overall status.
2. The operator page shows hub peers and channels, every user node's status, the last 50 ticks and recent errors, and the metrics in `docs/5. solution/07-business-model-and-metrics.md`.
3. The operator page requires an operator account.

## F19. Demo mode

1. Demo mode uses `DEMO_TICK_SECONDS` (15) and `DEMO_NO_SHOW_GRACE_MINUTES` (2) without code changes. Each 15 second tick bills one full minute's price.
2. Demo sessions are labelled "Demo speed" on screen.
3. Demo mode applies only to sessions involving demo accounts, never to pilot users.

## F20. Mobile first layout

1. All screens work at 360 px wide.
2. Touch targets are at least 44 px.
3. The live counter is readable at arm's length (large type).

## F21. Honesty banners and the real versus mocked page

1. Every mocked action shows a "Testnet demo" banner.
2. A public page lists the real versus mocked table from `docs/5. solution/08-real-vs-mocked-and-assumptions.md`.
3. The footer links to it from every page.
