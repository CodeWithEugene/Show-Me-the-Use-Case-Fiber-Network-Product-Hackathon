---

description: "Task list for Platform foundations"
---

# Tasks: Platform foundations

**Input**: Design documents from `/specs/001-platform-foundations/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included for money, identifiers, hex conversion, error mapping, configuration, redaction, secret encryption, the event bus and leader election, because they protect money logic and every feature's shared contracts (constitution principle IV). FR ids in brackets show traceability.

**Organization**: Tasks are grouped by user story. Paths follow `plan.md` (`client/`, `server/`, repository root files).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US8)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace and both packages exist, install, type check and lint.

- [ ] T001 Create root `package.json` (scripts `dev:all`, `lint`, `typecheck`, `test`, `packageManager: "pnpm@12.26.0"`, `engines.node: "26.14.0"`), `pnpm-workspace.yaml` (packages `client`, `server`, `onlyBuiltDependencies` allow list) and `.node-version` [FR-001]
- [ ] T002 [P] Create `server/package.json` with exact versions from plan.md Technical Context, `"type": "module"`, `exports: { "./shared": "./src/shared/index.ts" }`, and the scripts in contracts/scripts-and-pipelines.md [FR-001, FR-003]
- [ ] T003 [P] Create `server/tsconfig.json` (strict, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `noEmit`, target ES2024, module NodeNext) [FR-002]
- [ ] T004 [P] Scaffold the client with Next.js 16.5.0, React 19.3.1, Tailwind 4.3.5 in `client/package.json`, `client/next.config.ts` (`transpilePackages: ['@dakika/server']`), `client/tsconfig.json` (strict) and `client/postcss.config.mjs` [FR-001, FR-002]
- [ ] T005 [P] Configure ESLint with typescript-eslint 8.74.0 in `server/eslint.config.mjs` (forbid importing `**/fiber/rpc*` and `**/fiber/hex*` outside `src/fiber`, forbid importing another module's `schema.ts` outside `src/db/schema.ts`) per research.md R24 [FR-031, FR-049]
- [ ] T006 [P] Configure ESLint in `client/eslint.config.mjs` allowing only `@dakika/server/shared` from the server package [FR-003]
- [ ] T007 [P] Add Vitest 5.1.2 configs in `server/vitest.config.ts` (projects `unit`, `db`, `fiber`) and `client/vitest.config.ts` [FR-053]
- [ ] T008 [P] Extend `.gitignore` for `.env`, `.env.local`, `client/.next`, `server/openapi.tmp.json`, `/srv` paths and Playwright reports, and add `.gitleaks.toml` with the default rules plus a rule for `dk_(test|live)_` secrets [FR-011, FR-065]
- [ ] T009 Verify `pnpm install`, `pnpm typecheck` and `pnpm lint` pass on the empty skeleton and fail with a clear message when the Node version differs [FR-001]

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: An API that starts with validated configuration and a database, and a client shell. Every story builds on this.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T010 Implement the configuration schema in `server/src/config.ts` with every platform and Fiber row of contracts/configuration.md, every constant name and default from `docs/specs/constants.md`, refusal of the registry's retired names, profile rules (placeholder rejection on testnet, forbidden rows, `mainnet_locked`), exit code 78 and name only messages [FR-006, FR-007, FR-008]
- [ ] T011 [P] Write `server/.env.example` listing every setting in contracts/configuration.md and every constant in `docs/specs/constants.md` with comments, environments and safe placeholders [FR-008, FR-073]
- [ ] T012 [P] Implement `Clock`, `systemClock`, `fixedClock`, `toIso` and `instantSchema` in `server/src/shared/time.ts` [FR-022]
- [ ] T013 [P] Implement the database client in `server/src/db/client.ts` (pg Pool, int8 parsed to bigint, Drizzle instance, `Tx` type, `withTx` helper) and the aggregator `server/src/db/schema.ts` [FR-031, FR-034]
- [ ] T014 Implement `server/src/db/migrate.ts` (advisory lock `dakika.migrate`, Drizzle migrator, each migration in a transaction) and `pendingMigrations()` used at start [FR-032, FR-033]
- [ ] T015 [P] Add `server/drizzle.config.ts` pointing at `src/db/schema.ts` and `src/db/migrations` [FR-032]
- [ ] T016 Implement `buildApp()` in `server/src/app.ts` (Fastify with zod type provider, plugin order, route prefixes `/app`, `/v1`, `/ops`, `/ws`, `/hooks`, `/health`, per module route registration) [FR-005]
- [ ] T017 Implement the start sequence in `server/src/main.ts` (config, pending migration check, listen on `PORT`) with leader, Fiber and job steps as later hooks [FR-033]
- [ ] T018 [P] Create the root layout and route group layouts `client/app/layout.tsx`, `client/app/(marketing)/layout.tsx`, `client/app/(app)/layout.tsx`, `client/app/(developers)/layout.tsx`, `client/app/(ops)/layout.tsx` (noindex for ops) per contracts/client-foundation.md [FR-004]
- [ ] T019 [P] Implement `client/lib/env.ts` parsing the `NEXT_PUBLIC_` settings named in DR-016 and contracts/configuration.md (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_NETWORK_LABEL`, `NEXT_PUBLIC_ENV`, `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_ORIGIN`, `NEXT_PUBLIC_UMAMI_ORIGIN`, `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, `NEXT_PUBLIC_CALL_ORIGIN`) with zod, and `client/.env.example` [FR-010]
- [ ] T020 [P] Create `server/infra/docker-compose.dev.yml` with `postgres:18.7` mounted at `/var/lib/postgresql` on a local volume [FR-031, FR-071]

**Checkpoint**: `pnpm --filter server dev` starts against local Postgres, `pnpm --filter client dev` renders the empty shells.

---

## Phase 3: User Story 2 - Every response is consistent and traceable (Priority: P1) 🎯 MVP

**Goal**: Shared envelope, request ids, ids, money, time, pagination, logging and error tracking that every feature uses.

**Independent Test**: quickstart.md Scenarios 3, 4 and 5.

### Tests for User Story 2

- [ ] T021 [P] [US2] Property tests for money parsing, formatting, arithmetic, `feeFromPpm` rounding up and CKB conversion in `server/test/unit/money.test.ts` [FR-020, FR-021]
- [ ] T022 [P] [US2] Tests for `newId`, `parseId`, alphabet, length, unknown prefixes and prefix registry uniqueness against the master map table in `server/test/unit/ids.test.ts` [FR-019]
- [ ] T023 [P] [US2] Tests for error mapping (AppError, zod missing and invalid, body too large, unsupported content type, unknown route, rate limit with `Retry-After`, unknown error to `internal_error` without detail, duplicate code detection) in `server/test/unit/errors.test.ts` [FR-015 to FR-018]
- [ ] T024 [P] [US2] Redaction tests covering every field of the redaction list for pino and Sentry `beforeSend` in `server/test/unit/redaction.test.ts` [FR-027, FR-029]
- [ ] T025 [P] [US2] Tests for `formatInstant` and `formatRelative` (viewer time zone, zone label for bookings) in `client/tests/unit/time.test.ts`, and a test that `client/lib/money.ts` delegates to the shared display formatter from `@dakika/server/shared` with no conversion of its own in `client/tests/unit/money.test.ts` (formatter behaviour is tested by 006) [FR-021, FR-022]

### Implementation for User Story 2

- [ ] T026 [P] [US2] Implement `ID_PREFIXES`, `newId`, `isId`, `parseId`, `idSchema` in `server/src/shared/ids.ts` per contracts/identifiers.md with the full master map registry including the DR-004 prefixes `eml`, `pev`, `wev`, `sln`, `whd`, `rpt`, `rrn`, `rci`, `rsl`, `aud`, `opa`, `alt`, `hck`, `drs` [FR-019]
- [ ] T027 [P] [US2] Implement `Shannons`, `parseShannons`, `formatShannons`, `shannonsSchema`, `moneySchema` and arithmetic in `server/src/shared/money.ts` per contracts/money-and-time.md [FR-020, FR-021]
- [ ] T028 [P] [US2] Implement `AppError`, `ErrorType`, `ERROR_CODES` with the base registry (including `origin_not_allowed`) and `errorEnvelopeSchema` with optional `param` and `doc_url` (DR-003) in `server/src/shared/errors.ts` per contracts/error-envelope.md [FR-015]
- [ ] T029 [P] [US2] Implement `pageQuerySchema` and `pageOf` in `server/src/shared/pagination.ts` [FR-023]
- [ ] T030 [US2] Create the client facing entry `server/src/shared/index.ts` re-exporting ids, money, time, errors, pagination, event envelope types and the display formatter slot `server/src/shared/money-display.ts` whose content 006 writes (DR-010) [FR-003, FR-021]
- [ ] T031 [US2] Implement request id generation, `X-Request-Id` header and `client_request_id` logging in `server/src/platform/request-id.ts` [FR-014]
- [ ] T032 [US2] Implement the error handler and not found handler in `server/src/platform/error-handler.ts` with the status table of contracts/error-envelope.md [FR-016, FR-017, FR-018]
- [ ] T033 [P] [US2] Implement pino options, the single redaction list and per request log fields in `server/src/platform/logger.ts` [FR-026, FR-027]
- [ ] T034 [P] [US2] Implement Sentry server init in `server/instrument.mjs` and capture helpers in `server/src/platform/sentry.ts` (enabled only with `SENTRY_DSN`, scrubbing, release, request id tag, replay off) [FR-029]
- [ ] T035 [P] [US2] Implement CORS (`APP_ORIGINS`, exposed headers), helmet defaults, default rate limit, body limit, request timeout, client IP from `CF-Connecting-IP` only when the peer is the tunnel, and `isAllowedOrigin` in `server/src/platform/http-security.ts` [FR-024, FR-060]
- [ ] T036 [US2] Implement `GET /livez` in `server/src/platform/livez.ts` and a `POST /app/__platform/echo` route registered only in `local` and `test` for contract tests [FR-005]
- [ ] T037 [US2] Generate and commit `server/openapi.json` with `@fastify/swagger` via a `scripts/openapi.ts` entry wired to `pnpm openapi:generate` [FR-025]
- [ ] T038 [P] [US2] Implement the encryption helper `sealSecret` and `openSecret` with key versions in `server/src/platform/crypto.ts` and tests in `server/test/unit/crypto.test.ts` (tamper detection, rotation with `APP_ENCRYPTION_KEY_PREVIOUS`) [FR-012]
- [ ] T039 [P] [US2] Implement `client/lib/api.ts` (`api`, `ApiError`, network error mapping) and `client/lib/errors.ts` per contracts/error-envelope.md [FR-015, FR-070]
- [ ] T040 [P] [US2] Implement `client/lib/time.ts`, and `client/lib/money.ts` as a thin wrapper that loads rates from `GET /app/money/rates` and calls the shared display formatter, per contracts/money-and-time.md [FR-021, FR-022]
- [ ] T041 [P] [US2] Implement `client/app/not-found.tsx`, `client/app/error.tsx` (request id with copy button) and `client/app/global-error.tsx` per contracts/client-foundation.md [FR-017]
- [ ] T042 [P] [US2] Implement Sentry for Next in `client/instrumentation.ts` and `client/instrumentation-client.ts` with the same scrubbing list and replay off [FR-029]
- [ ] T105 [P] [US2] Tests for the `Origin` check (state changing `/app` and `/ops` requests with a missing or foreign `Origin` get 403 `origin_not_allowed`, GET passes, `/v1`, `/hooks` and `/health` are not checked) in `server/test/unit/origin-check.test.ts` [FR-024]
- [ ] T106 [US2] Implement the `Origin` allow list `onRequest` hook in `server/src/platform/origin-check.ts` using `isAllowedOrigin`, registered for `/app` and `/ops` in `server/src/app.ts` (DR-006) [FR-024]
- [ ] T043 [US2] Pass `correlation_id` through job and event context helpers in `server/src/platform/request-id.ts` for use by US5 [FR-030]

**Checkpoint**: Any feature can register a route that returns the envelope, ids and money correctly.

---

## Phase 4: User Story 3 - The Fiber infrastructure is pinned, private and checked (Priority: P1)

**Goal**: Pinned hub and private network on the VPS, RPC transport with allow list, version check, external port check.

**Independent Test**: quickstart.md Scenarios 8, 9 and 10.

### Tests for User Story 3

- [ ] T044 [P] [US3] Property tests for `toHex` and `fromHex` (round trip to 2^64 minus 1, rejects upper case, missing prefix, leading zeros) in `server/test/unit/hex.test.ts` [FR-049]
- [ ] T045 [P] [US3] Tests for the transport (method outside the allow list rejected, timeout maps to `FiberUnavailableError`, JSON-RPC error maps to `FiberRpcError`, params never logged) with a stub HTTP server in `server/test/unit/rpc.test.ts` [FR-049]
- [ ] T046 [P] [US3] Tests for the version check (exact match, `0.10.1-rc1` refused, unreachable, usability change callback) in `server/test/unit/version.test.ts` [FR-047]

### Implementation for User Story 3

- [ ] T047 [P] [US3] Implement `ALLOWED_METHODS` in `server/src/fiber/allowlist.ts` and `toHex`, `fromHex` in `server/src/fiber/hex.ts` [FR-049]
- [ ] T048 [US3] Implement `rpcCall`, `NodeRef`, `setNodeUrlResolver`, typed errors and call logging in `server/src/fiber/rpc.ts` per contracts/fiber-infrastructure.md [FR-049]
- [ ] T049 [US3] Implement `checkNode`, `isUsable`, `usabilitySnapshot`, `onUsabilityChange` in `server/src/fiber/version.ts` (in memory registry per data-model.md Node usability registry) [FR-047]
- [ ] T050 [US3] Call the version check for the hub and every known node in `server/src/main.ts` before listening, and make payment entry points throw `fiber_unavailable` or `fiber_version_mismatch` through a `requireUsable(node)` guard exported from `server/src/fiber/version.ts` [FR-047, FR-048]
- [ ] T051 [US3] Write `server/infra/docker-compose.yml` with `api`, `db`, `dakika-hub` (image pinned by tag and digest), `tunnel`, networks `dakika-net` (internal) and `egress`, no published ports, health checks, restart policies and log rotation per contracts/fiber-infrastructure.md [FR-028, FR-045, FR-046, FR-061]
- [ ] T052 [P] [US3] Write `server/infra/fiber/hub.md` (RPC bound inside the network, outbound peers to bottle and bracer, user node peer address, change procedure) [FR-045]
- [ ] T053 [P] [US3] Write `server/infra/firewall.sh` allowing only 22 inbound [FR-051]
- [ ] T054 [P] [US3] Write `.github/workflows/port-check.yml` (every 6 hours and manual, full TCP scan, pass only when 22 is the sole open port, Telegram notice on failure) [FR-050]
- [ ] T055 [US3] Record the hub and cloudflared image digests, run the hub on the VPS per `docs/7. build-steps/01-environment-setup.md` sections 3a and 4, and confirm `node_info` reports 0.10.1 through the transport (owner F, day 1) [FR-045, FR-047]
- [ ] T056 [P] [US3] Integration test that the version check passes against a fiber-forge node in `server/test/fiber/version.fiber.test.ts` [FR-052]

**Checkpoint**: Hosted hub is up, only SSH is open, the API refuses wrong versions.

---

## Phase 5: User Story 1 - Run the whole product locally from the README (Priority: P1)

**Goal**: A stranger runs the stack, seeds it and passes the local smoke test in under 30 minutes.

**Independent Test**: quickstart.md Scenarios 1 and 2.

### Implementation for User Story 1

- [ ] T057 [P] [US1] Write `server/scripts/forge-env.sh` (reads fiber-forge's node list, writes `FIBER_HUB_RPC_URL` and the local node map into `server/.env`, warns if the image is not `v0.10.1`) [FR-052]
- [ ] T058 [P] [US1] Implement `server/scripts/env-check.ts` behind `pnpm env:check` [FR-073]
- [ ] T059 [US1] Implement the seed runner `registerSeed` and refusal on hosted environments in `server/src/db/seed.ts`, with a platform step that only checks the database is migrated [FR-072]
- [ ] T060 [US1] Implement the smoke runner `registerSmokeStep` and result table in `server/scripts/smoke.ts` and the platform steps (`livez`, `envelope`, `health`, `tls`, `cors`) in `server/scripts/smoke/platform.ts` [FR-056]
- [ ] T061 [US1] Wire `pnpm dev:all` in the root `package.json` to start local Postgres, the API and the client together [FR-071]
- [ ] T062 [US1] Rewrite the run section of `README.md` with prerequisites, fiber-forge pinning, `forge:env`, `dev:all`, migrate, seed, test and smoke commands, and troubleshooting for version mismatch and port clashes [FR-071]
- [ ] T063 [US1] Fresh machine test by a teammate who did not write the setup, timed, with fixes folded back into `README.md` (record the time in the pull request) [FR-071, SC-001]

**Checkpoint**: Local development is self serve for every teammate.

---

## Phase 6: User Story 4 - Ship safely to the hosted testnet every day (Priority: P1)

**Goal**: CI gates, secret scanning, client auto deploy, one command API deploy with record, rollback and freeze guard.

**Independent Test**: quickstart.md Scenarios 11 and 12.

### Implementation for User Story 4

- [ ] T064 [P] [US4] Write `.github/workflows/ci.yml` with jobs `lint`, `typecheck`, `test-client`, `test-server` (Postgres 18.7 service, migrate, drizzle-kit check, no new generated migration), `openapi-drift`, `build-client`, `lighthouse`, `secret-scan` per contracts/scripts-and-pipelines.md [FR-035, FR-053]
- [ ] T065 [P] [US4] Write `client/lighthouserc.json` with the URLs and assertions in contracts/client-foundation.md [FR-054]
- [ ] T066 [P] [US4] Implement `client/scripts/check-public-env.ts` and run it before `next build` [FR-010]
- [ ] T067 [P] [US4] Write `.github/workflows/nightly.yml` (`fiber-integration` with fiber-forge, `hosted-smoke`, Telegram notice on failure) [FR-055, FR-056]
- [ ] T068 [US4] Turn on branch protection for `main` (all `ci.yml` jobs required, one approval, linear history) and GitHub secret scanning push protection, and note both in `README.md` [FR-053, FR-065]
- [ ] T069 [US4] Create the Vercel project rooted at `client/`, add `dakika.codewitheugene.top` per `docs/7. build-steps/01-environment-setup.md` section 3a, set client environment variables, and enable preview deployments [FR-057]
- [ ] T070 [P] [US4] Write `server/Dockerfile` on `node:26.14.0-bookworm-slim` (pnpm install with frozen lockfile and production deps only, `GIT_SHA` build arg, non root user, `CMD node --import ./instrument.mjs src/main.ts`) [FR-058]
- [ ] T071 [US4] Implement `server/scripts/deploy.sh` (freeze guard, build tagged by SHA, active sessions confirmation from `/health`, migrations in a one off container, restart `api` only, smoke, deploy record JSON line) per contracts/scripts-and-pipelines.md [FR-058, FR-062]
- [ ] T072 [P] [US4] Implement `server/scripts/rollback.sh` and a test `server/test/unit/deploy-scripts.test.ts` that fails if either script mentions `hub`, `fnn-` or `dakika-hub` [FR-058, FR-059]
- [ ] T073 [US4] Create the Cloudflare Tunnel `dakika-api`, route `api.dakika.codewitheugene.top` to `http://api:8080`, store `TUNNEL_TOKEN` in the vault and `/srv/dakika/server/.env`, and verify `/livez` over HTTPS and a WebSocket upgrade through the tunnel [FR-060]
- [ ] T074 [P] [US4] Write the secret rotation runbook `server/infra/secrets.md` covering every secret in contracts/configuration.md (where it lives, who rotates, steps, impact) and the leak procedure [FR-011, FR-013, FR-065]
- [ ] T075 [US4] Document the expand then contract migration rule and the deploy and rollback commands in `README.md` [FR-059, FR-071]
- [ ] T107 [US4] Document the two step freeze of DR-050 in `README.md` (feature freeze 12:00 Nairobi 17 December with fixes only, full freeze at the `v1.0.0-hackathon` tag with `touch /srv/dakika/FROZEN` and Vercel production deploys from `main` turned off, later work in the separate `dakika` repository and `next` deployment) per contracts/scripts-and-pipelines.md [FR-062]

**Checkpoint**: Daily deploys to the hosted testnet are routine and safe.

---

## Phase 7: User Story 5 - Features publish domain events and run background jobs reliably (Priority: P1)

**Goal**: Transactional event publishing with at least once delivery per subscriber, a job registry, and single leader scheduling.

**Independent Test**: quickstart.md Scenarios 6 and 7.

### Tests for User Story 5

- [ ] T076 [P] [US5] Database tests for the bus (rollback publishes nothing, invalid payload throws before insert, independent subscriber retries, exactly one `event_deliveries` row per subscriber, delivery after a simulated crash) in `server/test/db/events.test.ts` [FR-040 to FR-042, SC-010]
- [ ] T077 [P] [US5] Database tests for leader election (one leader, failover within 10 seconds, `onLeader` stop callback on lock loss) in `server/test/db/leader.test.ts` [FR-037]
- [ ] T078 [P] [US5] Unit test comparing the event catalogue (types and `visibility`) with the master map's domain events table and internal events list, and asserting the `webhooks` subscriber cannot subscribe to an internal type, in `server/test/unit/event-catalog.test.ts` [FR-041]

### Implementation for User Story 5

- [ ] T079 [P] [US5] Define `domain_events` and `event_deliveries` in `server/src/events/schema.ts` per data-model.md DomainEvent (`id`, `type`, `version`, `occurred_at`, `data`, `subject_id`, `correlation_id`, `livemode`) and EventDelivery (`event_id`, `subscriber`, `delivered_at`), and generate the migration in `server/src/db/migrations/` [FR-040]
- [ ] T080 [P] [US5] Implement the catalogue with the sixteen public master map types, the internal types (`account.deletion_scheduled`, `account.deletion_cancelled`, `account.deleted`, `account.suspended`, `report.created`, `endpoint.test`, `money.*`), their owners and `visibility` in `server/src/events/catalog.ts`, and the envelope types in `server/src/shared/events.ts` [FR-041, FR-043]
- [ ] T081 [US5] Implement the pg-boss lifecycle (`pgboss` schema, start after module load, graceful stop) in `server/src/jobs/runner.ts` [FR-036]
- [ ] T082 [US5] Implement `registerJob`, `enqueue` (with `tx`) and `jobStatus` in `server/src/jobs/registry.ts` per contracts/jobs.md [FR-036, FR-038]
- [ ] T083 [US5] Implement leader election with `onLeader` and `isLeader` in `server/src/platform/leader.ts`, and make only the leader call `boss.schedule` [FR-037]
- [ ] T084 [US5] Implement `publish`, `subscribe`, `listEvents`, `getEvent`, `retryFailedDelivery` in `server/src/events/bus.ts` per contracts/domain-events.md (DomainEvent.data validated against the catalogue, EventDelivery.subscriber pattern enforced, internal types refused for the `webhooks` subscriber) [FR-040 to FR-044]
- [ ] T085 [P] [US5] Implement the `events.prune` job (90 days) in `server/src/events/prune.ts` [FR-044]
- [ ] T086 [US5] Report jobs that exhaust retries to the log and Sentry in `server/src/jobs/runner.ts` [FR-038]
- [ ] T087 [US5] Implement `pnpm jobs:run <name> [payload]` in `server/scripts/jobs-run.ts` using `enqueue` and waiting for completion [FR-036]
- [ ] T088 [US5] Implement graceful shutdown (drain with `maintenance` responses, WebSocket close 1012, 30 second limit, stop pg-boss and release the leader lock) in `server/src/platform/shutdown.ts` and call it from `server/src/main.ts` [FR-039]

**Checkpoint**: 008, 009, 010, 011, 012 and 013 can register jobs and subscribers.

---

## Phase 8: User Story 7 - Every screen is ready for more languages (Priority: P2)

**Goal**: next-intl wired with one English catalogue, copy check, pseudo locale test.

**Independent Test**: quickstart.md Scenario 14.

**Note**: Scheduled on day 1 with the client scaffold even though it is P2, so no feature ever hard codes strings.

### Tests for User Story 7

- [ ] T089 [P] [US7] Pseudo locale and fallback test (every visible string changes, missing key falls back to English, missing English key fails) in `client/tests/unit/i18n.test.tsx` [FR-066, FR-068, SC-009]
- [ ] T090 [P] [US7] Test for the copy check (banned word fails with the key name, allow listed small print passes, `ops` namespace and `forEngineers` keys pass per DR-038) in `client/tests/unit/check-copy.test.ts` [FR-069]

### Implementation for User Story 7

- [ ] T091 [US7] Configure next-intl without routing in `client/i18n/request.ts`, `client/i18n/locales.ts` and the plugin in `client/next.config.ts`, with `onError` throwing on missing English keys in development and test [FR-066, FR-068]
- [ ] T092 [P] [US7] Create `client/messages/en.json` with the namespaces in contracts/client-foundation.md and the `errors.*` messages from contracts/error-envelope.md, plus `client/messages/allowlist.json` [FR-066, FR-070]
- [ ] T093 [P] [US7] Implement `client/scripts/check-copy.ts` with the DR-038 exemptions and add it to `pnpm lint` [FR-069]
- [ ] T094 [US7] Use the catalogue and locale aware formatting in the shells and shared states from T018 and T041 [FR-066, FR-067]

---

## Phase 9: User Story 6 - Recover from failure without losing money records (Priority: P2)

**Goal**: Daily database backups with an off server copy, Fiber data backup guard, restore drill.

**Independent Test**: quickstart.md Scenario 13.

### Implementation for User Story 6

- [ ] T095 [P] [US6] Write `server/infra/backup/pg-backup.sh` (dump, 14 day prune, heartbeat ping, non zero exit on failure) and the host cron entry in `server/infra/backup/README.md` [FR-063]
- [ ] T096 [P] [US6] Write `server/infra/backup/pg-restore.sh` (restore to a new database by default, `--replace-live` with confirmation) [FR-063]
- [ ] T097 [P] [US6] Write `server/infra/backup/fiber-backup.sh` (refuses while the container runs, timestamped copy, restore warning text) [FR-064]
- [ ] T098 [US6] Enable the VPS provider's automated encrypted backups, confirm they include `/srv/dakika/backups`, and record the provider and schedule as a decision request for `docs/7. build-steps/04-spikes-and-decisions.md` [FR-063]
- [ ] T099 [US6] Run and time the restore drill from quickstart.md Scenario 13 before the feature freeze at 12:00 Nairobi on 17 December and record the result in the pull request [FR-063, SC-006]

---

## Phase 10: User Story 8 - Mainnet profile defined but locked (Priority: P3, Later)

**Goal**: The mainnet profile rules exist and are tested, and a mainnet start is refused.

**Independent Test**: quickstart.md Scenario 2 step 3, and the config test below.

- [ ] T100 [P] [US8] Configuration tests for every profile (required, forbidden, placeholder rejection on testnet, mainnet lock, mainnet rules evaluated with the lock lifted in the test) in `server/test/unit/config.test.ts` [FR-006, FR-007, FR-009]

---

## Phase 11: Polish & Cross-Cutting Concerns

- [ ] T101 [P] Grep a full day of hosted logs for secret patterns, sign in codes, email addresses and preimages before the feature freeze, and record the result in the pull request [SC-003]
- [ ] T102 [P] Measure CI duration over the last 20 runs and trim jobs if fewer than 9 in 10 finish within 10 minutes [SC-008]
- [ ] T103 Run every scenario in quickstart.md on the hosted stack, time the hosted client and API deploys, and tick them in the pull request [SC-002, SC-004, SC-005, SC-006, SC-007, SC-010]
- [ ] T104 [P] Prepare the remaining requested changes to shared files listed in `docs/specs/001-platform-foundations/analysis.md` (master map Constants paragraph pointing at `docs/specs/constants.md`, `/livez` and `/hooks` in the API surface table, Node 26.14.0 and pnpm 12.26.0 in `server/README.md` and `docs/7. build-steps/01-environment-setup.md`) as one pull request for the master map owner [FR-001, FR-008]

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup. Blocks every story.
- **US2 (Phase 3)**: Depends on Foundational. Every other feature depends on it, so it goes first.
- **US3 (Phase 4)**: Depends on Foundational. T055 (hub on the VPS) can start on day 1 in parallel with Setup because it is infrastructure work by F.
- **US1 (Phase 5)**: Depends on US2 (smoke checks the envelope) and US3 (forge env and version check).
- **US4 (Phase 6)**: CI (T064 to T068) can start right after Setup. Deploy (T070 to T073) depends on US3's compose file.
- **US5 (Phase 7)**: Depends on US2 (correlation ids, errors). Must land before 008 starts deposits on day 6.
- **US7 (Phase 8)**: Depends on Foundational T018. Done on day 1 with the client scaffold.
- **US6 (Phase 9)**: Depends on US4 (hosted stack). Drill before 17 December.
- **US8 (Phase 10)**: Depends on T010 only.
- **Polish (Phase 11)**: After all stories.

### User Story Dependency Graph

```
Setup ─► Foundational ─┬─► US2 ─┬─► US1
                       │        ├─► US5 ─► (008, 009, 010, 011, 012, 013)
                       ├─► US3 ─┤
                       │        └─► US4 (deploy part) ─► US6
                       ├─► US4 (CI part)
                       ├─► US7
                       └─► US8
```

### Within Each User Story

- Tests are written first and fail before the implementation.
- Shared modules before platform plugins, plugins before routes.
- Each story is finished and validated with its quickstart scenario before moving on.

### Parallel Opportunities

- T002 to T008 in Setup.
- T011, T012, T013, T015, T018, T019, T020 in Foundational.
- In US2, all tests T021 to T025 and T105 together, then T026 to T029 together, then T033 to T035 and T038 to T042 together.
- US3 infrastructure files (T051 to T054) in parallel with the transport code (T047 to T049).
- US4 CI files (T064 to T067) in parallel with US2 work.

---

## Parallel Example: User Story 2

```bash
# Tests first, together
Task: "Property tests for money in server/test/unit/money.test.ts"
Task: "Tests for ids in server/test/unit/ids.test.ts"
Task: "Tests for error mapping in server/test/unit/errors.test.ts"
Task: "Redaction tests in server/test/unit/redaction.test.ts"

# Shared modules, together
Task: "Implement server/src/shared/ids.ts"
Task: "Implement server/src/shared/money.ts"
Task: "Implement server/src/shared/errors.ts"
Task: "Implement server/src/shared/pagination.ts"
```

## Parallel Example: User Story 3

```bash
Task: "Write server/infra/docker-compose.yml"
Task: "Write server/infra/firewall.sh"
Task: "Write .github/workflows/port-check.yml"
Task: "Implement server/src/fiber/hex.ts and allowlist.ts"
```

---

## Implementation Strategy

### MVP first, aligned with `docs/7. build-steps/03-day-by-day-plan.md`

1. **Day 1 (Fri 4 Dec).** W does Setup, Foundational, US7 and the CI part of US4 (T064 to T066), so "repo builds, CI running tests" is true by evening. F does T055 (hub on the VPS, tunnel T073) and T051 to T053.
2. **Day 2 (Sat 5 Dec).** US2 complete (004 needs the envelope and ids for sign in), US3 transport and version check (spike D1 uses them), US1 local stack so both engineers share one setup.
3. **Day 3 (Sun 6 Dec).** First hosted deploy with `deploy.sh` (T070 to T072), port check green.
4. **Day 4 to 5.** US5 events and jobs before 008 needs the no-show job on day 6 and 010 needs events for notifications.
5. **Day 9 to 12.** US1 fresh machine test (T063) with the README work on day 12.
6. **Day 13 to 14.** US6 restore drill and Polish before the feature freeze at 12:00 Nairobi on Thursday 17 December. The freeze guard (T107) is armed at the full freeze when the submission is tagged on 18 December (DR-050).
7. **Later.** US8 test only.

### Incremental Delivery

Each phase leaves the stack runnable. After US2 any feature can build routes. After US3 money features can call Fiber. After US5 asynchronous features can start. US6 and US7 add safety and reach without blocking others.

---

## Notes

- Tasks marked [P] touch different files and have no dependency on incomplete tasks.
- Every FR from FR-001 to FR-073 appears in at least one task.
- Commit after each task or logical group, small pull requests reviewed by one teammate.
