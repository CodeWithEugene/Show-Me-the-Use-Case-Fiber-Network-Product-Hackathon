# Implementation Plan: Platform foundations

**Branch**: `001-platform-foundations` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-platform-foundations/spec.md`

## Summary

Build the rails every other Dakika feature runs on, and nothing more. A pnpm workspace with two packages, `client/` (Next.js 16.5 App Router with four route groups and next-intl) and `server/` (Fastify 5 run directly by Node 26 type stripping). The server publishes one `shared` entry (ids, money, the display money formatter owned by 006, time, errors, pagination, event envelope) that the client and server rendered documents import (DR-010). Configuration is one zod schema over the environment with four profiles (`local`, `test`, `testnet`, `mainnet` locked). Every response carries an `X-Request-Id` and every error uses the shared envelope with the optional `param` and `doc_url` fields (DR-002, DR-003). UI strings live in `client/messages/en.json` (DR-055). Postgres 18.7 with Drizzle migrations, pg-boss for jobs on the same database, and a domain event bus that stores each event and its per subscriber delivery jobs in the publisher's own transaction. Fiber infrastructure is a pinned `nervos/fiber:v0.10.1` hub on an internal Docker network with no published ports, a JSON-RPC transport with a method allow list, and a version pin check. Hosting follows `docs/specs/README.md`. The client runs on Vercel Pro at `https://dakika.codewitheugene.top`. The API runs on the VPS in Docker Compose and is published only through a Cloudflare Tunnel at `https://api.dakika.codewitheugene.top`, with only SSH open inbound. GitHub Actions runs the merge gates, the nightly Fiber integration run and an external port check. Deploys to the VPS are one script run by the operator.

## Technical Context

**Language/Version**: TypeScript 6.0.3 in strict mode with `erasableSyntaxOnly`, on Node.js 26.14.0 (Active LTS). The server runs `.ts` files directly with Node's type stripping, so it has no build step.

**Primary Dependencies**: Client uses next 16.5.0, react and react-dom 19.3.1, tailwindcss and @tailwindcss/postcss 4.3.5, next-intl 4.16.3, @tanstack/react-query 5.108.4, zod 4.6.7, @sentry/nextjs 11.23.0. Server uses fastify 5.12.8, @fastify/websocket 11.3.8, fastify-type-provider-zod 7.0.0, @fastify/swagger 9.9.5, @fastify/rate-limit 11.3.0, @fastify/cors 11.4.3, @fastify/helmet 13.2.0, drizzle-orm 0.45.4, drizzle-kit 0.31.11, pg 8.23.1, pg-boss 12.41.0, pino 10.4.0 (pino-pretty 13.2.0 for local only), @sentry/node 11.23.0, zod 4.6.7. Tooling uses pnpm 12.26.0, vitest 5.1.2, @playwright/test 1.65.2, @lhci/cli 0.16.1, ESLint with typescript-eslint 8.74.0, gitleaks, and the fiber-forge 0.4.x CLI for local Fiber.

**Storage**: PostgreSQL 18.7 in Docker, volume mounted at `/var/lib/postgresql`. One database `dakika`. pg-boss uses its own `pgboss` schema in the same database. Fiber node data lives in host directories under `/srv/dakika/fiber/`.

**Testing**: Vitest for unit and database tests (database tests run against a disposable Postgres 18.7, a CI service container or the local dev compose). `pnpm test:fiber` runs integration tests against a local fiber-forge network. Playwright for browser flows owned by later features. Lighthouse CI for public pages. The smoke test runner in `server/scripts/smoke.ts` for local and hosted stacks.

**Target Platform**: Browsers on mid range Android phones and desktops (client, Vercel). Ubuntu 24.04 VPS with 4 vCPU and 8 GB RAM running Docker Engine and Compose v5.8.1 (server). Developer laptops on macOS or Linux with Docker.

**Project Type**: Web application with two packages (`client/`, `server/`) in one pnpm workspace.

**Performance Goals**: API process start (config, migration check, version check) under 10 seconds. Request overhead added by the platform plugins (request id, logging, error mapping) under 5 ms at p95. CI pull request run under 10 minutes for 9 runs in 10. Public pages meet Lighthouse performance 0.9 and Largest Contentful Paint under 2.5 seconds on mobile emulation.

**Constraints**: Only SSH open inbound on the VPS. No Fiber RPC outside `server/src/fiber`. No floating point money. No secrets in git, logs, responses or browsers. One API process holds the leader lock. Fiber containers are never touched by the API deploy. Freeze happens in two steps (DR-050). Feature freeze at 12:00 Nairobi on Thursday 17 December limits `main` to fixes. Full freeze at submission (tag `v1.0.0-hackathon`) arms the deploy guard, and later work goes to the separate `dakika` repository and `next` deployment. The submitted deployment must stay up through February 2027.

**Scale/Scope**: Tens of concurrent sessions, a few hundred accounts, 16 public domain event types plus the internal events listed in the master map, and a dozen scheduled jobs. One hub and up to about 20 user node containers on one VPS during the hackathon and judging.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Evaluation | Result |
|---|---|---|
| I. Four guarantees | This feature moves no money but provides what protects G1 to G4. Exact integer money helpers with tests (G1, G4 arithmetic), a replaceable clock so tick and presence timing can be tested (G2), durable jobs and leader election so the deposit resolution job runs exactly where expected and never twice concurrently (G3), and durable events so no deposit outcome message is lost. Money truth stays in Fiber nodes. | Pass |
| II. Fiber correctness | Integer shannons everywhere, display conversion only in 006's formatter exported through the shared module and used by `client/lib/money.ts` and server rendered documents. Pinned image by tag and digest, version check at start and on every probe with refusal to use mismatched nodes, RPC transport with a method allow list in `server/src/fiber` only, hex conversion only in `server/src/fiber/hex.ts`, lint rule forbidding imports of the transport elsewhere, no published Fiber ports, external port check. | Pass |
| III. Honest by default | The copy check rejects crypto vocabulary in the English catalogue, exempting only the operator console and sections labelled "For engineers" (DR-038). The network label (`Testnet demo`) is a public client setting. The mainnet profile is locked so nothing can pretend to be production. | Pass |
| IV. Smallest complete change, tested | No build step on the server, no Redis, no message broker, no extra proxy, one database. Tests cover money, ids, envelope mapping, redaction, config validation, event bus atomicity and leader election, which protect money and shared contracts. | Pass |
| V. Accessible, mobile first, fast | Root layout sets `lang` from the locale, the global error, not found and loading states are accessible and work at 360 px, Lighthouse CI enforces accessibility 1.0 and performance budgets on every merge. | Pass |
| VI. Secure and private | Secrets only in the vault and a root only env file. One authenticated encryption helper for secrets at rest with key versions. Redaction list for logs and Sentry with tests. Secret scanning and push protection. Only SSH inbound, API reached only through the tunnel. CORS, `Origin` checks on every state changing request (DR-006) and WebSocket origin allow lists. Event payloads carry no personal data, and internal events never leave as webhooks (DR-044). | Pass |
| VII. Documentation is the contract | `contracts/` defines every shared interface. Doc conflicts found while planning are listed in the final report rather than silently diverging. The README gives run instructions verified by a teammate. | Pass |

Post design re-check (after Phase 1). The data model adds two tables (domain events and deliveries) and no others. Contracts keep to the master map's envelope (with `param` and `doc_url` from DR-003), the full prefix registry (DR-004), money, time, route map, events and hosting (DR-040). Result is still **Pass**, with the remaining stack exceptions recorded in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
docs/specs/001-platform-foundations/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Domain events, deliveries, file formats
├── quickstart.md        # Validation guide
├── contracts/
│   ├── api-conventions.md       # request ids, pagination, CORS, livez, OpenAPI, limits
│   ├── error-envelope.md        # envelope, types, status codes, base code registry
│   ├── identifiers.md           # id format and prefix registry
│   ├── money-and-time.md        # wire formats and shared helper signatures
│   ├── domain-events.md         # event envelope, catalogue, publish and subscribe
│   ├── jobs.md                  # job registration and leader rules
│   ├── configuration.md         # every environment setting, profiles, secrets
│   ├── fiber-infrastructure.md  # containers, network, ports, RPC transport, version check
│   ├── client-foundation.md     # route groups, layouts, i18n, api client, error states
│   └── scripts-and-pipelines.md # pnpm scripts, CI jobs, deploy, rollback, backup, smoke
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
package.json                      # workspace scripts only (dev:all, test, lint, typecheck)
pnpm-workspace.yaml               # packages client and server, onlyBuiltDependencies allow list
.node-version                     # 26.14.0
.gitleaks.toml
.github/workflows/
├── ci.yml                        # pull request and main gates
├── nightly.yml                   # fiber-forge integration tests and hosted smoke
└── port-check.yml                # external port scan of the VPS every 6 hours
README.md                         # run, test, smoke, deploy instructions

client/
├── package.json
├── next.config.ts                # next-intl plugin, transpilePackages @dakika/server
├── tsconfig.json
├── eslint.config.mjs             # forbids imports of @dakika/server except /shared
├── postcss.config.mjs
├── lighthouserc.json
├── vitest.config.ts
├── .env.example
├── instrumentation.ts            # Sentry server and edge
├── instrumentation-client.ts     # Sentry browser, replay off, scrubbing
├── i18n/request.ts               # next-intl without routing, locale en
├── messages/en.json              # single English catalogue, namespaced by feature
├── app/
│   ├── layout.tsx                # html lang, NextIntlClientProvider, QueryClient provider
│   ├── not-found.tsx
│   ├── error.tsx
│   ├── global-error.tsx
│   ├── (marketing)/layout.tsx    # public shell, owned content comes from 003, 013, 014
│   ├── (app)/layout.tsx          # signed in shell, owned content from 004 to 010
│   ├── (developers)/layout.tsx   # developer portal shell, content from 011
│   └── (ops)/layout.tsx          # operator shell, noindex, content from 012
├── lib/
│   ├── env.ts                    # NEXT_PUBLIC_ settings parsed once
│   ├── api.ts                    # fetch wrapper, credentials include, envelope to ApiError
│   ├── errors.ts                 # error code to catalogue key mapping
│   ├── money.ts                  # thin wrapper over the shared display formatter owned by 006 (DR-010)
│   └── time.ts                   # UTC to viewer time zone formatting
├── scripts/
│   ├── check-copy.ts             # banned words in messages/en.json
│   └── check-public-env.ts       # secret names exposed as NEXT_PUBLIC_
└── tests/unit/                   # money, time, api error parsing, copy check, pseudo locale

server/
├── package.json                  # exports "./shared" for the client
├── tsconfig.json
├── eslint.config.mjs             # module boundary and fiber transport rules
├── vitest.config.ts
├── drizzle.config.ts
├── Dockerfile                    # node:26.14.0-bookworm-slim, runs src/main.ts
├── instrument.mjs                # Sentry init loaded with node --import
├── .env.example
├── src/
│   ├── main.ts                   # start sequence (config, migrations check, leader, fiber check, listen)
│   ├── app.ts                    # buildApp() used by main and tests
│   ├── config.ts                 # zod schema over process.env, profiles
│   ├── shared/
│   │   ├── index.ts              # public entry for the client
│   │   ├── ids.ts
│   │   ├── money.ts              # shannons arithmetic and wire format (001)
│   │   ├── money-display.ts      # display formatter slot, content owned by 006 (DR-010)
│   │   ├── time.ts
│   │   ├── errors.ts
│   │   ├── pagination.ts
│   │   └── events.ts             # event envelope and catalogue type names
│   ├── platform/
│   │   ├── request-id.ts
│   │   ├── origin-check.ts       # Origin allow list on state changing requests (DR-006)
│   │   ├── error-handler.ts
│   │   ├── logger.ts             # pino options and redaction list
│   │   ├── sentry.ts             # capture helpers, scrubbing
│   │   ├── http-security.ts      # cors, helmet, rate limit defaults, client ip from tunnel
│   │   ├── crypto.ts             # sealSecret, openSecret with key versions
│   │   ├── leader.ts             # advisory lock leader election
│   │   ├── shutdown.ts
│   │   └── livez.ts
│   ├── db/
│   │   ├── client.ts             # pg Pool, drizzle instance, int8 as bigint
│   │   ├── schema.ts             # re-exports each module's schema for drizzle-kit
│   │   ├── migrate.ts            # migrate with advisory lock, pending check
│   │   ├── seed.ts               # seed runner, steps registered by owners
│   │   └── migrations/
│   ├── jobs/
│   │   ├── runner.ts             # pg-boss lifecycle, leader only schedules
│   │   └── registry.ts           # registerJob(), job status read service
│   ├── events/
│   │   ├── schema.ts             # domain_events, event_deliveries tables
│   │   ├── catalog.ts            # type to payload schema registry
│   │   ├── bus.ts                # publish(tx, event), subscribe(name, types, handler)
│   │   └── prune.ts              # events.prune job
│   └── fiber/
│       ├── rpc.ts                # JSON-RPC transport with allow list and timeouts
│       ├── hex.ts                # bigint and hex conversion, only place it happens
│       ├── allowlist.ts          # allowed method names
│       └── version.ts            # pin check and node usability registry
├── infra/
│   ├── docker-compose.yml        # api, db, hub, tunnel on dakika-net
│   ├── docker-compose.dev.yml    # local Postgres only
│   ├── firewall.sh               # ufw rules, SSH only
│   ├── secrets.md                # rotation runbook for every secret
│   ├── fiber/hub.md              # hub config notes (outbound peers, rpc bind inside network)
│   └── backup/
│       ├── pg-backup.sh
│       ├── pg-restore.sh
│       └── fiber-backup.sh
├── scripts/
│   ├── deploy.sh                 # pull, build, migrate, restart api, smoke, deploy record, freeze guard
│   ├── rollback.sh
│   ├── forge-env.sh              # writes local node RPC URLs from fiber-forge into .env
│   ├── env-check.ts
│   ├── smoke.ts                  # smoke runner (pnpm smoke)
│   └── smoke/platform.ts         # platform smoke steps
└── test/
    ├── unit/                     # ids, money, time, errors, config, redaction, crypto, hex, allowlist
    ├── db/                       # migrations, event bus atomicity, leader election, jobs
    └── fiber/                    # version check against fiber-forge (pnpm test:fiber)
```

**Structure Decision**: Two packages in one pnpm workspace, matching the constitution's two code folders. The server folder layout in `server/README.md` is kept and extended with `shared/`, `platform/`, `jobs/` and `events/`. The client folder layout in `client/README.md` is kept, but signed in and public screens move under route groups, and UI strings live in `client/messages/en.json` loaded by next-intl, with no `client/lib/copy.ts` (DR-055).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| `cloudflare/cloudflared` image has no pinned version in the stack table | The stack names Cloudflare Tunnel as ingress (DR-040) without a version | The image is pinned by digest on day 1 and recorded in `server/infra/docker-compose.yml` |
| gitleaks is not in the pinned stack | FR-065 needs a scanner that runs in CI on every push | GitHub push protection alone does not scan pull request branches pushed before protection existed or catch generic high entropy keys. The binary version is pinned in the workflow |
| ESLint core version is not in the pinned stack | Lint gates and the module boundary rules (FR-003, FR-049) need ESLint | typescript-eslint 8.74.0 is pinned, and ESLint is pinned exactly to the newest version its peer range accepts on day 1 |
| `pino-pretty` dev dependency | Readable local logs | JSON logs are unreadable during local debugging. Not installed in the production image |
