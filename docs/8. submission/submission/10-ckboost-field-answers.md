# CKBoost "Share your project details" answer kit

The quest has 15 fields and is open now. The organiser said unedited AI text is easy to spot and will score poorly, so this file does not hold finished answers. For each field it holds the exact question, the verified facts you can use, and what is still missing. Write each answer yourself in two to five sentences, in your own voice, then check it against the facts here.

Answers become public when you submit, so leave out anything a rival could copy that you would rather keep. Submit a few days before the final week so it is not lost in the rush.

Rules for every answer.

* Say what is real and what is simulated. Judges reward honesty and punish claims they can disprove.
* Put the trust boundary next to every guarantee. "Dakika hosts these nodes" belongs in the same sentence as the guarantee it qualifies.
* Separate what a real user did from what you expect the market to do.

## 1. Team update

> List all team members if there are changes. What will each person contribute, how do your skills complement one another? Non developers welcome. Solo teams write N/A, and the organiser strongly advises bringing someone on.

Facts. Registered solo as CodeWithEugene. The email, this field, the Best Team prize ($1,000) and the MDI talk all push for a team. Post hackathon support needs one.

Missing. A second person. The most useful one runs the tutor interviews and the pilot, and voices the video. If nobody joins, write N/A and one honest line on how you cover research and outreach.

## 2. Team name

Missing. Pick one. "Dakika" is fine.

## 3. Project overview

> What are you building, who is it for, what can users do?

Facts.
* Demo video https://youtu.be/939QgSY21tk
* For independent online tutors in Kenya who teach students abroad, and the students or parents who pay them.
* A booking holds a 10 minute deposit in a Fiber hold invoice. During the lesson the student pays the tutor once a billed minute over Fiber. A student no-show pays the tutor, a tutor no-show returns the deposit.
* Live at https://dakika.codewitheugene.top, side by side demo at `/demo/live`.

## 4. Problem or pain point

> What real problem, how painful, frequent or costly, how do people cope today?

Facts (sources in `docs/4. problem/03-evidence-and-numbers.md`).
* Preply keeps 100 percent of trial lessons and 18 to 33 percent after.
* PayPal to M-Pesa costs 3 percent. Sending $200 into Sub Saharan Africa averaged 8.46 percent in Q3 2025.
* Tutors with direct students carry the risk of late payment, non payment and no-shows.

Missing. Any Kenya specific number. The evidence file says none was found. Your own interviews are the only way to fill this, and they would make this the strongest answer in the form.

## 5. Value proposition

> One or two sentences on the main benefit, not features.

Facts. Markus Rahardja's test is one sentence a grandparent understands. The product line is "Lessons that cannot go unpaid."

Write. Who it is for, what changes for them, compared with today. No mention of channels or invoices.

## 6. Target audience

> Specific people or organisations, their needs, and who is not your user.

Facts. Kenyan tutors who already have direct students abroad (English, maths and sciences for international curricula, coding, Kiswahili, music). Not your user, tutors who only teach through a marketplace that finds students for them, and students who want a marketplace to find a tutor.

## 7. Market research and size

> What research have you done? Estimate TAM, SAM and SOM with assumptions.

Facts. Online tutoring is about $8B to $12B worldwide (analyst estimates, soft). Over 1.5M Kenyans reportedly earn online in foreign currency (unaudited press).

Missing. The bottom up sizing Alvin Evander asked for. Number of Kenyan tutors with direct overseas students you can name a way to reach, times lessons a month, times average lesson value, times 2.5 percent. Show each assumption. Add your interview count and what they said.

## 8. Competition and differentiation

> Alternatives, why now, what is hard to copy.

Facts.
* Today tutors use Preply or similar, or bill direct students by PayPal, Wise or M-Pesa, usually prepaid blocks or after the fact.
* Sesh (another entry, published 6 December) pays coaches per 10 seconds during a call. It has no bookings, deposits or no-show handling, and its payer balance is custodial.
* Dakika's difference is the booking guarantee and the option for a student to pay the deposit from their own node, which Dakika never holds.
* Why now. Fiber hold invoices make a conditional deposit possible without an escrow agent. Kenya's VASP Act 2025 now gives a licensing path for on and off ramps.

## 9. Product market fit

> What suggests adoption and repeat use beyond incentives?

Missing. Evidence. Markus said retention without rewards is the real test. If you have none yet, say so and say what you will measure (lessons per tutor per week, tutors still using it after 4 weeks).

## 10. Validation and traction

> Real world testing during the hackathon.

Facts (system tests, not user traction). 105 billed minutes in 24 hours, 99 percent paid first time, median 0.57 s. Booked lesson, tutor no-show and dropped connection all pass end to end on testnet. A deposit was paid from a Fiber node outside Dakika over the internet and returned in full on cancel.

Missing. Real people. Present any pilot lessons as usability tests with what each person said and did.

## 11. User experience, onboarding and go to market

> Discovery, first use, onboarding, how you reach users.

Facts. Tutor signs up with email, sets a rate, shares a booking link on WhatsApp. No wallet or seed phrase. Student opens the link, books, sets a spending cap.

Write. Where you will find the first 20 tutors, by name of group or community. The tutor brings their own students, so each tutor is also a channel.

## 12. Revenue model and sustainability

> Pricing, ongoing costs, margins, acquisition cost, token reliance.

Facts.
* 2.5 percent paid by the student on top, collected as the hub's routing fee on Fiber. Tutors keep 100 percent of their rate.
* Costs. Server (about $18 a month now), hub liquidity of 5,900 CKB locked per tutor channel, on and off ramp partner fees later.
* No token.

Missing. The capital cost of hub liquidity per tutor on mainnet and how long the fee takes to repay it. An honest all in student cost including the on ramp, compared with Wise.

## 13. Fiber use and system design

> How you use Fiber and why, the main flow, how the parts fit.

Facts. Hold invoices for the deposit (settle or cancel on the lesson's outcome). One invoice per billed minute paid through the hub. Hub routing fee as revenue. Dry run before a lesson. Hub at a public address so outside nodes can open channels. All nodes fnn 0.10.1 on the public testnet. The README's "How it uses Fiber" table is the short version.

Trust boundary. Hosted student and tutor nodes are custodial. The own node deposit is not.

## 14. Technical implementation and roadmap

> Stack, CKB or Fiber tools, what works, what is mocked, what is next.

Facts. Next.js web app on Vercel. Node and TypeScript API, Postgres, nine fnn 0.10.1 nodes on an AWS server. Fiber JSON-RPC. CCC for on chain transfers between Dakika's own nodes. Simulated, top ups, withdrawals and the KES exchange rate. Next, tutors on their own nodes, licensed ramps, mainnet.

## 15. Security, regulation and key risks

> Risks, jurisdictions, safeguards, where you need expert advice.

Facts to cover.
* Custody. Hosted nodes mean Dakika holds keys, which makes it a likely virtual asset service provider under Kenya's VASP Act 2025. Production needs a licence or a licensed partner.
* Minors. Many tutoring students are children. Parents pay, no recording of calls, video is browser to browser.
* Node RPC never leaves the server, only the hub's P2P port is public.
* Testnet only. No real money moves.
* Where you need advice. VASP licensing, cross border tax for tutors, child safeguarding.
