# Feature Specification: Developer platform

**Feature Branch**: `011-developer-platform`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Developer platform for Dakika. Developer access on any account. API keys (dk_test_ now, dk_live_ later, hashed at rest, shown once, scopes read and write, roll and revoke, last used). Public REST API v1 acting on the account's own tutor profile (rooms, session links for a student, sessions, bookings, receipts, balances read only), idempotency keys, cursor pagination, rate limits with headers, versioning policy and changelog. Webhooks (endpoints, secrets, Standard Webhooks signing, retries with backoff, delivery logs, replay, disable after failures, test events). Embeddable room (iframe or one line script, theme parameters, postMessage events, frame-ancestors allowlist per key). Developer portal at /developers (landing, quickstart in under 10 minutes, guides, API reference rendered from the server OpenAPI document, webhooks guide, embed guide, sandbox notes, keys and webhooks dashboards, changelog, status link). Small typed TypeScript client later. Sandbox is testnet with demo money. Abuse and security guidance. Hackathon scope is test keys, read endpoints, create session link, minute paid webhook, embed, and a portal with quickstart and reference."

## Overview

Dakika for developers lets a tutoring agency, language school, learning platform or marketplace add pay by the minute live sessions to its own product without touching payments infrastructure. The developer creates a session link for a student with one API call, shows the room inside their own page with one iframe, and learns about every paid minute through a signed webhook. Everything runs in test mode on the public test network with demo money. Live mode, platforms acting for many tutors, and a typed client library are specified here and built later.

Positioning. Dakika meters live human time the way pay per request schemes such as x402 meter API calls, and the student's cap works like an "up to" authorisation. The portal may say "like x402, for live sessions" as a comparison only. It never claims compatibility with x402 or L402.

Hackathon scope, consistent with the feature index in `docs/specs/README.md` (011 is Partial).

| Story | Priority | Hackathon scope |
|---|---|---|
| US1 Get a test key and make a first API call | P1 | MVP |
| US2 Create a session link and embed the room | P1 | MVP |
| US3 Receive signed minute paid webhooks | P1 | MVP |
| US4 Learn and build from the developer portal | P1 | MVP |
| US5 Manage key lifecycle safely (roll, IP allowlist, leak response) | P2 | Later |
| US6 Operate webhooks at scale (replay, auto disable, secret rotation, filters, full catalogue, events API) | P2 | Later |
| US7 Control sessions and links through the API (end, cancel, booking links) | P2 | Later |
| US8 Typed TypeScript client, one line script embed and theming | P3 | Later |
| US9 Live mode and platforms acting for many tutors | P3 | Later |

If the hackathon schedule slips, the order of cuts follows `docs/specs/README.md`. The embed (US2) and the API reference (part of US4) ship first, then the read API (US1), then webhooks (US3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get a test key and make a first API call (Priority: P1)

Wanjiru is an engineer at a Nairobi language school that already has a tutor account on Dakika. She opens the developer portal, turns on developer access, creates a test key with read and write scope, copies it once, and calls the API from her terminal to see her account, her tutor profile, her room, her recent sessions with their receipts, her bookings and her balance.

**Why this priority**: Without a key and an authenticated read API nothing else on the platform can be used or demonstrated. It is also the first step of the quickstart.

**Independent Test**: Sign in as a demo tutor, create a key on `/developers/keys`, run the quickstart's first `curl` call against `/v1/account` and `/v1/sessions`, and confirm the responses match what the tutor sees in the app.

**Acceptance Scenarios**:

1. **Given** a signed in account without developer access, **When** the person opens `/developers/keys`, **Then** they see a short explanation, a link to the API terms (`api_terms`, published by 014 at `/legal/api-terms`) with an acceptance checkbox, and a button to turn on developer access, and no key exists yet (DR-034).
2. **Given** developer access is on, **When** the person creates a key named "School website" with read and write scope, **Then** the full secret starting `dk_test_` is shown exactly once with a copy button and a warning that it will not be shown again, and the key list afterwards shows only its name, scope, the last four characters, created time and "Never used".
3. **Given** a valid read key, **When** the developer calls `GET /v1/sessions?limit=2`, **Then** the response is a list object with at most two sessions the account took part in, newest first, `has_more` set correctly, and the headers `X-Request-Id`, `Dakika-Version` and the rate limit headers present.
4. **Given** a key, **When** it is used, **Then** its "last used" time in the dashboard updates within one minute.
5. **Given** a key the developer revokes, **When** any request uses it, **Then** the API answers 401 with error type `authentication` and code `api_key_revoked`, and the dashboard shows the key as revoked.
6. **Given** a read only key, **When** the developer calls a write endpoint, **Then** the API answers 403 with type `permission` and code `insufficient_scope`.
7. **Given** a request with no key, a malformed key, or a `dk_live_` key, **When** it reaches `/v1`, **Then** the API answers 401 with a plain message that says which of these it was and links to the authentication guide, without revealing whether a key exists.
8. **Given** a receipt for a finished session, **When** the developer calls `GET /v1/sessions/{ses_id}/receipt`, **Then** every paid minute appears once with its amount in shannons as a decimal string, the currency, the time it was paid and its payment reference, and the totals equal the sum of the lines.

---

### User Story 2 - Create a session link and embed the room (Priority: P1)

The language school wants students to meet their tutors inside the school's own website. Wanjiru's server creates a session link for a student with metadata that identifies the lesson in the school's system. She adds the school's website origin to the key's embed allowlist and places one iframe on the lesson page. The student signs in inside the frame, sets a cap, and the session runs and pays the tutor every minute. The school's page hears each paid minute through browser messages and updates its own progress bar.

**Why this priority**: The embed is the headline of the developer story and the part the demo video shows. It turns Dakika from an app into a payment rail for live time.

**Independent Test**: With a write key, create a session link with `POST /v1/session_links`, put the returned `embed_url` into an iframe on a page served from an allowlisted origin, run a session with a demo student, and watch `dakika.minute_paid` messages arrive in the host page console. Load the same iframe from a non allowlisted origin and confirm the browser refuses to frame it.

**Acceptance Scenarios**:

1. **Given** a write key on a tutor account whose payment account is ready, **When** the server calls `POST /v1/session_links` with an `Idempotency-Key`, a `client_reference_id` and metadata, **Then** the API answers 201 with a `sln_` object in state `open`, the tutor's current rate and currency for display, a `url` for opening in a new tab, an `embed_url`, and an `expires_at`.
2. **Given** the same request is retried with the same `Idempotency-Key` and the same body, **When** it reaches the API, **Then** the original response is returned with the header `Idempotent-Replayed: true` and no second link exists.
3. **Given** the same `Idempotency-Key` with a different body, **When** it reaches the API, **Then** the API answers 400 with code `idempotency_key_reused` and nothing is created.
4. **Given** an account that is a student, or a tutor whose payment account is not ready, **When** it creates a session link, **Then** the API answers 403 `not_a_tutor` or 409 `tutor_not_ready` with a plain message.
5. **Given** an `embed_url` and a host page on an origin in the key's embed allowlist, **When** the page loads the iframe with the `embed_origin` parameter set to its own origin, **Then** the room renders in a compact layout without site navigation, shows the tutor card, the rate and the testnet demo banner, and posts `dakika.ready` to the host.
6. **Given** a host page on an origin that is not in the allowlist, **When** it loads the iframe, **Then** the browser refuses to render it because the response's frame ancestors policy names only the allowlisted origins, and nothing about the session is shown.
7. **Given** the student is not signed in inside the frame, **When** they continue, **Then** they can sign in with an email code inside the frame, or use "Open in a new tab", which always works and continues the same link.
8. **Given** a running session inside the frame, **When** a minute is paid, **Then** the host page receives a `dakika.minute_paid` message addressed only to the allowlisted origin, with the session id, minute number, amount and currency and no personal data.
9. **Given** the host page sends any message into the frame, **When** the frame receives it, **Then** it is ignored. Rate, payee, cap and amounts can never be set or changed by the host page.
10. **Given** a link that has expired, completed or belongs to a revoked origin, **When** the frame or the tab opens it, **Then** the student sees a plain explanation and no session can start.

---

### User Story 3 - Receive signed minute paid webhooks (Priority: P1)

The school's back office records every paid minute against the lesson so it can reconcile with its own invoices. Wanjiru adds a webhook endpoint in the dashboard, copies the signing secret once, sends a test event, and verifies signatures with the official Standard Webhooks library. During real sessions her endpoint receives `session.started`, one `session.minute_paid` per paid minute, and `session.ended`, each signed and retried if her server is down.

**Why this priority**: Server side confirmation is how a platform trusts that minutes were paid. The research benchmark (Stripe, Resend) shows signed webhooks are the minimum standard for a credible payments API.

**Independent Test**: On a tutor account that is not a demo account, create an endpoint pointing at a request inspector, send a test event and verify its signature with the `standardwebhooks` library, then run a two minute session with a second account that is not a demo account, funded through the labelled simulated top up, and confirm two `session.minute_paid` deliveries whose `data.payment_reference` values match the receipt. Demo accounts cannot register webhooks (DR-045) and a demo student cannot pay a real tutor (DR-029).

**Acceptance Scenarios**:

1. **Given** developer access is on, **When** the developer adds an HTTPS endpoint URL, **Then** the endpoint is created as `enabled`, its `whsec_` signing secret is shown exactly once with a copy button, and the dashboard shows the URL, status and the events it receives.
2. **Given** an endpoint URL that is not HTTPS, points at a private, loopback or link local address, or is longer than allowed, **When** the developer saves it, **Then** it is rejected with a plain reason.
3. **Given** an enabled endpoint, **When** the developer presses "Send test event", **Then** an `endpoint.test` event is delivered with the headers `webhook-id`, `webhook-timestamp` and `webhook-signature`, and the delivery appears in the endpoint's log with status code and duration.
4. **Given** a session on the developer's account, **When** a minute is confirmed paid, **Then** a `session.minute_paid` event is delivered within 10 seconds at the 95th percentile, carrying the session id, minute number, amount, the student's fee, the payment reference, totals so far, and the session link's `client_reference_id` and metadata when the session came from a link.
5. **Given** the endpoint answers with a non 2xx status or times out, **When** delivery fails, **Then** it is retried on the published schedule with the same `webhook-id`, and each attempt is visible in the log.
6. **Given** a consumer verifying signatures with the official library and a 5 minute tolerance, **When** it receives any Dakika webhook, **Then** verification succeeds for genuine deliveries and fails for altered bodies, wrong secrets or stale timestamps.
7. **Given** the developer disables or deletes an endpoint, **When** new events occur, **Then** nothing is delivered to it and pending retries stop.
8. **Given** a shared demo account from 013, **When** it tries to add an endpoint, **Then** it is refused with 403 `demo_webhooks_disabled` and the plain reason that demo accounts are shared and reset every night (DR-045).
9. **Given** an internal event such as `account.deleted`, `report.created` or a `money.*` alert signal, **When** it is published, **Then** no endpoint ever receives it (DR-044).

---

### User Story 4 - Learn and build from the developer portal (Priority: P1)

A developer who has never heard of Dakika lands on `/developers`, understands in one screen what they can build and what it costs, follows the quickstart from key to a first paid minute in an embedded room in under 10 minutes, then to a verified webhook on their own account, and uses the API reference, which is generated from the same OpenAPI document the server serves, so it cannot drift from the real API.

**Why this priority**: Judges and early partners evaluate a developer platform by its docs. The reference and quickstart also make US1 to US3 usable without help from the team.

**Independent Test**: Give a developer who did not build Dakika the `/developers` URL and the demo logins, and time them from landing to a `dakika.minute_paid` browser message, then from their own ready tutor account to a verified `session.minute_paid` webhook. Check that every `/v1` path in the server's OpenAPI document has a reference page.

**Acceptance Scenarios**:

1. **Given** a visitor on `/developers`, **When** the page loads, **Then** it shows what can be built (session links, embed, webhooks), the honest note that everything is test mode on a test network with demo money, a quickstart call to action, links to the reference, guides, changelog and status page, and a short code sample, and it meets the page performance target of the constitution.
2. **Given** the quickstart, **When** a developer follows part one with the demo tutor and demo student, **Then** they create a key, call the API, create a session link, embed it and see a `dakika.minute_paid` message in under 10 minutes, and **When** they follow part two on their own accounts, **Then** they add a webhook endpoint and receive a verified `session.minute_paid` event in under 10 minutes.
3. **Given** the server's OpenAPI document, **When** the client is built, **Then** the reference under `/developers/api` has one page per operation with parameters, request body, responses, error codes and copyable `curl` and TypeScript examples, and a build fails if the committed document differs from the one the server generates.
4. **Given** the guides, **When** a developer reads them, **Then** there is a guide each for authentication and keys, errors, idempotency, pagination, rate limits, versioning, webhooks (with verification code), embed (with security rules), sandbox and test mode, and security and key leaks.
5. **Given** a breaking or notable change, **When** it ships, **Then** a dated entry appears on `/developers/changelog`, with breaking changes flagged.
6. **Given** a phone at 360 px wide, **When** any portal page or dashboard is used, **Then** it works without horizontal page scrolling except inside code blocks and tables that scroll on their own, with touch targets of at least 44 px.

---

### User Story 5 - Manage key lifecycle safely (Priority: P2, Later)

A developer rotates a key on a schedule or after a suspected leak. Rolling a key creates a new secret with the same scope and embed allowlist and keeps the old one working for a chosen grace period. An optional IP allowlist restricts where a key can be used. The portal explains how to respond to a leaked key and how Dakika's key format supports secret scanning.

**Why this priority**: Important for production, not needed to prove the use case on testnet.

**Independent Test**: Roll a key with a one hour grace, confirm both secrets work, then after expiry only the new one works. Add an IP allowlist and confirm calls from other addresses are refused.

**Acceptance Scenarios**:

1. **Given** an active key, **When** the developer rolls it with a grace period, **Then** a new secret is shown once, the old key shows "Expires at" and both authenticate until that time.
2. **Given** a key with an IP allowlist, **When** a request comes from another address, **Then** the API answers 403 `ip_not_allowed`.
3. **Given** a revoked or expired key, **When** session links it created are still open or in use, **Then** they keep working until they complete or expire, and their embed allowlist still applies.

---

### User Story 6 - Operate webhooks at scale (Priority: P2, Later)

A platform with many sessions needs to recover from outages and control traffic. It replays failed deliveries from the log, has endpoints disabled automatically after sustained failure with an email to the account, rotates signing secrets without downtime, filters which events each endpoint receives, lists events through the API, and manages endpoints through the API as well as the dashboard. The full event catalogue (bookings, deposits, receipts, pauses) is available.

**Why this priority**: Needed once real volume exists. The hackathon proves the signing and delivery path with three events.

**Independent Test**: Take an endpoint offline through the whole retry schedule, confirm it is disabled with an email, bring it back, replay the failed events, and confirm they arrive with their original `webhook-id`.

**Acceptance Scenarios**:

1. **Given** a failed delivery, **When** the developer presses "Resend", **Then** a new attempt is made with the original event id and appears in the log.
2. **Given** an endpoint that answers `410 Gone`, or has had no successful delivery for the disable window while deliveries keep failing, **When** the next failure is recorded, **Then** the endpoint is disabled, the account is emailed, and pending deliveries stop.
3. **Given** a secret rotation, **When** it is in progress, **Then** each delivery carries signatures from both the old and new secret until the old one expires.
4. **Given** an endpoint subscribed to selected event types, **When** other events occur, **Then** they are not delivered to it.

---

### User Story 7 - Control sessions and links through the API (Priority: P2, Later)

A platform's own interface lets a tutor end a session, cancels a session link the student no longer needs, and creates booking links that ask the student to hold a deposit.

**Why this priority**: Useful for full integration, but the embedded room already has end controls and links expire on their own.

**Independent Test**: End a running session with `POST /v1/sessions/{id}/end` and confirm the session ends with reason `ended_by_tutor` and a final receipt. Cancel an open link and confirm it can no longer be used.

**Acceptance Scenarios**:

1. **Given** a running or paused session on the account's tutor profile, **When** the developer calls end with a write key, **Then** the session ends exactly as if the tutor pressed "End session", and `session.ended` is delivered.
2. **Given** an open session link, **When** it is cancelled, **Then** its state becomes `cancelled` and opening it shows a plain message.
3. **Given** a session link already in use, **When** a cancel is requested, **Then** the API answers 409 `session_link_in_use`.

---

### User Story 8 - Typed TypeScript client, one line script embed and theming (Priority: P3, Later)

A developer installs a small typed TypeScript client generated from the OpenAPI document, embeds the room with a single script tag that sizes the frame and turns browser messages into DOM events, and matches the room's accent colour to their brand within accessible contrast limits.

**Why this priority**: Convenience on top of a working API and iframe.

**Independent Test**: Install the client, list sessions with full type completion, and embed a link with the script tag on an allowlisted page and receive a `dakika:minute_paid` DOM event.

**Acceptance Scenarios**:

1. **Given** the client library, **When** a developer calls `dakika.sessionLinks.create(...)`, **Then** request and response types match the reference and an idempotency key is generated when none is passed.
2. **Given** an accent colour with too little contrast, **When** the embed loads, **Then** the default accent is used instead and the developer is told in the browser console.

---

### User Story 9 - Live mode and platforms acting for many tutors (Priority: P3, Later)

When Dakika runs on mainnet with licensed partners, developers get `dk_live_` keys after review, and a platform can connect many tutors through an authorisation flow where each tutor approves the platform, so the platform can create links and read data for each connected tutor.

**Why this priority**: Roadmap. Depends on mainnet and the compliance path in `docs/5. solution/06-security-trust-and-compliance.md`.

**Independent Test**: Not testable in the hackathon. Specified so the test mode API does not need breaking changes later.

**Acceptance Scenarios**:

1. **Given** a live key, **When** it reads objects created in test mode, **Then** they are not found, because test and live objects never mix.
2. **Given** a platform connected to a tutor, **When** it sends a request with the tutor's connected account header, **Then** it acts on that tutor only, within the scopes the tutor approved.

---

### Edge Cases

Keys and authentication
- A key is pasted into a public repository or a browser bundle. The docs tell the developer to revoke it at once. Secret keys are rejected from browser origins because the API sends no cross origin permission headers, so a leaked key in front end code fails loudly in development.
- A request carries the key in a query string instead of the header. It is rejected with `api_key_in_query`, so keys do not leak into logs.
- The `Authorization` header has extra spaces, the wrong scheme or a truncated key. Each gets a precise 401 code.
- Many failed authentications from one address. They are rate limited per address and the address is told when to retry.
- The account that owns a key is deleted or suspended (004, suspension requested by an operator in 012). All its keys stop working at once, its endpoints are disabled and its open links are cancelled.
- An account reaches the maximum number of active keys. Creating another is refused with a plain reason.
- Two dashboard tabs revoke the same key at once. The second sees it already revoked without an error.

Requests and data
- Two requests with the same `Idempotency-Key` arrive at the same moment. One runs, the other gets 409 `idempotency_request_in_progress` and can retry.
- An idempotent request failed with a server error. The failure is not stored, so a retry with the same key runs again.
- A cursor points at an object the account cannot see or that no longer exists. The API answers 400 `invalid_cursor` instead of leaking existence.
- `limit` is zero, negative, above the maximum or not a number. Each is a 400 with `param` set.
- Unknown query or body fields. They are rejected with `parameter_unknown`, so typos do not silently change behaviour.
- A `Dakika-Version` header names an unknown version. 400 `invalid_version` with the list of supported versions in the guide.
- Very large metadata, non string values, more keys than allowed or a body over the size limit. Rejected with the exact limit in the message.
- Amounts are always decimal strings, so values beyond 2^53 survive JavaScript clients.
- Times in responses are UTC ISO 8601. The portal shows them in the viewer's time zone and labels the zone (Nairobi is UTC+3).
- Reads during a testnet outage. Reads come from Dakika's records and still work. Creating a session link still works, and the room explains if payments cannot start.

Session links and embed
- The tutor changes their rate after a link is created. The room shows the current rate before the student starts, and 007 freezes it at start, so the student never pays a rate they did not see. The link's `rate_per_minute` is informational and documented as such.
- A student opens a link that another student already started. They see that the link is in use and cannot join.
- The same student reopens the link mid session in another tab. They rejoin the same session.
- The tutor's payment account becomes not ready after link creation. The room shows the tutor is not ready and no session starts.
- A link expires while the student is in the waiting room before the session starts. Starting is refused with a plain reason. A session already started is never cut by link expiry.
- The embed loads in a browser that blocks cookies inside frames. Sign in inside the frame fails gracefully and "Open in a new tab" continues the same link.
- The host page is served over HTTP or from an origin with a different port. It does not match the allowlist and is refused.
- The `embed_origin` parameter is missing, malformed or not in the allowlist. The frame shows a developer facing error naming the problem, and nothing else.
- The host page tries to overlay or hide parts of the frame (click jacking). Payment decisions inside the frame require explicit student actions and the frame always shows the tutor, rate and cap.
- The embed is narrower than 360 px. The compact layout still shows the counter, the state in words and icons, and the end button.
- Camera and microphone are blocked by the host page's frame permissions. The room falls back to "use your own call" mode with presence only, as decided in spike D4.
- A screen reader user inside the frame hears minute updates politely at most once a minute, the same as the full room.

Webhooks
- The endpoint is slow. Each attempt times out after the published limit and is retried.
- The endpoint redirects. Redirects are not followed and count as a failure, so a URL cannot be bounced to an internal address.
- The endpoint's DNS changes to a private address after it was saved. Delivery checks the resolved address every time and refuses.
- Events arrive out of order or twice. Payloads carry minute numbers and timestamps, and the guide tells consumers to deduplicate by `webhook-id`.
- Demo speed sessions (013) pay a minute every `DEMO_TICK_SECONDS`. Demo speed applies only when the tutor is a demo account (DR-029), and demo accounts cannot register webhooks (DR-045), so such sessions reach a webhook only through a participant that is not a demo account. Those deliveries carry `demo_speed: true`, and the session objects read through the API carry the same flag.
- A minute is paid while the endpoint is being deleted. The delivery is dropped cleanly.
- A failed minute payment is never delivered as `session.minute_paid`, because only confirmed paid minutes produce the event (guarantee G1).
- The account changes the endpoint URL while retries are pending. Pending retries go to the new URL with the same event id.

Portal
- The OpenAPI document fails to generate during the build. The build fails rather than publishing a stale or empty reference.
- A signed out visitor opens a dashboard route. They are sent to sign in and returned to the same page.
- Slow networks. Docs pages are static and work without client side JavaScript, and dashboards show loading and error states in words.
- A key reveal dialog is closed by accident. The dialog only closes after the developer confirms they saved the key.

## Requirements *(mandatory)*

### Functional Requirements

Developer access and API keys
- **FR-001**: Any signed in account (tutor, student or operator) MUST be able to turn on developer access from the portal through 004's developer capability (004/FR-035), which records acceptance of 014's `api_terms`. No separate developer account exists, and every developer dashboard and key operation MUST require the capability.
- **FR-002**: Accounts with developer access MUST be able to create API keys with a name (1 to 60 characters) and a scope of `read` or `write`, where `write` includes `read`.
- **FR-003**: In test mode, secret keys MUST start with `dk_test_` followed by a random part with at least 256 bits of entropy, and the record MUST have a public `key_` identifier. The `dk_live_` prefix is reserved and MUST be rejected until live mode exists.
- **FR-004**: The full secret MUST be shown exactly once at creation, through a dialog that only closes after the developer confirms they saved it. Afterwards only the last four characters are shown.
- **FR-005**: Only a one way hash of each secret MUST be stored. Secrets MUST never be logged, stored in plain text, or returned by any endpoint after creation.
- **FR-006**: The keys dashboard MUST list each key's name, scope, last four characters, created time, created by, last used time (at most one minute stale) and state (`active`, `revoked`, `expired`).
- **FR-007**: Developers MUST be able to revoke a key, effective for every request that starts after the revocation is confirmed.
- **FR-008**: The number of active keys per account MUST be limited to the constant `API_KEYS_MAX_PER_ACCOUNT`.
- **FR-009** (Later): Developers MUST be able to roll a key, creating a new secret with the same scope and embed allowlist and setting the old key to expire after a chosen grace period of now, 1 hour, 24 hours or 7 days.
- **FR-010** (Later): Developers MUST be able to restrict a key to a list of IP addresses or ranges.
- **FR-011**: Key creation, revocation, roll and allowlist changes MUST be written to the audit log through 012's service with the acting user and key id, never the secret.
- **FR-012**: When an account is deleted or suspended (004, suspension requested through 012), all its keys MUST stop authenticating, its webhook endpoints MUST be disabled with reason `account_closed` and its open session links MUST be cancelled.

API conventions
- **FR-013**: The public API MUST be served at `https://api.dakika.codewitheugene.top/v1` and authenticate with `Authorization: Bearer <secret key>`. Keys in query strings or bodies MUST be rejected with `api_key_in_query`.
- **FR-014**: Every response MUST carry the `X-Request-Id` header with a `req_` identifier (001/FR-014), and every error MUST use the shared error envelope (001/FR-015) with the same `request_id`, `param` when one input is at fault, and an optional `doc_url` linking to the error's reference entry.
- **FR-015**: Error HTTP statuses MUST map from the shared error types as `invalid_request` 400, `authentication` 401, `permission` 403, `not_found` 404, `conflict` 409, `rate_limited` 429, `payment_failed` 402, `fiber_unavailable` 503, `internal` 500. Codes and messages MUST be listed in the reference.
- **FR-016**: Every object MUST carry `id`, `object` (its type name) and `livemode` (always `false` in test mode). Amounts MUST be integer shannons serialised as decimal strings with a `currency` field. Times MUST be UTC ISO 8601.
- **FR-017**: Every `POST` on `/v1` MUST require an `Idempotency-Key` header of 1 to 255 printable characters. The first completed response for a key MUST be stored for `IDEMPOTENCY_TTL_HOURS` per account and replayed with `Idempotent-Replayed: true` for identical requests.
- **FR-018**: Reusing an idempotency key with a different method, path or body MUST answer 400 `idempotency_key_reused`. A concurrent request with a key still in progress MUST answer 409 `idempotency_request_in_progress`. Responses with status 500 or above MUST NOT be stored.
- **FR-019**: List endpoints MUST use the shared cursor pagination (001/FR-023) with `limit` (1 to 100, default 20) and `starting_after`, newest first, returning `{ object: "list", data, has_more, url }`.
- **FR-020**: Each key MUST be rate limited to `API_RATE_LIMIT_PER_MINUTE` requests per minute, and failed authentications to `API_AUTH_FAILURE_LIMIT_PER_MINUTE` per client address. Responses MUST carry `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`, and 429 responses MUST carry `Retry-After`.
- **FR-021**: The API MUST be versioned by a dated `Dakika-Version` request header. Requests without it use the current version `API_VERSION_CURRENT`. Every response MUST echo the version used. Unknown versions MUST answer 400 `invalid_version`.
- **FR-022**: The versioning policy MUST be published. Additive changes (new endpoints, optional parameters, response fields, event types) ship without a new version. Breaking changes ship only as a new dated version announced on the changelog at least 30 days before the old version's removal in test mode.
- **FR-023**: Invalid or missing parameters MUST be rejected with the shared codes `parameter_invalid` or `parameter_missing` (001/FR-018), unknown query or body parameters MUST be rejected with `parameter_unknown`, and request bodies over `API_MAX_BODY_KB` MUST be rejected with `body_too_large`.
- **FR-024**: The `/v1` surface MUST NOT send cross origin resource sharing permission headers, so secret keys cannot be used from browsers.
- **FR-025**: API responses MUST expose only data the owning account can already see in the app, and MUST NOT include any person's email address. Other people are identified by their `usr_` id and display name only.
- **FR-026**: Users of the portal and API MUST NOT see crypto vocabulary from the glossary's banned list in field names, messages or guides. Payment hashes are exposed as `payment_reference`. Technical words MAY appear only inside 002's `ForEngineers` sections in MDX or under `*.engineers.*` message keys (DR-038). There is no blanket exemption for `/developers`.

Endpoints (hackathon)
- **FR-027**: `GET /v1/account` MUST return the account id, roles, display name, the tutor profile id if any, the key's id and scope, and `livemode`.
- **FR-028**: `GET /v1/tutor` MUST return the account's tutor profile (slug, subject, rate per minute, currency, whether it can receive payments) or 404 `not_a_tutor` for non tutors.
- **FR-029**: `GET /v1/rooms` and `GET /v1/rooms/{room_id}` MUST return the account's rooms with their room URL, read through 007's service.
- **FR-030**: `POST /v1/session_links` (write scope, tutor accounts only) MUST create a session link for the account's tutor profile with optional `client_reference_id` (up to 200 characters), `metadata` (up to 20 string pairs, keys up to 40 characters, values up to 500 characters), `expires_in_minutes` (default `SESSION_LINK_DEFAULT_TTL_MINUTES`, at most `SESSION_LINK_MAX_TTL_MINUTES`) and `suggested_cap_minutes`, and return its id, state, the tutor's current rate and currency for display, `url`, `embed_url` and `expires_at`.
- **FR-031**: Creating a session link MUST fail with 409 `tutor_not_ready` when the tutor's payment account cannot receive, and 403 `not_a_tutor` for accounts without a tutor profile.
- **FR-032**: `GET /v1/session_links` and `GET /v1/session_links/{sln_id}` MUST return the account's links with their state (`open`, `in_use`, `completed`, `expired`, `cancelled`) and `session` id once a session starts.
- **FR-033**: A session link MUST be usable by one student only. The first student to start a session from it binds it, the same student can rejoin while the session is not ended, and once the session ends the link is `completed`. An open link past `expires_at` MUST become `expired` and refuse new sessions, without affecting a session already started.
- **FR-034**: A session started from a link MUST be created by 007's join flow with the link's id attached, MUST show the student the tutor's rate before they start (007 freezes it at start), MUST let the student set their own cap (prefilled from `suggested_cap_minutes` when given), and MUST otherwise follow 007's session rules and the four guarantees unchanged. When the pair already has an open session (007/FR-004), the link attaches to that session if it has no link yet, and is refused with a plain reason otherwise.
- **FR-035**: `GET /v1/sessions` (filterable by `room`, `session_link`, `state`, `created[gte]` and `created[lt]`) and `GET /v1/sessions/{ses_id}` MUST return sessions the account took part in, with state, pause or end reason, rate, minutes paid, deposit minutes, totals paid to the tutor, fees and spent, timestamps, `demo_speed`, and the session link's `client_reference_id` and metadata when present.
- **FR-036**: `GET /v1/sessions/{ses_id}/receipt` MUST return the receipt from 009's service with one line per paid minute (minute number, amount, fee, payment reference, paid time), deposit lines, and totals that equal the sum of the lines.
- **FR-037**: `GET /v1/bookings` and `GET /v1/bookings/{bkg_id}` MUST return the account's bookings with start time, planned duration, status, deposit amount and deposit status, and session id once started, read through 008's service.
- **FR-038**: `GET /v1/balance` MUST return the account's available balance in shannons and currency, read through 006's service, plus `as_of`. It MUST be read only.

Endpoints (later)
- **FR-039** (Later): `POST /v1/sessions/{ses_id}/end` (write) MUST end the session through 007's service as the tutor.
- **FR-040** (Later): `POST /v1/session_links/{sln_id}/cancel` (write) MUST cancel an open link and answer 409 `session_link_in_use` otherwise.
- **FR-041** (Later): `POST /v1/booking_links` (write) MUST create a link to the tutor's booking page with metadata, so the student books and holds the deposit under 008's rules.
- **FR-042** (Later): `GET /v1/events` and `GET /v1/events/{evt_id}` MUST list the account's events for the retention window, and `/v1/webhook_endpoints` MUST allow endpoint management with the same rules as the dashboard.

Webhooks
- **FR-043**: Accounts with developer access MUST be able to add up to `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT` endpoints, each with an HTTPS URL on a public host, an optional description, and state `enabled` or `disabled`.
- **FR-044**: Each endpoint MUST get a signing secret starting `whsec_`, shown exactly once, stored encrypted at rest and never logged.
- **FR-045**: Deliveries MUST follow the Standard Webhooks specification, with headers `webhook-id` (the `evt_` id), `webhook-timestamp` (Unix seconds) and `webhook-signature` (`v1,<base64 HMAC SHA-256>` over `id.timestamp.body`), a JSON body `{ id, type, timestamp, api_version, livemode, data }`, and `content-type: application/json`.
- **FR-046**: The hackathon MUST deliver `session.started`, `session.minute_paid`, `session.ended` and `endpoint.test`. `session.minute_paid` MUST be produced only when 007 confirms the minute is paid on the tutor's side. `endpoint.test` is an internal event delivered only as a test send to the chosen endpoint (DR-044).
- **FR-047**: Each event MUST be delivered at least once to every enabled endpoint of every developer enabled account, other than a demo account, that took part in the underlying session. The webhook event id MUST be the domain event's `evt_` id from 001's event bus (001/FR-040), so one fact has one id everywhere.
- **FR-048**: A delivery MUST count as successful only on a 2xx response within `WEBHOOK_TIMEOUT_SECONDS`. Redirects MUST NOT be followed. Failed deliveries MUST be retried on the schedule `WEBHOOK_RETRY_DELAYS` with the same event id and a fresh timestamp and signature.
- **FR-049**: Before each attempt the target host MUST be resolved and refused if any address is private, loopback, link local, multicast or otherwise not public.
- **FR-050**: Each endpoint MUST show a delivery log for `WEBHOOK_LOG_RETENTION_DAYS` with event type, event id, time, attempt number, response status, duration, and the first `WEBHOOK_LOG_BODY_BYTES` of the response body.
- **FR-051**: Developers MUST be able to send an `endpoint.test` event to an endpoint from the dashboard.
- **FR-052**: Developers MUST be able to disable, re-enable, edit the URL of and delete an endpoint. Deleting MUST stop pending retries.
- **FR-053** (Later): Developers MUST be able to resend any delivery from the log with the original event id.
- **FR-054** (Later): An endpoint MUST be disabled automatically when it answers `410 Gone`, or when it has had no successful delivery for `WEBHOOK_DISABLE_AFTER_DAYS` while deliveries kept failing, and the account MUST be emailed through 010.
- **FR-055** (Later): Developers MUST be able to rotate an endpoint's secret, with deliveries signed by both secrets for `WEBHOOK_SECRET_ROTATION_HOURS`.
- **FR-056** (Later): Endpoints MUST be able to subscribe to selected event types, and the full catalogue in `contracts/webhooks.md` (session paused and resumed, bookings, deposits, receipts, tutor ready, withdrawal completed) MUST be delivered.

Embeddable room
- **FR-057**: Each session link MUST have an `embed_url` on the app origin `https://dakika.codewitheugene.top` that renders 007's room in a compact layout without site navigation, with the tutor card, rate, cap, live counter, state in words and icons, end control and the testnet banner.
- **FR-058**: Each key MUST have an embed allowlist of up to `EMBED_ORIGINS_MAX_PER_KEY` exact HTTPS origins (scheme, host and port), plus `http://localhost` origins for local development in test mode, editable on `/developers/embed`. A link created by a key MUST be embeddable only by that key's allowlisted origins. An empty allowlist MUST refuse all framing.
- **FR-059**: The embed response MUST set a frame ancestors policy listing only the link's allowlisted origins and MUST NOT set a conflicting frame options header. Every other app route MUST forbid framing.
- **FR-060**: The embed URL MUST require an `embed_origin` parameter that exactly matches an allowlisted origin, and MUST accept `theme` (`light`, `dark`, `auto`). It MUST NOT accept rate, payee, amount, cap or any money parameter.
- **FR-061**: The embed MUST post messages only to the validated `embed_origin`, never to a wildcard, with the envelope `{ source: "dakika", version, type, data }` and the types `dakika.ready`, `dakika.session_started`, `dakika.minute_paid`, `dakika.session_paused`, `dakika.session_resumed`, `dakika.session_ended`, `dakika.resize` and `dakika.error`. Messages MUST carry no personal data.
- **FR-062**: The embed MUST ignore all messages it receives.
- **FR-063**: Students MUST be able to sign in inside the frame using an embed session from 004 held in a cookie partitioned to the embedding site, which is the "embed token" the master map and 007/FR-074 refer to, and MUST always have an "Open in a new tab" action that continues the same link at `url`.
- **FR-064**: The embed MUST meet WCAG 2.2 AA, work from 320 px wide, keep touch targets at least 44 px, and announce minute updates politely at most once a minute.
- **FR-065**: Revoking a key or removing an origin MUST stop new embeds of that key's open links from that origin on the next page load. Sessions already running continue in the new tab path.
- **FR-066** (Later): A one line script MUST create the iframe from a `data-dakika-link` attribute, resize it from `dakika.resize`, and re-dispatch messages as DOM events named `dakika:<type>`.
- **FR-067** (Later): The embed MUST accept an `accent` colour and fall back to the default when contrast would fall below WCAG AA.

Developer portal
- **FR-068**: The portal MUST be served by the client at `/developers` with a landing page, guides at `/developers/docs/...`, the API reference at `/developers/api`, keys at `/developers/keys`, webhooks at `/developers/webhooks`, embed settings at `/developers/embed` and the changelog at `/developers/changelog`.
- **FR-069**: Docs, reference and changelog MUST be public. Dashboards MUST require sign in and return the visitor to the same page after sign in.
- **FR-070**: The quickstart MUST use `curl` first and TypeScript second and have two parts. Part one takes a developer on the demo tutor and demo student from 013 from key to a `dakika.minute_paid` browser message in the embed in under 10 minutes. Part two adds a webhook on the developer's own tutor account, which is not a demo account (DR-045), with a second own account as the student funded through the labelled simulated top up (DR-029), and a request inspector, ending at a verified `session.minute_paid` webhook.
- **FR-071**: Guides MUST cover authentication and keys, errors, idempotency, pagination, rate limits, versioning, webhooks with verification examples, the embed with its security rules, sandbox and test mode, and security and key leaks.
- **FR-072**: The API reference MUST be generated at build time from the OpenAPI 3.1 document produced by the server's route schemas, committed to the repository, and checked in continuous integration so it cannot drift from the server.
- **FR-073**: The reference MUST include every `/v1` operation with parameters, bodies, responses, error codes and copyable examples, and the webhook event catalogue with payload schemas.
- **FR-074**: The sandbox notes MUST state plainly that all developer access is test mode on a test network with demo money, that payments are real test network payments between hosted accounts, which parts are simulated, and that no live keys exist yet, linking to the "What is real in this demo" page from 013.
- **FR-075**: The changelog MUST list dated entries with a "Breaking" label where applicable, starting with the first public version `API_VERSION_CURRENT`.
- **FR-076**: The portal MUST link to the public status page at `https://status.dakika.codewitheugene.top` (012) from the landing page and every guide's footer, and to the public health endpoint until the status page exists.
- **FR-077**: The landing page MUST present the positioning honestly, may compare Dakika to x402 as an analogy, and MUST NOT claim compatibility, partners, customers or live mode.
- **FR-078**: Code blocks MUST have accessible copy buttons, and every portal page MUST meet WCAG 2.2 AA and work at 360 px wide.
- **FR-079** (Later): A typed TypeScript client MUST be published from the OpenAPI document and documented in the portal.

Security, abuse and observability
- **FR-080**: Authorization headers, secrets, signing secrets and signature headers MUST be redacted from all logs and error reports. Request logs MUST record the key id instead.
- **FR-081**: The portal MUST publish key leak guidance (revoke at once, roll, check logs) and the key format so leaks can be found by secret scanning.
- **FR-082**: The server MUST keep per key usage counts on the key, and MUST emit the internal domain events `api_key.created`, `webhook_endpoint.created` and `developer.first_api_call` (once per account) that 015 records as the facts `api_key_created`, `webhook_endpoint_created` and `first_api_call`. The portal MUST send only the client events listed for the developer portal in 015's event taxonomy, through 015's `track()`.
- **FR-083**: The operator console (012) MUST be able to see an account's keys (without secrets), endpoints and recent delivery failures, and revoke a key or disable an endpoint, through this feature's service.
- **FR-084**: Webhooks MUST deliver only the public event types in the catalogue of `contracts/webhooks.md`. Internal events (`account.*`, `report.created`, `money.*` alert signals, `endpoint.test` outside a test send, and 011's own internal events) MUST never be delivered, and the webhook event id MUST be the domain event id (DR-044).
- **FR-085**: Demo accounts (013) MUST NOT be able to create webhook endpoints. Creation MUST be refused with 403 `demo_webhooks_disabled` through 013's `assertNotDemo` guard and the dashboard MUST say why (DR-045). Demo accounts MAY turn on developer access, create test keys, create session links and use the embed.
- **FR-086**: The API reference MUST NOT offer an in browser request ("Try it") panel, because `/v1` refuses browser calls (DR-052). Copyable `curl` and TypeScript examples replace it.

### Key Entities *(include if feature involves data)*

- **ApiKey**: A secret credential for one account. Public id `key_`, name, scope (`read` or `write`), mode (`test`), last four characters, hash of the secret, state, created by, last used time, expiry time, revoked time. Owned by 011.
- **EmbedConfig**: The embed allowlist of exact origins and the default theme, one per ApiKey. Kept after the key is revoked so open links still resolve their allowlist. Owned by 011.
- **SessionLink**: An invitation for one student to start a session with the account's tutor, created by the API. Public id `sln_`, created by key, tutor profile, rate and currency shown at creation (informational), `client_reference_id`, metadata, suggested cap minutes, state, expiry, bound student and session. Owned by 011 (master map data ownership).
- **IdempotencyRecord**: The stored outcome of a write for one account and idempotency key, with a fingerprint of the request, status, response and expiry. Owned by 011.
- **WebhookEndpoint**: A destination for events. Public id `whe_`, account, URL, description, encrypted signing secret, state, event filter (later), failure tracking (later). Owned by 011.
- **WebhookDelivery**: The delivery of one domain event (001, `evt_`) to one endpoint, with a payload snapshot, state, attempt count, next attempt time and an attempt log. Public id `whd_` (DR-004). Owned by 011. Events themselves are 001's stored domain events, so this feature owns no event table.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Four of five developers who did not build Dakika go from opening `/developers` to a `dakika.minute_paid` browser message in an embedded room in under 10 minutes using only part one of the quickstart and the demo accounts, and from a ready tutor account of their own to a verified `session.minute_paid` webhook in under 10 minutes using part two.
- **SC-002**: A developer makes a first successful authenticated API call within 3 minutes of turning on developer access.
- **SC-003**: 95 percent of `session.minute_paid` deliveries reach a healthy endpoint within 10 seconds of the minute being confirmed paid, measured over the pilot and demo sessions.
- **SC-004**: 100 percent of deliveries verify with the official Standard Webhooks library, and 100 percent of tampered or replayed deliveries older than 5 minutes fail verification in the automated tests.
- **SC-005**: Every `session.minute_paid` event matches exactly one receipt line by payment reference, and no event exists for a minute that is not on the receipt, over every hosted session in the pilot.
- **SC-006**: 100 percent of `/v1` operations in the server's OpenAPI document have a reference page, and the build fails when the committed document is out of date.
- **SC-007**: The embed refuses to render on every origin not in the allowlist in automated browser tests, and renders on allowlisted origins in current Chrome, Firefox and Safari.
- **SC-008**: No API secret, signing secret or authorization header appears in a log line or error report during the pilot, checked by a log search.
- **SC-009**: Every portal page and the embed pass an automated accessibility check with no WCAG 2.2 AA violations, and work at 360 px wide (320 px for the embed).
- **SC-010**: The developer landing page meets the constitution's target of Largest Contentful Paint under 2.5 seconds on a mid range Android phone over 4G.
- **SC-011**: Repeating any write with the same idempotency key 10 times creates exactly one object in the automated tests.

## Assumptions

- Developer access is a capability on any account, as stated in the data ownership table. There is no separate organisation or team model in the hackathon. A school that wants several engineers shares the tutor's account or creates keys from it. Teams are later.
- In the hackathon the API acts only on the account that owns the key ("own tutor profile"). Platforms acting for many tutors (connected accounts) need an authorisation flow and live mode and are specified as US9 for later. This keeps the API safe, because a key can never touch another person's money.
- Students cannot be created through the API. A student must sign in and fund their own balance, so the API creates a session link that the student opens, which mirrors the hosted checkout pattern in the research.
- A session link is a new entity owned by this feature with the prefix `sln_`, because 007's Session requires a student at creation. 007 is asked to accept an optional session link when a session is created from a room page and to store its id on the session.
- A link does not freeze the rate. The student always sees the tutor's current rate in the room before starting and 007 freezes it at start, which keeps 007's rate rule unchanged and needs no rate override.
- Session links default to `SESSION_LINK_DEFAULT_TTL_MINUTES` (24 hours) and can last at most `SESSION_LINK_MAX_TTL_MINUTES` (7 days). Bookings for later than 12 hours stay with 008's rules.
- The shared error envelope from `docs/specs/README.md` is used instead of RFC 9457 problem details, for consistency with the app API. Two optional fields (`param`, `doc_url`) are part of the shared envelope (DR-003).
- The README event name `session.minute_paid` is used. The research note's `minute.paid` and `cap.reached` are not used. A cap pause is `session.paused` with reason `cap_reached`.
- The embed allowlist is per key, as requested. It is stored in a separate EmbedConfig that survives key revocation, so links created by a revoked key still resolve their allowlist while open or in use.
- Students sign in inside the frame with an embed session from 004, held in a cookie set by `api.dakika.codewitheugene.top` with `SameSite=None; Secure; Partitioned`, so it lives only in the embedding site's partition (DR-006). Browsers that block such cookies use "Open in a new tab". 004 is asked to support this embed session, and 007's WebSocket accepts it together with an origin check against 011's embed allowlist.
- Sandbox means test mode on the CKB test network with demo money. Minute payments in test mode are real test network payments between hosted accounts. Demo speed (013) applies to demo accounts and is shown as `demo_speed` on sessions and events. Test helpers that simulate a student are later.
- Guides and the changelog are Fumadocs collections in the `client/source.config.ts` shared with 003's help centre and stories (DR-054).
- The API reference uses fumadocs-openapi from the pinned stack, rendering the OpenAPI document generated by the server's route schemas, so a separate Scalar or Redoc route is not needed.
- The constants this feature needs (rate limits, retry delays, time to live values, maximums) are registered under 011 in `docs/specs/constants.md` (DR-014). `EMBED_ORIGINS_MAX_PER_KEY` is listed there among the environment settings.
- 012 provides the public status page at `status.dakika.codewitheugene.top` (Better Stack, later). Until it exists the portal links to `https://api.dakika.codewitheugene.top/health`.
- 014 publishes the `api_terms` policy at `/legal/api-terms`. Turning on developer access through 004 records its acceptance (DR-034).
- Demo accounts are shared by judges and reset every night. They may turn on developer access, hold test keys, create session links and use the embed, so a judge can try the API in minutes, but they cannot register webhooks (DR-045). Keys and links of demo accounts are revoked and cancelled by 013's nightly reset through `closeAccount` (requested of 013).
