# Implementation Plan: Developer platform

**Branch**: `011-developer-platform` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/011-developer-platform/spec.md`

## Summary

Give developers at tutoring agencies, schools and platforms a test mode API, signed webhooks and an embeddable room, documented in a portal at `https://dakika.codewitheugene.top/developers`. The server gains one module, `server/src/developers`, that owns API keys, session links, idempotency records, embed allowlists and webhook endpoints and deliveries. It mounts the public API at `https://api.dakika.codewitheugene.top/v1` as a Fastify plugin with bearer key auth, per key rate limits, a dated version header, required idempotency keys and the shared error envelope, and reads everything else through the owning features' services (004, 006, 007, 008, 009). Webhooks subscribe to 001's event bus and deliver with Standard Webhooks signatures through a pg-boss job with a fixed retry schedule and an address check against server side request forgery. The embed is a client route `/embed/[sln_id]` that renders 007's room in a compact layout, with a per request `frame-ancestors` header set in `client/proxy.ts` from the key's allowlist, and posts browser messages only to the validated host origin. The portal uses Fumadocs for guides and changelog and fumadocs-openapi to render the public OpenAPI document generated from the server's zod route schemas and committed to the repository.

Hackathon slice (US1 to US4). Test keys with read and write scope, the read endpoints, `POST /v1/session_links`, the iframe embed, webhooks for `session.started`, `session.minute_paid`, `session.ended` and `endpoint.test` with retries and a delivery log, and the portal with quickstart, guides, reference and changelog. Everything else (US5 to US9) is specified and planned as later phases.

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node.js 26.14.0, pnpm 12.26.0

**Primary Dependencies**: Server uses fastify 5.12.8, fastify-type-provider-zod 7.0.0, zod 4.6.7, @fastify/swagger 9.9.5, @fastify/rate-limit 11.3.0, standardwebhooks 1.4.1, pg-boss 12.41.0, drizzle-orm 0.45.4, pino 10.4.0, and `node:crypto`, `node:https`, `node:net` from the standard library. Client uses next 16.5.0, react 19.3.1, fumadocs-core and fumadocs-ui 16.19.10, fumadocs-mdx 15.6.5, fumadocs-openapi 12.6.10, tailwindcss 4.3.5, @tanstack/react-query 5.108.4, lucide-react 1.87.0, next-intl 4.16.3. No new dependency outside the pinned stack.

**Storage**: PostgreSQL 18.7 through Drizzle. Tables `api_keys`, `embed_configs`, `session_links`, `idempotency_records`, `webhook_endpoints`, `webhook_deliveries` in `server/src/db/schema/developers.ts`. Domain events are 001's `domain_events` table, read through its bus. Jobs in pg-boss.

**Testing**: Vitest 5.1.2 for unit and database integration tests (key hashing and auth, scopes, idempotency, pagination cursors, rate limit headers, webhook signing and verification with the official library, retry scheduling, address blocking, embed policy). Playwright 1.65.2 for the embed on an allowlisted and a foreign origin, the key reveal dialog, and the quickstart path. Lighthouse CI on `/developers`. An OpenAPI drift check in CI.

**Target Platform**: API on the VPS behind the Cloudflare Tunnel at `api.dakika.codewitheugene.top`. Client on Vercel Pro at `dakika.codewitheugene.top`. Browsers are current Chrome, Edge, Firefox and Safari, mobile first.

**Project Type**: Web application (two packages, `client/` and `server/`).

**Performance Goals**: `/v1` reads under 200 ms at the 95th percentile on the VPS. `session.minute_paid` delivered within 10 seconds of the paid minute at the 95th percentile (SC-003). `/developers` Largest Contentful Paint under 2.5 seconds on a mid range Android phone over 4G (SC-010).

**Constraints**: Secrets never logged or returned twice. No cross origin access to `/v1`. Embed only on allowlisted origins, no money parameters from the host. WCAG 2.2 AA, 360 px (320 px for the embed). No crypto vocabulary. Constants by name from the shared list.

**Scale/Scope**: Pilot and judging scale. Tens of developer accounts, at most `API_KEYS_MAX_PER_ACCOUNT` keys and `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT` endpoints each, one webhook per paid minute (every 15 seconds at demo speed). Thirteen public operations in the hackathon, twenty three in the full outline.

### Constants used

All names come from the registry [`docs/specs/constants.md`](../constants.md) (DR-014). Shared constants read through 007 and 008 data are `TICK_SECONDS`, `DEMO_TICK_SECONDS`, `DEPOSIT_MINUTES`, `HUB_FEE_PPM`. The 011 constants, decided in [research.md R26](research.md#r26-new-constants) and registered under 011, are `API_VERSION_CURRENT`, `API_RATE_LIMIT_PER_MINUTE`, `API_AUTH_FAILURE_LIMIT_PER_MINUTE`, `API_MAX_BODY_KB`, `API_KEYS_MAX_PER_ACCOUNT`, `API_KEY_LAST_USED_RESOLUTION_SECONDS`, `IDEMPOTENCY_TTL_HOURS`, `SESSION_LINK_DEFAULT_TTL_MINUTES`, `SESSION_LINK_MAX_TTL_MINUTES`, `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT`, `WEBHOOK_TIMEOUT_SECONDS`, `WEBHOOK_RETRY_DELAYS`, `WEBHOOK_LOG_RETENTION_DAYS`, `WEBHOOK_LOG_BODY_BYTES`, `WEBHOOK_SIGNATURE_TOLERANCE_SECONDS`, `WEBHOOK_DISABLE_AFTER_DAYS`, `WEBHOOK_SECRET_ROTATION_HOURS`, `EMBED_ORIGINS_MAX_PER_KEY`.

### Dependencies on other features

| Feature | What 011 uses | Interface |
|---|---|---|
| 001 | Error envelope, `X-Request-Id`, ids (`newId`), money serialisation, pagination helper, `sealSecret` and `openSecret`, event bus `subscribe` and read service, job registry, redaction list, OpenAPI generation, route groups | `server/src/shared/*`, `server/src/platform/*`, `server/src/events/bus.ts`, `server/src/jobs/registry.ts` |
| 004 | Session auth for dashboards, developer capability (`requireDeveloper`) with `api_terms` acceptance (DR-034), account deletion and suspension hooks, partitioned embed session (DR-006, requested of 004) | 004 service interface, `POST /app/account/developer` |
| 005 | Tutor profile (slug, subject, rate, currency) | 005 service |
| 006 | Balance read, tutor readiness | 006 service |
| 007 | Rooms, sessions, join with a session link and a `session_link_id` column on Session (requested of 007), WebSocket origin check calls `isEmbedAllowed`, room components for the embed | 007 service, `client/components/session/*` |
| 008 | Bookings read | 008 service |
| 009 | Receipt read | 009 service |
| 010 | Later notices (key created, endpoint failing) | Domain events that 010 consumes (DR-030), never a direct call |
| 012 | Audit log writes, operator views and actions (012 calls `listForOperator`, `revokeKey`, `disableEndpoint`), status page | 012 audit service |
| 013 | Demo accounts for quickstart part one, demo speed flag, `assertNotDemo(usrId, 'create_webhook_endpoint')` guard (DR-045), nightly reset calling `closeAccount` for demo accounts | 013 demo policy service |
| 014 | `api_terms` policy (DR-034), global security headers with the `/embed/[sln_id]` exemption limited to the key's allowlist (DR-051) | 014 policy service, `client/proxy.ts` coordination |
| 015 | Developer funnel facts from 011's internal events, portal client events through `track()` | 015 facts subscriber and `client/lib/analytics.ts` |

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How |
|---|---|---|
| I. Four guarantees | Pass | 011 never initiates, changes or confirms a payment. Session links only attach to 007's join flow, students set their own cap, the room shows the rate before start, and the host page cannot pass money parameters (FR-060, FR-062). `session.minute_paid` is produced only from 007's confirmed paid event (FR-046), so a developer never sees a minute as paid before it is settled (G1). Receipts are read from 009. |
| II. Fiber correctness | Pass | No Fiber RPC from this module. ESLint module boundaries from 001 forbid importing `server/src/fiber` from `server/src/developers`. Amounts stay `bigint` and are serialised by 001's money helpers. |
| III. Honest by default | Pass | Test mode only, `livemode: false` on every object, sandbox notes link to the "What is real in this demo" page, the x402 line is marked as an analogy, no claims of partners or live mode (FR-074, FR-077). Glossary words only, `payment_reference` for the payment hash (FR-026), MDX added to the copy check, technical words only inside 002's `ForEngineers` sections or `*.engineers.*` keys (DR-038). |
| IV. Smallest complete change, tested | Pass | One server module and one client route group. Reuses 001's bus, jobs, crypto, pagination and envelope, Fumadocs for the portal, `standardwebhooks` for signing, standard library for networking. Automated tests for key auth and scopes, idempotency, webhook signing and verification, retry scheduling, address blocking and the embed origin policy (constitution IV lists API keys and webhook signing). Later stories are planned as separate phases and not built. |
| V. Accessible, mobile first, fast | Pass | Modern Web Guidance checked (research R19). Native dialog, forms and responsive tables, copy buttons with live regions, state in words and icons in the embed, 360 px portal and 320 px embed, static docs pages with a Lighthouse budget. |
| VI. Secure and private | Pass with exception | Keys hashed (SHA-256), signing secrets sealed, redaction of headers and secrets, scoped keys, per key rate limits, required idempotency keys, Standard Webhooks signatures, no CORS on `/v1` (DR-052), address blocking on delivery, only public events delivered (DR-044), no webhooks for shared demo accounts (DR-045), `frame-ancestors` allowlist, partitioned embed session. Exception, secrets are shown once to their owner, see Complexity Tracking. Personal data minimised, no emails in API responses or webhooks (FR-025). |
| VII. Documentation is the contract | Pass | `contracts/openapi-v1.yaml` is the design source for route schemas, and the generated `server/openapi/public-v1.json` is checked for drift in CI. Cross feature requests are listed in the consistency review report. |

Post design re-check (after Phase 1). All principles still pass. The design added no payment path, no new dependency and no crypto vocabulary. The single exception stands.

## Project Structure

### Documentation (this feature)

```text
docs/specs/011-developer-platform/
├── plan.md              # This file
├── research.md          # Phase 0 decisions R1 to R26
├── data-model.md        # Entities owned by 011
├── quickstart.md        # Validation scenarios
├── contracts/
│   ├── README.md            # Index and shared rules
│   ├── openapi-v1.yaml      # OpenAPI 3.1 outline of every /v1 operation
│   ├── api-keys.md          # Key format, scopes, lifecycle, permission matrix
│   ├── webhooks.md          # Event catalogue, payloads, signing headers, retries
│   ├── embed.md             # Iframe URL, parameters, browser messages, frame policy
│   ├── app-api.md           # /app/developers/* used by the dashboards, /app/embed policy
│   ├── services.md          # Server service interface for 004, 007, 012
│   └── ui-routes.md         # Portal routes, screens and copy
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── openapi/
│   └── public-v1.json                 # generated public document, committed, drift checked
├── scripts/
│   ├── openapi-public.ts              # filter /v1, servers, webhooks, security scheme
│   └── smoke/developers.ts            # smoke steps for /v1 and a webhook to a local receiver
├── src/
│   ├── config.ts                      # adds the 011 constants (001 owns the file)
│   ├── db/schema/developers.ts        # api_keys, embed_configs, session_links, idempotency_records, webhook_endpoints, webhook_deliveries
│   └── developers/
│       ├── index.ts                   # registers routes, subscriber and jobs
│       ├── service.ts                 # public service for 004, 007, 012 (contracts/services.md)
│       ├── keys/
│       │   ├── secret.ts              # generate, hash, parse, last4
│       │   ├── keys.ts                # create, list, revoke, touchLastUsed, roll (later)
│       │   └── routes.ts              # /app/developers/keys
│       ├── v1/
│       │   ├── plugin.ts              # /v1 prefix, auth, version, rate limit, no CORS, body limit, error mapping
│       │   ├── auth.ts                # bearer parsing, key lookup, scope guard
│       │   ├── idempotency.ts         # fingerprint, claim, replay, release
│       │   ├── objects.ts             # public object serializers (account, tutor, room, session, receipt, booking, balance, session_link)
│       │   ├── schemas.ts             # zod schemas shared by routes, OpenAPI and webhooks
│       │   ├── account.ts             # GET /v1/account, GET /v1/tutor, GET /v1/balance
│       │   ├── rooms.ts               # GET /v1/rooms, /v1/rooms/{id}
│       │   ├── session-links.ts       # POST, GET list, GET one (cancel later)
│       │   ├── sessions.ts            # GET list, GET one, GET receipt (end later)
│       │   └── bookings.ts            # GET list, GET one
│       ├── session-links/
│       │   └── links.ts               # create, redeem (called by 007), complete, expire job
│       ├── embed/
│       │   ├── embed.ts               # allowlist read and write, isEmbedAllowed, policy
│       │   └── routes.ts              # /app/developers/embed, public /app/embed/{sln}/policy
│       └── webhooks/
│           ├── endpoints.ts           # create, list, update, delete, test
│           ├── catalog.ts             # exposed event types and payload builders
│           ├── fanout.ts              # bus subscriber "webhooks", creates deliveries
│           ├── deliver.ts             # job developers.webhook_deliver, sign, send, schedule retry
│           ├── address.ts             # public address check with node:net BlockList
│           └── routes.ts              # /app/developers/webhooks, deliveries log
└── test/developers/
    ├── secret.test.ts
    ├── auth.test.ts
    ├── idempotency.test.ts
    ├── pagination.test.ts
    ├── session-links.test.ts
    ├── v1-reads.test.ts
    ├── rate-limit.test.ts
    ├── sign-verify.test.ts
    ├── deliver.test.ts
    ├── endpoints.test.ts
    ├── address.test.ts
    ├── embed-policy.test.ts
    └── openapi.test.ts

client/
├── proxy.ts                           # adds /embed frame-ancestors branch (014 owns the global headers)
├── source.config.ts                   # Fumadocs collections, adds developers docs and changelog (one configuration shared with 003, DR-054)
├── scripts/
│   ├── generate-api-docs.ts           # fumadocs-openapi generateFiles from ../server/openapi/public-v1.json
│   └── check-copy.ts                  # extended to scan content/developers (001 owns the file)
├── content/developers/
│   ├── docs/                          # index, quickstart, authentication, errors, idempotency, pagination, rate-limits, versioning, webhooks, embed, sandbox, security (.mdx) and meta.json
│   ├── api/                           # generated, git ignored
│   └── changelog/                     # dated entries (.mdx)
├── lib/developers/
│   ├── source.ts                      # Fumadocs loaders for docs, api, changelog
│   ├── api.ts                         # typed calls to /app/developers/*
│   └── embed-messages.ts              # message envelope builder and types
├── app/
│   ├── (developers)/
│   │   ├── layout.tsx                 # portal shell (001 creates, 011 fills)
│   │   └── developers/
│   │       ├── page.tsx               # landing
│   │       ├── docs/[[...slug]]/page.tsx
│   │       ├── api/[[...slug]]/page.tsx
│   │       ├── changelog/page.tsx
│   │       ├── keys/page.tsx
│   │       ├── webhooks/page.tsx
│   │       ├── webhooks/[whe_id]/page.tsx
│   │       └── embed/page.tsx
│   └── (embed)/
│       ├── layout.tsx                 # bare layout, no site chrome, color-scheme from theme
│       └── embed/[sln_id]/page.tsx    # compact room using 007 components
├── components/developers/
│   ├── copy-button.tsx
│   ├── secret-reveal-dialog.tsx
│   ├── confirm-dialog.tsx
│   ├── keys-table.tsx
│   ├── create-key-form.tsx
│   ├── endpoints-table.tsx
│   ├── endpoint-form.tsx
│   ├── deliveries-table.tsx
│   ├── embed-origins-form.tsx
│   └── developer-access-gate.tsx
├── examples/acme-bootcamp/index.html  # static host page for the demo, served from a different origin
├── messages/en.json                   # adds developers.* keys (001 owns the file)
└── tests/
    ├── unit/embed-messages.test.ts
    └── e2e/
        ├── developers-keys.spec.ts
        ├── embed-origin.spec.ts
        └── quickstart.spec.ts
```

**Structure Decision**: Two packages as in 001's plan. All 011 server code lives in `server/src/developers` and its table definitions in `server/src/db/schema/developers.ts`, following the per module schema files used by 007. The client uses 001's `(developers)` route group for the portal and adds an `(embed)` route group with a bare layout for `/embed/[sln_id]` (master route map, DR-051). The embed reuses 007's session components and store instead of a second room UI. The demo host page lives in `client/examples/acme-bootcamp/` and is deployed as a separate static site so it has a different origin.

## Phase 0 and Phase 1 outputs

* [research.md](research.md), 26 decisions, no open clarifications, Modern Web Guidance cited in R15 to R19.
* [data-model.md](data-model.md), six owned tables with constraints, indexes and state machines.
* [contracts/](contracts/README.md), OpenAPI outline, keys, webhooks, embed, App API, service interface, UI routes.
* [quickstart.md](quickstart.md), validation scenarios for every hackathon story.

## Delivery plan against the hackathon days

011's slots are days 9, 11, 12 and 13 (DR-058), after 007 and 008 work end to end (master map build order), so it does not slow the critical path.

| Day | Work |
|---|---|
| Day 9, Sat 12 Dec | Setup and foundation (schema, `/v1` plugin, keys, auth). US1 read endpoints. OpenAPI generation |
| Day 11, Mon 14 Dec | US2 session links and the embed with the frame policy. 007 join hook |
| Day 12, Tue 15 Dec | US3 webhooks (fan out, deliver, retries, log, test event). US4 portal pages, quickstart, reference |
| Day 13, Wed 16 Dec | Acme demo page for the video, quickstart timing with one outside developer, polish |
| Day 14, Thu 17 Dec | Freeze at noon. Bugs only |

Cut order if late, from the master map. Keep the embed and the API reference, then the read API, then webhooks.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Constitution VI, a secret reaches a browser. The API key secret and webhook signing secret are returned once to their owner | A developer cannot use a key they never see. Every API platform shows the secret once | Emailing the key (worse exposure, lands in mail archives). Downloading a file (still reaches the browser and lingers on disk). Never showing it (unusable) |
| `client/proxy.ts` sets a per request `frame-ancestors` header for `/embed` | A cross origin allowlist must be in `frame-ancestors` and cannot be expressed by a static header | A static `frame-ancestors *` with a script check (bypassable, click jacking) |
