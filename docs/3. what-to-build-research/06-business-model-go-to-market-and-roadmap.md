# Business model, go to market and roadmap

The market half of the score (market viability, practical usefulness, potential for further development) and what the BRI Ventures and MDI Ventures advisors will look for. Figures marked "to verify" should be checked before they go into the submission.

## Market

| Layer | Estimate | Source and confidence |
|---|---|---|
| Online tutoring worldwide, 2025 | about $8B to $12B | Mordor ($10.9B), Transpire ($12.1B), Trendx ($7.8B). Analyst estimates, soft |
| Online language tutoring, 2025 | about $5.9B | Meticulous Research. Soft |
| Kenyans earning in foreign currency online | over 1.5M (press figure, unaudited) | Tekedia, July 2025 |
| Kenya digital jobs created 2025 | over 300,000 claimed by government | Capital FM via AllAfrica, September 2026 |
| Online freelancers in the Philippines | about 1.5M | PIDS figure, old method |
| Sub Saharan independent workers willing to take stablecoin payouts | 68 percent, 22 percent already do | Stripe survey via EdgeX |

How we frame it for judges. The beachhead (Kenyan independent tutors with students abroad) is deliberately small and reachable. The real market is **paid live time across borders**, which includes tutoring, coaching, consulting, interpretation, telehealth consults and remote hourly support. Platforms in this space take 15 to 33 percent, so a 3 percent rail with instant settlement is a large, visible price gap.

## Revenue model

| Stream | Price | Notes |
|---|---|---|
| Session fee | 2.5 percent of session value, paid by the student | Against Preply's 18 to 33 percent and PayPal's 3 percent plus FX. Routing fees on Fiber are fractions of a cent, so margin is high |
| Cash out spread | about 1 percent on M-Pesa withdrawal | Shared with the licensed off ramp partner |
| Tutor Pro | about $5 a month | Booking page, calendar sync, custom link, invoices and tax export, group sessions |
| Dakika for Teams (later) | per seat | Tutoring agencies, language schools, BPOs paying remote staff by the hour |

Illustrative unit economics, to be stated as an assumption. A tutor doing 10 paid hours a week at $15 an hour moves about $650 a month. At 2.5 percent plus 1 percent on cash out, Dakika earns about $23 a month from that tutor, plus $5 if Pro. 1,000 active tutors is about $28,000 a month. This is a modest wedge and that is fine. The bigger case is the expansion into all paid time and into agencies.

## Why now

1. Platform fees keep rising (Upwork moved to a variable fee up to 15 percent in 2025, Preply still keeps every trial lesson).
2. Stablecoin payouts are going mainstream for African workers (Deel, Raenest, Grey).
3. Kenya now has a licensing regime for virtual asset payment providers (VASP Act 2025, regulations July 2026), so a compliant cash out partner exists.
4. Payment channels can now carry stablecoins natively (Fiber with RUSD), which Lightning only partly offers.

## Competition

| Competitor | What they do | Our edge |
|---|---|---|
| Preply, italki, Cambly | Marketplaces with discovery, take 15 to 33 percent, hold funds | We do not compete on discovery. We are the cheapest, fastest way for a tutor to bill students they already have |
| Upwork, Fiverr | General freelance marketplaces, 5 to 14 day holds | Live sessions paid during the session |
| PayPal, Payoneer, Wise | Generic transfers, invoices, holds and freezes | No invoice chasing, no chargebacks, per minute fairness |
| Calendly plus Stripe | Prepaid fixed slots | Pay for actual minutes, no chargebacks, works where cards fail |
| Deel, Raenest | Contractor payroll and stablecoin payouts | Built for teams and monthly payroll, not live sessions |
| Serio (December entry) | Freelance milestone escrow on Fiber | Different shape. We meter live time, they escrow deliverables |

## Go to market

### The first 100 tutors (Kenya)

1. **Founder led recruiting during the hackathon.** Interview 15 tutors in the first week. Turn 3 to 5 of them into pilot users who run real paid sessions with their students on testnet before 18 December. Quotes and session data go into the submission.
2. **Where tutors gather.** Kenyan online teaching Facebook and WhatsApp groups, TikTok and YouTube creators who teach "how to teach online from Kenya", university campuses (students who tutor), teacher networks.
3. **Ecosystem channels.** CKB Off-Chain Nairobi community, the Kaze university tours, Catalyst's Kenyan CKBuilders. Each tutor is a natural ambassador, since they bring their own students.
4. **Offer.** Zero fees for the first three months for founding tutors.

### From 100 to 1,000

* Referral credit for tutors who bring other tutors.
* Partnerships with small tutoring agencies and language schools that employ several tutors.
* Content. "How I keep my full rate teaching online" stories from pilot tutors.

### Activation metric

A tutor is activated after their first paid session with a returning student. The north star metric is paid session minutes per week.

## The Indonesian and advisor angle

The advisors are corporate VCs from BRI (a micro business bank) and Telkom (a telco). Their language is customers, distribution partners and a licensed path.

* **For MDI Ventures (Telkom).** Telcos already bill for digital services and run education businesses. A telco or its mobile money arm is a natural distribution and on ramp partner for "pay by the minute" services. MDI's portfolio includes IDRX, a rupiah stablecoin, which could later be the settlement asset in Indonesia once rules allow it, keeping rupiah at the user edge.
* **For BRI Ventures.** Independent tutors are micro businesses, BRI's core customer. A tutor's verified session history is a cash flow record that can support micro lending later, which is the kind of synergy BRI Ventures measures.
* **Indonesia regulation.** Domestic payments must be in rupiah and stablecoins are not a payment instrument. The Indonesian version therefore starts with Indonesians who sell time to clients abroad (for example teaching Bahasa Indonesia), paid out in rupiah through a licensed partner, and waits for the OJK stablecoin rules before any domestic use.

## Roadmap

| Phase | When | What |
|---|---|---|
| 0. Hackathon | 4 to 18 Dec 2026 | Testnet product, 3 to 5 pilot tutors, real sessions, mocked fiat legs |
| 1. Pilot | Jan to Mar 2027 | 50 tutors, real student top ups through a licensed partner, RUSD settlement, M-Pesa withdrawal partner (for example Kotani Pay or Yellow Card), Spark grant application |
| 2. Mainnet | Q2 2027 | Mainnet launch on Fiber with a public hub, non custodial nodes via the official Fiber hosted LSP (offline receive, keys in the user's device), Lightning payments from students through a bridge |
| 3. All paid time | H2 2027 | Coaches, interpreters, consults, remote hourly support, group sessions, Dakika for Teams |
| 4. Shift work and Indonesia | 2028 | Agency paid shift work with claimable pay (idea B), Indonesian corridors with rupiah payout, IDRX settlement if permitted |

Funding path. Spark micro grant (up to $2,000) right after the hackathon, a Community Fund DAO proposal for the mainnet phase, and the VC advice session for prizewinners.

## Legal and compliance notes

* Tutors are independent contractors, not employees, so Kenya's rule that wages be paid in Kenyan currency does not apply to the service contract.
* Holding and converting stablecoins for users requires a licensed partner under Kenya's VASP Act. Dakika should integrate a licensed provider rather than hold customer funds itself.
* Card and M-Pesa top ups go through the partner's checkout. Dakika never touches card data.
* Children as students. Sessions with minors need parental accounts and safeguarding terms. Note it in the roadmap.
