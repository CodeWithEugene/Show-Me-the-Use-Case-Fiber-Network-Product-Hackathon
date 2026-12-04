# Technical architecture and 14 day plan

How Dakika would be built on Fiber v0.10.1 in two weeks, the design decisions that matter, and a day by day plan. Fiber facts come from `docs/1. all-hackathon-info/04-fiber-network-technical-brief.md`.

> This was the first sketch used to choose the product. The authoritative design is now in `docs/5. solution` and the authoritative plan in `docs/7. build-steps/03-day-by-day-plan.md`. Where they differ, those win.

## Architecture

```
 Student (web app)                                   Tutor (web app)
   email login                                         email login
       |                                                   |
       v                                                   v
 Dakika backend API (Node or Rust)  <--- WebSocket presence and meter --->
   - session engine (start, tick, pause, end)
   - payment gateway: only create invoice, pay invoice, get status
   - receipts and ledger mirror (for display, never the source of truth)
       |                     |                          |
       v                     v                          v
 Student Fiber node     Dakika hub node            Tutor Fiber node
 (hosted, fnn 0.10.1)   (fnn 0.10.1, public,       (hosted, fnn 0.10.1)
       \                 TCP 8228, funded)              /
        \___ channel ___/            \___ channel _____/
              student -> hub                hub -> tutor (gives the tutor inbound)
```

Payments route student node to hub to tutor node. Neither side ever needs a channel with the other.

## Key design decisions

### 1. Hosted nodes first, browser node as a stretch

The Fiber browser node needs cross origin isolation headers (COOP and COEP). Those headers break most embedded video call iframes and third party scripts. A live session product needs a call, so hosting the nodes server side avoids that conflict, keeps payments running if a tab sleeps, and avoids losing browser keys.

Option 1, preferred if it holds up on day 1. CKB KeyWay's hosted native node per user (`@ckb-keyway/react` 0.2.16, MIT, actively maintained). It gives email login and a hosted node in one SDK.

Option 2, fallback we control. Our backend runs one fnn 0.10.1 node per demo user on the VPS (Docker), with keys encrypted at rest. This is custodial for the testnet demo and must be labelled as such, with the non custodial path (KeyWay, browser node or the official hosted LSP in fnn 0.11) in the roadmap.

Decide by the end of day 2 with a spike that pays one invoice end to end through each option.

### 2. Invoices per minute, not keysend

Keysend is simpler but a receiver cannot see incoming keysend payments over RPC. The tutor side must confirm every minute. So the tutor's node issues one invoice per tick (`new_invoice` with the session id and minute index in the description), the student's node pays it (`send_payment`), and the backend polls `get_invoice` on the tutor node until it shows `Paid`. Each receipt line is a real payment hash the tutor's node confirms.

### 3. Tick size of 60 seconds

Fiber payments take about 0.5 to 5 seconds and the node can rate limit under load. One payment a minute is well inside safe limits, matches the unit people think in, and keeps the "worst case one minute" promise. The tick length is a config value, so the demo can use 15 or 30 seconds to make the video lively.

### 4. Hold invoice deposits

At booking the tutor's node creates a hold invoice for 10 minutes of the rate using only a payment hash (`new_invoice` with `payment_hash`, no preimage). The student pays it and the funds sit in `Received` state. Outcomes.

* Student attends. The deposit covers the first 10 minutes and the backend calls `settle_invoice` at minute 10. If the session ends sooner, it calls `cancel_invoice` and bills the completed minutes normally.
* Student no-show after a grace period. The tutor settles and keeps the deposit.
* Tutor no-show or cancels. The backend calls `cancel_invoice`, the money never moves.

Hold invoices have a minimum final expiry of 16 hours, so bookings must be within that window for the demo, or cancel explicitly. Never rely on short expiries.

### 5. Presence controls the meter

Both browsers keep a WebSocket heartbeat to the backend. The session engine only issues the next tick when both are present. A missed heartbeat pauses the meter within one tick and the UI shows "Paused, waiting for Amina to reconnect".

### 6. Safety and bounded authority

* Node RPC ports (8227) are never public. The backend gateway allow lists three operations.
* The student's cap, the rate and the payee are fixed at session start. The payment client rejects any invoice whose amount or payee differs.
* Every tick runs a dry run first on the first payment of a session and after any failure, to show the fee and catch route problems early.

### 7. Failure handling (judges mark this explicitly)

| Failure | Behaviour |
|---|---|
| `Failed to build route` right after channel ready | Retry with backoff up to 3 times, then pause with a clear message |
| Tick payment fails twice | Pause session, show reason, offer resume |
| Student balance below one minute | Pause and offer top up |
| Cap reached | Pause and ask to extend |
| Node offline | Session cannot start, preflight shows which side is not ready |
| Invoice stuck `Received` (hold) past expected time | Admin view and automatic cancel at booking end |

### 8. Liquidity plan on testnet

| Node | Funding |
|---|---|
| Hub | Several thousand testnet CKB from the faucet, channels to bottle and bracer public nodes, channels toward each tutor |
| Each tutor | Hub opens a channel toward the tutor (about 500 CKB) so the tutor has inbound from the first minute |
| Each student | Opens a 500 CKB channel to the hub, funded by the "testnet top up" from our treasury |

Pre open all demo channels before recording. Keep about 62 CKB spare per node for fees and change.

## Suggested stack

| Layer | Choice | Why |
|---|---|---|
| Web app | Next.js with TypeScript, Tailwind | Fast to build, easy hosting |
| Backend | Node with TypeScript (Fastify or Express) | Shares types with the front end, the Fiber JS ecosystem is TypeScript |
| Fiber client | `@ckb-ccc/fiber` or plain JSON-RPC fetch, `fiber-pay` SDK where useful | Thin, typed |
| Nodes | fnn 0.10.1 Docker images on one VPS | Pinned version |
| Video | Jitsi or Daily embed in its own page, or "bring your own call" with presence only | Avoids cross origin isolation conflicts |
| Database | SQLite or Postgres | Sessions, receipts mirror, bookings |
| Local dev and tests | fiber-forge for a local network, Fiber Test Lab scenarios for failure tests | Matches what judges know |
| Hosting | Vercel or Fly for the web app, a VPS (Hetzner, DigitalOcean) for nodes and backend | Public URL that stays live through January |

## Day by day plan (4 to 18 December)

| Day | Date | Work |
|---|---|---|
| 1 | Fri 4 Dec | Register the team on CKBoost, join Build on CKB, ask for RUSD. Decide name and roles. Stand up VPS with hub fnn 0.10.1, fund it, connect to bottle and bracer. Start tutor interviews |
| 2 | Sat 5 Dec | Spike both node options (KeyWay hosted node and our own hosted node). Pay one invoice end to end through the hub. Decide |
| 3 | Sun 6 Dec | Backend gateway (create invoice, pay, status). Tutor node provisioning and hub channel toward tutor |
| 4 | Mon 7 Dec | Session engine with ticks, presence heartbeat, pause and resume. First real 10 minute session on testnet |
| 5 | Tue 8 Dec | Tutor and student UIs (room, live earnings counter, minutes used, cap). Email login |
| 6 | Wed 9 Dec | Hold invoice deposits and booking page. No-show and tutor cancel paths |
| 7 | Thu 10 Dec | Receipts with payment hashes, session history, mocked M-Pesa withdrawal and testnet top up, clearly labelled |
| 8 | Fri 11 Dec | Failure handling and retries, preflight dry run, error states. Re-scan competitors. Check the submission quest fields |
| 9 | Sat 12 Dec | Video call integration or presence only. Design polish, mobile layout, KES and USD display |
| 10 | Sun 13 Dec | Run real sessions with 3 to 5 real tutors and their students. Collect quotes and numbers. Record a fallback demo video |
| 11 | Mon 14 Dec | Fix what the pilot found. Tests for the session engine and payment client. Fiber Test Lab failure scenarios |
| 12 | Tue 15 Dec | README with evidence block, architecture diagram, what is mocked, runbook. Market and go to market write up |
| 13 | Wed 16 Dec | Final video (under 5 minutes), screenshots under 80 KB, CKBoost answers drafted offline |
| 14 | Thu 17 Dec | Freeze features. Full end to end rehearsal on the hosted site. Give judges repo access |
| 15 | Fri 18 Dec | Submit on CKBoost well before 23:59 UTC (02:59 on Saturday morning in Nairobi). Fork the repo to keep building |

Buffer is built into days 14 and 15. If anything slips, cut the video call integration first (presence only), then the booking page (keep the deposit as an in room "start with a deposit" step). Never cut real Fiber payments, receipts or failure handling.

## Team roles (Best Team prize needs a real team)

| Role | Owns |
|---|---|
| Product and market lead | Tutor interviews and pilot, market sizing, go to market, CKBoost answers, pitch |
| Fiber and backend engineer | Nodes, hub, liquidity, payment gateway, session engine, hold invoices, tests |
| Front end engineer | Tutor and student apps, live meter, receipts, mobile layout |
| Design and video | UI polish, demo script, video, screenshots, diagrams |

With fewer people, one person covers product and video, and one covers back end and Fiber. The product lead role should not be dropped, because half the score is market and user experience.

## Tests worth having

1. Session engine unit tests (tick scheduling, pause on presence loss, cap, resume).
2. Payment client guard tests (rejects wrong payee, wrong amount, over cap).
3. An integration test on a fiber-forge local network that runs a 5 tick session and a hold invoice settle and cancel.
4. A failure test using a Fiber Test Lab scenario (route failure mid session) to prove pause and retry.
