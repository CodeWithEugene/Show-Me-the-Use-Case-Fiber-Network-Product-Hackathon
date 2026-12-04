# Candidates evaluated

Every serious idea we considered, how it scored and why it was kept or dropped. Scores are 1 (weak) to 5 (strong) on the factors in `01-how-we-chose.md`. Evidence is in research notes E, F and G.

## Scoreboard

| # | Idea | Pain | Market | Fiber beats ledger | Demo | UX | White space | Advisor fit | Legal | Total /40 | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A | **Paid live sessions by the minute for independent tutors and consultants with clients abroad** | 4 | 4 | 5 | 5 | 4 | 5 | 3 | 4 | **34** | **Recommended** |
| B | Prefunded shift pay that casual workers can claim themselves (staffing agencies, events) | 5 | 4 | 3 | 4 | 4 | 5 | 4 | 2 | 31 | Strong alternative, same engine |
| C | Hourly pay streaming for remote contractors and virtual assistants | 3 | 4 | 5 | 4 | 3 | 3 | 3 | 4 | 29 | Same engine, merged into A's roadmap |
| D | Deposit protected bookings using hold invoices (salons, clinics, tours, no-shows) | 4 | 3 | 4 | 5 | 4 | 4 | 3 | 4 | 31 | Good alternative, different engine |
| E | Pay as you go Wi-Fi and data in informal settlements | 4 | 3 | 5 | 4 | 3 | 1 | 4 | 4 | 28 | Dropped, MeterNet is funded and live |
| F | Pay per prompt AI for builders without cards | 4 | 4 | 5 | 5 | 4 | 1 | 4 | 4 | 31 | Dropped, saturated and a commodity |
| G | Cross border live creator gifting | 4 | 4 | 4 | 4 | 4 | 1 | 3 | 3 | 27 | Dropped, saturated |
| H | Migrant worker remittance | 4 | 5 | 2 | 3 | 4 | 1 | 5 | 2 | 26 | Dropped, four rival entries and weak Fiber fit |
| I | Lightning to stablecoin inbound wallet for African earners | 4 | 3 | 4 | 3 | 3 | 2 | 3 | 3 | 25 | Dropped, depends on a demo grade bridge |
| J | Skill game micro rewards | 3 | 4 | 4 | 4 | 4 | 2 | 2 | 2 | 25 | Dropped, crowded and gambling risk |
| K | Agriculture pay per use (cold rooms, pumps, mills) | 3 | 3 | 2 | 2 | 3 | 5 | 3 | 4 | 25 | Dropped, payments are coarse and the real pain is ability to pay |
| L | Digital chama or arisan | 3 | 3 | 1 | 4 | 4 | 5 | 3 | 3 | 26 | Dropped, contributions are monthly and code cannot stop early recipients defaulting |
| M | Community health promoter stipends and teleconsults | 4 | 2 | 1 | 3 | 3 | 5 | 2 | 2 | 22 | Dropped, the failure is county budgets, not payments |
| N | Tourist checkout settling to M-Pesa | 3 | 3 | 3 | 4 | 4 | 1 | 3 | 3 | 24 | Dropped, saturated checkout space |

## Why the winner beat the runners up

**A versus B (shift pay).** B has the strongest pain evidence in the whole research. Housing project workers unpaid for weeks, guards unpaid for seven months, county casuals unpaid for two months. But three problems weaken it for this hackathon. The employers who cause the pain are exactly the ones who will not prefund a shift. Kenyan and Indonesian law require wages in shillings or rupiah, so the stablecoin leg needs an off ramp before it reaches the worker. And a daily M-Pesa payout already costs the employer only about KSh 4 to 7. A keeps the same Fiber engine but removes all three problems, because the payer is a willing client paying for a live session, the parties are independent contractors across a border, and the alternative it replaces costs 18 to 33 percent rather than 1 percent.

**A versus C (remote contractors).** C has the same strong Fiber fit, but measuring asynchronous work time is hard to verify, it sits next to Serio (a live freelance escrow entry in this hackathon), and Deel already pays over 10,000 contractors in stablecoins. A narrows C to live sessions where both people are present, which makes the meter verifiable and the demo vivid. C becomes A's later expansion.

**A versus D (deposit bookings).** D is a clean, honest use of hold invoices with a real pain (no-shows). It is a fine product, but its Fiber use is one conditional payment per booking, which an engineer judge can see as thin, and its demo is less striking. We fold D's best idea into A as the no-show deposit feature, so A uses hold invoices too.

**A versus F (AI pay per prompt).** F scores well everywhere except white space, where it scores 1. It is the most crowded idea on Fiber and the CKBA opportunity map calls it a commodity. In a judge tally, a crowded idea has to beat its twins first.

## What every dropped idea teaches

* Remittance and checkout are where most hackathon teams will go because they are the first examples in the brief. History says the crowd splits the vote.
* Ideas where the money arrives weekly or monthly (chama, agriculture, stipends) do not need channels.
* Ideas whose pain is a lack of money (county budgets, farmers' ability to pay) cannot be fixed by a better payment rail.
* The best Fiber products combine several channel properties at once, for example frequent small payments plus cross border plus unilateral claim plus conditional payments. Idea A is the only candidate that uses all four.
