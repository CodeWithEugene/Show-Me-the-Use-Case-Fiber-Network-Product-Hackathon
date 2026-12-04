# Dakika server

Everything server side lives here. The API, the session engine that pays the tutor every minute, the Fiber gateway, bookings and deposits, receipts, the mock money flows, the database, and the infrastructure that runs Dakika's Fiber hub and users' Fiber nodes.

> **Status.** Being built during the hackathon (4 to 18 December 2026). This README describes the planned server so the build matches the docs.

## What the server is responsible for

| Area | Owns |
|---|---|
| Auth | Email codes, sessions, rate limits |
| Profiles | Tutors, rates, slugs, display currency |
| Node provider | Creating and running a Fiber node for every tutor and student, keys encrypted at rest |
| Fiber gateway | The **only** code that calls Fiber RPC. Allow listed operations, guards, retries, idempotency |
| Session engine | Session state machine, one payment per billed minute, presence, pause and resume, cap |
| Bookings and deposits | Hold invoice deposits, settlement at minute 10, no-show resolution job |
| Receipts | One line per paid minute, reconciliation against node records |
| Wallet mocks | Testnet top ups from the treasury, mock M-Pesa withdrawals that refill hub liquidity |
| Ops | Public health endpoint, protected operator page, metrics |
| Infrastructure | Hub node, user nodes, database, reverse proxy, backups |

Money truth lives in the Fiber nodes. The database mirrors them for speed and history.

## How a minute gets paid

```
student node ---> Dakika hub (fnn 0.10.1) ---> tutor node
```

1. At the end of each billed minute, while the session is running and both people are present, the engine asks the tutor node for an invoice for one minute.
2. The gateway checks the payee is the session's tutor, the amount is the frozen rate, the currency is `Fibt`, and total spend stays within the student's cap.
3. The student node pays it through the hub, with a fee limit that covers the hub's 2.5 percent routing fee.
4. The gateway confirms `Success` on the student node and `Paid` on the tutor node, then writes the receipt line and pushes the update to both browsers.
5. A failed payment retries after 2, 5 and 10 seconds, then pauses the session with a plain reason.

Booked sessions hold a 10 minute deposit in a hold invoice. It is settled at minute 10 if both are present, released if the session ends sooner (completed minutes are then billed normally), settled to the tutor on a student no-show, and released on a tutor no-show. Full detail is in [docs/5. solution/04-fiber-integration-design.md](../docs/5.%20solution/04-fiber-integration-design.md).

## Tech stack

| Layer | Choice |
|---|---|
| Runtime | Node 20 or later, TypeScript strict mode |
| HTTP and WebSocket | Fastify (or Express) with a WebSocket plugin |
| Database | Postgres with migrations |
| Fiber | fnn **0.10.1** Docker images (`nervos/fiber:v0.10.1`), JSON-RPC from the gateway only |
| CKB | Testnet public RPC, CCC for treasury transfers |
| Local network | [fiber-forge](https://github.com/truthixify/fiber-forge) for a local CKB plus Fiber network |
| Failure testing | [Fiber Test Lab](https://github.com/nhkhanq/fiber-test-lab) scenarios |
| Tests | Vitest |
| Deployment | One VPS with Docker Compose, Caddy for HTTPS |

## Planned structure

```
server/
├── src/
│   ├── auth/            email codes, sessions
│   ├── tutors/          profiles, slugs
│   ├── bookings/        bookings, deposits, no-show resolution job
│   ├── sessions/        state machine, tick scheduler, presence hub (WebSocket)
│   ├── receipts/        receipts, reconciliation job
│   ├── wallet/          mock top up, mock withdrawal, treasury transfers
│   ├── fiber/           gateway (only Fiber RPC caller), guards, node provider, hex conversion
│   ├── ops/             health and operator endpoints, metrics
│   ├── db/              schema and migrations
│   └── config.ts        every constant, read from the environment
├── test/                unit and integration tests
├── infra/
│   ├── docker-compose.yml   api, postgres, hub node, caddy
│   ├── Caddyfile
│   └── fiber/               hub config notes and templates
├── scripts/
│   ├── hub-connect-public.sh   connect the hub to bottle and bracer and open channels
│   ├── provision-demo.sh       create demo tutors and students with funded channels
│   ├── refill-demo-tutors.sh   move demo tutor balances back to the hub nightly
│   └── smoke.sh                end to end smoke test against the hosted stack
├── .env.example
└── package.json
```

## Non negotiable rules

1. **One gateway.** Only `src/fiber` calls Fiber RPC. Its interface is defined in [docs/5. solution/05-data-model-and-api.md](../docs/5.%20solution/05-data-model-and-api.md).
2. **Never expose RPC.** Node RPC (port 8227) is bound to localhost or the private Docker network. Only the hub's peer port 8228 is public.
3. **Pin the version.** Every node must report fnn 0.10.1 at startup or the server refuses to use it. No 0.11 release candidates.
4. **Money is integers.** `bigint` shannons everywhere. Hex conversion for Fiber happens only in `src/fiber`.
5. **Guards before every payment.** Payee, amount, currency, cap and session state.
6. **Never pay a minute twice.** Unique `(session_id, seq)` and idempotent retries.
7. **Secrets stay secret.** Node keys, the treasury key and deposit preimages are encrypted, never logged, never sent to a browser, never committed.
8. **Invoices per minute, not keysend.** Receivers cannot see keysend payments over RPC.
9. **Deposits are special.** Send hold invoice payments without the short tick timeout and with an explicit `tlc_expiry_limit`. Do not treat their `Inflight` state as a failure.

## API surface

REST, WebSocket and gateway interfaces are specified in [docs/5. solution/05-data-model-and-api.md](../docs/5.%20solution/05-data-model-and-api.md). Highlights.

| Endpoint | Purpose |
|---|---|
| `POST /auth/start`, `POST /auth/verify` | Email code sign in |
| `PUT /tutor/profile`, `GET /t/{slug}` | Tutor profile and public card |
| `POST /bookings`, `POST /bookings/{id}/cancel` | Booking with deposit |
| `POST /sessions`, `POST /sessions/{id}/start`, `POST /sessions/{id}/cap`, `POST /sessions/{id}/end` | Session lifecycle |
| `GET /sessions/{id}/receipt` | Receipt with every paid minute |
| `POST /wallet/topup`, `POST /wallet/withdraw` | Testnet mocks, labelled |
| `GET /health` | Public. Node versions, ready channels, last payment time |
| `GET /ops` | Protected operator view |
| `WS /ws/sessions/{id}` | Presence heartbeats in, state and tick updates out |

## Environment variables

Copy `.env.example` to `.env` and fill from the team vault. Never commit `.env`.

```bash
DATABASE_URL=postgres://dakika:change-me@db:5432/dakika
APP_URL=https://dakika.example
API_URL=https://api.dakika.example
SESSION_SECRET=change-me
APP_ENCRYPTION_KEY=change-me-32-bytes-hex
EMAIL_PROVIDER_API_KEY=change-me
FIBER_HUB_RPC_URL=http://dakika-hub:8227
FIBER_VERSION=0.10.1
FIBER_CURRENCY=Fibt
NODE_PROVIDER=docker            # or keyway, decided by spike D1
KEYWAY_API_KEY=
TREASURY_PRIVATE_KEY=change-me  # testnet only
CKB_RPC_URL=https://testnet.ckbapp.dev/
TICK_SECONDS=60
DEMO_TICK_SECONDS=15
DEPOSIT_MINUTES=10
NO_SHOW_GRACE_MINUTES=10
DEMO_NO_SHOW_GRACE_MINUTES=2
BOOKING_MAX_LEAD_HOURS=12
HUB_FEE_PPM=25000
STUDENT_MAX_FEE_RATE=30
TLC_EXPIRY_LIMIT_MS=172800000
TUTOR_INBOUND_CKB=3000
DEMO_TUTOR_INBOUND_CKB=6000
TUTOR_ONCHAIN_RESERVE_CKB=200
TESTNET_RATE_MAX_USD_PER_MINUTE=0.50
DEMO_USD_PER_CKB=0.01
DEMO_KES_PER_USD=129            # placeholder, set from a current published rate and label it
```

What each constant means is in [docs/5. solution/04-fiber-integration-design.md](../docs/5.%20solution/04-fiber-integration-design.md).

## Getting started (once the code lands)

Local development against a local Fiber network.

```bash
npx @truthixify/fiber-forge up trio
```

```bash
cd server
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm dev
```

Use the three fiber-forge nodes as student, hub and tutor, and point the server at them in `.env`.

| Script | Does |
|---|---|
| `pnpm dev` | Run the API with reload |
| `pnpm test` | Unit tests |
| `pnpm test:fiber` | Integration tests against the local fiber-forge network |
| `pnpm db:migrate` | Apply migrations |
| `pnpm smoke` | Smoke test against the hosted stack |

## Running the hub and nodes on the VPS

Step by step instructions (firewall, hub node, connecting to the public testnet nodes, user nodes on a private Docker network, treasury) are in [docs/7. build-steps/01-environment-setup.md](../docs/7.%20build-steps/01-environment-setup.md). Short version.

```bash
docker run -d --restart unless-stopped \
  --name dakika-hub \
  -e FIBER_SECRET_KEY_PASSWORD='<from the team vault>' \
  -e RUST_LOG='info' \
  -v /srv/dakika/fiber/hub:/fiber \
  -p 8228:8228 \
  nervos/fiber:v0.10.1
```

## Deploy and operate

```bash
cd /srv/dakika/server/infra && git pull && docker compose up -d --build api
```

Then run `scripts/smoke.sh`. Monitoring, incidents, backups and the submission freeze are in [docs/7. build-steps/09-deploy-and-operations-runbook.md](../docs/7.%20build-steps/09-deploy-and-operations-runbook.md). Never restart or reconfigure Fiber containers casually. Stop, back up the data directory, change, start, verify.

## Features owned by the server

Feature ids from [docs/6. features/01-feature-list-and-priorities.md](../docs/6.%20features/01-feature-list-and-priorities.md).

F01 auth, F03 tutor nodes and inbound channels, F05 student nodes, F06 mock top up, F08 preflight, F09 per minute payments, F10 presence and pause, F11 cap enforcement, F12 end session, F13 receipts and reconciliation, F14 hold invoice deposits, F15 no-show resolution, F16 failure handling, F17 mock withdrawal and liquidity refill, F18 health and operator data, F19 demo mode, F28 RUSD (if obtained).

## Related docs

* Architecture, [docs/5. solution/03-system-architecture.md](../docs/5.%20solution/03-system-architecture.md)
* Fiber integration, [docs/5. solution/04-fiber-integration-design.md](../docs/5.%20solution/04-fiber-integration-design.md)
* Data model and API, [docs/5. solution/05-data-model-and-api.md](../docs/5.%20solution/05-data-model-and-api.md)
* Security and trust, [docs/5. solution/06-security-trust-and-compliance.md](../docs/5.%20solution/06-security-trust-and-compliance.md)
* Testing plan, [docs/7. build-steps/05-testing-plan.md](../docs/7.%20build-steps/05-testing-plan.md)
* Spikes and decisions, [docs/7. build-steps/04-spikes-and-decisions.md](../docs/7.%20build-steps/04-spikes-and-decisions.md)
