# Landscape, competitors and white space

Who has already built what on Fiber, who we are competing against this month, and where the empty space is. Full detail with about 90 projects and links is in `docs/_research/notes/F-occupied-idea-space.md`.

## Teams that have already revealed a December entry (as of 4 December)

| Team (GitHub) | Product | Vertical | Maturity |
|---|---|---|---|
| bayusd | Nyebrang. Payment links and QR for Indonesian sellers paid from abroad, hold invoice deposits, tip jars, its own hub node | Indonesian cross border seller payments | Most advanced. Live demo and a 2 minute video already |
| masboyalexandria | Fiber PayLink. One link checkout for Indonesian micro sellers | Payment links, Indonesia | Repo since 28 Nov with a build log |
| mohammad-modares | FiberTill. Stripe style payment link builder | Payment links | Live demo, solo |
| agusher21 | KirimKilat. Migrant worker remittance to Indonesia via a hub | Remittance, Indonesia | Day 2 progress |
| Apihpih96 | KirimLah. Remittance on RUSD | Remittance | Seen only via fiber issue 1826 |
| solutiono1 | Serio. Freelancer escrow that cannot be frozen, instant payouts, income credential | Freelance milestone escrow | Live app on real Fiber nodes |
| ngominhtam1998 | FiberStream Pay. Pay per prompt AI and HTTP 402 | AI pay per use | Mostly simulated |

Five of seven sit in Indonesian money flows or payment links. The Indonesian VC advisors sent everyone the same signal, and the crowd followed it. None of the 2026 winners (Drey, ChrisMG, truthixify, Code3ks, Ajay) has revealed an entry yet, so expect strong late entries too. Repeat this scan around 11 and 17 December.

## Occupancy by vertical

| Vertical | Status on Fiber | Notes |
|---|---|---|
| Remittance | Saturated | Dular (Kenya M-Pesa pilot), Twine, CKBolt, plus four December entries |
| Merchant checkout, POS, payment links | Saturated | fiber-checkout, Cellula Checkout (DAO funded), Blackbox POS (Kenya trial), three December entries. Spark rejected seven checkout proposals for overlap |
| Creator tipping and gifting | Saturated | Fiber Link (DAO funded), Scryve, Backr, FiberTap |
| AI and API pay per use | Saturated | Many 402 gateways, Infern, Clasp, and the CKBA opportunity map calls it a commodity |
| Content paywalls | Saturated | About 25 near identical "pay to unlock" repos from a late November CKBoost campaign |
| Metered connectivity | Saturated | MeterNet (pay per MB Wi-Fi, Spark funded), FiberVPN |
| Gaming (arcade, pay per action) | Crowded | FiberSurvivors, FiberQuest, a Counter Strike port, official game demos |
| Freelance milestone escrow | Crowded | Serio (live), PactAgent, official escrow demo |
| Social | Weak | Only demos (Fiber Chat) |
| Ticketing and events | Weak | FiberNuts Community Market only |
| Education | Weak | No pay per lesson or tutoring product |
| Transport and mobility | Weak | Only the EV charging demo |
| Utilities | Weak | Rejected prepaid pass, Wi-Fi |
| B2B settlement | Weak | Mostly infrastructure |
| Savings groups (chama, arisan) | Empty | |
| Payroll, shift wages, earned wage access | Empty | Serio touches contractor payouts |
| Health | Empty | |
| Agriculture | Empty | |
| Charity and aid | Empty | |

## What funders and the ecosystem say they want

* The Spark committee's Q3 2026 report complains that payment, swap and liquidity tools keep repeating without reuse, and asks for Fiber apps that creators, merchants and service providers would use, with a real reason for consumers to use them.
* The Spark Q2 report names "build it and they will come" as a common failure mode.
* The Fiber Showcase lists 37 projects and only ten are consumer facing.
* The CKBA opportunity map says Fiber's own advantage shows up with bidirectional sessions, CKB or UDT assets, multi hop routing, browser self custody and Lightning bridging, and that generic metering and receipt paywalls are commodities.

## What this means

1. Do not build a remittance app, a payment link, a checkout, a tipping widget, a paywall, Wi-Fi metering or an AI pay per call gateway. Each is already built several times, and in a tally of judges' picks a look alike splits votes with its twins.
2. Empty verticals are empty for a reason in some cases. Research note G found that chama, agriculture and community health stipends fail the "Fiber beats a ledger" test, because their pain is fiscal or social rather than about payments.
3. The strongest gap is **paid time**. Work that is sold by the minute or hour between parties who do not fully trust each other, often across borders. It is empty on Fiber, it is a different shape from milestone escrow, and it uses the properties that only a channel gives.
