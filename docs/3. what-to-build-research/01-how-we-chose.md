# How we chose what to build

This file explains the method, so the recommendation can be challenged on its logic and not just its conclusion.

## The goal

Maximise the probability of finishing first, not just placing. First place ($6,500) goes to one project that several Fiber core engineers each independently consider the best of 50 to 80 entries. That means a project with no weak criterion, a memorable demo, and a clear reason to exist on Fiber.

## The five filters

Every idea had to pass these, in this order.

### Filter 1. Eligibility

* A user facing product, not infrastructure, an SDK or a dashboard for developers.
* New, started inside the 4 to 18 December window.
* Fully demoable on testnet in two weeks with a hosted interface and a video.

### Filter 2. The "Fiber beats a ledger" test

The obvious alternative to any payment product in Kenya is a database run by the operator plus an M-Pesa payout. In Indonesia it is a database plus QRIS, GoPay or a bank transfer. Elsewhere it is a stablecoin transfer on a cheap chain. A Fiber product only makes sense if at least one of these holds.

1. The two sides do not share a trusted operator, so a database entry is only a promise.
2. Payments are frequent and small enough that per payment fees or minimums matter.
3. Value crosses a border or a currency.
4. One side must be able to claim money without the other side's cooperation (each settled payment in a channel is final and cannot be clawed back).
5. The payment is conditional (hold invoices).

The more of these an idea uses at once, the stronger its answer to "Relevance to Fiber Network and CKB", which the Fiber engineers judging us will score hardest.

### Filter 3. Real pain, not a mechanism

Research note G found a hard truth. Nobody buys "per minute payment" as a feature. Sablier, one of the two leading money streaming protocols, went into maintenance mode on 13 July 2026, saying streaming "turned out to be a feature inside other products". Only about 12 percent of its stablecoin volume was payroll. Earned wage access users withdraw about every two weeks, not every minute. What people actually pay to avoid is

* not being paid at all for work already done,
* waiting days or weeks for money,
* losing 3 to 33 percent to platforms, FX and withdrawal fees,
* paying in advance for something that is then not delivered.

So every idea was judged on whether it sells one of these outcomes, with Fiber as the proof that it works.

### Filter 4. White space

Research note F mapped about 90 existing Fiber products and seven teams that had already revealed hackathon entries on 4 December. Ideas in saturated areas were dropped unless they had a sharp, defensible difference. The lesson from July is that 26 of 66 entries built the same tool and only one placed.

### Filter 5. Judge, organiser and advisor fit

* Judges (Fiber and CKB core engineers) reward correct and visible Fiber use, completeness, a closed loop, failure handling and bounded authority (caps, revocation, human control).
* The organiser wants business viability and is expanding into Kenya, Nigeria and South East Asia.
* The advisors (BRI Ventures, MDI Ventures) want customers over technology, enterprise partners, a path to profitability and a licensed route to local currency.

## The scoring rubric used

Each finalist idea was scored 1 to 5 on the following, mirroring the published judging criteria plus the risks above.

| Factor | Mirrors |
|---|---|
| Pain evidence | Practical usefulness, market viability |
| Market and willingness to pay | Market viability |
| Fiber beats a ledger | Relevance to Fiber and CKB |
| Two week demo confidence | Functional completeness, technical soundness |
| UX simplicity for a non crypto user | User flow and experience, user friendliness |
| White space versus competitors | Shortlist survival |
| Advisor and organiser fit | Potential for further development, market viability |
| Legal and regulatory risk | Market viability |

## Sources behind this method

* `docs/_research/notes/E-market-research.md` market research and Lightning analogues
* `docs/_research/notes/F-occupied-idea-space.md` occupied ideas and competitors
* `docs/_research/notes/G-candidate-validation.md` evidence check on white space candidates
* `docs/_research/notes/B-fiber-technical.md` what Fiber can do today
* `docs/_research/notes/C-2026-catalyst-hackathons.md` what judges reward
