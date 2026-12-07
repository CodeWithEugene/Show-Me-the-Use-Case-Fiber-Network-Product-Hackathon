# Dakika

**Get paid by the minute while you teach.**

Dakika lets independent tutors in Kenya get paid by the minute, live, by students anywhere in the world. Payments run over [Fiber Network](https://www.fiber.world), the payment channel network on Nervos CKB, and settle every minute while both people are in the session. Tutors keep 100 percent of their rate (students pay a 2.5 percent fee on top), money arrives during the lesson, and nobody can ever owe a tutor more than one minute.

Built for the **Show Me the Use Case, Fiber Network Product Hackathon** (4 to 18 December 2026), organised by Nervos Community Catalyst.

> **Status.** In development during the hackathon. This README describes the product we are building and will gain a full evidence block (live app, video, payment references) before submission on 18 December 2026.

---

## Evidence

| Item | Link |
|---|---|
| Live app | _coming soon_ |
| Demo video | _coming soon_ |
| Health endpoint | _coming soon_ |
| What is real in this demo | [docs/5. solution/08-real-vs-mocked-and-assumptions.md](docs/5.%20solution/08-real-vs-mocked-and-assumptions.md) |
| Network | Fiber testnet on CKB testnet, fnn 0.10.1 on every node |
| Example payment references | _added after the pilot_ |

---

## The problem

Many Kenyans teach students abroad online (English, maths and sciences for international curricula, coding, Kiswahili, music). Getting paid is the hardest part of the job.

* **Too expensive.** Preply keeps 100 percent of every trial lesson and 33 percent of later lessons, falling to 18 percent only after hundreds of hours. Fiverr keeps 20 percent. Moving money from PayPal to M-Pesa costs another 3 percent.
* **Too slow.** Earnings clear 5 to 14 days after a lesson, and PayPal sometimes holds payments sent to Kenya.
* **Too risky.** Tutors who teach students directly to avoid fees carry all the risk of late payment, non payment and no-shows. Students prepay packages and pay full hours for calls that drop.

Every option today is either prepaid or pay later. None lets a lesson and its payment happen at the same time. More in [docs/4. problem](docs/4.%20problem/README.md).

## How Dakika works

1. **A tutor signs up with email** and sets a rate per minute. Dakika gives them a room link and a booking link to share on WhatsApp. No wallet, no seed phrase.
2. **A student opens the link, adds money once and sets a spending cap.**
3. **While both are in the session, the student pays the tutor once a minute** over Fiber, through Dakika's hub. The tutor watches earnings tick up, and each minute appears on a receipt with its payment reference.
4. **If either person leaves, payments pause within one minute.** Every minute already paid belongs to the tutor.
5. **Booked sessions take a 10 minute deposit** held in a Fiber hold invoice. If both stay 10 minutes it pays for those minutes. It goes to the tutor if the student misses the session, and returns to the student if the tutor does not join or the lesson ends sooner (then only the completed minutes are billed).

### The four guarantees

| | Guarantee |
|---|---|
| G1 | A tutor can never be owed more than one minute |
| G2 | A student only pays for minutes actually received |
| G3 | No-shows are handled fairly for both sides |
| G4 | Tutors keep 100 percent of their rate, paid during the lesson |

## Why Fiber

A lesson paid by the minute is 60 payments an hour. That is impossible on cards (minimum fees, chargebacks) and wasteful on any layer 1 chain (a fee and a confirmation wait per payment). On Fiber it costs fractions of a cent and settles in seconds.

| Fiber capability | How Dakika uses it |
|---|---|
| Off chain payments in seconds at near zero cost | One payment per minute of a live session |
| Settled payments are final | Each paid minute belongs to the tutor and cannot be reversed |
| Hold invoices | No-show deposits, settled or cancelled on a condition |
| Multi hop routing | Student node to Dakika hub to tutor node, no direct channels between users |
| Channel liquidity | The hub opens a channel toward each tutor so they can receive from the first minute |
| Routing fees | Dakika's 2.5 percent fee is the hub's routing fee |
| Dry run payments | Preflight that checks the route and shows the fee before a session |

The full design is in [docs/5. solution/04-fiber-integration-design.md](docs/5.%20solution/04-fiber-integration-design.md).

## Architecture

```
Tutor browser        Student browser
      \                  /
       Dakika web app (Next.js)
               |
       Dakika API (Node, TypeScript)
       session engine, presence, bookings, receipts
               |
       Fiber gateway (the only module that calls Fiber RPC)
               |
 student node ---> Dakika hub (fnn 0.10.1) ---> tutor node
               |
          CKB testnet
```

* Users get hosted Fiber nodes behind email login and never see keys, channels or invoices.
* The gateway exposes a short allow list of Fiber operations and checks payee, amount and cap before every payment.
* Fiber nodes are the source of truth for money. The database mirrors them and a reconciliation job checks every receipt line.

## What is real and what is mocked

| Capability | Status |
|---|---|
| Per minute payments, hold invoice deposits, receipts | Real Fiber payments on testnet |
| Tutor and student Fiber nodes, hub liquidity | Real, hosted by Dakika on testnet (custodial in this build) |
| Card, bank and M-Pesa top ups and withdrawals | Simulated on testnet and labelled, because they need a licensed partner |
| Prices in USD and KES | Fixed demo exchange rate, labelled |

Our production design moves keys to the user's device using the official Fiber hosted LSP. Details in [docs/5. solution/08-real-vs-mocked-and-assumptions.md](docs/5.%20solution/08-real-vs-mocked-and-assumptions.md).

## Repository layout

| Folder | What lives there |
|---|---|
| [client](client/README.md) | The web app tutors and students use. Everything that runs in the browser |
| [server](server/README.md) | The API, session engine, Fiber gateway, bookings and deposits, receipts, database, and the infrastructure for Dakika's Fiber hub and users' nodes |
| [specs](specs/README.md) | The full product specification, written with GitHub Spec Kit. 16 features, each with spec, plan, research, data model, contracts, quickstart and tasks |
| [docs](docs/README.md) | Research, problem, solution, features, build plan and submission drafts |
| [.specify](.specify) | Spec Kit configuration and the project constitution |

## Start here (for builders and agents picking up this repo)

1. Read the constitution, [`.specify/memory/constitution.md`](.specify/memory/constitution.md). Seven principles every change must satisfy.
2. Read the master product map, [`specs/README.md`](specs/README.md). Actors, the 16 features, data ownership, ids, API surfaces, events, routes, domains and the pinned stack.
3. Read the binding cross feature decisions, [`specs/decisions.md`](specs/decisions.md), and the constants registry, [`specs/constants.md`](specs/constants.md).
4. Follow the build order in `specs/README.md` and the day plan in [`docs/7. build-steps/03-day-by-day-plan.md`](docs/7.%20build-steps/03-day-by-day-plan.md). For each feature run `/speckit-implement` against its `tasks.md`, then `/speckit-converge` before the feature freeze.
5. Check the pending owner decisions at the end of `specs/decisions.md` before anything public facing ships.

## Getting started

The application code is being built during the hackathon. Setup and layout are specified in [client/README.md](client/README.md) and [server/README.md](server/README.md).

* Environment, Fiber hub and node setup in [docs/7. build-steps/01-environment-setup.md](docs/7.%20build-steps/01-environment-setup.md)
* Repository layout and conventions in [docs/7. build-steps/02-repository-structure.md](docs/7.%20build-steps/02-repository-structure.md)

Prerequisites are Node.js 26.14.0, pnpm 12, Docker, and [fiber-forge](https://github.com/truthixify/fiber-forge) for a local CKB plus Fiber network.

```bash
npx @truthixify/fiber-forge up trio
```

Run and deploy instructions will be added here as the code lands.

## Documentation

`specs/` is the contract for what we build. `docs/` holds the research and product thinking behind it.

| Folder | What it covers |
|---|---|
| [specs/](specs/README.md) | The authoritative product specification (Spec Kit). Where docs and specs differ, specs win |
| [1. all-hackathon-info](docs/1.%20all-hackathon-info/README.md) | Dates, rules, deliverables, judging, organisers, advisors, Fiber technical brief, links |
| [2. previous-ckboost-hackathon-winners](docs/2.%20previous-ckboost-hackathon-winners/README.md) | Every Nervos hackathon from 2018 to 2026, winners and why they won |
| [3. what-to-build-research](docs/3.%20what-to-build-research/README.md) | How we chose Dakika, the competitive landscape, candidates and alternatives |
| [4. problem](docs/4.%20problem/README.md) | Problem statement, personas, evidence, alternatives, user research plan |
| [5. solution](docs/5.%20solution/README.md) | Glossary, journeys, architecture, Fiber integration, data model, security, business model |
| [6. features](docs/6.%20features/README.md) | Prioritised features with acceptance criteria, screens and copy, non functional requirements |
| [7. build-steps](docs/7.%20build-steps/README.md) | Working agreement, setup, day by day plan, spikes, testing, pilot, video, risks, operations |
| [8. submission](docs/8.%20submission/README.md) | Submission requirements and drafts of every deliverable |
| [9. critique](docs/9.%20critique/README.md) | Review of the pre-work on 7 December and the recommended next steps |
| [_research](docs/_research) | Raw sources and research notes (A to L) behind the docs and specs |

## Roadmap

| Phase | When | What |
|---|---|---|
| Hackathon | December 2026 | Testnet product and a pilot with real tutors and students |
| Pilot | Q1 2027 | 50 tutors, licensed on and off ramps, RUSD settlement, M-Pesa withdrawal |
| Mainnet | Q2 2027 | Mainnet hub, non custodial nodes with keys on the device |
| All paid live time | H2 2027 | Coaches, consultants, interpreters, remote hourly work, Dakika for Teams |
| Shift work and Indonesia | 2028 | Prefunded shift pay that workers can claim, rupiah corridors |

## Team

Built by [CodeWithEugene](https://github.com/CodeWithEugene) and team. Team details will be added in [docs/8. submission/submission/03-team.md](docs/8.%20submission/submission/03-team.md).

## Acknowledgements

* [Nervos Community Catalyst](https://nervoscatalyst.org/) for organising the hackathon, and the CKB Association, CKB DevRel and the Fiber team for supporting it.
* The [Fiber Network](https://github.com/nervosnetwork/fiber) team for the node software, documentation and interactive tutorials.
* [fiber-forge](https://github.com/truthixify/fiber-forge) and [Fiber Test Lab](https://github.com/nhkhanq/fiber-test-lab) for local development and failure testing, and [CKB KeyWay](https://github.com/officialcmg/ckb-keyway) for its approach to email based Fiber onboarding.

## License

[MIT](LICENSE.md). Copyright (c) 2026 CodeWithEugene.
