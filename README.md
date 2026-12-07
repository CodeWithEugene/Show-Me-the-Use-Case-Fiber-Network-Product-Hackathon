# Dakika

**Get paid by the minute while you teach.**

Dakika lets independent tutors in Kenya get paid by the minute, live, by students anywhere in the world. Payments run over [Fiber Network](https://www.fiber.world), the payment channel network on Nervos CKB, and settle every minute while both people are in the session. Tutors keep 100 percent of their rate (students pay a 2.5 percent fee on top), money arrives during the lesson, and nobody can ever owe a tutor more than one minute.

Built for the **Show Me the Use Case, Fiber Network Product Hackathon** (4 to 18 December 2026), organised by Nervos Community Catalyst.

> **Status.** The full money loop runs on the public Fiber testnet. The numbers below were measured on real nodes, not simulated.

---

## Evidence

| Item | Link |
|---|---|
| Live app | https://dakika.codewitheugene.top, and both sides of a lesson in one window at https://dakika.codewitheugene.top/demo/live |
| Demo video | _coming soon_ |
| Health endpoint | https://dakika-api.codewitheugene.top/health |
| What is real in this demo | [docs/5. solution/08-real-vs-mocked-and-assumptions.md](docs/5.%20solution/08-real-vs-mocked-and-assumptions.md) |
| Network | Fiber testnet on CKB testnet, fnn 0.10.1 on every node |
| Try it locally | [Run it yourself](#run-it-yourself), about ten minutes including the faucet |

### Measured on the Fiber testnet (7 December 2026)

Five fnn 0.10.1 nodes (one hub, two tutors, two students), each funded from the public faucet, connected to the public testnet.

| What | Result |
|---|---|
| First payment, student to hub to tutor, 25 CKB | `Success` on the payer and `Paid` on the tutor in 109 ms |
| Hub fee on that payment | 0.625 CKB, exactly 2.5 percent, collected as the hub's routing fee |
| Hold invoice deposit, 250 CKB, then cancelled | `Received` in 205 ms, cancelled and back with the student in 203 ms |
| Hold invoice deposit, 250 CKB, then settled | `Paid` to the tutor 206 ms after `settle_invoice` |
| First lesson in the app, demo speed | 8 of 8 minutes paid first time, median 0.68 s from the end of a minute to the tutor's node saying `Paid` |
| Booked lesson, 250 CKB deposit held at booking | Covered minutes 1 to 10, settled to the tutor at minute 10, per minute payments from minute 11, booking marked completed (`pnpm smoke booked`, 312 s at demo speed) |
| Tutor never joins a booked lesson | After the grace period the held deposit went back to the student by `cancel_invoice`, booking marked tutor no-show (`pnpm smoke tutor-no-show`) |
| Connection dropped mid lesson | Paused within one heartbeat window, no minute paid while away, resumed on its own when both were back |
| Hub to tutor channel open | About 80 seconds from request to ready |

Reproduce the raw Fiber steps with `server/infra/fiber/pay.mjs` and `server/infra/fiber/hold.mjs`, and the whole product with `pnpm --dir server smoke`.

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
| Settled payments are final | A paid minute cannot be pulled back by the student. In this build Dakika also runs the tutor's node, so the tutor is trusting Dakika, not the student |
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
| [DEPLOYMENT.md](DEPLOYMENT.md) | How the live app is deployed, restarted and checked, written for AI agents and new contributors |

## Start here (for builders and agents picking up this repo)

1. Read the constitution, [`.specify/memory/constitution.md`](.specify/memory/constitution.md). Seven principles every change must satisfy.
2. Read the master product map, [`specs/README.md`](specs/README.md). Actors, the 16 features, data ownership, ids, API surfaces, events, routes, domains and the pinned stack.
3. Read the binding cross feature decisions, [`specs/decisions.md`](specs/decisions.md), and the constants registry, [`specs/constants.md`](specs/constants.md).
4. Follow the build order in `specs/README.md` and the day plan in [`docs/7. build-steps/03-day-by-day-plan.md`](docs/7.%20build-steps/03-day-by-day-plan.md). For each feature run `/speckit-implement` against its `tasks.md`, then `/speckit-converge` before the feature freeze.
5. Check the pending owner decisions at the end of `specs/decisions.md` before anything public facing ships.

## Run it yourself

You need Node.js 26, pnpm, Docker (for Postgres) and the official `fnn` 0.10.1 binary. Everything runs against the public Fiber testnet, so there is no local chain.

1. Put fnn in place. Download `fnn_v0.10.1-<your platform>-portable.tar.gz` from the [Fiber v0.10.1 release](https://github.com/nervosnetwork/fiber/releases/tag/v0.10.1) and unpack it into `.fiber/bin` at the repository root.
2. Start five nodes (hub on RPC port 8300, users on 8301 to 8304, all on 127.0.0.1 only) and print their funding addresses.

```bash
server/infra/fiber/nodes.sh up 4
```

```bash
node server/infra/fiber/wallets.mjs
```

3. Fund them from the [CKB testnet faucet](https://faucet.nervos.org), about 100,000 CKB for the hub (node0) and 10,000 CKB for each of the others. Run `wallets.mjs` again until the balances show.
4. Start the database and the API, then register the nodes and build the two demo pairs (this opens real channels and takes a few minutes).

```bash
pnpm install
```

```bash
cp server/.env.example server/.env
```

Fill `SESSION_SECRET` and `APP_ENCRYPTION_KEY` in `server/.env` with the output of `openssl rand -hex 32`, then run each of these.

```bash
pnpm --dir server db:up
```

```bash
pnpm --dir server db:migrate
```

```bash
pnpm --dir server dev
```

```bash
pnpm --dir server pool:register
```

```bash
pnpm --dir server demo:provision
```

5. Start the web app and open http://localhost:3000/demo/live to see tutor and student side by side.

```bash
pnpm --dir client dev
```

6. Check the whole product end to end (a walk in lesson with a dropped connection, a booked lesson with a held deposit, and a tutor who never shows).

```bash
pnpm --dir server smoke all 2
```

Tests run with `pnpm --dir server test` (unit) and `pnpm --dir server test:db` (money paths against a real Postgres and a fake Fiber gateway).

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
