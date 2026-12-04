# Recommendation. Dakika, get paid by the minute for live sessions

Working name **Dakika** (Swahili for "minute"). The name is a placeholder for us to discuss.

## The one line pitch

Dakika lets independent tutors and consultants in Kenya get paid by the minute, live, by clients anywhere in the world. They keep 100 percent of their rate (the client pays a 2.5 percent fee on top) instead of 67 to 82 percent, money lands while they teach, and a client can never walk away owing them.

## The problem

Many Kenyans (and Nigerians, Filipinos and Indonesians) sell live time online. They teach English, maths, coding and languages, coach, mentor, interpret, and give expert consultations to people abroad. Getting paid is the worst part of the job.

* **Platforms take a huge cut.** Preply keeps 100 percent of every trial lesson and 33 percent of later lessons, falling to 18 percent only after hundreds of hours ([Preply help centre](https://help.preply.com/en/articles/4171383-preply-commission-model)). Fiverr takes 20 percent and clears funds after 14 days. Upwork takes 0 to 15 percent and releases hourly earnings five days after the client pays.
* **Getting money home is slow and expensive.** PayPal to M-Pesa carries a 3 percent conversion fee, and Kenyans report PayPal holding or freezing funds as "unusual" activity ([Business Today](https://businesstoday.co.ke/?p=89101), [Kenyans.co.ke](https://www.kenyans.co.ke/news/62692-kenyans-millions-stuck-money-transfer-service)). Payoneer charges an annual fee and 1.2 to 4 percent on withdrawals.
* **Clients pay late or never.** Remote's 2025 survey found 85 percent of freelancers are paid late at least sometimes. UK data shows half of freelancers have done work that was never paid.
* **Tutors who take repeat students direct lose protection.** They invoice by WhatsApp, chase payments, suffer no-shows and chargebacks.

On the other side, the student or client pays for packages in advance, pays the full hour even when the call drops after 20 minutes, and cannot easily pay a tutor in Kenya without PayPal.

## The solution

A tutor creates a Dakika room link with a per minute rate (for example $0.25 per minute, shown as $15 an hour and KSh equivalent) and sends it to a student. The student opens the link, tops up once, and starts the session. While both are in the room, Dakika pays the tutor every minute. The tutor watches the money arrive in real time. When either person leaves, payments stop. Each minute that has been paid is final.

Four guarantees, each delivered by a specific Fiber property.

| Guarantee | Who it is for | How Fiber delivers it |
|---|---|---|
| "You can never be stiffed for more than one minute" | Tutor | Each minute is a settled Fiber payment. Settled channel payments cannot be reversed or clawed back, unlike PayPal or card payments |
| "You only pay for minutes you actually got" | Student | Payments are small and continuous, so a dropped call or a no-show tutor costs nothing beyond the last minute |
| "No-shows are paid for" | Tutor | At booking the student pays a hold invoice for a 10 minute deposit. If both stay 10 minutes it pays for those first 10 minutes. If the session ends sooner it is released and the completed minutes are billed normally. If the student does not show, the tutor settles it. If the tutor does not show, it is cancelled and the money never moves |
| "Keep your full rate, paid today" | Tutor | Routing fees are fractions of a cent, so Dakika can charge a small fee and still be far cheaper than platforms. Money is in the tutor's balance during the lesson, not in 5 to 14 days |

This sells the outcomes the research says people actually want (not being stiffed, not waiting, not losing a third of their income). Per minute payment is the mechanism that makes those outcomes true, not the selling point.

## Who it is for (the wedge)

**Primary user.** Independent online tutors in Kenya who teach students outside Kenya and already have some repeat students they could teach directly. Typical subjects are English as a second language, maths and science (IGCSE, IB, SAT), coding, Kiswahili and music.

**Paying side.** Their students, or students' parents, in the Gulf, Europe, North America and Asia.

**Why this wedge first.**

1. The team is in Kenya, so we can interview and recruit real tutors inside the two weeks. Real user evidence is the single biggest differentiator on the market criteria.
2. It is a single player tool. A tutor can use Dakika with students they already have, so there is no marketplace cold start.
3. Sessions are live with both people present, which makes the meter verifiable and the demo vivid.
4. The pain is quantified by public commission tables, not by assumptions.
5. Kenya is a stated expansion target of the organiser, and Kenya's 2025 Virtual Asset Service Providers Act gives a licensing path for the cash out partner.

**Expansion path, same engine.** Coaches and mentors, interpreters, expert consults (legal, tax, tech support), remote virtual assistants paid by the hour (idea C), casual shift workers through staffing agencies (idea B), and Indonesian and Filipino tutors and their students (see the business file).

## Core user flows

### Tutor onboarding (target under 2 minutes)

1. Sign up with email (no wallet words, no seed phrase).
2. Set display name, subject, per minute rate, currency for display (USD, KES).
3. Get a room link and a booking link to share on WhatsApp.
4. Behind the scenes, the tutor gets a Fiber node and our hub opens a channel toward it, so it can receive immediately. The tutor never sees the word channel.

### Student booking with deposit

1. Opens the tutor's booking link, picks a time.
2. Tops up a balance (in the demo, a labelled testnet top up. In production, card, M-Pesa or Lightning through a licensed partner).
3. Pays a 10 minute deposit, held by a hold invoice. The UI says "Deposit held, released to your tutor only if you miss the session".

### Live session

1. Both join the room. A presence check confirms both are connected.
2. Before the first payment, a dry run confirms the route and shows the exact fee.
3. The held deposit covers the first 10 minutes and is settled at minute 10. If the session ends sooner, it is released and the completed minutes are billed normally.
4. From minute 11, Dakika pays one minute at a time. The tutor sees a live earnings counter and a ticking list of receipts. The student sees minutes used, money spent and the remaining budget against a cap they set ("stop me at $15").
5. If the student's cap is reached, the session pauses and asks before continuing (bounded authority).
6. If either side disconnects, payments pause within one tick. On reconnect they resume. If a tick fails, it retries with backoff and the UI says so plainly.

### End and receipts

1. Either person ends the session.
2. Both get a receipt listing every minute paid, with payment hashes, total, fees and duration. Receipts are verifiable against the Fiber payment records.
3. The tutor can withdraw to M-Pesa (mocked in the demo and labelled as such, a licensed partner in production).

### The "money moment" for the demo video

The student closes the laptop lid at minute 23. The tutor's screen shows 23 minutes paid, settled and theirs, and the session ends cleanly. Then the reverse. A tutor no-shows and the student's deposit is automatically cancelled with nothing lost. These two moments prove the guarantees in a way judges will remember.

## What is real and what is mocked (to state openly in the submission)

| Part | In the hackathon build |
|---|---|
| Fiber payments per minute, hold invoice deposits, receipts, channel liquidity from our hub | Real, on Fiber testnet with fnn 0.10.1 |
| Tutor and student nodes | Real Fiber nodes, either hosted by our backend or via CKB KeyWay hosted nodes |
| Email login | Real |
| Video call | Real (embedded or linked WebRTC call), or presence only, with the call in WhatsApp or Zoom |
| Student top up by card, M-Pesa or Lightning | Mocked. Testnet CKB from our treasury, labelled "testnet top up" |
| Tutor withdrawal to M-Pesa | Mocked and labelled. Production partner named in the roadmap |
| Stablecoin pricing | CKB on testnet with USD and KES display. RUSD if we obtain it in time |

## Why this is genuinely Fiber native

A Fiber judge will ask "why not Stripe, M-Pesa or a database?" Our answers are concrete.

1. **Per minute payments across borders.** A one hour lesson is 60 payments. On cards or any layer 1 chain that is absurd, and on Fiber it is noise.
2. **Final, unilateral money for the tutor.** Each minute settled in a channel is the tutor's. A database balance is a promise, a card payment can be charged back. One honest caveat. If the hackathon build hosts the tutor's node keys on our server (the fallback node model), the money is final against the student but Dakika holds the keys. The non custodial path (CKB KeyWay signing, a browser node, or the fnn 0.11 hosted LSP with keys on the device) must be stated as the production design.
3. **Conditional payments with hold invoices** for no-show deposits, which is one of Fiber's most distinctive working features.
4. **Live session presence tied to payment flow**, so the payment stream itself is the meter. The CKBA opportunity map lists "bidirectional sessions" as one of Fiber's own advantages.
5. **Multi hop routing through our hub**, so tutors and students never need channels with each other.

## Bounded authority, the theme judges reward most

* The student sets a spending cap per session and a per minute rate is locked at session start.
* Dakika can only pay the agreed tutor at the agreed rate. The payment client refuses anything else.
* The student can stop at any time with one tap. Nothing is prepaid beyond the deposit.
* The tutor's node key and the RPC are never exposed to the browser. A backend gateway exposes only "create invoice", "pay invoice" and "check status", in the style of Clasp.

## Differentiation from everything in the field

| Nearby product | How Dakika differs |
|---|---|
| Serio (December entry, freelance escrow) | Milestone escrow for deliverables. Dakika is live time, metered per minute, both parties present |
| FiberStream Pay (December entry, AI per prompt) | Machine to API payments. Dakika is people paying people for live human time |
| Fiber Audio Player and paywalls | One way content consumption. Dakika is a two sided live session with guarantees for both sides |
| Charge as you go EV demo | Same metering idea in a different world, which proves the pattern works on Fiber, but the EV demo is not a product with a market |
| Preply, italki, Cambly, Upwork | Marketplaces that take 15 to 33 percent and hold funds for days. Dakika is a tool for tutors' own students, about 3 percent, paid during the lesson |
| Calendly plus Stripe | Prepaid fixed slots with chargeback risk, no per minute fairness, cards often unusable for the payer or the Kenyan receiver |

## Honest risks

| Risk | Mitigation |
|---|---|
| Students must fund a balance, and nobody holds Fiber today | Make top up one step in the product, mock the fiat leg in the demo and name a licensed on ramp partner. Show the Lightning route (CKBolt) as a stretch |
| Tutors may not want crypto exposure | Prices and balances shown in USD and KES, stablecoin settlement once RUSD is available, instant M-Pesa withdrawal in production |
| Platform terms forbid taking students off platform | We target students tutors already teach directly or find through their own channels (WhatsApp, social media, schools) |
| Demand for per minute pricing is unproven | We do not sell per minute. We sell "never stiffed, paid today, keep your full rate". Per minute is just how it works. Validate with tutor interviews during the hackathon |
| Fiber reliability on testnet | Pin 0.10.1, pre open channels, retries and clear pending states, a fallback video |
| Judges see it as niche | Show the expansion path (all paid time, shift work, BPO) with a sized market |
