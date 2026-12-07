# What is real, what is mocked, and our assumptions

The deliverables require us to say what is fully working and what is mocked or simulated. This table goes into the README and the submission unchanged, updated as the build progresses.

## Real versus mocked

| Capability | Status in the hackathon build | Production plan |
|---|---|---|
| Per minute payments between tutor and student | **Real**, Fiber testnet, fnn 0.10.1, routed through the Dakika hub | Same on mainnet |
| Hold invoice deposits, settle and cancel | **Real**, Fiber testnet | Same |
| Hub routing fee as Dakika's revenue | **Real**, 2.5 percent on the hub's channel toward the tutor (spike D2) | Same |
| Inbound liquidity for tutors | **Real**, hub opens a channel toward each tutor | Same, plus the official Fiber LSP |
| Tutor and student Fiber nodes | **Real**, hosted by us, custodial on testnet | Non custodial, keys on the user's device |
| Deposit paid from the student's own node | **Real**, Dakika holds nothing, the hub is public at 51.21.112.212:8400 | Same |
| Email login | **Real** | Same |
| Presence, pause, resume, cap, end | **Real** | Same |
| Receipts with payment references | **Real**, verifiable against node records | Same, with PDF and tax exports |
| Video call | **Real** embedded call, or presence only with the pair's own call tool | Same |
| Student top up by card, bank or M-Pesa | **Mocked**. Each student node is prefunded from the public testnet faucet, and a top up opens a real channel from that node to the hub. Labelled on screen | Licensed on ramp partner |
| Tutor withdrawal to M-Pesa | **Mocked**, labelled on screen | Licensed VASP partner (for example Kotani Pay or Yellow Card, to be approached) |
| Prices in USD and KES | **Simulated** using a fixed demo exchange rate for testnet CKB, labelled | Stablecoin (RUSD) settlement with live FX for KES |
| Stablecoin settlement | **Stretch**. Real only if RUSD is obtained in time | RUSD by default |
| Pilot sessions | **Real people, testnet money**. No real money moves | Real money after licensing |

## Assumptions we are making

| # | Assumption | How we test it | If wrong |
|---|---|---|---|
| A1 | Kenyan tutors with direct students experience late payment, non payment and no-shows often enough to care | Interviews and survey | Shift wedge to coaches or remote hourly work, same engine |
| A2 | Tutors will send a Dakika link to at least one existing student | Pilot recruitment | Offer to onboard their student with them on a call |
| A3 | Students accept paying per minute when they set a cap once | Post session question | Offer fixed blocks (15 minute bundles) on the same rails |
| A4 | Fiber testnet is reliable enough for live sessions with retries | Day 4 session tests, Fiber Test Lab failure scenarios | Lengthen ticks to 2 minutes, add more retries, rely on the fallback video |
| A5 | A hold invoice in `Received` can be cancelled on v0.10.1 | Day 6 test (source code says yes) | Model the deposit as a normal payment with a refund payment back from the tutor node |
| A6 | Hub routing fees can carry the 2.5 percent business fee | Spike D2 on day 3 | Separate fee invoice from the hub every 10 ticks |
| A7 | CKB KeyWay hosted nodes can be driven by our server for ticks | Spike D1 on day 2 | Use our own hosted nodes (option B) |
| A8 | A licensed partner will provide on and off ramps after the hackathon | Conversations in January | Start with tutors and students who already hold stablecoins |
| A9 | Enough testnet CKB is available for the hub and demo users | Faucet and DevRel on day 1 | Smaller channels, shorter demo sessions, lower demo rates |

## Statement for the submission (draft)

Dakika's payments, deposits and receipts are real Fiber Network payments on testnet, routed through our own hub node running fnn 0.10.1. Card, bank and M-Pesa top ups and withdrawals are simulated on testnet and labelled in the app, because they require a licensed partner. Prices in USD and KES use a fixed demo exchange rate. In this build, users' Fiber nodes are hosted by us, which is custodial. Our production design moves keys to the user's device.
