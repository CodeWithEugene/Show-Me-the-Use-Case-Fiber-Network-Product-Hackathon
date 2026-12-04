# Glossary

One name per concept, used the same way in the docs, the code, the database and the interface. If a word is not here, add it here before using it in code.

## Product terms (shown to users)

| Term | Meaning | Not to be confused with |
|---|---|---|
| **Tutor** | The person selling live time and receiving payment. In code `tutor` | Teacher, seller, merchant, provider |
| **Student** | The person or parent paying for the session. In code `student` | Learner, client, buyer, payer |
| **Room** | A tutor's reusable link where a live session happens (`/r/{slug}`) | Channel (never shown to users) |
| **Booking** | A scheduled session with a deposit, made through the tutor's booking page | Session |
| **Session** | One live meeting between a tutor and a student, from start to end | Booking, channel |
| **Rate** | Price per minute set by the tutor, fixed for a session once it starts | |
| **Minute** | The billing unit shown to users. Internally one tick. Each minute is billed at its end, so a partial final minute is never charged | |
| **Deposit** | 10 minutes of the rate, held in a hold invoice when a session is booked. If both people stay for 10 minutes, it is settled and pays for those first 10 minutes. If the session ends sooner, it is released and the completed minutes are billed normally. If the student does not show, it goes to the tutor. If the tutor does not show, it is released | Prepayment, minimum charge |
| **Cap** | The most the student allows a session to spend in total, including the deposit and Dakika's fee. The session pauses and asks when it is reached | Balance |
| **Balance** | Money a user can spend (student) or withdraw (tutor), shown in USD and KES | |
| **Top up** | Adding money to a student balance. Mocked on testnet | Deposit |
| **Withdraw** | Moving a tutor's balance to M-Pesa. Mocked on testnet | |
| **Receipt** | The record of a session listing every paid minute with its payment reference | Invoice (internal) |
| **Paused** | A session state where no minutes are being paid, waiting for presence, balance, cap approval or a retry | Ended |

## System terms (internal, never shown to users)

| Term | Meaning |
|---|---|
| **Tick** | One billed minute. Normally 60 seconds long, 15 seconds in demo mode (labelled "Demo speed"). Each tick produces one invoice and one payment for one minute's price |
| **Tick amount** | The rate for one minute, in shannons, whatever the tick length |
| **Hub** | Dakika's always on public Fiber node (fnn 0.10.1). All payments route student node to hub to tutor node |
| **User node** | The Fiber node that belongs to a tutor or student, hosted for them. One per user |
| **Node provider** | The component that creates and talks to user nodes. Either the CKB KeyWay hosted node or our own hosted fnn, decided by spike D1 |
| **Gateway** | The only backend module allowed to call Fiber RPC. Exposes create invoice, pay invoice, get status, plus hold invoice settle and cancel |
| **Hold invoice** | A Fiber invoice created with a payment hash and no preimage. Funds are held in `Received` until we call `settle_invoice` with the preimage or `cancel_invoice` |
| **Preimage** | The 32 byte secret whose hash is the payment hash. Dakika generates one per deposit and keeps it encrypted until settlement |
| **Payment hash** | The identifier of a Fiber payment and invoice. Shown on receipts as the payment reference |
| **Shannon** | The smallest CKB unit. 1 CKB is 100,000,000 shannons. Fiber RPC amounts are hex strings in shannons |
| **Presence** | Whether a participant's browser is connected to the session WebSocket, checked by heartbeat |
| **Preflight** | Checks before a session starts or resumes. Both nodes online, channel ready, dry run route and fee |
| **Demo exchange rate** | A configured USD price per testnet CKB, used only to display money in USD and KES on testnet. Always labelled |
| **Inbound liquidity** | Capacity in a channel that lets a node receive. The hub opens a channel toward each tutor to provide it |

## Units and conventions

* Store all amounts as integers in shannons. Never use floating point for money.
* Display amounts in the user's display currency (USD or KES) with the CKB figure available on hover or in receipts.
* Store all times in UTC. Display in the user's local time zone.
* Fiber RPC numbers (amounts, expiry) are hex strings, for example `"0x5f5e100"` is 100,000,000 shannons, which is 1 CKB.
