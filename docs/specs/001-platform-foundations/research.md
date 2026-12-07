# Research: Platform foundations

Each decision records what was chosen, why, and what else was considered. Versions are the pinned stack in `docs/specs/README.md` unless stated. Sources are `docs/_research/notes/H-tech-stack-2026-12.md`, `docs/5. solution`, `docs/7. build-steps` and the Modern Web Guidance guides named in R26.

## R1. Workspace layout and shared code

**Decision.** One pnpm 12.26.0 workspace with two packages, `client` (`@dakika/client`) and `server` (`@dakika/server`). The server's `package.json` exports `./shared` pointing at `src/shared/index.ts`. The client depends on `@dakika/server` with `workspace:*`, lists it in `transpilePackages`, and an ESLint `no-restricted-imports` rule allows only `@dakika/server/shared`.

**Rationale.** The master map requires zod shapes shared between client and server. One small export keeps a single definition of ids, money, errors and pagination with no third package, matching the constitution's two code folders.

**Alternatives considered.** A third `packages/shared` folder (breaks the two folder rule). Generating client types from `openapi.json` (works for request shapes but not for helpers such as money parsing). Copying files (drifts).

## R2. Running TypeScript on the server

**Decision.** Run `node --import ./instrument.mjs src/main.ts` on Node 26.14.0 with native type stripping. `tsconfig.json` sets `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions` and `noEmit`. Type checks run with `tsc --noEmit` in CI.

**Rationale.** No build step, no bundler, identical code in dev, tests and production. Node 26 strips types natively.

**Alternatives considered.** `tsx` or `ts-node` (extra dependency for what Node does natively). Building with `tsc` to `dist/` (an extra step and source maps to manage). TypeScript 7 `tsgo` (typescript-eslint supports below 6.1 only).

## R3. Configuration and environments

**Decision.** One zod schema in `server/src/config.ts` parses `process.env` once at start into a frozen `config` object. `DAKIKA_ENV` selects `local`, `test`, `testnet` or `mainnet`. Profile rules are refinements on the schema (for example testnet rejects `change-me` placeholders, mainnet requires `FIBER_CURRENCY=Fibb` and forbids `DEMO_*`, mock money and `TREASURY_PRIVATE_KEY`). `mainnet` fails with `mainnet_locked` until a future change removes the lock. Errors list setting names only. The client parses its `NEXT_PUBLIC_` settings in `client/lib/env.ts`.

**Rationale.** Fail fast before taking traffic. One place to read every constant by its name and default from the registry `docs/specs/constants.md` (DR-014), which `server/src/config.ts` and `server/.env.example` mirror. Retired names in the registry are refused.

**Alternatives considered.** `dotenv-safe` or `envalid` (another dependency, zod is already there). Per module env reads (constants drift and are hard to audit).

## R4. Secrets storage

**Decision.** Secrets live in the team vault (shared with at least two people) and on the VPS in `/srv/dakika/server/.env`, owned by root with mode 600, passed to containers with Compose `env_file`. Vercel holds only `SENTRY_AUTH_TOKEN` as a build time secret. A rotation runbook lives in `server/infra/secrets.md`.

**Rationale.** One VPS, a small team and testnet value. Simple and auditable.

**Alternatives considered.** Docker secrets (needs Swarm or file mounts per secret, more moving parts). SOPS or age encrypted files in git (encrypted secrets in git still increase blast radius and add tooling). A cloud secret manager (another account and network dependency).

## R5. Encryption of secrets at rest

**Decision.** `server/src/platform/crypto.ts` exposes `sealSecret(plaintext: Uint8Array): string` and `openSecret(sealed: string): Uint8Array` using AES-256-GCM from `node:crypto` with a random 12 byte nonce. The sealed form is `v1.<base64url nonce>.<base64url ciphertext and tag>`. Keys come from `APP_ENCRYPTION_KEY` (32 bytes hex) and optionally `APP_ENCRYPTION_KEY_PREVIOUS` for rotation, mapped to versions. Stored in `bytea` or `text` columns by owners (006 node keys, 008 preimages, 011 webhook secrets).

**Rationale.** Authenticated encryption detects tampering. A version prefix allows rotation without a flag day.

**Alternatives considered.** pgcrypto in the database (the key would travel in SQL and could appear in logs). libsodium (a native dependency for what `node:crypto` already does).

## R6. Identifier format and storage

**Decision.** `newId(prefix)` returns `<prefix>_` plus 22 characters, each chosen with `crypto.randomInt(62)` from `0-9A-Za-z`, giving about 131 bits of randomness with no modulo bias. Ids are the primary key, stored as `text` with a check constraint `id ~ '^<prefix>_[0-9A-Za-z]{22}$'`. `parseId(prefix, value)` validates before lookup.

**Rationale.** Developers expect Stripe style ids. Using the public id as the primary key avoids a second identifier and a mapping table. 131 bits makes guessing infeasible.

**Alternatives considered.** UUID v7 primary keys plus a public id column (two ids per row, more joins). Prefixed UUIDs (36 characters with hyphens, less URL friendly). Sortable ids such as ULID (leak creation time, not needed because lists sort by `created_at`).

## R7. Error envelope and status mapping

**Decision.** `AppError(type, code, message, { status?, param?, cause? })` in `server/src/shared/errors.ts`. A Fastify error handler maps `AppError`, zod validation errors, Fastify errors (404, 413, 415, 429) and unknown errors to the envelope. Status per type is fixed in `contracts/error-envelope.md`. The envelope has the optional `param` field for single field validation errors and the optional `doc_url` field, filled only on the public API by 011 (DR-003).

**Rationale.** One shape for App API, public API and Ops API, matching the master map. `param` follows the Stripe convention developers know and lets forms point at the field.

**Alternatives considered.** RFC 9457 problem details (a different shape from the master map). Arrays of field errors (forms validate on the client first, and one field at a time is enough for the server).

## R8. Request id

**Decision.** Fastify `genReqId` returns `newId('req')`. An `onSend` hook sets `X-Request-Id`, and CORS lists it in `exposedHeaders` so the client can show it. An inbound `X-Request-Id` is logged as `client_request_id` only. pino's child logger carries `request_id`. Jobs and event deliveries carry it as `correlation_id`.

**Rationale.** Server generated ids cannot be spoofed to confuse logs. The `X-` form is what Cloudflare, Sentry and most tooling recognise.

**Alternatives considered.** Trusting an edge request id (Cloudflare's `cf-ray` is logged as an extra field, but it does not have our prefix). `Request-Id` without `X-` (less widely recognised by log tooling).

## R9. Money representation

**Decision.** `bigint` shannons in code. JSON uses canonical decimal strings validated by `^(0|[1-9][0-9]{0,18})$` and a maximum of `2^63 - 1`. Postgres columns are `bigint` with Drizzle `{ mode: "bigint" }`, and `pg` type parsers return `int8` as `bigint`. Proportional fees use `ceilDiv(amount * ppm, 1_000_000n)`. CKB to shannons multiplies by `100_000_000n` from a decimal string with at most 8 fraction digits. Hex conversion is only in `server/src/fiber/hex.ts`. Display conversion is only in the formatter owned by 006 (DR-010). 001 provides its slot `server/src/shared/money-display.ts`, exported through `@dakika/server/shared`, so `client/lib/money.ts` and server rendered documents (emails, printable receipts) call the same code. It uses bigint arithmetic to the smallest display unit and then `Intl.NumberFormat`.

**Rationale.** Constitution principle II and the glossary. `bigint` covers about 92 billion CKB, above total supply. Rounding fees up never under collects the route fee the student's payment must allow.

**Alternatives considered.** `numeric(39,0)` (wider than needed and slower). Decimal libraries (unneeded for integer arithmetic). Rounding fees half up (could fall below the hub fee that Fiber charges and fail the payment).

## R10. Time

**Decision.** `server/src/shared/time.ts` exports `Clock` with `now(): Date` and a `systemClock` default. Services take a clock argument so tests and demo speed control time. Serialisation is `toISOString()` (UTC with milliseconds and `Z`). The client formats with `Intl.DateTimeFormat` using the viewer's resolved time zone, and labels the zone where an instant matters (bookings).

**Rationale.** Deterministic tests of tick timing, presence timeouts and no-show grace periods, which protect G2 and G3.

**Alternatives considered.** Fake timers only (do not cover database time). Temporal API (not needed for formatting and still uneven across target browsers).

## R11. Logging

**Decision.** pino 10.4.0 through Fastify's logger. JSON lines to stdout. One redaction list in `server/src/platform/logger.ts` used by pino `redact` (paths such as `req.headers.cookie`, `req.headers.authorization`, `*.code`, `*.preimage`, `*.secret`, `*.key`, `*.private_key`, `*.password`, `*.email`, `*.token`) and by Sentry scrubbing. Docker `json-file` driver with `max-size: 20m` and `max-file: 14` per container. Local runs pipe through `pino-pretty`.

**Rationale.** Built into Fastify. Docker rotation caps disk use without a log agent.

**Alternatives considered.** Shipping logs to a SaaS (cost and a personal data processor to disclose). Files written by the app (rotation code we do not need).

## R12. Error tracking

**Decision.** `@sentry/node` 11.23.0 initialised in `server/instrument.mjs` loaded with `node --import`, and `@sentry/nextjs` 11.23.0 through `instrumentation.ts` and `instrumentation-client.ts`. Enabled only when `SENTRY_DSN` or `NEXT_PUBLIC_SENTRY_DSN` is set. `beforeSend` applies the redaction list, drops request bodies and cookies, and tags `request_id`. Session replay is off. Release is the commit SHA. Traces sample rate 0.1 on testnet.

**Rationale.** Same vendor both sides, free tier, ESM loader requirement documented in note H.

**Alternatives considered.** GlitchTip self hosted (one more service on the VPS). No tracker (errors seen only in logs, too slow during the pilot).

## R13. Migrations

**Decision.** Drizzle schema files per owning module (`server/src/<module>/schema.ts`), aggregated in `server/src/db/schema.ts` for drizzle-kit. `pnpm db:generate` writes SQL to `server/src/db/migrations/`. `pnpm db:migrate` runs `server/src/db/migrate.ts`, which takes `pg_advisory_lock(hashtext('dakika.migrate'))` and uses Drizzle's migrator (each migration in a transaction). On start, `main.ts` compares the journal with `drizzle.__drizzle_migrations` and exits with `migrations_pending` if behind. CI runs `drizzle-kit check` and fails if `db:generate` would produce a new file. Expand then contract is a review rule.

**Rationale.** Plain SQL files are reviewable. The pending check prevents new code on an old schema.

**Alternatives considered.** Running migrations automatically on API start (two processes could race, and a failed migration would crash loop the API). Prisma (engine binary and an RC on `latest`).

## R14. Job runner and leader election

**Decision.** pg-boss 12.41.0 started inside the API process. `registerJob({ name, schedule?, retry, singleton, handler })` in `server/src/jobs/registry.ts`. Every process can work queues, but only the leader calls `boss.schedule` and starts in process timers. Leadership is a session level `pg_try_advisory_lock(hashtext('dakika.leader'))` held on a dedicated connection, retried every 10 seconds by followers. Cron is in UTC. Missed schedules run once on catch up (pg-boss default).

**Rationale.** No Redis. The tick scheduler in 007 must run in exactly one process, and the same lock protects it.

**Alternatives considered.** A separate worker container (more deploy steps, and ticks still need a single owner). BullMQ with Redis or Valkey (another stateful service).

## R15. Domain event bus

**Decision.** `publish(tx, { type, data })` inserts a row into `domain_events` and, in the same transaction, one pg-boss job per subscriber of that type on the queue `events.<subscriber>`, using pg-boss's per call `db` option so the job insert joins the caller's transaction. Each subscriber handler runs in its own transaction and first inserts `(event_id, subscriber)` into `event_deliveries` with `ON CONFLICT DO NOTHING`, skipping if already delivered. Retries use pg-boss retry with exponential backoff (5 attempts, then `failed`). `events.prune` deletes events and deliveries older than 90 days.

**Rationale.** Atomic with the state change (no lost or phantom events) without a separate outbox poller. The deliveries table makes database side subscribers exactly once in effect.

**Alternatives considered.** Outbox table plus a poller (an extra loop and latency). Postgres `LISTEN` and `NOTIFY` (not durable). An in memory emitter (loses events on restart, cannot serve webhooks).

## R16. Fiber containers, network and version pin

**Decision.** `server/infra/docker-compose.yml` defines `dakika-net` as a bridge network with `internal: true` for hub, user nodes, db and api, plus a separate `egress` network attached to the hub, api and tunnel so they can reach the internet (public Fiber nodes, CKB RPC, email, Sentry, Cloudflare). No service publishes ports. The hub image is `nervos/fiber:v0.10.1@sha256:<digest recorded on day 1>`. The hub dials out to bottle and bracer (the `connect_peer` calls in `docs/7. build-steps/01-environment-setup.md` section 5), so port 8228 stays closed. Hub RPC listens on `0.0.0.0:8227` inside the container, reachable only on `dakika-net`. `server/src/fiber/version.ts` calls `node_info` on start and on each health probe (012), keeps a usability registry, and makes the gateway refuse unusable nodes.

**Rationale.** Matches the hosting decision (only SSH inbound) and constitution principle II. An internal network gives user nodes no route to or from the internet except through the hub's peer connections. A digest pin prevents a re-tagged image from slipping in.

**Alternatives considered.** Publishing 8228 for inbound peers (not needed, the hub dials out). Host networking (exposes RPC to the host's interfaces). Crashing the API on a hub mismatch (would take down health and non payment features, worse for operators and judges).

## R17. Fiber RPC transport

**Decision.** `server/src/fiber/rpc.ts` exports `rpcCall(node: NodeRef, method: AllowedMethod, params, schema)` built on `fetch` with an `AbortSignal.timeout` (default 10 seconds, configurable per call), JSON-RPC 2.0 ids, zod response validation, typed `FiberRpcError` for JSON-RPC errors and `FiberUnavailableError` for network failures, structured logging of method, node ref, duration and outcome, and parameter redaction for `payment_preimage`. `allowlist.ts` holds the union of methods the gateway uses. ESLint forbids importing `fiber/rpc` outside `server/src/fiber`.

**Rationale.** Note H found no JS SDK that matches fnn 0.10.1. A thin transport is about 100 lines.

**Alternatives considered.** `@fiber-pay/sdk` (targets 0.9). `@ckb-ccc/fiber` (canary only).

## R18. Hosting and edge

**Decision.** Client on Vercel Pro at `https://dakika.codewitheugene.top`, previews on Vercel URLs. API on the VPS behind a remotely managed Cloudflare Tunnel (`cloudflared tunnel run --token`) running as the Compose service `tunnel`, with ingress `api.dakika.codewitheugene.top` to `http://api:8080`. Cloudflare terminates TLS. The API trusts `CF-Connecting-IP` only when the request arrives from the tunnel container, and otherwise uses the socket address. HSTS is sent by the API with `max-age=31536000; includeSubDomains`. UFW allows only 22 inbound.

**Rationale.** Follows `docs/specs/README.md` Domains and hosting and `docs/7. build-steps/01-environment-setup.md` section 3a. No inbound web ports, free TLS, WebSockets supported.

**Alternatives considered.** Caddy on 80 and 443 (contradicts the firewall decision). Running `cloudflared` as a host service pointed at `localhost:8080` (needs the API port published on the host loopback, and the tunnel token would live outside the Compose env file).

## R19. Continuous integration

**Decision.** GitHub Actions `ci.yml` with parallel jobs. `lint` (ESLint both packages, copy check, public env check), `typecheck` (`tsc --noEmit` both), `test-client` (Vitest), `test-server` (Vitest with a `postgres:18.7` service container, including `drizzle-kit check` and migrate from empty), `build-client` (`next build`) followed by `lighthouse` (`lhci autorun` against `next start` with mobile preset on `/`, `/how-it-works`, `/pricing`, `/demo-status`), `openapi-drift` (generate and `git diff --exit-code server/openapi.json`), `secret-scan` (gitleaks over the pull request range). pnpm store cached. `nightly.yml` runs `pnpm test:fiber` with fiber-forge on an Ubuntu runner and the hosted smoke test. Branch protection requires all `ci.yml` jobs and one approval.

**Rationale.** Covers FR-053 to FR-056 within a 10 minute budget by running jobs in parallel.

**Alternatives considered.** One sequential job (slower). Running Fiber tests on every pull request (slow and flaky on shared runners, nightly is enough for the gateway's own tests to run locally first).

## R20. Continuous delivery and freeze

**Decision.** Vercel Git integration deploys `client/` from `main` (root directory `client`). The API deploy is `server/scripts/deploy.sh` run on the VPS. It refuses when a `FROZEN` marker file exists unless `--outage-fix "<reason>"` is passed, then runs `git fetch` and checkout of the given ref, `docker compose build api` tagged `dakika-api:<sha>`, keeps the previous tag, runs migrations in a one off container, warns and asks for confirmation if sessions are active (reads `sessions.active` from the API's own `/health` response, see 012), runs `docker compose up -d --no-deps api`, runs `pnpm smoke`, and appends a JSON line to `/srv/dakika/deploys.log`. `rollback.sh` retags the previous image and restarts `api` only. The script never names Fiber services.

Freeze follows DR-050 in two steps. The feature freeze at 12:00 Nairobi on Thursday 17 December is a merge rule (fixes only on `main`). At the full freeze, when the tag `v1.0.0-hackathon` is pushed at submission, the operator creates the `FROZEN` marker and turns off Vercel production deploys from `main`. Later work moves to the separate `dakika` repository with its own `next` deployment, because GitHub cannot fork a repository into the same account.

**Rationale.** Matches the runbook, keeps CI without server credentials, supports the two step freeze.

**Alternatives considered.** CI deploying over SSH (a long lived key in CI). Watchtower style auto updates (no migration step or smoke gate).

## R21. Backups

**Decision.** A host cron entry runs `server/infra/backup/pg-backup.sh` daily at 01:00 UTC. It runs `pg_dump -Fc` inside the db container to `/srv/dakika/backups/db/dakika-<UTC timestamp>.dump`, deletes dumps older than 14 days, and pings a Better Stack heartbeat on success (a missed heartbeat alerts, see 012). The off server copy is the VPS provider's automated daily backup of the server, which includes `/srv/dakika/backups`, encrypted at rest by the provider. `pg-restore.sh` restores a chosen dump into a fresh database. `fiber-backup.sh <container>` refuses unless the container is stopped, then copies its data directory to `/srv/dakika/backups/fiber/<container>-<timestamp>/`.

**Rationale.** Small, testable and covered by an external heartbeat. The provider copy satisfies "off the server" without new tools.

**Alternatives considered.** WAL archiving or point in time recovery (overkill for a one day loss budget). `rclone` to object storage with `age` encryption (two more tools to pin and keys to manage). Confirm on day 1 that the provider's backup is enabled and encrypted, and record it in `docs/7. build-steps/04-spikes-and-decisions.md`.

## R22. External port check

**Decision.** `.github/workflows/port-check.yml` runs every 6 hours on a GitHub hosted runner, runs `nmap -Pn -p 1-65535 --open` against the VPS public IP (a repository secret), and fails unless the only open port is 22. Failure notifies through GitHub and posts to the team Telegram chat with the alert bot token.

**Rationale.** A scan from inside the server cannot prove what the internet sees. GitHub runners are outside our network.

**Alternatives considered.** Manual scans before the feature freeze only (misses regressions during judging). Better Stack TCP monitors (checks named ports only, not every port).

## R23. Internationalisation

**Decision.** next-intl 4.16.3 without i18n routing. `client/i18n/request.ts` returns locale `en` and messages from `client/messages/en.json`. Locale will later come from a `NEXT_LOCALE` cookie set by an account preference (F32). Namespaces follow feature ownership (`common`, `marketing`, `auth`, `tutor`, `wallet`, `session`, `booking`, `receipts`, `developers`, `ops`, `demo`, `legal`, `errors`). ICU plurals for minutes. `client/scripts/check-copy.ts` scans `en.json` for the banned words with an allow list of keys under `receipts.smallPrint`, and skips the `ops` namespace and any key under a `forEngineers` segment, the only places DR-038 exempts. A unit test renders sample components with a generated pseudo locale to prove nothing is hard coded. next-intl's `onError` throws on missing English keys in test and development.

**Rationale.** Locale in the URL would change every route in the master map. A cookie based locale keeps URLs stable. One catalogue is also where vocabulary rules are checked.

**Alternatives considered.** Locale prefixed URLs (`/sw/...`, changes the route map and SEO plan in 003). Plain typed dictionaries in `lib/copy.ts` (no plurals or formatting, retrofit later, and retired by DR-055).

## R24. Module boundaries

**Decision.** ESLint `no-restricted-imports` rules. In `server/`, files outside `src/fiber/` may not import `**/fiber/rpc*` or `**/fiber/hex*`. Files outside a module may not import that module's `schema.ts` except `src/db/schema.ts`. In `client/`, imports of `@dakika/server` are allowed only for `@dakika/server/shared`.

**Rationale.** Enforces the single gateway (constitution II) and data ownership (`docs/specs/README.md`) with a tool already in use.

**Alternatives considered.** dependency-cruiser or eslint-plugin-boundaries (another dependency for three rules).

## R25. Seed and smoke

**Decision.** `server/src/db/seed.ts` exposes `registerSeed(name, fn)` and runs steps in registration order. Owners register steps (004 creates users, 005 the tutor profile, 006 the local payment accounts mapped to fiber-forge nodes). It refuses when `DAKIKA_ENV` is `testnet` or `mainnet`. `server/scripts/smoke.ts` runs registered steps against `SMOKE_BASE_URL` and prints a pass or fail table. Platform steps live in `server/scripts/smoke/platform.ts`.

**Rationale.** Keeps data ownership while giving one command to the developer.

**Alternatives considered.** SQL fixtures (bypass owners' services and drift from their rules).

## R26. Front end guidance used

Modern Web Guidance was searched and retrieved on 2026-12-04.

* `security` guide, section 1.3 (secure cookies). Because the API is on a sibling subdomain, the `__Host-` prefix cannot be used. DR-006 fixes the cookie as `__Secure-dakika_session` with `Domain=dakika.codewitheugene.top`, `HttpOnly`, `Secure`, `SameSite=Lax`, set by 004. `SameSite=Lax` alone does not stop same site requests from sibling hosts, so 001 adds an `Origin` allow list check on every state changing request in `server/src/platform/origin-check.ts`.
* `security` guide, section 1.6 (secure WebSocket connections). Browsers do not apply CORS to WebSocket handshakes, so the shared module exports `isAllowedOrigin(origin)` and 007 must reject missing or unknown origins with 403 before upgrading.
* `security` guide, section 1.4 (framing). 014 owns headers. The API sends `frame-ancestors 'none'` through helmet because it serves no embeddable HTML.
* `accessibility` guide. The root layout sets `lang`, the error and not found pages use a single `h1`, and loading states use `role="status"` text rather than spinners alone.
