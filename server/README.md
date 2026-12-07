# Dakika server

Everything server side lives here. The App API, the public API v1, WebSockets, the session engine that pays the tutor every minute, the Fiber gateway, bookings and deposits, receipts and reconciliation, notifications, the developer platform, the operator console API, demo maintenance, the database and job runner, and the infrastructure that runs Dakika's Fiber hub, users' Fiber nodes and self hosted analytics.

It runs on one VPS with Docker Compose and is published only through a Cloudflare Tunnel at **https://api.dakika.codewitheugene.top**. The VPS accepts no inbound traffic except SSH.

> **Status.** Specified end to end, being built during the hackathon (4 to 18 December 2026). The specs in [`specs/`](../docs/specs/README.md) are the contract. This README is the map of the server.

## What the server is responsible for

| Area | Owns | Spec |
|---|---|---|
| Foundations | Config, errors, ids, logging, events (transactional outbox), jobs, migrations, health | [001](../docs/specs/001-platform-foundations/spec.md) |
| Identity | Email codes, sessions and cookies, roles, settings, export and deletion | [004](../docs/specs/004-identity-and-accounts/spec.md) |
| Tutor workspace | Profiles, slugs, public tutor card | [005](../docs/specs/005-tutor-workspace/spec.md) |
| Money | Payment accounts (node pool), hub and liquidity, treasury, top up and withdrawal (mocked on testnet), the Fiber gateway | [006](../docs/specs/006-money-layer/spec.md) |
| Live sessions | State machine, one payment per billed minute, presence, cap, WebSocket | [007](../docs/specs/007-live-sessions/spec.md) |
| Bookings | Hold invoice deposits, attach to sessions, resolution sweep | [008](../docs/specs/008-bookings-and-deposits/spec.md) |
| Receipts | Receipts, history, statements, reconciliation | [009](../docs/specs/009-receipts-and-statements/spec.md) |
| Notifications | Email (Resend, React Email), in app notifications, unsubscribe | [010](../docs/specs/010-notifications/spec.md) |
| Developer platform | API keys, `/v1`, session links, webhooks, embed allow lists, OpenAPI | [011](../docs/specs/011-developer-platform/spec.md) |
| Operator console | `/health`, `/livez`, `/ops/*`, audit log, alerts, metrics | [012](../docs/specs/012-operator-console/spec.md) |
| Demo mode | Demo accounts, demo speed, nightly reset and liquidity refill | [013](../docs/specs/013-demo-mode-and-judge-experience/spec.md) |
| Trust and legal | Policies, acceptance, consent, abuse reports, security headers | [014](../docs/specs/014-trust-safety-and-legal/spec.md) |
| Analytics and research | Product metrics, waitlist, research registry | [015](../docs/specs/015-analytics-research-and-growth/spec.md) |

Money truth lives in the Fiber nodes. The database mirrors them for speed and history and is reconciled against them.

## How a minute gets paid

```
student node ---> Dakika hub (fnn 0.10.1) ---> tutor node
```

1. At the end of each billed minute, while the session is running and both people are present, the engine claims the minute and asks the tutor node for an invoice for one minute at the frozen rate.
2. The gateway checks payee, amount, currency, the student's cap (deposit, minutes and fees together) and session state.
3. The student node pays it through the hub, with a fee limit that covers the hub's 2.5 percent routing fee.
4. The gateway confirms `Success` on the student node and `Paid` on the tutor node, then the receipt line is written and both browsers are updated.
5. A failed payment retries on `TICK_RETRY_DELAYS_SECONDS`, then pauses the session with a plain reason. A minute is never paid twice.

Booked sessions hold a 10 minute deposit in a hold invoice. It settles at minute 10 if both are present, is released if the session ends sooner (the completed minutes are then paid as one invoice), settles to the tutor on a student no-show, and is released on a tutor no-show. Details are in [`docs/specs/007-live-sessions`](../docs/specs/007-live-sessions/spec.md) and [`docs/specs/008-bookings-and-deposits`](../docs/specs/008-bookings-and-deposits/spec.md).

## Tech stack (pinned, see `docs/specs/README.md`)

| Area | Choice | Version |
|---|---|---|
| Runtime and package manager | Node.js Active LTS, pnpm installed directly | 26.14.0, 12.26.0 |
| Language | TypeScript strict | 6.0.3 |
| HTTP and WebSocket | Fastify with @fastify/websocket and @fastify/cookie | 5.12.8, 11.3.8 |
| Validation and typed routes | zod with fastify-type-provider-zod | 4.6.7, 7.0.0 |
| OpenAPI | @fastify/swagger with the zod transform | 9.9.5 |
| Database | PostgreSQL (volume at `/var/lib/postgresql`) | 18.7 |
| ORM and migrations | Drizzle ORM and drizzle-kit on `pg` | 0.45.4, 0.31.11 |
| Jobs | pg-boss under one leader lock | 12.41.0 |
| Email | Resend with React Email | 6.41.0, 6.11.18 |
| Logging and errors | pino, Sentry for Node | 10.4.0, 11.23.0 |
| Rate limiting | @fastify/rate-limit | 11.3.0 |
| Webhook signing | Standard Webhooks (`standardwebhooks`) | 1.4.1 |
| CKB transfers | @ckb-ccc/core | 1.24.0 |
| Fiber | Our own typed JSON-RPC client in `src/fiber`, against fnn | 0.10.1 |
| Ingress | Cloudflare Tunnel (`cloudflared`), no reverse proxy | |
| Containers | Docker Compose plugin | v5.8.1 |
| Tests | Vitest, plus integration tests on a fiber-forge network | 5.1.2 |

## Planned structure

```
server/
├── src/
│   ├── shared/          error envelope, ids, money and time utilities, zod shapes shared with the client
│   ├── config.ts        every constant and env var from docs/specs/constants.md, validated at startup
│   ├── events/          domain event bus and transactional outbox
│   ├── auth/            email codes, sessions, cookies (004)
│   ├── tutors/          profiles, slugs, public card (005)
│   ├── money/           payment accounts, node pool, liquidity, treasury, wallet events (006)
│   ├── fiber/           the gateway, the only Fiber RPC caller, guards, hex conversion (006)
│   ├── sessions/        state machine, tick engine, presence hub (007)
│   ├── bookings/        bookings, deposits, resolution sweep (008)
│   ├── receipts/        receipts, statements, reconciliation (009)
│   ├── notifications/   email templates, in app notifications, unsubscribe (010)
│   ├── developers/      API keys, /v1 routes, session links, webhooks, OpenAPI (011)
│   ├── ops/             health, ops API, audit, alerts, metrics (012)
│   ├── demo/            demo accounts, demo policy, reset and refill jobs (013)
│   ├── legal/           policies, acceptance, consent, reports, security headers (014)
│   ├── growth/          product metrics, waitlist, research registry (015)
│   └── db/              Drizzle schema and migrations
├── test/                unit and integration tests
├── infra/
│   ├── docker-compose.yml   api, postgres, hub node, umami, cloudflared
│   └── fiber/               hub config notes and templates
├── scripts/                 node pool, demo provisioning, smoke test, submission check, pilot report
├── .env.example
└── package.json
```

The exact file list for each feature is in that feature's `plan.md` and `tasks.md`.

## Non negotiable rules

1. **One gateway.** Only `src/fiber` calls Fiber RPC, through an allow list per node role.
2. **Nothing exposed.** Node RPC (8227) is bound to localhost or the private Docker network. The API, WebSockets and analytics are reached only through the Cloudflare Tunnel. The hub dials out to public nodes, so its peer port 8228 stays closed unless we later want other nodes to dial in.
3. **Pin the version.** Every node must report fnn 0.10.1 at startup or the server refuses to use it. No 0.11 release candidates.
4. **Money is integers.** `bigint` shannons everywhere. Hex conversion only in `src/fiber`. Display formatting only through 006's shared formatter.
5. **Guards before every payment.** Payee, amount, currency, cap and session state.
6. **Never pay a minute twice.** The minute is claimed before any payment call, and retries reuse the open request.
7. **Secrets stay secret.** Node keys, the treasury key, deposit preimages, API keys and webhook secrets are encrypted or hashed, never logged, never sent to a browser, never committed. The API never holds the Docker socket.
8. **Invoices per minute, not keysend.** Receivers cannot see keysend payments over RPC.
9. **Deposits are special.** Hold invoice payments use no short timeout and an explicit `tlc_expiry_limit`, and their `Inflight` state is not a failure.
10. **Events, not calls.** Notifications, webhooks, analytics and audit react to domain events. Webhooks deliver only public events.

## API surface

| Surface | Base | Auth |
|---|---|---|
| App API | `https://api.dakika.codewitheugene.top/app/*` | Session cookie `__Secure-dakika_session` |
| Public API v1 | `https://api.dakika.codewitheugene.top/v1/*` | `Authorization: Bearer dk_test_...` |
| Live session channel | `wss://api.dakika.codewitheugene.top/ws/sessions/{ses_id}` | Session cookie or the embed's partitioned cookie |
| Health | `/health`, `/livez` | Public |
| Ops | `/ops/*` | Operator session |
| Provider callbacks | `/hooks/*` | Provider signature |

Every response carries `X-Request-Id`. Errors use the shared envelope. Contracts are in each feature's `contracts/` folder, and the public OpenAPI outline is [`docs/specs/011-developer-platform/contracts/openapi-v1.yaml`](../docs/specs/011-developer-platform/contracts/openapi-v1.yaml).

## Environment variables and constants

Every constant, environment variable and secret is listed once in [`docs/specs/constants.md`](../docs/specs/constants.md). `.env.example` and `src/config.ts` mirror it. Copy `.env.example` to `.env` locally. On the VPS, secrets live in a root only env file filled from the team vault.

## Getting started

Local development runs real fnn 0.10.1 nodes on the public Fiber testnet. The step by step guide is in the root [README](../README.md#run-it-yourself). In short, `infra/fiber/nodes.sh up 4` starts a hub and four pool nodes, you fund them from the faucet, then `db:up`, `db:migrate`, `dev`, `pool:register` and `demo:provision`.

| File | Does |
|---|---|
| `infra/fiber/nodes.sh` | Start, stop and check the local nodes (`up N`, `down`, `status`) |
| `infra/fiber/wallets.mjs` | Print each node's testnet funding address and balance |
| `infra/fiber/pay.mjs` | One raw payment student to hub to tutor, with latency and fee |
| `infra/fiber/hold.mjs` | A hold invoice deposit cancelled, then one settled |
| `infra/cloudflared/config.yml` | Publishes only the API through the `dakika` tunnel |

| Script | Does |
|---|---|
| `pnpm dev` | Run the API with reload |
| `pnpm test` | Unit tests |
| `pnpm test:db` | Money path tests against a real Postgres and a fake Fiber gateway |
| `pnpm db:migrate` | Apply migrations |
| `pnpm demo:provision` | Create or repair the demo accounts (safe to rerun) |
| `pnpm pool:register` | Register the hub and pool nodes with the API |
| `pnpm smoke [walkin\|booked\|tutor-no-show\|all] [pair]` | Run whole lessons end to end as both people |

## Running on the VPS (planned)

Today the API runs on the founder's Mac behind the tunnel, see `docs/7. build-steps/09-deploy-and-operations-runbook.md`.


Step by step instructions (firewall, Cloudflare Tunnel, hub node, public node channels, node pool, treasury) are in [`docs/7. build-steps/01-environment-setup.md`](../docs/7.%20build-steps/01-environment-setup.md). The hub, in short.

```bash
docker run -d --restart unless-stopped \
  --name dakika-hub \
  -e FIBER_SECRET_KEY_PASSWORD='<from the team vault>' \
  -e RUST_LOG='info' \
  -v /srv/dakika/fiber/hub:/fiber \
  nervos/fiber:v0.10.1
```

## Deploy and operate

```bash
cd /srv/dakika && git pull && docker compose -f server/infra/docker-compose.yml up -d --build api
```

Then run the smoke test. Monitoring, incidents, backups and the submission freeze are in [`docs/7. build-steps/09-deploy-and-operations-runbook.md`](../docs/7.%20build-steps/09-deploy-and-operations-runbook.md). Never restart or reconfigure Fiber containers casually. Stop, back up the data directory, change, start, verify.
