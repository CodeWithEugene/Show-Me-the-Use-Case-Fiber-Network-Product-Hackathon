---

description: "Task list for feature 011, developer platform"
---

# Tasks: Developer platform

**Input**: Design documents from `/specs/011-developer-platform/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required by constitution IV for authentication, API keys and webhook signing, and included where they protect a story (idempotency, embed origin policy, address blocking, OpenAPI drift).

**Organization**: Tasks are grouped by user story. US1 to US4 are hackathon MVP. US5 to US9 are later and are not started before the freeze.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US9)
- Paths follow `plan.md`. Server code in `server/src/developers`, client in `client/app/(developers)` and `client/app/(embed)`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Module skeleton, constants, dependencies

- [ ] T001 Create the module skeleton `server/src/developers/index.ts` that registers routes, bus subscribers and jobs, and import it from `server/src/app.ts` (001 owns `app.ts`, one line)
- [ ] T002 [P] Add the 011 constants from research R26 (`API_VERSION_CURRENT`, `API_RATE_LIMIT_PER_MINUTE`, `API_AUTH_FAILURE_LIMIT_PER_MINUTE`, `API_MAX_BODY_KB`, `API_KEYS_MAX_PER_ACCOUNT`, `API_KEY_LAST_USED_RESOLUTION_SECONDS`, `IDEMPOTENCY_TTL_HOURS`, `SESSION_LINK_DEFAULT_TTL_MINUTES`, `SESSION_LINK_MAX_TTL_MINUTES`, `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT`, `WEBHOOK_TIMEOUT_SECONDS`, `WEBHOOK_RETRY_DELAYS`, `WEBHOOK_LOG_RETENTION_DAYS`, `WEBHOOK_LOG_BODY_BYTES`, `WEBHOOK_SIGNATURE_TOLERANCE_SECONDS`, `EMBED_ORIGINS_MAX_PER_KEY`) to the zod config in `server/src/config.ts` and placeholders to `server/.env.example`
- [ ] T003 [P] Add `standardwebhooks@1.4.1` and `@fastify/rate-limit@11.3.0` to `server/package.json` (pinned stack), and `fumadocs-openapi@12.6.10` to `client/package.json` if 001 did not
- [ ] T004 [P] Register the prefixes `key_`, `whe_`, `evt_` (existing) and the new `sln_` and `whd_` in `server/src/shared/ids.ts` (001 owns the registry, prefixes registered by DR-004)
- [ ] T005 [P] Add `server/src/developers` to the module boundary rules in `server/eslint.config.mjs` so it cannot import `server/src/fiber` (constitution II)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tables, the `/v1` plugin, key auth, idempotency, serializers and OpenAPI generation that every story needs

**CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Define `api_keys`, `embed_configs`, `session_links`, `idempotency_records`, `webhook_endpoints`, `webhook_deliveries` with every constraint and index in data-model.md, citing data-model.md ApiKey.name, ApiKey.mode, ApiKey.scope, ApiKey.secret_hash, ApiKey.state, EmbedConfig.allowed_origins, EmbedConfig.default_theme, SessionLink.client_reference_id, SessionLink.metadata, SessionLink.suggested_cap_minutes, SessionLink.rate_per_minute_at_creation, SessionLink.state, SessionLink.expires_at, SessionLink.session_id (unique), IdempotencyRecord.idempotency_key, IdempotencyRecord.fingerprint, IdempotencyRecord.state, IdempotencyRecord.expires_at, WebhookEndpoint.url, WebhookEndpoint.description, WebhookEndpoint.state, WebhookEndpoint.disabled_reason, WebhookDelivery.state, WebhookDelivery.attempt_count and WebhookDelivery.attempts, plus `webhook_deliveries (endpoint_id, event_id)` unique, in `server/src/db/schema/developers.ts`, re-export from `server/src/db/schema.ts`, and generate the migration under `server/src/db/migrations/`
- [ ] T007 [P] Implement secret helpers (generate `dk_test_` plus 43 base62 from 32 bytes, SHA-256 hex, `last4`, the scanner pattern, `whsec_` generation) in `server/src/developers/keys/secret.ts` (research R4, contracts/api-keys.md)
- [ ] T008 [P] Unit test the secret helpers (length, alphabet, prefix, uniqueness over 10 000 draws, hash stability, pattern rejects `dk_live_` when live is off) in `server/test/developers/secret.test.ts`
- [ ] T009 Implement bearer authentication and the scope guard following the algorithm in contracts/api-keys.md (query key rejection, `api_key_missing`, `api_key_malformed`, `live_mode_unavailable`, hash lookup with `timingSafeEqual`, revoked and expired, 004 developer capability and suspension, scope check, throttled `last_used_at` and `request_count`) in `server/src/developers/v1/auth.ts`
- [ ] T010 [P] Test authentication and scopes, one case per error code in contracts/README.md 401 and 403 rows, and that `last_used_at` is written at most once per `API_KEY_LAST_USED_RESOLUTION_SECONDS`, in `server/test/developers/auth.test.ts`
- [ ] T011 Implement the `/v1` Fastify plugin with prefix `/v1`, zod type provider, `Dakika-Version` check and echo (`invalid_version`), body limit `API_MAX_BODY_KB` (`body_too_large`), `parameter_unknown` for extra fields, removal of cross origin headers and 403 `browser_requests_not_allowed` on preflight, `@fastify/rate-limit` keyed by key id with `enableDraftSpec`, the per address auth failure limiter, `doc_url` on errors, and 001's error envelope and `X-Request-Id` in `server/src/developers/v1/plugin.ts`
- [ ] T012 [P] Test rate limit headers, 429 with `Retry-After`, version echo and rejection, and the preflight refusal in `server/test/developers/rate-limit.test.ts`
- [ ] T013 Implement idempotency (fingerprint of method, path and canonical JSON, claim with `ON CONFLICT DO NOTHING`, replay with `Idempotent-Replayed: true`, `idempotency_key_required`, `idempotency_key_invalid`, `idempotency_key_reused`, `idempotency_request_in_progress`, release on 5xx, scope per `user_id`, `expires_at` from `IDEMPOTENCY_TTL_HOURS`) as a route option in `server/src/developers/v1/idempotency.ts`
- [ ] T014 [P] Test idempotency (10 identical retries create one object, different body gives 400, concurrent request gives 409, 500 is not stored, expiry after TTL with a controlled clock) in `server/test/developers/idempotency.test.ts` (SC-011)
- [ ] T015 [P] Define zod schemas for every object, list and error in contracts/openapi-v1.yaml in `server/src/developers/v1/schemas.ts`, and serializers that add `object` and `livemode: false`, serialise amounts with 001's money helpers and never include email addresses in `server/src/developers/v1/objects.ts` (FR-016, FR-025, FR-026)
- [ ] T016 [P] Implement `invalid_cursor` on top of 001's `server/src/shared/pagination.ts` for account scoped lists and the `{ object: "list", data, has_more, url }` wrapper in `server/src/developers/v1/objects.ts`, with tests in `server/test/developers/pagination.test.ts`
- [ ] T017 Add pino redaction paths for `req.headers.authorization`, `webhook-signature`, `secret`, `secret_sealed` and log `key_id` on `/v1` requests, extending 001's list in `server/src/platform/logger.ts` (FR-080)
- [ ] T018 Write `server/scripts/openapi-public.ts` that builds the app, keeps `/v1` paths with the `/v1` prefix stripped from path keys, sets `servers` to `https://api.dakika.codewitheugene.top/v1`, adds `bearerAuth` and the `webhooks` section from the catalogue schemas, and writes `server/openapi/public-v1.json`, plus a `pnpm openapi:public` script in `server/package.json` (research R10, FR-072)
- [ ] T019 [P] Add the drift check (regenerate and `git diff --exit-code server/openapi/public-v1.json`) to `.github/workflows/ci.yml` and a test that every operation has a 4xx response and an example in `server/test/developers/openapi.test.ts` (SC-006)
- [ ] T020 [P] Create the public service stub with the signatures in contracts/services.md in `server/src/developers/service.ts`
- [ ] T021 Implement `closeAccount`, `exportForUser` and `eraseForUser` (revoke keys, disable endpoints with `account_closed`, cancel open links) and register them with 004's deletion and suspension hooks (suspension is requested by operators through 012) in `server/src/developers/service.ts` (FR-012)

**Checkpoint**: `/v1` answers with envelopes, headers and auth. Stories can start.

---

## Phase 3: User Story 1 - Get a test key and make a first API call (Priority: P1) MVP

**Goal**: Developer access, key creation shown once, list, revoke, last used, and the read endpoints

**Independent Test**: quickstart.md Scenarios 1 and 2

### Tests for User Story 1

- [ ] T022 [P] [US1] Integration test the keys App API (create returns the secret once and never again, `key_limit_reached` at `API_KEYS_MAX_PER_ACCOUNT`, revoke is idempotent and immediate, `developer_required` without the capability, audit entries written) in `server/test/developers/keys.test.ts`
- [ ] T023 [P] [US1] Integration test the read endpoints against seeded 004 to 009 data (account, tutor and `not_a_tutor`, balance, rooms, sessions with filters, receipt totals equal line sums, bookings, visibility only for participants, no email in any body) in `server/test/developers/v1-reads.test.ts`

### Implementation for User Story 1

- [ ] T024 [US1] Implement key create, list and revoke with the active key limit under a row lock, the empty EmbedConfig on create, and audit entries through 012 in `server/src/developers/keys/keys.ts` (FR-002 to FR-008, FR-011)
- [ ] T025 [US1] Add `GET /app/developers/keys`, `POST /app/developers/keys`, `POST /app/developers/keys/{key_id}/revoke` and `GET /app/developers/overview` behind 004's `requireDeveloper()` with `Cache-Control: no-store` in `server/src/developers/keys/routes.ts` (contracts/app-api.md)
- [ ] T026 [P] [US1] Implement `GET /v1/account`, `GET /v1/tutor` and `GET /v1/balance` through 004, 005 and 006 services in `server/src/developers/v1/account.ts` (FR-027, FR-028, FR-038)
- [ ] T027 [P] [US1] Implement `GET /v1/rooms` and `GET /v1/rooms/{room_id}` through 007's service in `server/src/developers/v1/rooms.ts` (FR-029)
- [ ] T028 [P] [US1] Implement `GET /v1/sessions` (filters `room`, `session_link`, `state`, `created[gte]`, `created[lt]`), `GET /v1/sessions/{ses_id}` and `GET /v1/sessions/{ses_id}/receipt` through 007 and 009 services, with `cap_amount` only for the student in `server/src/developers/v1/sessions.ts` (FR-035, FR-036)
- [ ] T029 [P] [US1] Implement `GET /v1/bookings` and `GET /v1/bookings/{bkg_id}` through 008's service in `server/src/developers/v1/bookings.ts` (FR-037)
- [ ] T030 [P] [US1] Build the developer access gate that calls 004's `POST /app/account/developer` with `api_terms` in `client/components/developers/developer-access-gate.tsx` (FR-001)
- [ ] T031 [P] [US1] Build the copy button (Async Clipboard, `aria-label`, sibling `role="status"` bubble, 44 px target) in `client/components/developers/copy-button.tsx` (research R19, MWG copy-button)
- [ ] T032 [P] [US1] Build the secret reveal dialog (native `dialog`, `showModal`, `closedby="none"`, `aria-labelledby`, `autofocus` on copy, single "I have saved my key" close) in `client/components/developers/secret-reveal-dialog.tsx` and the confirm dialog with the safe action focused in `client/components/developers/confirm-dialog.tsx` (FR-004, MWG dialog)
- [ ] T033 [P] [US1] Build the keys table (caption, scroll region with `tabindex="0"`, stacked layout under 600 px via container query, state in words and icons) in `client/components/developers/keys-table.tsx` and the create form (native form, scope radios, errors after interaction) in `client/components/developers/create-key-form.tsx` (FR-006, MWG responsive-table and forms)
- [ ] T034 [US1] Build the keys page with gate, empty, loading, error, list, create, reveal, revoke and limit states using `client/lib/developers/api.ts` and copy keys under `developers.keys.*` in `client/messages/en.json` at `client/app/(developers)/developers/keys/page.tsx` (contracts/ui-routes.md)
- [ ] T035 [US1] Playwright test for create, reveal once, copy, revoke and the 401 after revoke at `client/tests/e2e/developers-keys.spec.ts`

**Checkpoint**: A developer can create a key and read their data. Quickstart Scenarios 1 and 2 pass.

---

## Phase 4: User Story 2 - Create a session link and embed the room (Priority: P1) MVP

**Goal**: `POST /v1/session_links`, the 007 join hook, the `/embed/[sln_id]` route with the per key frame policy and browser messages

**Independent Test**: quickstart.md Scenarios 3 and 4

### Tests for User Story 2

- [ ] T036 [P] [US2] Test session links (create with defaults and limits, `not_a_tutor`, `tutor_not_ready`, redeem by first student, rejoin by the same student, `session_link_in_use` for another student, expiry refuses new sessions but not an in use one, completion on `session.ended`, attach to an existing open pair session) in `server/test/developers/session-links.test.ts`
- [ ] T037 [P] [US2] Test the embed policy and `isEmbedAllowed` (exact origin match, port and scheme differences refused, `http://localhost` only in test mode, empty list, revoked key keeps its allowlist, cancelled link returns an empty list, limit `EMBED_ORIGINS_MAX_PER_KEY`) in `server/test/developers/embed-policy.test.ts`

### Implementation for User Story 2

- [ ] T038 [US2] Implement create, `getSessionLinkForRoom`, `redeemSessionLink` with a row lock, completion subscriber `developers_links` on `session.ended`, and the job `developers.session_links_expire` in `server/src/developers/session-links/links.ts` (FR-030 to FR-034, data-model SessionLink states)
- [ ] T039 [US2] Implement `POST /v1/session_links` (write, idempotent, validating data-model.md SessionLink.client_reference_id 1 to 200, SessionLink.metadata limits, SessionLink.suggested_cap_minutes 1 to 600 and SessionLink.expires_at from `expires_in_minutes` 5 to `SESSION_LINK_MAX_TTL_MINUTES`), `GET /v1/session_links` (filters `state`, `client_reference_id`) and `GET /v1/session_links/{sln_id}` with `url` on `https://dakika.codewitheugene.top/r/{slug}?link=` and `embed_url` on `https://dakika.codewitheugene.top/embed/` in `server/src/developers/v1/session-links.ts`
- [ ] T040 [US2] Coordinate with 007 to call `redeemSessionLink` inside its join transaction, store `session_link_id` on Session, prefill the cap from `suggested_cap_minutes`, and show link errors on `/r/[slug]` (change lands in `server/src/sessions/service.ts` and `client/app/r/[slug]/page.tsx`, owned by 007, tracked here)
- [ ] T041 [US2] Implement allowlist read and update with origin normalisation and `isEmbedAllowed` in `server/src/developers/embed/embed.ts`, and `GET /app/developers/embed`, `PUT /app/developers/keys/{key_id}/embed` and the public `GET /app/embed/{sln_id}/policy` in `server/src/developers/embed/routes.ts` (FR-058, FR-065)
- [ ] T042 [US2] Add the `/embed/*` branch to `client/proxy.ts` that fetches the policy without cache, sets `frame-ancestors` from the allowlist without `X-Frame-Options`, and falls back to `frame-ancestors 'none'`, coordinated with 014's global headers (FR-059, research R15)
- [ ] T043 [P] [US2] Implement the message envelope builder and types, sending only with `window.parent.postMessage(msg, embedOrigin)` and never registering a `message` listener, in `client/lib/developers/embed-messages.ts`, with a unit test that no payload contains personal fields in `client/tests/unit/embed-messages.test.ts` (FR-061, FR-062)
- [ ] T044 [US2] Build the `(embed)` bare layout with `color-scheme` from `theme` and the testnet banner in `client/app/(embed)/layout.tsx` (MWG component-specific-light-dark-theme)
- [ ] T045 [US2] Build the embed page that validates `embed_origin`, renders the not allowed, expired, completed, in use, tutor not ready, sign in and sign in blocked states, embeds 007's session components in the compact layout, posts `dakika.*` messages from 007's session store and `dakika.resize` from a `ResizeObserver`, and always shows "Open in a new tab" in `client/app/(embed)/embed/[sln_id]/page.tsx` (FR-057, FR-060, FR-063, FR-064)
- [ ] T046 [US2] Coordinate with 004 for the embed session (`context: "embed"`, cookie `SameSite=None; Secure; HttpOnly; Partitioned`, bound to the link) and with 007 for the WebSocket check through `isEmbedAllowed` (changes in 004 and 007 modules, tracked here, research R17)
- [ ] T047 [P] [US2] Build the embed settings page with one form per key, origin list add and remove, theme select and a copyable iframe snippet in `client/components/developers/embed-origins-form.tsx` and `client/app/(developers)/developers/embed/page.tsx`
- [ ] T048 [P] [US2] Create the static demo host page that embeds a link and shows paid minutes from messages using the host listener in contracts/embed.md in `client/examples/acme-bootcamp/index.html`
- [ ] T049 [US2] Playwright test that the embed renders on an allowlisted origin, is refused on a foreign origin and after the origin is removed, that inbound messages change nothing, and that "Open in a new tab" continues the link, at `client/tests/e2e/embed-origin.spec.ts` (SC-007)

**Checkpoint**: The embed demo works on the Acme page. Quickstart Scenarios 3 and 4 pass.

---

## Phase 5: User Story 3 - Receive signed minute paid webhooks (Priority: P1) MVP

**Goal**: Endpoints, Standard Webhooks signing, fan out from the bus, delivery job with retries, delivery log, test event

**Independent Test**: quickstart.md Scenario 5

### Tests for User Story 3

- [ ] T050 [P] [US3] Test signing and verification with the official `standardwebhooks` library (valid passes, altered body, wrong secret and timestamp older than `WEBHOOK_SIGNATURE_TOLERANCE_SECONDS` fail, header names and `v1,` format) in `server/test/developers/sign-verify.test.ts` (SC-004)
- [ ] T051 [P] [US3] Test the address check (loopback, private, link local, carrier grade NAT, multicast, unique local IPv6, IPv4 mapped private, DNS that changes to a private address) in `server/test/developers/address.test.ts`
- [ ] T052 [P] [US3] Test delivery (2xx succeeds, non 2xx, timeout and redirect fail, schedule follows `WEBHOOK_RETRY_DELAYS` with the same `webhook-id` and fresh timestamp, attempt 8 marks `failed`, disabled or deleted endpoint cancels pending, fan out is idempotent on redelivered `evt_`, `session.minute_paid` only from confirmed paid events, internal events such as `account.deleted`, `report.created`, `money.treasury_low` and `api_key.created` create no delivery, demo accounts get no delivery) in `server/test/developers/deliver.test.ts` (FR-084, FR-047)
- [ ] T099 [P] [US3] Integration test the endpoint App API (demo account gets 403 `demo_webhooks_disabled` and no row is written, `http` and private addresses refused, `endpoint_limit_reached` at `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT`, secret returned once) in `server/test/developers/endpoints.test.ts` (FR-043, FR-085)

### Implementation for User Story 3

- [ ] T053 [US3] Implement endpoint create (013's `assertNotDemo(usrId, 'create_webhook_endpoint')` first, giving 403 `demo_webhooks_disabled`, then sealed `whsec_` secret through 001's `sealSecret`, returned once), list with last delivery, update, delete with cascade, and the endpoint limit in `server/src/developers/webhooks/endpoints.ts` (FR-043, FR-044, FR-052, FR-085)
- [ ] T054 [P] [US3] Implement the public address check as a `lookup` function using `node:dns` and `node:net` `BlockList` in `server/src/developers/webhooks/address.ts` (FR-049)
- [ ] T055 [US3] Implement the catalogue with payload builders for `session.started`, `session.minute_paid` (`session_minute` object with link reference and metadata), `session.ended` and `endpoint.test`, typed by the schemas in T015, in `server/src/developers/webhooks/catalog.ts` (FR-045, FR-046, contracts/webhooks.md)
- [ ] T056 [US3] Implement the bus subscriber `webhooks` that drops every type not in the public catalogue (DR-044, `endpoint.test` only for its target endpoint), resolves participant accounts with developer access through 007, skips demo accounts, builds the payload once and inserts one delivery per enabled endpoint with `ON CONFLICT DO NOTHING`, then enqueues the job in `server/src/developers/webhooks/fanout.ts` (FR-047, FR-084)
- [ ] T057 [US3] Implement the job `developers.webhook_deliver` (open the secret, sign with `standardwebhooks`, `node:https` request with the address `lookup`, `WEBHOOK_TIMEOUT_SECONDS`, no redirects, record the attempt with a body excerpt of `WEBHOOK_LOG_BODY_BYTES`, schedule the next attempt with `startAfter`) and the job `developers.webhook_prune` in `server/src/developers/webhooks/deliver.ts` (FR-048, FR-050)
- [ ] T058 [US3] Add the App API routes for endpoints, the test event (publishes `endpoint.test` to 001's bus targeted at one endpoint) and the deliveries log in `server/src/developers/webhooks/routes.ts` (FR-051, contracts/app-api.md)
- [ ] T059 [P] [US3] Build the endpoints table and add form (`type="url"`, errors after interaction) in `client/components/developers/endpoints-table.tsx` and `client/components/developers/endpoint-form.tsx`
- [ ] T060 [P] [US3] Build the deliveries table with expandable attempts in `client/components/developers/deliveries-table.tsx`
- [ ] T061 [US3] Build the webhooks list page (with the demo account notice in contracts/ui-routes.md) and the endpoint detail page with secret reveal, enable toggle, send test event and delete confirmation in `client/app/(developers)/developers/webhooks/page.tsx` and `client/app/(developers)/developers/webhooks/[whe_id]/page.tsx`

**Checkpoint**: A verified `session.minute_paid` arrives for every paid minute. Quickstart Scenario 5 passes.

---

## Phase 6: User Story 4 - Learn and build from the developer portal (Priority: P1) MVP

**Goal**: Landing, guides, quickstart, generated API reference, changelog, status link

**Independent Test**: quickstart.md Scenario 6

- [ ] T062 [US4] Configure Fumadocs collections for `content/developers/docs` and `content/developers/changelog` in `client/source.config.ts` (one configuration shared with 003, DR-054) and loaders for docs, api and changelog in `client/lib/developers/source.ts`
- [ ] T063 [US4] Write `client/scripts/generate-api-docs.ts` using fumadocs-openapi `generateFiles` from `../server/openapi/public-v1.json` into `client/content/developers/api/` (git ignored), and run it before `next build` in `client/package.json`, with the in browser request panel turned off (FR-072, FR-086, research R11)
- [ ] T064 [US4] Build the reference route with Fumadocs UI API page components at `client/app/(developers)/developers/api/[[...slug]]/page.tsx` (FR-073)
- [ ] T065 [US4] Build the guides route at `client/app/(developers)/developers/docs/[[...slug]]/page.tsx` with the status link and "Last updated" footer (FR-076)
- [ ] T066 [P] [US4] Write `client/content/developers/docs/quickstart.mdx` following quickstart.md Scenarios 1 to 5 with `curl` first and TypeScript second in Fumadocs tabs, using `https://api.dakika.codewitheugene.top/v1`, part one on the demo logins up to a `dakika.minute_paid` message and part two on the developer's own accounts up to a verified webhook (FR-070)
- [ ] T067 [P] [US4] Write `authentication.mdx`, `errors.mdx` (anchors per code in contracts/README.md), `idempotency.mdx`, `pagination.mdx`, `rate-limits.mdx` and `versioning.mdx` (policy from research R9) in `client/content/developers/docs/` (FR-071, FR-022)
- [ ] T068 [P] [US4] Write `session-links.mdx`, `webhooks.mdx` (verification in TypeScript and Python with official libraries, consumer rules), `embed.mdx` (iframe, allowlist, messages, host listener with `Origin` API and fallback, sign in and new tab fallback) in `client/content/developers/docs/` (FR-071)
- [ ] T069 [P] [US4] Write `sandbox.mdx` (test mode, demo accounts and demo speed, what is simulated, link to `/demo-status`) and `security.mdx` (server side keys, leak response, key pattern, webhook verification, origin checks) in `client/content/developers/docs/` (FR-074, FR-081)
- [ ] T070 [US4] Build the landing page with the honest positioning, the x402 analogy footnote, calls to action, a `curl` sample, three cards, footer links to changelog, status and `/technology`, and the signed in overview card at `client/app/(developers)/developers/page.tsx` (FR-068, FR-077)
- [ ] T071 [P] [US4] Write the first changelog entry for `2026-12-18` in `client/content/developers/changelog/2026-12-18.mdx` and the changelog page with "Breaking" labels at `client/app/(developers)/developers/changelog/page.tsx` (FR-075)
- [ ] T072 [US4] Fill the portal shell with navigation for docs, reference, keys, webhooks, embed and changelog, and the sign in redirect for dashboard routes in `client/app/(developers)/layout.tsx` (FR-069)
- [ ] T073 [P] [US4] Extend the copy check to scan `client/content/developers/**/*.mdx` and `developers.*` message keys for banned words, skipping only 002's `ForEngineers` sections and `*.engineers.*` keys (DR-038), in `client/scripts/check-copy.ts` (FR-026, research R24)
- [ ] T074 [US4] Playwright test that walks both quickstart parts against a local stack (demo pair up to a `dakika.minute_paid` message, a seeded pair that is not demo up to a verified webhook) at `client/tests/e2e/quickstart.spec.ts`

**Checkpoint**: Portal complete. Quickstart Scenario 6 passes. Hackathon MVP is done.

---

## Phase 7: User Story 5 - Manage key lifecycle safely (Priority: P2, Later)

- [ ] T075 [US5] Implement roll with grace (`expires_at` now, 1 h, 24 h, 7 d), copy scope and EmbedConfig, and the job `developers.keys_expire` in `server/src/developers/keys/keys.ts` and `POST /app/developers/keys/{key_id}/roll` in `server/src/developers/keys/routes.ts` (FR-009)
- [ ] T076 [US5] Implement IP allowlists on keys and the `ip_not_allowed` check in `server/src/developers/v1/auth.ts` with tests in `server/test/developers/auth.test.ts` (FR-010)
- [ ] T077 [US5] Add roll and IP allowlist controls to `client/app/(developers)/developers/keys/page.tsx`, and have 010 send the "key created" notice from the `api_key.created` event (DR-030), coordinated with 010
- [ ] T078 [US5] Add a CRC checksum suffix to new keys and apply to GitHub secret scanning as a partner, documented in `client/content/developers/docs/security.mdx`

## Phase 8: User Story 6 - Operate webhooks at scale (Priority: P2, Later)

- [ ] T079 [US6] Implement resend from the log in `server/src/developers/webhooks/routes.ts` and `client/components/developers/deliveries-table.tsx` (FR-053)
- [ ] T080 [US6] Implement auto disable on `410` and after `WEBHOOK_DISABLE_AFTER_DAYS`, emitting an internal event that 010 turns into the "endpoint failing" email (DR-030), in `server/src/developers/webhooks/deliver.ts` with tests in `server/test/developers/deliver.test.ts` (FR-054)
- [ ] T081 [US6] Implement secret rotation with dual signatures for `WEBHOOK_SECRET_ROTATION_HOURS` in `server/src/developers/webhooks/endpoints.ts` and `deliver.ts`, tested in `server/test/developers/sign-verify.test.ts` (FR-055)
- [ ] T082 [US6] Implement event filters and the full catalogue (paused, resumed, bookings, deposits, receipt ready, tutor ready, withdrawal completed) in `server/src/developers/webhooks/catalog.ts` and `fanout.ts` (FR-056)
- [ ] T083 [US6] Implement `/v1/events` through 001's bus read service and `/v1/webhook_endpoints` in `server/src/developers/v1/events.ts` and `server/src/developers/v1/webhook-endpoints.ts` (FR-042)

## Phase 9: User Story 7 - Control sessions and links through the API (Priority: P2, Later)

- [ ] T084 [US7] Implement `POST /v1/sessions/{ses_id}/end` through 007's end service as the tutor in `server/src/developers/v1/sessions.ts` (FR-039)
- [ ] T085 [US7] Implement `POST /v1/session_links/{sln_id}/cancel` in `server/src/developers/v1/session-links.ts` (FR-040)
- [ ] T086 [US7] Implement `POST /v1/booking_links` with 008's booking page in `server/src/developers/v1/booking-links.ts` (FR-041)

## Phase 10: User Story 8 - TypeScript client, script embed, theming (Priority: P3, Later)

- [ ] T087 [US8] Generate `@dakika/node` with `openapi-typescript` and `openapi-fetch` from `server/openapi/public-v1.json`, with an automatic idempotency key on writes, in a new package folder agreed at the time, and document it in `client/content/developers/docs/typescript.mdx` (FR-079)
- [ ] T088 [US8] Build the versioned one line script `client/public/embed/v1/embed.js` that creates the iframe, applies `dakika.resize` and dispatches `dakika:<type>` events (FR-066)
- [ ] T089 [US8] Accept `accent` with a WCAG AA contrast fallback in `client/app/(embed)/embed/[sln_id]/page.tsx` (FR-067)

## Phase 11: User Story 9 - Live mode and connected accounts (Priority: P3, Later)

- [ ] T090 [US9] Specify and build live keys after review, with test and live objects kept apart by `livemode`, in `server/src/developers/keys/` and `server/src/developers/v1/auth.ts` (FR-003 live part)
- [ ] T091 [US9] Specify the tutor approval flow and the connected account header for platforms in a new spec revision before any code

---

## Phase 12: Polish and Cross-Cutting Concerns

- [ ] T092 [P] Add `server/scripts/smoke/developers.ts` (account call, session link create, idempotent replay, rate limit headers) to `pnpm smoke`
- [ ] T093 [P] Emit the internal events `api_key.created`, `webhook_endpoint.created` and `developer.first_api_call` (once per account) with 001's `publish` in `server/src/developers/keys/keys.ts`, `server/src/developers/webhooks/endpoints.ts` and `server/src/developers/v1/auth.ts`, and send the portal client events from 015's taxonomy (`developer_access_enabled`, `docs_search_used`, `code_sample_copied`, `embed_snippet_copied`) with `track()` from `client/lib/analytics.ts` (FR-082)
- [ ] T094 [P] Implement the operator functions `listForOperator`, `revokeKey` and `disableEndpoint` for 012 in `server/src/developers/service.ts` (FR-083)
- [ ] T095 Run axe checks on the portal pages and the embed at 360 px and 320 px in `client/tests/e2e/developers-keys.spec.ts` and `client/tests/e2e/embed-origin.spec.ts`, and add `/developers` to `client/lighthouserc.json` (SC-009, SC-010)
- [ ] T096 Search logs and the error tracker for secrets after the quickstart run, per quickstart.md Scenario 7 (SC-008)
- [ ] T097 Run quickstart.md Scenarios 1 to 7 on the hosted stack and time one outside developer (SC-001, SC-002, SC-003, SC-005)
- [ ] T098 Update `docs/8. submission/submission/08-real-vs-mocked.md` row for the developer platform through 016, and confirm the converge pass for 011
- [ ] T100 [P] Coordinate with 013 so its nightly reset calls `developers.closeAccount` for each demo account, revoking demo keys and cancelling demo links (change lands in 013's reset job, tracked here, FR-085)

---

## Dependencies and Execution Order

### Phase dependencies

- Setup (Phase 1) has no dependencies inside 011. It needs 001's skeleton.
- Foundational (Phase 2) depends on Setup and on 001 (envelope, ids, pagination, bus, jobs, crypto) and 004 (capability). It blocks all stories.
- US1 (Phase 3) needs Phase 2 and read services from 005 to 009.
- US2 (Phase 4) needs Phase 2, US1's key creation (T024, T025) to have a key, and 007's join flow and WebSocket for T040 and T046.
- US3 (Phase 5) needs Phase 2, US1 keys dashboard patterns (T031, T032), and 007 publishing `session.*` events on 001's bus.
- US4 (Phase 6) needs T018 for the reference. Guides can be written in parallel with US1 to US3.
- Later phases (7 to 11) start after the hackathon freeze.
- Polish (Phase 12) runs after US1 to US4.

### Graph

```
Setup ──► Foundational ──► US1 ──┬──► US2 ──┐
                         │       └──► US3 ──┼──► Polish
                         └──► US4 (guides any time, reference after T018) ┘
Later: US5, US6, US7, US8, US9 after the freeze
```

### Within each story

Tests first where listed. Schema before services, services before routes, routes before pages.

## Parallel Example: Foundational and User Story 1

```bash
# Foundational, different files
Task: "T007 secret helpers in server/src/developers/keys/secret.ts"
Task: "T015 schemas and serializers in server/src/developers/v1/schemas.ts and objects.ts"
Task: "T020 service stub in server/src/developers/service.ts"

# US1 read endpoints, one file each
Task: "T026 account, tutor, balance in server/src/developers/v1/account.ts"
Task: "T027 rooms in server/src/developers/v1/rooms.ts"
Task: "T028 sessions and receipt in server/src/developers/v1/sessions.ts"
Task: "T029 bookings in server/src/developers/v1/bookings.ts"

# US1 client components
Task: "T031 copy button", "T032 dialogs", "T033 keys table and form"
```

## Implementation Strategy

### MVP first, matched to the day plan

011 starts after 007 and 008 work end to end (master map). Slots are days 9, 11, 12 and 13 (DR-058).

1. Day 9, Sat 12 Dec. F does Phases 1 and 2 and the US1 server tasks. W does T030 to T034.
2. Day 11, Mon 14 Dec. F does US2 server tasks with 007 (T036 to T041, T046). W does T042 to T049.
3. Day 12, Tue 15 Dec. F does US3 (T050 to T058). W does US3 pages and US4 (T059 to T074). Documentation day already focuses on writing, which suits the guides.
4. Day 13, Wed 16 Dec. Acme page in the video, T092 to T097.
5. Day 14, Thu 17 Dec. Freeze at noon, bugs only.

### Cut order if late (master map)

Keep the embed (US2) and the API reference (T018, T063, T064) first, then the read API (US1), then webhooks (US3). If US3 is cut, the embed's browser messages still show paid minutes in the demo.

### Requirement traceability

| FR | Tasks |
|---|---|
| FR-001 | T030, T009 |
| FR-002 to FR-008 | T007, T009, T024, T025, T032, T033, T034 |
| FR-009, FR-010 | T075, T076, T077 |
| FR-011 | T024, T041, T053 |
| FR-012 | T021 |
| FR-013 to FR-015 | T009, T011, T010 |
| FR-016 | T015 |
| FR-017, FR-018 | T013, T014 |
| FR-019 | T016 |
| FR-020 | T011, T012 |
| FR-021, FR-022 | T011, T067, T071 |
| FR-023, FR-024 | T011, T012 |
| FR-025, FR-026 | T015, T073 |
| FR-027 to FR-029 | T026, T027 |
| FR-030 to FR-034 | T036, T038, T039, T040 |
| FR-035 to FR-038 | T028, T029, T026, T023 |
| FR-039 to FR-042 | T084, T085, T086, T083 |
| FR-043, FR-044 | T053 |
| FR-045, FR-046 | T050, T055 |
| FR-047 | T056 |
| FR-048 to FR-050 | T051, T052, T054, T057 |
| FR-051, FR-052 | T058, T061 |
| FR-053 to FR-056 | T079, T080, T081, T082 |
| FR-057, FR-060, FR-063, FR-064 | T044, T045, T046 |
| FR-058, FR-065 | T037, T041, T047 |
| FR-059 | T042, T049 |
| FR-061, FR-062 | T043, T049 |
| FR-066, FR-067 | T088, T089 |
| FR-068, FR-069 | T070, T072 |
| FR-070 | T066, T074 |
| FR-071 | T067, T068, T069 |
| FR-072, FR-073 | T018, T019, T063, T064 |
| FR-074 | T069 |
| FR-075 | T071 |
| FR-076 | T065, T070 |
| FR-077 | T070 |
| FR-078 | T031, T095 |
| FR-079 | T087 |
| FR-080 | T017, T096 |
| FR-081 | T069, T078 |
| FR-082 | T093 |
| FR-083 | T094 |
| FR-084 | T052, T056 |
| FR-085 | T053, T061, T099, T100 |
| FR-086 | T063 |

## Notes

- Tests marked in each story cover the constitution IV list for this feature (authentication, API keys, webhook signing) plus idempotency and the embed origin policy.
- T040 and T046 change code owned by 007 and 004. They are tracked here so the dependency is visible and are done with those owners.
- Commit after each task or logical group, linking task ids in the pull request.
