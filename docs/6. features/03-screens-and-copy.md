# Screens and copy

The screen inventory and the words on them. Copy matters as much as code here, because "user friendliness" and "user flow and experience" are two separate judging criteria.

## Words we use and words we never use

| Use | Never use in the interface |
|---|---|
| minutes, lesson, session | tick |
| money, balance, earnings | CKB (except small print on receipts), token, coin |
| payment reference | payment hash, invoice, HTLC, TLC |
| your payment account | node, wallet, channel, liquidity |
| add money | fund, deposit (for top ups) |
| deposit (only for the booking hold) | escrow |
| paused, retrying | inflight, failed route |
| testnet demo | devnet, faucet |

## Screen inventory

| # | Screen | Role | Key elements |
|---|---|---|---|
| S1 | Home | anyone | Headline, two buttons "I teach" and "I'm a student", how it works in three steps, footer link to "What is real in this demo" |
| S2 | Sign in | anyone | Email field, code field |
| S3 | Tutor setup | tutor | Name, subject, rate (per hour and per minute), currency, live preview card |
| S4 | Tutor home | tutor | Readiness status, room link, booking link, share buttons, upcoming bookings, recent sessions, balance, withdraw |
| S5 | Tutor card (room and booking pages) | public | Photo initial, name, subject, rate, promise line, "Start session" or "Book" |
| S6 | Add money | student | Amount chips, testnet banner, progress |
| S7 | Book | student | Time picker (next 12 hours), duration, estimate, deposit explanation, confirm |
| S8 | Waiting room | both | Who is here, cap setting (student), "Start session" |
| S9 | Live session | both | Call area or "Use your own call" note, live counter, receipt ticker, end button, pause banner |
| S10 | Cap reached | student | Extend options (+$5, +$10, custom), end option |
| S11 | Session summary | both | Duration, minutes, totals, receipt link |
| S12 | Receipt | both | Lines, totals, deposit status, download |
| S13 | History | both | List of sessions |
| S14 | Withdraw | tutor | Amount, phone number, testnet banner |
| S15 | What is real in this demo | public | Real versus mocked table |
| S16 | Operator | operator | Hub, nodes, ticks, errors, metrics |

## Key copy

### Home (S1)

* Headline. **Get paid by the minute while you teach.**
* Sub headline. Your students anywhere in the world pay you live, every minute. You keep 100 percent of your rate, and students pay a small 2.5 percent fee. Nobody ever owes you more than a minute.
* Steps. 1. Set your rate. 2. Share your link. 3. Watch your earnings tick up while you teach.
* Student line. Pay only for the minutes you get. Stop any time.

### Tutor readiness (S4)

* Provisioning. Getting your payments ready. This usually takes a minute or two.
* Ready. Ready to get paid.
* Problem. We are still setting up your payment account. You can share your links now, and sessions will start once it is ready.

### Promise line on the tutor card (S5)

You only pay for the minutes you get. If the call drops, the meter stops.

### Deposit (S7)

* Before confirming. We hold a 10 minute deposit of {amount}. If you both stay 10 minutes, it pays for those minutes. If the lesson ends sooner, it comes back and you only pay for the minutes you had. It only goes to {tutor} without a lesson if you miss the session, and comes straight back to you if {tutor} does not join.
* After confirming. Deposit held. See you at {time}.

### Waiting room (S8)

* Student cap. Stop me at {amount}, including fees. You can extend during the lesson.
* Preflight. Checking the connection to {tutor}'s payment account.
* Fee line. {rate} a minute, plus Dakika's fee of {fee per hour} an hour.

### Live session (S9)

* Tutor counter. Earned {amount}. {n} minutes paid.
* Student counter. {n} minutes, {spent} of {cap}.
* Receipt ticker line. {time}, minute {n}, {amount}, paid.
* Retrying. Retrying this minute's payment.
* Paused, presence. Paused. Waiting for {name} to reconnect. Nobody is charged while paused.
* Paused, failure. Paused. We could not complete this minute's payment. You are not being charged. We will try again when you tap Resume.
* Cap warning. About {n} minutes left of your {cap} limit.

### No-show messages

* To tutor, student absent. {student} missed the session. You received the {amount} deposit.
* To student, student absent. You missed your session with {tutor}. Your deposit went to {tutor}.
* To student, tutor absent. {tutor} did not join. Your deposit has been released back to you.
* To tutor, tutor absent. You missed a booked session with {student}. Their deposit was returned.

### Testnet banner

Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value.

## Accessibility

* Colour is never the only signal (paid, retrying and paused also have icons and words).
* Contrast at least WCAG AA.
* The live counter updates are announced politely to screen readers, at most once a minute.
* All actions are reachable by keyboard.
* Text is resizable to 200 percent without breaking layout.

## Visual direction (to refine with a design pass)

* Warm, confident, human. Think a good classroom, not a crypto exchange.
* One accent colour for money arriving, used for the counter and paid ticks.
* Large numerals for the counter. Calm neutrals elsewhere.
* Avoid crypto visual clichés (neon gradients, coins, rockets).
