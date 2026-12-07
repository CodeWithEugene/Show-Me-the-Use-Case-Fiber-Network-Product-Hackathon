# Research: Developer platform

Decisions for feature 011, each with Decision, Rationale and Alternatives considered. Sources are the master map (`docs/specs/README.md`), the constitution, the sibling specs 001, 004 and 007, the research notes H (tech stack) and I (section 4, developer platform), and Modern Web Guidance (MWG) guides retrieved on 4 December 2026 with `npx -y modern-web-guidance@latest`.

Hosts used throughout, from "Domains and hosting" in `docs/specs/README.md`.

| Host | Role in this feature |
|---|---|
| `https://dakika.codewitheugene.top` | Developer portal (`/developers`), dashboards, embed origin (`/embed/...`), student facing `url` of session links |
| `https://api.dakika.codewitheugene.top` | Public API (`/v1`), App API used by the dashboards (`/app/developers/...`), WebSockets, health |
| `https://status.dakika.codewitheugene.top` | Public status page (012, later) |

---

## R1. Who a key acts for

**Decision**. A key acts only for the account that owns it. Tutor accounts can create session links for their own tutor profile and read their rooms, sessions, receipts, bookings and balance. Student accounts can read their own sessions, receipts, bookings and balance. Platforms acting for many tutors (connected accounts with an approval flow and a `Dakika-Account` header) are US9, later.

**Rationale**. A key can never move or expose anyone else's money, which keeps the hackathon threat model small and honest. It matches the brief ("act on own tutor profile") and the research note's out of scope list (OAuth for platforms). The object shapes are designed so a connected account header can be added later without breaking changes.

**Alternatives considered**. Stripe Connect style connected accounts now (needs consent screens, per tutor scopes and live mode to be meaningful). Organisation accounts with members (no team model exists in 004, and it is not needed to prove the use case).

## R2. How a developer starts a session for a student

**Decision**. A new `SessionLink` entity (`sln_`), owned by 011. `POST /v1/session_links` returns `url` (`https://dakika.codewitheugene.top/r/{slug}?link={sln_id}`) and `embed_url` (`https://dakika.codewitheugene.top/embed/{sln_id}`). The student opens either, signs in, and 007's normal join flow creates the session with the link attached. The first student to start binds the link. 007 stores `session_link_id` on the session and calls 011's `redeemSessionLink` inside its join transaction.

**Rationale**. 007's Session requires a student at creation (007/FR-003) and only the student can fund and pay, so the API cannot create a session directly. The hosted checkout pattern (Stripe Checkout in note I) is the familiar shape for "create something server side, send the payer to a hosted page". A separate entity carries `client_reference_id`, metadata, expiry and idempotency without changing 007's state machine.

**Alternatives considered**. Create a 007 session with no student in a new `invited` state (changes 007's state machine and every guard). Return the plain room URL with query parameters (no expiry, no single use, metadata would be untrusted input from the URL). Let the link freeze the rate (needs a rate override in 007, and the room already shows the current rate before start, so the student never pays a rate they did not see).

## R3. Error format

**Decision**. Use the shared envelope `{ "error": { type, code, message, request_id, param?, doc_url? } }` with `application/json`, not RFC 9457 `application/problem+json`. Add the optional `doc_url` pointing at `https://dakika.codewitheugene.top/developers/docs/errors#<code>`.

**Rationale**. The master map and 001/FR-015 fix one envelope for every surface. Two error formats in one product cost more than RFC 9457's interoperability buys at this stage. The envelope already has a stable machine `type` and `code`, which is what Stripe developers expect.

**Alternatives considered**. RFC 9457 on `/v1` only (two formats, two client parsers, and 001's error handler would need a second serialiser). RFC 9457 everywhere (contradicts the master map).

## R4. API key format and storage

**Decision**. Secret is `dk_test_` plus 43 characters of base62 from 32 random bytes (`node:crypto` `randomBytes`). The record id is `key_` plus 22 base62 characters (001/FR-019). Store `secret_hash` as the SHA-256 hex digest with a unique index and `last4`. Authenticate by hashing the presented secret and looking up the unique hash, then confirm with `timingSafeEqual` on the digests. Keys match the regular expression `^dk_(test|live)_[0-9A-Za-z]{43}$`, published for secret scanning.

**Rationale**. Pinned stack row "API keys". High entropy secrets do not need a slow hash (note H line on hashing), and lookup by hash avoids a prefix scan. A fixed, documented shape lets scanners find leaked keys with few false positives. `dk_live_` is reserved and rejected until live mode.

**Alternatives considered**. Argon2 (slow per request for no gain on 256 bit secrets). A visible lookup prefix plus hash (an extra column and code path that the hash index already covers). A CRC checksum suffix in the GitHub token style (useful for offline validation by scanning partners, deferred to US5 because it changes nothing in the hackathon).

## R5. Scopes

**Decision**. Two scopes, `read` and `write`, where `write` includes `read`. A permission matrix per endpoint is in `contracts/api-keys.md`.

**Rationale**. The brief asks for read and write. The hackathon has one write endpoint. Stripe's restricted keys per resource are powerful but would be a matrix nobody uses yet.

**Alternatives considered**. Per resource scopes (`session_links:write`, `sessions:read`). Later, additive, because scopes are stored as an array.

## R6. Idempotency

**Decision**. `Idempotency-Key` is required on every `POST /v1`. Records are keyed by `(user_id, idempotency_key)`, store a SHA-256 fingerprint of method, path and canonical JSON body, and keep the response status and body for `IDEMPOTENCY_TTL_HOURS`. The first request inserts a row in state `in_progress` with `ON CONFLICT DO NOTHING`. A conflicting in progress row answers 409 `idempotency_request_in_progress`. A different fingerprint answers 400 `idempotency_key_reused`. A completed row replays the response with `Idempotent-Replayed: true`. Responses with status 500 or above delete the row so a retry runs again. An hourly job prunes expired rows.

**Rationale**. Constitution VI requires idempotency keys for writes. Stripe and the IETF idempotency key draft (note I table) give the semantics developers expect. Requiring the header is stricter than Stripe and costs one header in the quickstart, which teaches the habit from the first call.

**Alternatives considered**. Optional header (writes without it could duplicate links on retry). Storing 5xx responses (a transient fault would be replayed for 24 hours). Scope per key instead of per account (rolling a key would break retries in flight).

## R7. Pagination

**Decision**. Use 001's shared cursor pagination (`limit` 1 to 100, default 20, `starting_after`). Responses are `{ object: "list", data, has_more, url }`. Ordering is newest first by `(created_at, id)`. A cursor that the account cannot see answers 400 `invalid_cursor`.

**Rationale**. 001/FR-023 is the product wide rule and `server/src/shared/pagination.ts` already provides it. `ending_before` from Stripe is not needed for any hackathon screen.

**Alternatives considered**. Offset pagination (unstable under inserts). Adding `ending_before` now (requested later if developers ask).

## R8. Rate limits

**Decision**. `@fastify/rate-limit` 11.3.0, registered inside the `/v1` plugin, in memory store, `keyGenerator` returning the authenticated key id, `max` `API_RATE_LIMIT_PER_MINUTE`, `timeWindow` one minute, `enableDraftSpec: true` so responses carry `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` and 429s carry `Retry-After`. A second limiter counts failed authentications per client address (`API_AUTH_FAILURE_LIMIT_PER_MINUTE`), using the client address that 001's `http-security.ts` derives from the Cloudflare Tunnel header. 429 bodies use the shared envelope with type `rate_limited`.

**Rationale**. Pinned stack row. One API process on one VPS (note H says the memory store is enough). Per key limits are what developers reason about.

**Alternatives considered**. Caddy or Cloudflare rate limiting (cannot see key ids, and Cloudflare rules add a second place to configure limits). A Postgres backed store (needed only with several API processes).

## R9. Versioning

**Decision**. Path major `/v1` plus a dated `Dakika-Version` header (Stripe style). The first version is `API_VERSION_CURRENT` = `2026-12-18`, the submission date. Requests without the header use the current version. Responses echo `Dakika-Version`. Webhook payloads carry `api_version`. Additive changes ship without a new version. Breaking changes get a new dated version, a changelog entry flagged "Breaking", and 30 days notice before the old version is removed in test mode.

**Rationale**. Note I table row "Versioning". A date is self explaining in the changelog. With one version, the code is a header check and an echo, no version pinning per account.

**Alternatives considered**. Pinning each account to the version at its first call (useful with many versions, later). Path only versioning (`/v2` for every breaking change is coarse).

## R10. OpenAPI document

**Decision**. Route schemas are zod via `fastify-type-provider-zod` 7.0.0, and `@fastify/swagger` 9.9.5 with the provider's `jsonSchemaTransform` generates the document (001/FR-025). 011 adds `server/scripts/openapi-public.ts`, which builds the app, filters the generated document to paths under `/v1`, strips the `/v1` prefix from path keys, sets `servers` to `https://api.dakika.codewitheugene.top/v1`, adds the `webhooks` section from the event catalogue's zod schemas, adds the security scheme `bearerAuth`, and writes `server/openapi/public-v1.json`. CI runs it and fails on any diff. The outline in `contracts/openapi-v1.yaml` is the design source for the route schemas.

**Rationale**. The spec cannot drift from routes (note H row "OpenAPI generation"). A separate public document keeps App API and Ops routes out of the public reference. Adding `webhooks` in the post processing step avoids depending on whether `@fastify/swagger` merges a top level `webhooks` key.

**Alternatives considered**. Hand written OpenAPI (drifts). `@asteasolutions/zod-to-openapi` (second schema registry). `@fastify/swagger-ui` (the portal renders the document, note H says skip it).

## R11. Reference rendering

**Decision**. `fumadocs-openapi` 12.6.10 `generateFiles` runs in `client/scripts/generate-api-docs.ts` before `next build`, reading `../server/openapi/public-v1.json` and writing MDX under `client/content/developers/api/`, served at `/developers/api/...` with Fumadocs UI's API page components. The generated MDX is not committed, so the committed JSON is the single source. The "try it" playground is off, because `/v1` refuses browser calls (DR-052).

**Rationale**. Pinned stack rows "Docs portal and blog" and "API reference". Reference pages share navigation and search with the guides. The client build reads the committed JSON, so Vercel does not need the API running (note H).

**Alternatives considered**. Scalar `@scalar/nextjs-api-reference` as one route (separate search and styling, a playground that would send real test keys from the browser and need CORS). Redoc (same, and heavier).

## R12. Webhook signing and delivery

**Decision**. Sign with `standardwebhooks` 1.4.1 (`Webhook(secret).sign(msgId, timestamp, payload)`), headers `webhook-id`, `webhook-timestamp`, `webhook-signature`. Secrets are `whsec_` plus base64 of 24 random bytes, sealed with 001's `sealSecret` (authenticated encryption with key versions, 001/FR-012), opened only inside the delivery worker. 011 registers the subscriber `webhooks` on 001's event bus for the exposed types. For each event it resolves the participant accounts through 007, 008 or 009 services, and inserts one `WebhookDelivery` per enabled endpoint with a payload snapshot built by the type's serializer. A pg-boss job `developers.webhook_deliver` sends one attempt, records it, and schedules the next attempt with `startAfter` from `WEBHOOK_RETRY_DELAYS`. Requests use `node:https` with a custom `lookup` that rejects non public addresses using `node:net` `BlockList`, a `WEBHOOK_TIMEOUT_SECONDS` timeout, no redirect following, and `user-agent: Dakika-Webhooks/1`.

**Rationale**. Pinned stack row "Webhooks". Standard Webhooks is what Resend and Svix use, so developers verify with an official library and no custom code (note I). The bus gives at least once delivery with stable `evt_` ids (001/FR-040, FR-042), so 011 needs no event table. Resolving and checking inside `lookup` closes the DNS rebinding gap between a check and the connect. `node:https` and `node:net` are platform features, so no new dependency.

**Alternatives considered**. Svix as a managed service (a second vendor and data processor for three events). Global `fetch` (cannot hook the DNS lookup without adding `undici` as a dependency). A dedicated outbox table in 011 (duplicates 001's bus).

## R13. Retry schedule and failure handling

**Decision**. One immediate attempt, then retries after `WEBHOOK_RETRY_DELAYS` = 5 seconds, 5 minutes, 30 minutes, 2 hours, 5 hours, 10 hours and 10 hours (8 attempts over about 27.6 hours). Each attempt has a fresh timestamp and signature and the same `webhook-id`. After the last failure the delivery is `failed`. Auto disable (410 or `WEBHOOK_DISABLE_AFTER_DAYS` of sustained failure), resend and secret rotation are US6, later.

**Rationale**. This is the schedule the Standard Webhooks reference implementation publishes, which developers using Svix based products already know. The hackathon only needs retries and a visible log.

**Alternatives considered**. About three days of retries as note I suggests (longer than any testnet demo needs and keeps more rows). Exponential backoff with jitter (equivalent in practice, harder to document as a table).

## R14. Event naming and payload

**Decision**. Event types are the master map names (`session.minute_paid`, not `minute.paid`). A cap pause is `session.paused` with `reason: "cap_reached"`. The test event is `endpoint.test`. The body is `{ id, object: "event", type, timestamp, api_version, livemode, data: { object } }`, where `data.object` is the public API object (session, booking) or, for `session.minute_paid`, a `session_minute` object. Payloads carry ids, amounts, states and reasons only (001/FR-043) plus the session link's `client_reference_id` and metadata, which the developer supplied.

**Rationale**. One vocabulary across product, events and API. `data.object` mirrors Stripe and lets the same zod schema serve the reference and the webhook catalogue.

**Alternatives considered**. Note I's `minute.paid` and `cap.reached` (would contradict the master map). Thin events carrying only ids (forces a read call per minute, which defeats the point at demo speed).

## R15. Embed delivery and frame policy

**Decision**. The embed is a client route `/embed/[sln_id]` in its own route group with a bare layout. `client/proxy.ts` (Next 16) handles `/embed/*` only. It calls `GET https://api.dakika.codewitheugene.top/app/embed/{sln_id}/policy` (public, returns the link state and the allowlisted origins of the key that created it), validates `embed_origin` against that list, and sets `Content-Security-Policy: frame-ancestors <origins>` with no `X-Frame-Options`. Every other route keeps `frame-ancestors 'none'` with `X-Frame-Options: DENY` (014 headers). If the link is unknown or the list is empty the response is `frame-ancestors 'none'`. The policy response is not cached, so revoking an origin applies on the next page load.

**Rationale**. MWG `security` §1.4 says cross origin allowlists need `frame-ancestors` and must omit `X-Frame-Options`, since `ALLOW-FROM` is obsolete. Doing it in the proxy is the only place a Next app can set a per request header for a page. Note I warns that money iframes need a strict per account allowlist and must never take payment parameters from the host.

**Alternatives considered**. Serving the embed page from the API server (a second renderer for 007's room). A static `frame-ancestors *` with a JavaScript check of `document.referrer` (bypassable, and click jacking would still be possible on any site). Snapshotting the allowlist on the link (removing an origin would not take effect).

## R16. Browser messages between the embed and the host

**Decision**. The embed posts `{ source: "dakika", version, type, data }` with `window.parent.postMessage(message, embedOrigin)`, where `embedOrigin` is the validated `embed_origin` parameter, never `"*"`. Because the frame ancestors policy only lets allowlisted origins frame the page and the target origin is explicit, a message can only reach the page that the developer allowlisted. The embed registers no `message` listener at all. The embed guide tells hosts to check `event.origin` with `Origin.from(event).isSameOrigin(Origin.from("https://dakika.codewitheugene.top"))` where supported and strict string equality after rejecting `"null"` elsewhere, and to check `event.source === iframe.contentWindow`.

**Rationale**. MWG `security` §1.5 (always set a target origin, validate `event.origin` with strict equality) and MWG `validate-origins` (the `Origin` API is Limited availability, Chrome and Edge 145 and Safari 26.5 but not Firefox, so the guide shows the fallback). Ignoring inbound messages removes the whole class of host to frame attacks, which matches FR-062.

**Alternatives considered**. A `MessageChannel` handshake (more code, only needed for two way commands, none exist). Accepting `dakika.set_theme` from the host (later, if at all, and never money fields).

## R17. Student sign in inside the frame

**Decision**. When the room runs inside `/embed`, sign in uses 004's flow with `context: "embed"`, and 004 sets a separate embed session cookie from `api.dakika.codewitheugene.top` with `SameSite=None; Secure; HttpOnly; Partitioned; Path=/`, bound to the session link and expiring with it. App API calls and 007's WebSocket from the frame send it. 007 accepts it only when the connection's `Origin` is the app origin and the link's allowlist contains the frame's `embed_origin`, checked through `developers.isEmbedAllowed(sessionLinkId, origin)`. The frame always shows "Open in a new tab", which opens `url` as a first party page.

**Rationale**. MWG `security` §1.3 says embedded third party contexts need `SameSite=None; Secure; Partitioned` and that unpartitioned `SameSite=None` cookies are being blocked. 004's normal `__Host-` `SameSite=Lax` cookie is never sent in a cross site frame. Binding the embed session to one link limits what a stolen embed cookie can do. MWG `security` §1.6 says not to put tokens in WebSocket URLs, so the WebSocket keeps using a cookie rather than a query token. This realises the "embed token" in the master map's API surface table and 007/FR-074.

**Alternatives considered**. A bearer token in the iframe URL or WebSocket query (leaks into logs, MWG §1.6). The Storage Access API prompt (an extra permission prompt on every host, and unsupported paths still need the new tab fallback). Requiring the new tab always (works everywhere but loses the embed story).

## R18. No cross origin access to `/v1`

**Decision**. The `/v1` plugin removes cross origin headers that 001's global CORS setup would add, answers preflight requests with 403 `browser_requests_not_allowed`, and documents that secret keys belong on servers.

**Rationale**. Constitution VI (secrets never in browsers) and MWG `security` CORS section (CORS is a permission grant, so grant none). A key pasted into front end code fails in development instead of leaking in production.

**Alternatives considered**. Publishable `dkp_test_` keys for browser reads (note I suggests them for embeds, not needed because the embed authenticates by link id and allowlist).

## R19. Developer portal UI patterns (Modern Web Guidance)

**Decision**.

| Pattern | Choice | MWG guide |
|---|---|---|
| Docs, guides, changelog | Fumadocs UI pages, static, rendered on the server, work without client JavaScript | `html` (via Fumadocs), constitution V |
| Code samples with `curl` and TypeScript | Fumadocs `Tabs` and code blocks (house components win over native per Ponytail rule 3), which follow the tab keyboard model | `tabs` |
| Copy buttons on code and on the new key | Async Clipboard `navigator.clipboard.writeText`, an icon button with `aria-label` naming what is copied, a sibling `role="status"` bubble that says "Copied" or "Copy failed", minimum 44 px target per constitution V | `copy-button` |
| Show the new secret once | Native `<dialog>` opened with `showModal()`, `closedby="none"`, `aria-labelledby` on the heading, `autofocus` on the copy button, one "I have saved my key" button in a `form method="dialog"` | `dialog` |
| Revoke and delete confirmations | Native `<dialog>` with `autofocus` on the safe action ("Keep key") and the destructive action placed so the controls do not move | `dialog` |
| Keys, endpoints and delivery log tables | Semantic `<table>` with `<caption>`, a scrollable `role="region"` wrapper with `tabindex="0"`, and a stacked card layout through a container query below 600 px | `responsive-table` |
| Create key, add endpoint, embed origins forms | Native `<form>` with labels, `type="url"` for endpoint and origin inputs, zod on submit, errors shown after interaction with `:user-invalid` and `aria-invalid` | `forms`, `validate-input-after-interaction`, `accessible-error-announcement` |
| Embed `theme` parameter | `color-scheme: light`, `dark` or `light dark` on the embed root with its own background, colours from tokens using `light-dark()` | `component-specific-light-dark-theme` |
| Embed messages and host guidance | Explicit target origin, no inbound listener, host side origin checks | `security` §1.5, `validate-origins` |
| Embed frame policy and headers | `frame-ancestors` allowlist without `X-Frame-Options`, `Permissions-Policy` and the iframe `allow` attribute for camera, microphone and fullscreen only when 007's embedded call is on | `security` §1.4 and Permissions Policy |

**Rationale**. Constitution V prefers native dialog, popover and form validation and requires a Modern Web Guidance check. Fumadocs already ships accessible code blocks and tabs, so no extra component library is added.

**Alternatives considered**. shadcn `Dialog` for the key reveal (works, but native `dialog` with `closedby` gives the "cannot dismiss by accident" behaviour with no script). A client side data grid library (unneeded for lists of at most a few dozen rows).

## R20. Showing secrets once

**Decision**. The API key secret and the webhook signing secret are returned exactly once, in the creation response of the App API, over TLS, to the signed in owner with the developer capability. They are never stored in plain text (keys hashed, signing secrets sealed), never logged, and never returned again. Lost secrets are replaced by creating a new key or endpoint (or rolling, later).

**Rationale**. Constitution VI says secrets are never sent to browsers. A developer must see their own key once to use it, as on every API platform. This is recorded as a justified exception in the plan's complexity table.

**Alternatives considered**. Download as a file (still reaches the browser, and files linger in download folders). Reveal on demand for signing secrets as Svix does (requires keeping them decryptable for display, a larger exposure).

## R21. Status page

**Decision**. Link to `https://status.dakika.codewitheugene.top` (Better Stack, 012) from the portal landing page and every guide footer. Until 012 publishes it, link to `https://api.dakika.codewitheugene.top/health`.

**Rationale**. The master map's hosting table names the host. Note I lists a status page as part of a credible portal.

**Alternatives considered**. Upptime on GitHub Actions (note I option, but 012 already chose Better Stack).

## R22. Sandbox and test mode

**Decision**. All keys are test mode and every object has `livemode: false`. Minutes are real test network payments between hosted accounts, top ups and withdrawals are simulated, and the display exchange rate is a labelled demo rate, exactly as the "What is real in this demo" page (013) says. Quickstart part one uses the demo tutor and demo student from 013 for keys, session links and the embed. Part two, webhooks, uses the developer's own tutor account and a second own account as the payer funded through the labelled simulated top up, because demo accounts cannot register webhooks (DR-045) and a demo student cannot pay a real tutor (DR-029). Demo speed (013) applies only when the tutor is a demo account and appears as `demo_speed: true` on sessions and webhooks. Test helpers that simulate a student, in the spirit of Twilio magic values, are later.

**Rationale**. Constitution III (honest by default) and note I's sandbox row. A real demo student gives a true end to end path in under 10 minutes without new simulation code.

**Alternatives considered**. A simulated payer bot now (needs a hosted student that holds presence and pays, which is new session engine work in the critical week).

## R23. Positioning

**Decision**. Landing headline in the spirit of "Pay by the minute live sessions in your product, with one API call and one iframe". One line comparison "Like x402, for live sessions" with a footnote that it is an analogy and Dakika does not implement x402 or L402. No partner logos, customer counts or live mode claims.

**Rationale**. Note I positioning takeaway and constitution III.

**Alternatives considered**. Leading with Fiber and payment channels (developers do not need it, and the glossary forbids those words on user facing screens). Claiming x402 compatibility (false).

## R24. Vocabulary on developer surfaces

**Decision**. The portal, field names and error messages follow the glossary's banned word list. The payment hash is `payment_reference`. The word "token" is avoided in copy, the HTTP `Bearer` scheme name stays as the standard requires. A "Technology" link to 003's `/technology` page explains Fiber for those who want it.

**Rationale**. Constitution III applies to every user facing screen, and developers are users. 001's copy check (`client/scripts/check-copy.ts`) covers `messages/en.json` and the MDX content directory is added to it.

**Alternatives considered**. Allowing crypto words in developer docs (the check would need exceptions, and the persona does not need them).

## R25. TypeScript client (later)

**Decision**. Generate types with `openapi-typescript` from `server/openapi/public-v1.json` and wrap them in a few lines using `openapi-fetch`, published as `@dakika/node`, with an automatic idempotency key on writes. Not built in the hackathon.

**Rationale**. Types stay in step with the document. Note I recommends at most one TypeScript SDK.

**Alternatives considered**. A hand written client (drifts). OpenAPI Generator (large output for a small API).

## R26. New constants

**Decision**. This feature adds the constants below. They live in `server/src/config.ts` (001 owns the file) and are registered under 011 in `docs/specs/constants.md` (DR-014). Specs reference them by name.

| Name | Value | Meaning |
|---|---|---|
| `API_VERSION_CURRENT` | `2026-12-18` | Current dated API version |
| `API_RATE_LIMIT_PER_MINUTE` | 100 | Requests per key per minute |
| `API_AUTH_FAILURE_LIMIT_PER_MINUTE` | 20 | Failed authentications per client address per minute |
| `API_MAX_BODY_KB` | 32 | Largest accepted `/v1` request body |
| `API_KEYS_MAX_PER_ACCOUNT` | 10 | Active keys per account |
| `API_KEY_LAST_USED_RESOLUTION_SECONDS` | 60 | How often `last_used_at` is written per key |
| `IDEMPOTENCY_TTL_HOURS` | 24 | How long idempotent responses are kept |
| `SESSION_LINK_DEFAULT_TTL_MINUTES` | 1440 | Default link lifetime (24 hours) |
| `SESSION_LINK_MAX_TTL_MINUTES` | 10080 | Longest link lifetime (7 days) |
| `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT` | 5 | Endpoints per account |
| `WEBHOOK_TIMEOUT_SECONDS` | 10 | Per attempt timeout |
| `WEBHOOK_RETRY_DELAYS` | 5s, 5m, 30m, 2h, 5h, 10h, 10h | Delays before attempts 2 to 8 |
| `WEBHOOK_LOG_RETENTION_DAYS` | 30 | Delivery log retention |
| `WEBHOOK_LOG_BODY_BYTES` | 1024 | Response body bytes kept per attempt |
| `WEBHOOK_SIGNATURE_TOLERANCE_SECONDS` | 300 | Tolerance recommended to consumers |
| `WEBHOOK_DISABLE_AFTER_DAYS` | 5 | Later, sustained failure before auto disable |
| `WEBHOOK_SECRET_ROTATION_HOURS` | 24 | Later, both secrets sign during rotation |
| `EMBED_ORIGINS_MAX_PER_KEY` | 10 | Allowlisted embed origins per key |

**Rationale**. Values follow Stripe and Standard Webhooks practice scaled to one VPS on testnet. Naming follows the existing constants table.

**Alternatives considered**. Hard coding values in modules (constitution and master map require one constants list).

---

### Modern Web Guidance

Guides retrieved on 4 December 2026 and applied to the portal and embed design are `security` (clickjacking with `frame-ancestors`, postMessage, partitioned cookies, WebSocket auth, CORS, Permissions Policy), `validate-origins` (host side origin checks with fallback), `copy-button`, `dialog`, `responsive-table`, `forms`, `tabs`, `component-specific-light-dark-theme`. Searched also for `validate-input-after-interaction` and `accessible-error-announcement`, cited for form errors. Baseline caveats recorded. The `Origin` API is Limited availability (no Firefox), so the guide's string equality fallback is documented for hosts. Invoker Commands (`command`, `commandfor`) used by the copy button and dialog guides are used with a small click handler fallback where unsupported.
