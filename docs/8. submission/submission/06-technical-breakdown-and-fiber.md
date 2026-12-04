# Technical breakdown and how Dakika uses Fiber (draft)

The full design is in `docs/5. solution`. This is the judge facing version.

## Architecture

```
Tutor browser        Student browser
      \                  /
       Dakika web app (Next.js)
               |
       Dakika API (Node, TypeScript)
       session engine, presence, bookings, receipts
               |
       Fiber gateway (only module that calls Fiber RPC, allow listed operations and guards)
               |
 student node ---> Dakika hub (fnn 0.10.1) ---> tutor node
               |
          CKB testnet
```

* Every user gets a hosted Fiber node behind email login. Users never see keys, channels or invoices.
* The hub opens a channel toward each tutor, giving inbound liquidity from the first minute. Students open a channel to the hub when they top up.
* All payments are two hops, student node to hub to tutor node.

## How Dakika uses Fiber

| Fiber capability | How we use it | Why it matters |
|---|---|---|
| Off chain payments in seconds at near zero cost | One payment per minute of a live session | 60 payments an hour is impossible on cards or any layer 1 chain |
| Settled payments are final | Each paid minute belongs to the tutor and cannot be reversed by the student | Guarantees a tutor is never owed more than one minute |
| Hold invoices (`new_invoice` with `payment_hash`, then `settle_invoice` or `cancel_invoice`) | 10 minute booking deposits, settled on a student no-show or once both have stayed 10 minutes, released on a tutor no-show or an earlier end | Fair no-show handling for both sides without trusting either |
| Multi hop routing | Student to hub to tutor, no direct channels between users | Any student can pay any tutor |
| Channel liquidity management | Hub opens channels toward tutors | Solves the inbound liquidity cold start for receivers |
| Routing fees (`tlc_fee_proportional_millionths`) | Dakika's 2.5 percent fee is the hub's routing fee on channels toward tutors | A Fiber native business model |
| Dry run payments (`send_payment` with `dry_run`) | Preflight before a session starts or resumes, showing the exact fee | Clear expectations and early failure detection |
| Invoice status (`get_invoice`) on the receiver | Every minute confirmed `Paid` on the tutor node before the counter moves | Receiver side proof for each minute |

We deliberately use one invoice per minute rather than keysend, because a receiver cannot see keysend payments over RPC and the tutor side must confirm every minute.

## The tick, step by step

1. The session engine fires at the end of each billed minute while the session is running and both people are present (every 15 seconds in labelled demo mode, still billing one minute's price).
2. The tutor node creates an invoice for one minute at the frozen rate, described `dakika:{session}:{minute}`.
3. The gateway checks the invoice payee is the session's tutor, the amount is the frozen tick amount, and the cap allows it.
4. The student node pays it with a fee limit that covers the hub's 2.5 percent.
5. The gateway confirms `Success` on the student node and `Paid` on the tutor node, then the receipt line and counters update.
6. Failures retry after 2, 5 and 10 seconds, then pause the session with a plain reason. A minute that is not confirmed is never counted or charged.

## Safety model

* Our gateway only lets a session pay the agreed tutor, at the agreed rate, up to the student's cap, and rate and payee are frozen at session start. On testnet these are software checks on nodes we host.
* Fiber RPC ports are never exposed to the internet. Only the gateway calls them, with an allow list of operations.
* A minute can never be paid twice (unique constraint and idempotent retries).
* Deposit preimages are generated server side, encrypted, never sent to browsers or logged.
* Money truth lives in the Fiber nodes. A reconciliation job checks every receipt line against node records.
* Custody, stated honestly. In this testnet build we host users' node keys. The production design moves keys to the user's device using the official Fiber hosted LSP.

## Stack and tooling

| Layer | Technology |
|---|---|
| Fiber | fnn 0.10.1 Docker images (`nervos/fiber:v0.10.1`), JSON-RPC |
| CKB | Testnet via public RPC, CCC for treasury transfers |
| Local development | fiber-forge (one command local CKB plus Fiber network), Fiber Test Lab scenarios for failures |
| Web | Next.js, TypeScript |
| API | Node, TypeScript, WebSocket for presence and live updates |
| Data | Postgres |
| Hosting | Vercel Pro for the web app at dakika.codewitheugene.top, a VPS with Docker Compose for API and nodes behind a Cloudflare Tunnel at api.dakika.codewitheugene.top |
| Onboarding library | {TO FILL after spike D1. CKB KeyWay hosted nodes, or our own hosted fnn nodes} |

## Setup environment

Run locally with Node 26.14.0, pnpm 12, Docker and fiber-forge. Full steps are in the README and `docs/7. build-steps/01-environment-setup.md`.

## Testing

Unit tests for the session state machine, guards, cap and deposit rules, and money conversions. Integration tests on a local fiber-forge network for real invoices, payments and hold invoice settle and cancel. Failure scenarios (tutor node offline, student disconnect, balance exhausted, cap reached) recorded on video. {TO FILL test counts.}
