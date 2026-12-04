# Feature list and priorities

Every feature has an id, a priority, the guarantee it serves (G1 to G4 from `docs/5. solution/01-solution-overview.md`) and the journey it belongs to (J1 to J8 from `docs/5. solution/02-user-journeys.md`).

Priority uses MoSCoW for the hackathon window.

* **Must.** Without it the submission is incomplete or a guarantee breaks.
* **Should.** Strongly improves the score. Build after all Musts work end to end.
* **Could.** Only if time remains after day 11.
* **Won't (this hackathon).** Roadmap, listed so nobody builds it by accident.

## Must

| Id | Feature | Guarantee | Journey | Notes |
|---|---|---|---|---|
| F01 | Email login with a 6 digit code | all | J1, J2 | No passwords, no wallet |
| F02 | Tutor profile with rate per minute, subject, display currency | G4 | J1 | Hourly equivalent shown |
| F03 | Tutor node provisioning and inbound channel from the hub | G1, G4 | J1 | "Ready to get paid" status |
| F04 | Room link and booking link with share buttons | all | J1 | WhatsApp share first |
| F05 | Student account and node provisioning | G2 | J2 | |
| F06 | Mock top up that funds a real testnet channel | G2 | J2 | Labelled as testnet |
| F07 | Balances in USD and KES using the demo exchange rate | G4 | J2, J7 | Labelled as demo rate |
| F08 | Session preflight with dry run fee | G1, G2 | J4 | |
| F09 | Live per minute payments with the live counter | G1, G2 | J4 | The core feature |
| F10 | Presence heartbeat, pause and resume | G2 | J4 | Server side pause |
| F11 | Spending cap with warning and approval to extend | G2 | J4 | Bounded authority |
| F12 | End session with a summary card | G1, G2 | J4 | |
| F13 | Receipts with one line per minute and payment references | G1, G2 | J6 | |
| F14 | Booking with a hold invoice deposit | G3 | J3 | Sessions within 12 hours |
| F15 | Automatic no-show resolution (settle or cancel) | G3 | J5 | |
| F16 | Payment failure handling, retries and plain messages | G1, G2 | J4 | Judges check this |
| F17 | Mock withdrawal to M-Pesa | G4 | J7 | Labelled as testnet |
| F18 | Public health endpoint and protected operator page | all | J8 | Evidence for judges |
| F19 | Demo mode with short ticks | all | J4 | For the video and judges' trials |
| F20 | Mobile first responsive layout | all | all | Tutors and parents use phones |
| F21 | "Testnet demo" banners and the real versus mocked page | all | all | Required honesty |

## Should

| Id | Feature | Guarantee | Journey | Notes |
|---|---|---|---|---|
| F22 | Embedded video call in the room | G2 | J4 | Fallback is "use your own call" with presence only |
| F23 | Session history for both roles | G1 | J6 | |
| F24 | Receipt download as CSV and PDF | G1 | J6 | |
| F25 | Cancellation with the tutor's late cancel policy | G3 | J3 | Default deposit to tutor if under 2 hours |
| F26 | Onboarding tips and empty states in plain language | all | J1, J2 | |
| F27 | Judge demo accounts and a "try it in 2 minutes" guide | all | all | Pre funded demo tutor and student. Demo accounts use a fixed sign in code shown on the demo status page, which is safe because they only hold testnet money. The guide lives on the demo status page and in `docs/8. submission/submission/04-hosted-product-and-access.md` |

## Could

| Id | Feature | Notes |
|---|---|---|
| F28 | RUSD stablecoin channels and invoices | Only if RUSD is obtained by day 7 |
| F29 | Email reminders before booked sessions | |
| F30 | Tutor earnings dashboard (week, month) | |
| F31 | Session notes shared after the lesson | Non payment value, nice in the demo |
| F32 | Swahili and Bahasa Indonesia interface strings | Shows the regional story |

## Won't (this hackathon)

| Id | Feature | Why later |
|---|---|---|
| W01 | Real card, bank or M-Pesa on and off ramps | Needs a licensed partner |
| W02 | Mainnet | After pilot and licensing |
| W03 | Non custodial keys on the user's device | Needs fnn 0.11 hosted LSP or KeyWay signing maturity |
| W04 | Browser Fiber node | Conflicts with embedded calls (cross origin isolation) |
| W05 | Lightning top up through CKBolt | Demo grade bridge |
| W06 | Discovery marketplace | Not our wedge |
| W07 | Group sessions | One to one first |
| W08 | Native mobile apps | Web first |
| W09 | Bookings more than 12 hours ahead | Needs deferred deposits |
| W10 | Dakika for Teams (agencies, BPOs, shift work) | Phase 3 and 4 |

## Build order

1. F01, F03, F05, F06 (users and money rails exist).
2. F08, F09, F12, F13 (a session pays and produces a receipt).
3. F10, F11, F16 (it behaves correctly when things go wrong).
4. F14, F15 (deposits and no-shows).
5. F02, F04, F07, F17, F20, F21 (product polish and honesty).
6. F18, F19, F27 (evidence and demo readiness).
7. Shoulds, then Coulds.
