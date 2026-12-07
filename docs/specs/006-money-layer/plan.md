# Implementation Plan: Money layer

**Branch**: `006-money-layer` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-money-layer/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Build the Fiber boundary and everything money that sits on it. The `FiberGateway` in `server/src/fiber`, on top of 001's transport, global allow list, hex conversion and version check, adds the per role allow list, guards, per account send queue and per node serialisation, error mapping and audit. A node provider with a Dakika hosted fnn adapter (default) and a KeyWay adapter only if spike D1 picks it, where Dakika hosted nodes are pre created by an operator script into a pool and claimed by the API, so the API never needs the Docker socket or plain keys. Money services in `server/src/wallet` for tutor activation and readiness, liquidity monitoring and refills, the testnet treasury (CCC), mock top ups and withdrawals, balances, money history and channel mirroring, run as pg-boss jobs. App API routes for `/app/wallet/*`, `/app/money/rates` and payment account readiness, and client screens `/wallet`, `/wallet/add`, `/wallet/withdraw`. The single display formatter lives in `server/src/shared/money-display.ts` (the slot 001 exports, DR-010) and `client/lib/money.ts` wraps it. Internal services for 004, 005, 007, 008, 009, 012 and 013, including the `money.readiness_changed` signal and the demo only hub refill (DR-046).

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node.js 26.14.0 (server), browser TypeScript (client)

**Primary Dependencies**: Fastify 5.12.8 with fastify-type-provider-zod 7.0.0, zod 4.6.7, Drizzle ORM 0.45.4 and pg 8.23.1, pg-boss 12.41.0 for jobs, `@ckb-ccc/core` 1.24.0 for treasury transfers and address encoding, `node:crypto` for preimages, hashing and AES-256-GCM, pino 10.4.0 with redaction. Fiber client is our own JSON-RPC client over `fetch` (fnn 0.10.1, image `nervos/fiber:v0.10.1`). `@ckb-keyway/react` 0.2.16 only if D1 selects KeyWay. Client uses Next.js 16.5.0, React 19.3.1, TanStack Query 5.108.4, Tailwind CSS 4.3.5, lucide-react 1.87.0.

**Storage**: PostgreSQL 18.7. Tables `payment_accounts`, `channels`, `treasury_transfers`, `wallet_events`, `balance_snapshots` (see [data-model.md](data-model.md)). Node data directories on the VPS under `/srv/dakika/fiber/`.

**Testing**: Vitest 5.1.2 unit tests for hex conversion, money arithmetic, guards, readiness and liquidity rules, phone validation, state machines. Integration tests against a local fiber-forge network (`pnpm test:fiber`) for activation, top up, ticks through the hub, hold invoice settle and cancel, withdrawal. Playwright 1.65.2 for the add money and withdraw screens. A property test for shannon to hex to display round trips.

**Target Platform**: One Linux VPS with Docker Compose v5.8.1 (API, Postgres, hub, user nodes on the private `dakika-net` network, ingress through the Cloudflare Tunnel with no published ports, DR-040). CKB testnet public RPC. Browsers at 360 px and up.

**Project Type**: Web application with `client/` and `server/`.

**Performance Goals**: Gateway overhead under 50 ms per call excluding node time. Tick payment median under 5 seconds end to end (owned by 007, enabled here). Balance read under 300 ms with a 5 second freshness bound. Activation under 5 minutes for 95 percent (SC-001). Top up under 3 minutes for 95 percent (SC-002).

**Constraints**: fnn 0.10.1 only. RPC port 8227 never published. Only `server/src/fiber` calls Fiber RPC. Integer shannons everywhere, hex only in 001's `server/src/fiber/hex.ts`, display only in the shared formatter `server/src/shared/money-display.ts`. One payment at a time per payer account and state changing calls serialised per node (issue 1742). Hold invoice payments without a short timeout. No crypto words in copy. Treasury exists only when `DAKIKA_ENV` is `local`, `test` or `testnet`.

**Scale/Scope**: Hackathon scale is about 15 user nodes (3 pilot tutors, 6 students, 3 demo tutors, judges' demo students) plus the hub, within the liquidity budget of about 45,000 CKB. Design ceiling for one VPS is a few dozen hosted nodes (roughly 150 to 250 MB memory each), which is why the roadmap moves to the official hosted LSP.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Evaluation | Result |
|---|---|---|
| I. Four guarantees | G1 and G2 are enforced by gateway guards (payee, amount, currency, cap, precondition at send time) and by refusing duplicate payment hashes (FR-042, FR-043). G3 is enabled by hold invoices with the caller's hash, `HOLD_FINAL_EXPIRY_MS`, no tick timeout and explicit `TLC_EXPIRY_LIMIT_MS` (FR-044, FR-045). G4 is enabled by `HUB_FEE_PPM` on tutor channels so tutors receive the full rate (FR-009). Money truth stays in nodes, the database mirrors and reconciles (FR-049 to FR-051). | Pass |
| II. Fiber correctness | Version check at assignment and startup through 001's `checkNode` (FR-003). Single gateway with an allow list per node role on top of 001's global list (FR-040). RPC never public (FR-005). Guards for payee, amount, currency, expiry, cap and precondition before every payment. Invoices per tick, no keysend. Deposits without short timeout and with an expiry limit. Integer shannons, hex only in `server/src/fiber/hex.ts`. Display conversion only in the formatter owned by 006 and exported through 001's shared module (DR-010). Hub payments to users only for demo accounts (DR-046). | Pass |
| III. Honest by default | Testnet banner and custody line on every wallet screen, "(simulated)" on mocked outcomes, demo rate label, entries for top up, withdrawal, demo rate and custody in the real versus mocked table (FR-056). | Pass |
| IV. Smallest complete change, tested | One adapter built (the D1 winner). Node pool claim instead of container orchestration in the API. Channel state stored as Fiber's own state string. Tests cover money arithmetic, guards, idempotency, readiness and liquidity rules, treasury idempotency and the state machines. | Pass |
| V. Accessible, mobile first, fast | Native forms and validation, native `progress` for stages, `role="status"` announcements, 360 px layouts. Modern Web Guidance consulted (research R-016). | Pass |
| VI. Secure and private | Node keys stay inside node data volumes, protected by per node passwords in a root only file, never in the API database or logs. Treasury key only in the environment from the vault. Preimages generated in the gateway, encrypted by 008, only sent to a node in `settleHold`. Phone numbers stored masked. pino redaction for keys, preimages, invoices and authorization headers. Rate limits on top up and withdrawal. | Pass |
| VII. Documentation is the contract | Contracts in `contracts/`. Requested constant additions and doc changes listed in the final report. Spike results recorded in `docs/7. build-steps/04-spikes-and-decisions.md` by the spike owner. | Pass |

Post design re-check after Phase 1. Still passing. Exceptions are justified in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
docs/specs/006-money-layer/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── gateway.md          # FiberGateway, guards, RPC mapping, allow list, errors
│   ├── money-service.md    # MoneyService used by 004, 005, 007, 008, 009, 012, 013
│   ├── rest-api.md         # /app/wallet/*, /app/money/rates, /app/payment-account
│   ├── events.md           # tutor.ready, topup.completed, withdrawal.completed, internal signals, audit
│   └── ui-routes.md        # /wallet, /wallet/add, /wallet/withdraw screens and copy
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── fiber/                         # the only Fiber RPC caller
│   │   ├── rpc.ts, allowlist.ts, hex.ts, version.ts   # owned by 001 (transport, global allow list, hex, version check)
│   │   ├── allow-list.ts              # 006 narrower methods per node role
│   │   ├── errors.ts                  # GatewayError codes and Fiber error mapping
│   │   ├── guards.ts                  # payee, amount, currency, cap, precondition
│   │   ├── send-queue.ts              # one payment at a time per payer, state changing calls serialised per node, 429 backoff
│   │   ├── gateway.ts                 # FiberGateway implementation (contracts/gateway.md)
│   │   ├── channels.ts                # open, list, abandon, update fee (internal to 006)
│   │   ├── node-provider/
│   │   │   ├── index.ts               # NodeProvider interface and selection by NODE_PROVIDER
│   │   │   ├── hosted-pool.ts         # claim pooled Dakika hosted nodes (default)
│   │   │   └── keyway.ts              # only if spike D1 selects KeyWay
│   │   └── index.ts                   # exports gateway, provider, types only
│   ├── wallet/
│   │   ├── accounts.ts                # assign on account.created, status, version checks, close
│   │   ├── activation.ts              # activateTutor state machine, timeout and retry
│   │   ├── readiness.ts               # readiness computation from channels and rate
│   │   ├── liquidity.ts               # low capacity detection, refill channel, refillTutorLiquidity
│   │   ├── treasury.ts                # CCC transfers, serial queue, limits, low balance signal
│   │   ├── topup.ts                   # mock top up flow and stages
│   │   ├── withdraw.ts                # mock withdrawal flow, phone validation and masking
│   │   ├── balances.ts                # live balance reads with freshness bound and fallback
│   │   ├── sync.ts                    # channel mirror job, balance snapshots, mismatch signal
│   │   ├── rates.ts                   # demo rates from config
│   │   ├── demo.ts                    # 013 demo services, hub_refill (DR-046)
│   │   ├── events.ts                  # domain event emission (tutor.ready, topup.completed, withdrawal.completed)
│   │   ├── service.ts                 # MoneyService (contracts/money-service.md)
│   │   ├── jobs.ts                    # pg-boss queues and schedules
│   │   └── routes.ts                  # /app/wallet/*, /app/money/rates, /app/payment-account
│   ├── shared/money-display.ts        # display formatter written by 006 in 001's shared slot (DR-010)
│   ├── db/schema/money.ts             # five tables
│   └── config.ts                      # constants (owned by 001, this feature adds its names)
├── scripts/
│   ├── hub-connect-public.sh          # hub peers and public channels (exists in plan of server/README.md)
│   ├── node-pool.sh                   # create N user node containers with keys and passwords, register them
│   └── register-pool-node.ts          # node_info check then insert a pooled payment account
├── infra/
│   ├── docker-compose.yml             # hub service, dakika-net network (owned by 001)
│   └── fiber/user-node-config.yml     # template for user nodes (RPC on dakika-net only, auto accept)
└── test/
    ├── unit/fiber/{guards,errors,send-queue,allow-list}.test.ts
    ├── unit/shared/money-display.test.ts
    ├── unit/wallet/{readiness,liquidity,treasury,topup,withdraw,balances}.test.ts
    └── integration/fiber/{activation,topup,tick,hold,withdraw}.test.ts   # fiber-forge

client/
├── app/wallet/
│   ├── page.tsx                       # balance, custody line, history
│   ├── add/page.tsx                   # S6 Add money with stages
│   └── withdraw/page.tsx              # S14 Withdraw
├── components/money/
│   ├── balance-card.tsx
│   ├── amount-field.tsx               # display currency input converting to shannons
│   ├── progress-stages.tsx
│   ├── wallet-history.tsx
│   └── custody-note.tsx
├── lib/
│   ├── money.ts                       # thin wrapper over the shared formatter, fetches rates
│   ├── money.test.ts
│   └── api/wallet.ts
└── tests/e2e/wallet.spec.ts
```

**Structure Decision**: Follows `server/README.md` and `docs/7. build-steps/02-repository-structure.md`. Everything that calls Fiber RPC is in `server/src/fiber`, and `server/src/fiber/index.ts` exports only the gateway, the provider and types. Business flows (activation, top up, withdrawal, treasury, liquidity) live in `server/src/wallet` and call the gateway and its channel helpers. The display formatter is `server/src/shared/money-display.ts` (DR-010), wrapped on the client by `client/lib/money.ts`, named in `client/README.md`.

## Key flows

### Tutor activation (FR-010, FR-011)

```text
publish (005) ─► activateTutor
  readiness provisioning ─(account ready)─► activating
  1 treasury transfer TUTOR_ONCHAIN_RESERVE_CKB ─► wait commit
  2 hub connect_peer tutor ─► open_channel(TUTOR_INBOUND_CKB, public, HUB_FEE_PPM)
  3 poll hub list_channels every 5 s until ChannelReady
  4 tutor new_invoice(one minute at rate, TICK_INVOICE_EXPIRY_SECONDS) ─► hub send_payment dry_run ─► retry "Failed to build route" with 2, 5, 10, 20, 30 s backoff ─► cancel_invoice
  5 readiness ready, emit tutor.ready
  timeout TUTOR_ACTIVATION_TIMEOUT_MINUTES ─► delayed, abandon_channel, reopen once ─► timeout again ─► action_needed, alert
```

### Mock top up (FR-025 to FR-028)

```text
POST /app/wallet/topups (Idempotency-Key) ─► wallet_event topup stage sending
  treasury transfer amount + CHANNEL_RESERVE_CKB + ONCHAIN_CHANGE_BUFFER_CKB ─► stage confirming ─► commit
  student open_channel(hub, amount + CHANNEL_RESERVE_CKB, public false) ─► stage opening
  poll until ChannelReady ─► done, emit topup.completed
```

### Mock withdrawal (FR-034, FR-016)

```text
POST /app/wallet/withdrawals ─► validate amount and phone ─► wallet_event withdrawal stage paying
  hub new_invoice(amount, description dakika-withdrawal:<wev_id>)
  gateway.payInvoice(tutor, invoice, guard payee hub, amount, kind transfer)
  poll Success ─► done (simulated M-Pesa), emit withdrawal.completed
```

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Two node provider adapters behind one interface | Spike D1 is undecided on day 1 and the plan must survive either result | Building only one adapter now risks rework on day 2. Only the D1 winner is actually implemented, the other stays an interface |
| Pre created node pool and a host side script instead of creating containers from the API | Keeps the Docker socket and node keys out of the API process (constitution VI) | Mounting the Docker socket in the API gives it root on the VPS. A socket proxy adds another container and still lets the API create privileged containers |
| `balance_snapshots` table in addition to the `channels` mirror | Reconciliation (009) and the mismatch signal need balance history, not just the latest value | Recomputing history from Fiber is impossible because nodes do not keep a balance history |
