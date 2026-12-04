# Solution overview

## What Dakika is

Dakika is a web app where independent tutors get paid by the minute, live, by students anywhere in the world. A tutor shares a room link. While both are in the session, the student pays the tutor every minute over Fiber Network. The tutor watches the money arrive. When either leaves, payments stop. Every paid minute is final.

## Value proposition

**For tutors.** Get paid while you teach, keep 100 percent of your rate, and never be owed for more than a minute.

**For students and parents.** Pay only for the minutes you actually get. No packages, no paying for dropped calls, no transfers every week.

## The four guarantees

| # | Guarantee | Delivered by |
|---|---|---|
| G1 | A tutor can never be owed more than one minute | One Fiber payment per minute. A settled payment cannot be reversed by the payer |
| G2 | A student only pays for minutes received | Payments run only while both people are present and pause within one tick of a disconnect |
| G3 | No-shows are handled fairly for both sides | A 10 minute deposit held in a Fiber hold invoice. It goes to the tutor if the student misses the session, is released if the tutor does, and otherwise pays for the first 10 minutes or is released if the session ends sooner |
| G4 | Tutors keep 100 percent of their rate, paid during the lesson | The student pays Dakika's 2.5 percent fee on top of the rate as the hub's routing fee, and Fiber's own costs are fractions of a cent. In production a licensed cash out to M-Pesa costs about 1 percent |

Every feature, test and demo scene must trace back to at least one guarantee.

## What Dakika is not

* Not a marketplace. We do not find students for tutors. Tutors bring their own.
* Not a wallet. Users never see keys, channels or nodes.
* Not a video platform. The call can run inside the room or in the tool the pair already uses, and Dakika is the meter and the money.
* Not a remittance app. The money is payment for a service, not a family transfer.

## Product principles

1. **No crypto words in the interface.** Users see minutes, money, receipts and balances. Never channel, node, invoice, CKB address or wallet.
2. **Decide once.** The student agrees to a rate and a cap at the start, not every minute. Research on micropayments shows per item decisions kill usage.
3. **Bounded authority.** Dakika's gateway only lets a session pay the agreed tutor, at the agreed rate, up to the agreed cap. Stopping is one tap. On testnet these are software checks on nodes we host, and the roadmap moves keys to the user's device.
4. **Honest states.** Pending, paused, failed and retrying are always visible in plain language.
5. **Show the money moving.** The live counter and the ticking receipt are the product's emotional core.
6. **Label every mock.** On testnet, top up and withdrawal are simulated and labelled as such on screen.

## Scope for the hackathon (MVP)

| In | Out (roadmap) |
|---|---|
| Email login for tutors and students | Mobile apps |
| Tutor profile with rate, subject, room link and booking link | Discovery or search for tutors |
| Booking with a held deposit (sessions within 12 hours of booking) | Bookings further ahead with deferred deposits |
| Live session with presence, per minute payments, cap, pause, resume, end | Group sessions |
| Receipts with payment references | Tax exports, invoices for businesses |
| Balances in USD and KES (demo exchange rate on testnet) | Live FX |
| Mocked top up and mocked M-Pesa withdrawal, labelled | Real fiat on and off ramps through licensed partners |
| CKB on testnet, RUSD if obtained | Mainnet, stablecoin by default |
| Embedded or linked video call, or presence only | Recording, whiteboard |
| Hosted nodes behind email login | Non custodial keys on the user's device |

## How it maps to the judging criteria

| Criterion | Dakika answer |
|---|---|
| Functional completeness | Booking, deposit, live session, payments, receipts, all on Fiber testnet |
| User flow and experience | Two minute tutor onboarding, one tap student start, live counter |
| Relevance to Fiber and CKB | Per minute payments, hold invoices, multi hop through a hub, channel liquidity, routing fee as the business model |
| Technical soundness | Pinned fnn 0.10.1, gateway with allow listed operations, guards, retries, tests |
| User friendliness | No crypto words, local currency, caps |
| Market viability | Real tutor interviews and pilot sessions, public fee tables, revenue model |
| Documentation quality | This docs folder and an evidence first README |
| Practical usefulness | Real tutors and students used it during the hackathon |
| Potential for further development | All paid live time, shift work, Indonesia, mainnet with non custodial nodes |
