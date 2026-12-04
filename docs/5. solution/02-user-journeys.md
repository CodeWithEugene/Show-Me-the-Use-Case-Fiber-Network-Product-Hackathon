# User journeys

Each journey lists what the user does, what they see, and what the system does underneath. Fiber RPC details are in `04-fiber-integration-design.md`.

## J1. Tutor signs up and gets a room link (target under 2 minutes)

| Step | User does | User sees | System does |
|---|---|---|---|
| 1 | Opens dakika home, taps "I teach" | Email field | |
| 2 | Enters email, enters the 6 digit code | "Welcome" | Creates user with role tutor. Starts node provisioning in the background |
| 3 | Fills display name, subject, rate per minute (with an hourly equivalent shown), display currency | Live preview of their room card | Saves tutor profile. Generates a unique slug |
| 4 | Taps "Create my room" | Room link and booking link with a WhatsApp share button. Status "Getting your payments ready" | Node provider creates the tutor node. Hub connects to it and opens a channel toward it (inbound liquidity) |
| 5 | Waits | Status turns to "Ready to get paid" when the channel is ready (tens of seconds to a few minutes) | Polls `list_channels` until `ChannelReady`, then a dry run payment from the hub to confirm the route |

Edge cases. Code expired (resend). Channel open slow (the tutor can still share links, and sessions cannot start until ready, which the room shows). Channel open fails (retry automatically once, then alert the operator dashboard).

## J2. Student tops up (testnet)

| Step | User does | User sees | System does |
|---|---|---|---|
| 1 | Opens a tutor's room or booking link | Tutor card with rate, "Pay only for the minutes you get" | |
| 2 | Signs up with email and code | | Creates user with role student, provisions a student node |
| 3 | Taps "Add money", picks an amount (for example $10 or $20) | A clear banner "Testnet demo. No real money moves" and a "Top up" button | Mock top up. Our treasury sends testnet CKB on chain to the student node's address. The student node opens a channel to the hub sized to the top up |
| 4 | Waits | "Adding money" progress, then the new balance in USD and KES | Waits for channel `ChannelReady`. Balance shown is the student's spendable channel balance |

Production version. The same screen uses a licensed on ramp partner (card, bank or mobile money) that delivers stablecoin to the student node. The banner disappears.

## J3. Student books a session with a deposit

| Step | User does | User sees | System does |
|---|---|---|---|
| 1 | Opens the booking link, picks a time in the next 12 hours and a duration | Price estimate ("about $11.25 for 45 minutes"), deposit amount ("$2.50 held now") | Checks the tutor is ready and the student has enough balance for the deposit |
| 2 | Taps "Book and hold deposit" | "Deposit held. It pays for your first 10 minutes, and only goes to your tutor without a lesson if you miss the session" | Generates a random preimage and its hash, stores the preimage encrypted. Tutor node creates a hold invoice for 10 minutes. Student node pays it. Booking becomes `deposit_held` when the tutor node reports `Received` |
| 3 | Both get a confirmation | Calendar invite style confirmation with the room link | Schedules reminders and the deposit resolution job |

Edge cases. Insufficient balance (prompt to top up). Hold invoice payment fails (booking not created, nothing held). Student cancels more than 2 hours before (deposit cancelled, nothing moves). Student cancels later (policy set by the tutor, default deposit goes to the tutor).

## J4. Live session (the core journey)

| Step | User does | User sees | System does |
|---|---|---|---|
| 1 | Both open the room link | Waiting screen, "Waiting for Amina" or "Waiting for your student" | Each browser opens the session WebSocket and starts a heartbeat |
| 2 | Student sets or confirms the cap ("Stop me at $15") and taps "Start session". For unbooked sessions the student also sees the rate | Preflight check with a short "Checking your connection to Amina" | Preflight. Both nodes online, channels ready, dry run payment to the tutor for one tick amount to get the route fee. Rate, payee and cap are frozen into the session |
| 3 | Session starts | Call view (embedded or "Use your own call" mode), a live counter. Tutor sees "Earned $0.00, 0 min". Student sees "0 min, $0.00 of $15.00" | If the session came from a booking, the first 10 minutes are covered by the held deposit and no per minute payments are made. The counter shows "Covered by deposit" with minutes counting up |
| 4 | They talk | Each minute, the tutor's counter increases and a receipt line appears with a small "paid" tick | At the end of each minute (from minute 11 for booked sessions, after the deposit is settled at minute 10). Tutor node creates an invoice for one minute. Gateway checks the invoice payee, amount and cap. Student node pays it. Gateway confirms `Paid` on the tutor node. Receipt line written |
| 5 | Student reaches 80 percent of the cap | "About 4 minutes left of your $15 limit" | |
| 6 | Cap reached | Student sees "You reached your limit. Continue for another $5?" Tutor sees "Paused, waiting for your student" | Session paused. No more ticks until the student approves a new cap |
| 7 | Either taps "End session" | Summary card | Session ended. Final receipt generated |

Disconnect behaviour.

* A participant's heartbeat is missed for 15 seconds. The session pauses. The other side sees "Paused, waiting for Amina to reconnect". No tick is issued while paused.
* The participant returns. Preflight runs again, then the session resumes.
* Paused for more than 10 minutes. The session ends automatically with reason `abandoned`, and the receipt shows exactly what was paid.

Payment failure behaviour.

* A tick payment fails. The gateway retries up to 3 times with backoff (about 2, 5 and 10 seconds). The counter shows "Retrying payment" in amber.
* Still failing. The session pauses with a plain reason, for example "We could not reach Amina's payment account. Your lesson time is not being charged." The tutor sees the same reason.
* The minute that failed is not delivered as "paid" and is not charged. G1 and G2 still hold.

## J5. No-show handling

A session opened from the room link by the same student and tutor while their booking is open is attached to that booking automatically, so the deposit is never resolved twice. The booking row is locked while it is resolved.

| Situation | What happens | User sees |
|---|---|---|
| Student does not join within 10 minutes of the booked start, tutor is present | Deposit settled to the tutor | Tutor "Your student missed the session. You received the $2.50 deposit". Student "You missed your session. Your deposit went to your tutor" |
| Tutor does not join within 10 minutes, student is present | Deposit cancelled, held funds return to the student | Student "Your tutor did not join. Your deposit was released back to you". Tutor gets a gentle notice |
| Neither joins | Deposit cancelled | Both notified |
| Both join and stay 10 minutes | Deposit settled at minute 10 and pays for those minutes. Per minute payments start at minute 11 | Receipt shows the deposit line as the first 10 minutes |
| Both join, session ends before minute 10 | Deposit released, completed minutes billed as one normal payment | Receipt shows the released deposit and one line for the completed minutes |

## J6. Receipts and history

| Step | User does | User sees | System does |
|---|---|---|---|
| 1 | Opens a past session | Date, duration, minutes paid, total, Dakika fee, tutor received, status of the deposit | |
| 2 | Expands "Payment details" | One line per minute with time, amount and payment reference (the payment hash) | Reads stored receipts. The tutor can verify any line against their node with `get_invoice` |
| 3 | Taps "Download" | A PDF or CSV receipt | |

## J7. Tutor withdraws (testnet)

| Step | User does | User sees | System does |
|---|---|---|---|
| 1 | Taps "Withdraw to M-Pesa" | Amount, phone number field, banner "Testnet demo. No real money moves" | |
| 2 | Confirms | "Sent to M-Pesa" simulated success | Records a mock withdrawal and pays the withdrawn amount from the tutor node back to the hub (a normal Fiber payment to a hub invoice). This refills the hub's capacity toward the tutor so testnet liquidity lasts through judging |

Production version. A licensed VASP partner converts the stablecoin balance and pays M-Pesa. Dakika never holds customer funds itself.

## J8. Operator view (for us and for judges)

A protected status page showing the hub's node version, peers, channels and capacity, each tutor and student channel state, the last 50 payments with status, and recent errors. A public, read only health endpoint shows node versions and whether payments are flowing, which works as evidence for judges.
