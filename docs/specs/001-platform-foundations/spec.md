# Feature Specification: Platform foundations

**Feature Branch**: `001-platform-foundations`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Everything every other feature stands on. client/ and server/ project setup (Next.js 16.5 app with route groups for marketing, app, developers, ops, and a Fastify 5 server), environments (local with fiber-forge, hosted testnet, future mainnet), configuration and secrets management, the shared error envelope and request ids, prefixed identifiers, money and time utilities contract, structured logging, Sentry, i18n framework (next-intl, English first), CI (lint, typecheck, tests, Lighthouse CI), CD (Vercel or Fly for the client, VPS Docker Compose for the server with Caddy, later updated to a Cloudflare Tunnel on dakika.codewitheugene.top), database and migrations framework (Drizzle, Postgres 18), job runner (pg-boss), Fiber node infrastructure (hub and user node containers, version pin check, private Docker network), backups, secret scanning, the domain event bus that other features emit to. Developer experience covering README run instructions, seed scripts and a smoke test."

## User Scenarios & Testing *(mandatory)*

The people served by this feature are the Dakika team (developers and the on call operator) and, indirectly, every tutor, student, developer, judge and pilot participant, because every later feature inherits its conventions, safety rails and deployment. All stories below are in hackathon scope (**MVP** in `docs/specs/README.md`) except User Story 8, which is **Later**.

### User Story 1 - Run the whole product locally from the README (Priority: P1)

A developer who has never seen the repository clones it, follows the README, and within 30 minutes has the web app, the API, the database and a local Fiber network (a hub, a tutor node and a student node from fiber-forge) running on their laptop, with seeded accounts for each role and a passing local smoke test.

**Why this priority**: Nothing else can be built or reviewed until every teammate can run the stack. The non functional requirements also promise that a stranger can run the stack locally in under 30 minutes, and judges may try it.

**Independent Test**: On a fresh machine with only the listed prerequisites installed, a teammate who did not write the setup follows the README word for word, and the local smoke test reports success in under 30 minutes.

**Acceptance Scenarios**:

1. **Given** a fresh machine with the listed prerequisites, **When** the developer follows the README, **Then** the web app, the API, the database and three local Fiber nodes are running and the local smoke test passes.
2. **Given** a running local stack, **When** the developer runs the seed command twice, **Then** one operator, one tutor and one student account exist exactly once and the developer can sign in as each.
3. **Given** a missing or invalid required setting in the local environment file, **When** the developer starts the API, **Then** it stops immediately with a message naming the setting (never its value) and how to fix it.
4. **Given** a local Fiber node that reports a version other than the pinned version, **When** the API starts, **Then** it refuses to use that node and says which node and which version it found.

---

### User Story 2 - Every response is consistent and traceable (Priority: P1)

Every feature team returns errors, identifiers, money amounts and times in one shape, so the web app, the public API and the operator can rely on them. When a tutor reports "something went wrong", the operator finds the exact request from the request id shown in the error, follows it through the logs and the error tracker, and never sees a secret on the way.

**Why this priority**: The master product map fixes the error envelope, prefixed identifiers, money as integer shannons and UTC times. If these are not provided once, each feature invents its own and the developer platform (011) cannot be trusted.

**Independent Test**: Call a sample endpoint with valid input, invalid input, an unknown route, a forbidden action and a simulated internal failure. Each response carries a request id header, every error matches the envelope, and each request id leads to one log line with no secret values.

**Acceptance Scenarios**:

1. **Given** any request to the API, **When** it completes, **Then** the response carries a request id that starts with `req_` and the same id appears in the structured log line for that request.
2. **Given** a request with an invalid field, **When** the API rejects it, **Then** the body is the shared error envelope with type `invalid_request`, a stable code, a plain language message, the request id and the name of the offending field.
3. **Given** an unexpected failure inside a handler, **When** the API responds, **Then** the client receives type `internal` with a generic message and the request id, and the stack trace appears only in the logs and the error tracker.
4. **Given** a money amount in any API response, **When** a client reads it, **Then** it is an integer number of shannons written as a decimal string next to a currency, and parsing it back gives exactly the same value.
5. **Given** a log line or error report about a request that carried a sign in code, a cookie or a secret, **When** anyone reads it, **Then** those values appear as `[redacted]`.

---

### User Story 3 - The Fiber infrastructure is pinned, private and checked (Priority: P1)

The operator runs Dakika's hub and every user's Fiber node from one pinned release, on a private network that the internet cannot reach, and the system refuses to move money through any node that is not on the pinned release.

**Why this priority**: The constitution makes fnn 0.10.1, a private RPC surface and a single gateway non negotiable. A mistake here can lose funds or break channels, which would end the demo.

**Independent Test**: Start the hosted stack, run the external port check and the version check, then start one node on a different image and confirm it is refused and the operator is alerted.

**Acceptance Scenarios**:

1. **Given** the hosted stack is running, **When** a port scan is run from outside the server, **Then** only remote administration (22) answers, no Fiber RPC or peer port is reachable, and the API is reachable only at `https://api.dakika.codewitheugene.top` through the tunnel.
2. **Given** a user node container, **When** it is created, **Then** it is attached only to the private network and publishes no ports.
3. **Given** any node reports a version other than `FIBER_VERSION`, **When** the version check runs, **Then** that node is marked unusable, no payment is attempted through it, and an operator alert is raised within one check interval.
4. **Given** the hub itself reports a wrong version or is unreachable, **When** a payment feature is called, **Then** it fails with type `fiber_unavailable` and a plain message, while sign in, profiles, receipts and health keep working.
5. **Given** code outside the Fiber module tries to call a node's RPC, **When** lint runs, **Then** the change is rejected.

---

### User Story 4 - Ship safely to the hosted testnet every day (Priority: P1)

A developer opens a small pull request. Automated checks run lint, type checks, tests, a secret scan, a copy check and a performance and accessibility check. After review and merge, the web app deploys itself, and the operator deploys the API with one command that migrates the database, restarts only the API and runs the smoke test.

**Why this priority**: The working agreement says `main` is always deployable and the team deploys to the hosted environment at least once a day. Acceptance criteria only count on the hosted testnet deployment.

**Independent Test**: Merge a trivial change and measure the time until it is live on the hosted client and API with a passing smoke test. Push a branch containing a fake secret and confirm the push or the pull request is blocked.

**Acceptance Scenarios**:

1. **Given** a pull request, **When** checks run, **Then** lint, type checks, unit and database tests, the client build, the API description drift check, the migration drift check, the copy check, the secret scan and Lighthouse CI all run, and merging is blocked unless every one passes and one teammate approves.
2. **Given** a merge to `main`, **When** the client deploy finishes, **Then** the public site serves the new build within 10 minutes.
3. **Given** the operator runs the server deploy command, **When** it finishes, **Then** pending migrations are applied, only the API container is restarted, the smoke test has passed, and a deploy record with the commit, time and operator is written.
4. **Given** a commit containing something that looks like a private key or API key, **When** it is pushed, **Then** push protection or the secret scan blocks it and the team follows the rotation runbook.
5. **Given** the submission has been tagged `v1.0.0-hackathon` (the full freeze in DR-050), **When** someone runs the server deploy command on the submitted deployment, **Then** it refuses unless an outage fix reason is given, and that reason is recorded with a timestamp.

---

### User Story 5 - Features publish domain events and run background jobs reliably (Priority: P1)

A feature records a business fact (for example a minute was paid) and, in the same database transaction, publishes a domain event. Notifications, analytics, the audit log and webhooks each receive that event at least once, even if the process restarts. Features also schedule background jobs (no-show resolution, reconciliation, nightly demo refill) that survive restarts and never run twice at the same time.

**Why this priority**: Deposits (008), reconciliation (009), notifications (010), webhooks (011), the operator console (012) and demo resets (013) all depend on durable events and jobs. Losing an event can mean a missed deposit resolution message or a missing webhook.

**Independent Test**: Publish an event inside a transaction and roll it back, then publish one and commit, then kill the process while subscribers are running. After restart, the rolled back event was never delivered and the committed event reached every subscriber at least once.

**Acceptance Scenarios**:

1. **Given** a state change and an event published in the same transaction, **When** the transaction rolls back, **Then** no subscriber ever receives the event.
2. **Given** a committed event, **When** one subscriber fails, **Then** the other subscribers still receive it and the failing subscriber is retried with backoff.
3. **Given** an event type that is not in the catalogue or a payload that does not match its schema, **When** a feature publishes it, **Then** publishing fails at once and nothing is stored.
4. **Given** a scheduled job, **When** two API instances run at the same time (for example during a botched deploy), **Then** only one of them runs scheduled jobs and in process timers, and the other logs that it is a follower.

---

### User Story 6 - Recover from failure without losing money records (Priority: P2)

When the server, the database or a node fails, the operator restores service from daily backups and documented procedures, without ever restoring stale channel data over a node that has made newer payments.

**Why this priority**: The hosted demo must stay up through February 2027 for judging (risk R11). Backups matter less in the first days and more as pilot and judge data accumulates.

**Independent Test**: Run the restore drill. Restore the latest database dump into a fresh database, start the API against it, and pass the smoke test, timing the whole drill.

**Acceptance Scenarios**:

1. **Given** the nightly backup has run, **When** the operator lists backups, **Then** a dump from the last 24 hours exists on the server and a copy exists off the server, and dumps older than 14 days are removed.
2. **Given** a node data directory backup is requested, **When** the node is still running, **Then** the backup script refuses and explains that the node must be stopped first.
3. **Given** a nightly backup fails or does not run, **When** the expected time passes, **Then** the operator is alerted.

---

### User Story 7 - Every screen is ready for more languages (Priority: P2)

Every user facing string lives in a message catalogue, English ships first, and adding Kiswahili or Bahasa Indonesia later means adding a catalogue, not rewriting screens. The catalogue is also where the team checks that no crypto vocabulary reaches users.

**Why this priority**: The regional story (F32) and the vocabulary rule both depend on strings being in one place from day one. Retrofitting later costs far more than starting this way.

**Independent Test**: Add a pseudo locale that wraps every English string in brackets, switch to it, and confirm every visible string on a sample of screens changes. Add the word "wallet" to the English catalogue and confirm the copy check fails.

**Acceptance Scenarios**:

1. **Given** a screen, **When** it renders, **Then** all visible text, accessible names and page titles come from the catalogue, and numbers, money, dates and minute counts follow the locale's formatting and plural rules.
2. **Given** an English catalogue entry that uses a banned word (channel, node, invoice, wallet, token or hash), **When** checks run, **Then** they fail and name the key, unless the key is on the reviewed allow list for receipt small print or sits in the operator console or a section labelled "For engineers" (DR-038).
3. **Given** a key that is missing from a future non English catalogue, **When** that locale is used, **Then** the English text is shown instead of a raw key.

---

### User Story 8 - Mainnet profile defined but locked (Priority: P3, Later)

The configuration knows what a mainnet deployment needs (mainnet currency, no demo mode, no mocked money, no treasury key) so the team can move to mainnet after licensing, but today a mainnet start is refused.

**Why this priority**: Mainnet is roadmap only (W02). Defining the profile now prevents testnet shortcuts from leaking into production later, but nothing needs to run.

**Independent Test**: Start the API with the mainnet environment selected and confirm it refuses with a message explaining that mainnet is locked.

**Acceptance Scenarios**:

1. **Given** the mainnet environment is selected, **When** the API starts, **Then** it exits with a clear message that mainnet is locked in this release.
2. **Given** the mainnet profile validation, **When** it is evaluated in a test with the lock lifted, **Then** it rejects demo settings, mock money settings and a treasury key, and requires the mainnet currency.

---

### Edge Cases

- **Missing or malformed configuration.** The API exits before opening a port, names every invalid setting at once, and never prints a value. A secret that is present but still set to a placeholder such as `change-me` is treated as missing on testnet.
- **A secret pasted into a `NEXT_PUBLIC_` variable.** The client build fails, because anything with that prefix reaches browsers.
- **Clock skew.** All stored times come from the server clock in UTC. Times sent by browsers (for example heartbeat timestamps) are never trusted for billing.
- **Time zones and daylight saving.** Nairobi has no daylight saving, but viewers elsewhere do. Display always converts from UTC at render time with the viewer's time zone, so a booking shown in London and Nairobi refers to the same instant.
- **Money edge values.** Zero, one shannon, the largest stored value, leading zeros, a plus or minus sign, decimals, exponents, whitespace, JSON numbers instead of strings and values above the storage limit are all tested. Anything non canonical is rejected with `invalid_request`.
- **Identifiers.** An id with the wrong prefix, wrong length or characters outside the alphabet is rejected before any database lookup. Ids are case sensitive.
- **Duplicate request ids.** Ids are generated by the server only, so a client cannot inject or reuse one. Any id the client sends is logged as a separate field.
- **Very large or slow requests.** Bodies above the size limit are rejected with `invalid_request`. Requests are timed out rather than left hanging, and the timeout returns the envelope.
- **Unknown routes and methods.** Both return the envelope (`not_found`) with a request id, not a framework default page.
- **Rate limiting behind the tunnel.** Limits use the real client address passed by the edge network, so all users are not limited as one, and a client address header sent by the browser itself is ignored.
- **Tunnel down.** If the tunnel process stops, the API is unreachable even though it is healthy. The tunnel runs with automatic restart, and the external uptime monitor on the public health URL alerts the team.
- **Event publisher crashes after commit and before delivery.** Delivery jobs are stored in the same transaction as the event, so they run after restart.
- **A subscriber keeps failing.** It is retried with backoff up to a limit, then marked failed and reported to the operator, without blocking other subscribers.
- **Job runs late after downtime.** Scheduled jobs that missed their slot run once on restart, not once per missed slot, and every job is idempotent.
- **Two API processes.** Only the leader runs schedules and in process timers. The follower serves requests but logs a warning, and the deploy procedure stops the old process before starting the new one.
- **Migration fails halfway.** Each migration runs in a transaction. The deploy stops, the old API keeps running against the unchanged schema, and the operator is told.
- **API started against an older schema.** It refuses to start while migrations are pending, so new code never runs against an old schema.
- **Fiber node slow or rate limited.** RPC calls time out and back off. Calls to the same node for ticks are never sent concurrently (an obligation on the gateway in 006).
- **fiber-forge runs a different Fiber version.** The same version check applies locally and the README explains how to pin the image.
- **Testnet problems.** If CKB testnet or the public Fiber nodes are down, local development and CI still work because they use the local network and test doubles.
- **Disk nearly full.** Logs are rotated and capped, backups are pruned, and the operator is alerted at 80 percent.
- **Restore over a live node.** The Fiber restore procedure refuses to overwrite a data directory that has newer channel state, because restoring stale channel data can lose funds.
- **Secret leaked to git.** The rotation runbook says how to rotate each secret, and history rewriting is never relied on because a pushed secret must be treated as compromised.
- **Slow networks and mobile.** Client bundles stay within the Lighthouse budgets, and the CI performance check runs with mobile emulation and network throttling.
- **Accessibility of foundation screens.** The global error page, not found page and loading states are keyboard reachable, announced to screen readers and readable at 360 px wide.
- **Deploy during a live session.** The deploy command warns when sessions are running, and the API restart is fast enough that presence timeouts in 007 decide what happens. Ticks are never paid twice because the minute index is unique.

## Requirements *(mandatory)*

### Functional Requirements

#### Repository and project setup

- **FR-001**: The repository MUST contain exactly two code folders, `client/` and `server/`, each with its own package manifest, plus root workspace files that let one install command set up both. Every dependency version MUST be pinned exactly to the pinned technology stack in `docs/specs/README.md`, and the package manager and runtime versions MUST be declared so a mismatch fails installation.
- **FR-002**: Both folders MUST compile in the strictest type checking mode, and type checks MUST pass before merge.
- **FR-003**: The server MUST publish a small shared module (identifiers, money, time, error envelope, pagination, event envelope and request and response schemas) that the client imports. The client MUST NOT import any other server code, and lint MUST enforce this.
- **FR-004**: The web app MUST be organised into four route groups (marketing, app, developers, ops), each with its own layout, so public pages, signed in screens, the developer portal and the operator console can differ in rendering, navigation and indexing without changing any URL in the client route map.
- **FR-005**: The API MUST expose the surfaces in the master map under stable prefixes (`/app` for the App API, `/v1` for the public API, `/ops` for the Ops API, `/ws` for WebSocket channels, `/hooks` for provider callbacks, `/health` for health) plus an internal liveness endpoint `/livez` that reports only that the process is up, and each feature MUST register its routes from its own module folder.

#### Environments, configuration and secrets

- **FR-006**: The system MUST support four environments, `local` (laptop with the fiber-forge network), `test` (automated tests), `testnet` (hosted) and `mainnet` (defined but locked), selected by one setting. Selecting `mainnet` MUST stop the API at start with a plain message until the lock is removed by a future change.
- **FR-007**: All server configuration MUST be read from the environment and validated once at start. Any missing, malformed or placeholder value MUST stop the process before it accepts traffic, listing every problem by setting name and never printing a value.
- **FR-008**: Every product constant (tick length, deposit minutes, grace periods, fee, caps, liquidity sizes, demo rates) MUST be read by the name used in the constants registry `docs/specs/constants.md` (DR-014), with the registry's values as defaults, and MUST be listed with a comment in the example environment file. Retired names listed at the top of the registry MUST be rejected by the configuration schema.
- **FR-009**: The mainnet profile MUST reject demo settings, mock money settings and a treasury private key, and MUST require the mainnet Fiber currency.
- **FR-010**: The client MUST receive only values that are safe to publish (API and WebSocket URLs, network label, environment name, public error tracking key, analytics origin and site id, error tracking origin, call origin), named as in DR-016. The client build MUST fail if a known secret name is exposed to the browser.
- **FR-011**: Secrets (session secret, encryption key, email provider key, treasury key, node key passwords, node provider key, error tracking upload token, alert bot token, uptime tokens, tunnel token, database password) MUST be kept in the team vault, accessible to at least two team members, and on the server in a file readable only by the administrator. Secrets MUST never be committed, logged, returned by any endpoint or sent to a browser.
- **FR-012**: The server MUST provide one encryption helper for secrets stored in the database (node keys, deposit preimages, webhook signing secrets) that uses authenticated encryption with a key from configuration and records a key version with each value, so the key can be rotated without losing old values.
- **FR-013**: A rotation runbook MUST say, for every secret, where it lives, who can rotate it, how to rotate it and what breaks while it is rotated.

#### API conventions (errors, request ids, identifiers, money, time, lists)

- **FR-014**: Every API and WebSocket upgrade response MUST carry a server generated request id with the `req_` prefix in the `X-Request-Id` header. A client supplied request id MUST NOT replace it and MAY be logged as a separate field.
- **FR-015**: Every error from every API surface MUST use the shared envelope (`type`, `code`, `message`, `request_id`, plus the optional `param` when one input field is at fault and the optional `doc_url` on the public API only, DR-003). `type` MUST be one of `invalid_request`, `authentication`, `permission`, `not_found`, `conflict`, `rate_limited`, `payment_failed`, `fiber_unavailable`, `internal`. `code` MUST be a stable snake case string listed in the error code registry. App API messages MUST be plain language without crypto vocabulary.
- **FR-016**: Each error type MUST map to one HTTP status, as fixed in the error envelope contract, and rate limited responses MUST include a `Retry-After` header.
- **FR-017**: Unexpected failures MUST return `internal` with a generic message and the request id. Stack traces, SQL, RPC payloads and internal names MUST appear only in logs and the error tracker.
- **FR-018**: Schema validation failures MUST return `invalid_request` with code `parameter_missing` or `parameter_invalid` and the field path in `param`. Unknown routes MUST return `not_found` with code `route_not_found`.
- **FR-019**: Public identifiers MUST have a registered prefix followed by an underscore and 22 characters drawn uniformly from the 62 letters and digits by a cryptographically secure generator. The prefix registry MUST contain every prefix in the master map plus those registered by owning features, and any id with an unknown prefix, wrong length or wrong alphabet MUST be rejected as `invalid_request` with code `id_invalid` before any lookup.
- **FR-020**: Money MUST be integer shannons everywhere in code and storage, serialised in JSON as a canonical decimal string (no sign, no leading zeros, no decimals, no exponent) next to a `currency` field. JSON numbers MUST NOT be accepted for money. Parsing and formatting MUST round trip exactly.
- **FR-021**: The shared money module MUST provide exact helpers for addition, subtraction that never goes below zero without an explicit error, comparison, proportional fee calculation in parts per million rounded up, and conversion between CKB and shannons. Floating point MUST NOT be used for money anywhere. Conversion to display currency MUST happen only in the money formatter owned by 006, which the shared module exports so that `client/lib/money.ts` and server rendered documents (emails, printable receipts) use the same code (DR-010).
- **FR-022**: Times MUST be stored and transported as UTC ISO 8601 strings with a `Z` suffix and millisecond precision. Durations MUST be integers with a unit suffix in the field name (for example `tick_seconds`). Server code MUST read the current time from one replaceable clock so tests and demo speed can control it, and the client MUST display times in the viewer's time zone with locale aware formatting.
- **FR-023**: Every list endpoint MUST use cursor pagination with `limit` (1 to 100, default 20) and `starting_after` (an id), and return `data` and `has_more`.
- **FR-024**: The App API MUST accept credentialed cross origin requests only from the configured web app origins, and every state changing request (any method other than GET, HEAD and OPTIONS) on `/app` and `/ops` MUST be refused with `permission` and code `origin_not_allowed` when its `Origin` header is missing or not on the allow list (DR-006). The shared module MUST provide the origin allow list check that WebSocket handshakes (007) use to reject unknown origins.
- **FR-025**: The API description document MUST be generated from the route schemas and committed, and checks MUST fail when the committed document differs from the generated one.

#### Observability

- **FR-026**: The API MUST write structured JSON logs, one line per request with request id, method, route pattern, status, duration in milliseconds and the acting user id when known, plus lines for job runs, event deliveries, Fiber calls and startup checks. Request and response bodies MUST NOT be logged.
- **FR-027**: A single redaction list MUST remove secrets, cookies, authorisation headers, sign in codes, preimages, private keys, API key secrets, webhook secrets and email addresses from logs and error reports, and a test MUST prove each listed field is redacted.
- **FR-028**: Logs MUST be rotated and capped on the server (14 days and a fixed size limit), so logging can never fill the disk.
- **FR-029**: Errors on the client and server MUST be reported to the error tracker when a key is configured, tagged with environment, release (commit) and request id, scrubbed with the same redaction list, with session replay off. With no key configured, reporting MUST be off without errors.
- **FR-030**: Background jobs and event deliveries MUST carry the request id of the request that caused them (as a correlation id), so one id traces a request through the jobs it started.

#### Database and migrations

- **FR-031**: The system MUST use one PostgreSQL 18 database. Each owning feature MUST define its tables in its own module, and only that module MAY write them. Other features MUST read through the owner's service.
- **FR-032**: Schema changes MUST be made through generated, reviewed and committed migration files that are forward only and never edited after merge. Applying migrations MUST be one command, MUST take a database lock so two runs cannot overlap, and MUST run each migration in a transaction.
- **FR-033**: The API MUST refuse to start while any committed migration is not yet applied.
- **FR-034**: Money columns MUST be 64 bit integers of shannons, time columns MUST be time zone aware, and identifier columns MUST be text constrained to the entity's prefix. Floating point and decimal types MUST NOT be used for money.
- **FR-035**: Checks MUST fail when the schema definitions and the committed migrations disagree.

#### Background jobs

- **FR-036**: Features MUST register background jobs by name in the form `<feature>.<job>`, with an optional UTC schedule, a retry policy and a singleton rule, and every job handler MUST be safe to run more than once.
- **FR-037**: Only one API process at a time (the leader, chosen by a database lock) MUST run scheduled jobs and in process timers such as the tick scheduler in 007. Other processes MUST serve requests and log that they are followers.
- **FR-038**: Jobs that fail after their retries MUST be logged, reported to the error tracker and exposed through a job status read service for the operator console (012).
- **FR-039**: On shutdown the API MUST stop taking new work, let running jobs and requests finish for up to 30 seconds, close WebSocket connections with a "server restarting" reason, and then exit.

#### Domain event bus

- **FR-040**: Features MUST publish domain events inside the same database transaction as the state change they describe. A committed event MUST be stored with an `evt_` id, type, version, time it occurred, payload and correlation id, and MUST be delivered at least once to every subscriber of its type. A rolled back transaction MUST deliver nothing.
- **FR-041**: Every event type MUST be in a catalogue that matches the master map's domain events table and its list of internal events, with a payload schema per type and version and a flag that marks each type public or internal. Internal events MUST never reach the webhook subscriber (DR-044). Booking times in payloads MUST be named `start_at` (DR-022). Publishing an unknown type or an invalid payload MUST fail immediately.
- **FR-042**: Subscribers MUST be registered by name (for example `notifications`, `analytics`, `audit`, `webhooks`), each subscriber MUST receive each event independently with its own retries, and one failing subscriber MUST NOT delay the others. Subscribers MUST be idempotent on the event id.
- **FR-043**: Event payloads MUST contain identifiers, amounts, states and reasons only, never email addresses, display names or secrets.
- **FR-044**: Stored events MUST be kept for at least 90 days and then pruned by a scheduled job, and the bus MUST offer a read service to list events by type and time for 011 and 012.

#### Fiber node infrastructure

- **FR-045**: The hub MUST run from the pinned Fiber release image, pinned by tag and by content digest, with a host data directory and automatic restart. It MUST dial out to its peers and publish no port (neither RPC nor peer), unless a later decision opens the peer port for inbound peers, which MUST then be added to the firewall script and the external port check together.
- **FR-046**: User node containers MUST attach only to the private network, publish no ports and use the same pinned image. The private network MUST be defined in the deployment files. Creating and running per user containers is owned by the node provider in 006.
- **FR-047**: Every node in use (hub and user nodes, locally and hosted) MUST report exactly `FIBER_VERSION` at API start and at every health probe. A mismatched or unreachable node MUST be marked unusable and MUST NOT be used for any payment, and the operator MUST be alerted through 012.
- **FR-048**: When the hub is unusable, payment features MUST fail with `fiber_unavailable` and a plain message, while non payment features and the health endpoint keep working.
- **FR-049**: Only the Fiber module MAY send Fiber RPC requests. Its transport MUST reject any method not on the allow list, apply timeouts, convert amounts between integers and hex only inside the module, map RPC errors to typed errors, and log every call with method, node reference, duration and result without secret parameters. Lint MUST reject imports of the transport from outside the module.
- **FR-050**: A scheduled check run from outside the server MUST confirm that only port 22 is open, and MUST alert the team if any other port answers.
- **FR-051**: The server firewall rules MUST be kept as a script in the repository and match the external port check.
- **FR-052**: Local development MUST use the fiber-forge three node network pinned to the same Fiber release, with the nodes mapped to the roles hub, tutor and student, and the same version check applied.

#### Continuous integration

- **FR-053**: Every pull request and every push to `main` MUST run, in parallel where possible, install from the lockfile, lint, type checks, unit tests for both folders, database tests against PostgreSQL 18, the client production build, the API description drift check, the migration drift check, the copy check, the secret scan, and Lighthouse CI on the main public pages with mobile emulation. Merging MUST require all of them to pass and one approval.
- **FR-054**: Lighthouse CI MUST fail when a checked public page scores below 0.9 for performance or below 1.0 for accessibility, or when Largest Contentful Paint exceeds 2.5 seconds under mobile throttling.
- **FR-055**: Integration tests against a local Fiber network MUST be runnable with one command on a laptop and MUST run nightly in CI.
- **FR-056**: The smoke test MUST be runnable against local and hosted stacks with one command, MUST exit non zero naming the failing step, and MUST include the platform steps (liveness, health reachable, request id present, error envelope shape, pinned versions, TLS valid). Owning features MUST add their own steps (sign in, top up, a short session with paid minutes, receipt, deposit no-show).

#### Continuous delivery

- **FR-057**: The web app MUST deploy automatically to production from `main` and build preview deployments for pull requests. Previews serve public pages and MAY show signed in screens only against a local or test API.
- **FR-058**: The API MUST be deployed with one documented command on the server that pulls the commit, builds the image, applies migrations, restarts only the API container, runs the smoke test and writes a deploy record (commit, time, operator, result). It MUST NEVER restart, recreate or reconfigure a Fiber container.
- **FR-059**: The previous API image MUST be kept so one command can roll back. Migrations MUST follow an expand then contract rule so the previous image keeps working after a migration.
- **FR-060**: The API MUST be published only through an outbound tunnel from the server to the edge network that terminates TLS for `api.dakika.codewitheugene.top`. The tunnel MUST forward HTTP and WebSocket traffic to the API on the private container network, the API MUST read the real client address from the edge's client address header and from no other source, and responses MUST send strict transport security. The API MUST NOT bind to any public interface.
- **FR-061**: Every long running container MUST have a health check, an automatic restart policy and capped log files.
- **FR-062**: Freeze happens in two steps (DR-050). From the feature freeze at 12:00 Nairobi on Thursday 17 December, merges to `main` are limited to fixes. From the full freeze at submission (tag `v1.0.0-hackathon`), the deploy command on the submitted deployment MUST refuse to run unless given an outage fix reason, which it records with a timestamp in the deploy record, and later work MUST go to the separate `dakika` repository and its `next` deployment, never to the submitted one.

#### Backups and recovery

- **FR-063**: The database MUST be dumped daily, kept for 14 days on the server, copied off the server in encrypted form, and restored successfully at least once in a drill before the feature freeze. A missed or failed backup MUST alert the operator.
- **FR-064**: The Fiber data directory backup script MUST refuse to run while its node is running and MUST label each copy with node name and time. The restore procedure MUST warn that restoring stale channel data over a node that made newer payments can lose funds, and MUST require explicit confirmation.

#### Secret scanning

- **FR-065**: Secret scanning MUST run on every push and pull request and block merging on a finding. Repository push protection MUST be turned on. A finding MUST be handled by rotating the secret, not only by removing it from history.

#### Internationalisation

- **FR-066**: Every user facing string, accessible name and page title in the web app MUST come from the message catalogue `client/messages/en.json` (next-intl), organised by feature namespace. There is no `lib/copy.ts` (DR-055). English MUST be the default and only shipped locale. The locale MUST NOT appear in URLs, and adding a locale MUST need only a new catalogue and its registration.
- **FR-067**: Minute counts and other quantities MUST use plural rules, and numbers, money and dates MUST use locale aware formatting.
- **FR-068**: A key missing from a non English catalogue MUST fall back to English. A key used in code but missing from the English catalogue MUST fail checks.
- **FR-069**: The copy check MUST fail when the English catalogue contains a banned word (channel, node, invoice, wallet, token, hash, and CKB outside receipt small print) in any key not on a reviewed allow list. Keys in the `ops` namespace and keys under a `forEngineers` segment are exempt (DR-038).
- **FR-070**: The client MUST map known error codes to catalogue messages and fall back to the server's plain language message for unknown codes.

#### Developer experience

- **FR-071**: The root README MUST give prerequisites and exact commands to run the local stack, seed it, run the tests, run the smoke test and deploy, and a teammate who did not write it MUST verify it on a fresh machine.
- **FR-072**: The seed command MUST create one operator, one tutor and one student for local and test environments through the owning features' services, MUST be safe to run repeatedly, and MUST refuse to run on hosted environments.
- **FR-073**: The example environment file MUST list every setting with a comment, safe placeholder values and the environments it applies to, and a command MUST check a local environment file against the configuration schema.

### Key Entities *(include if feature involves data)*

- **Domain event**: A durable record that a business fact happened (for example `session.minute_paid`). It has an `evt_` identifier, a type from the catalogue, a schema version, the time it occurred, a payload of identifiers and amounts, and a correlation id. Owned by this feature, consumed by 010, 011, 012 and 015.
- **Event delivery**: The record that one subscriber has processed one event, used for at least once delivery and idempotency. Owned by this feature.
- **Deploy record**: A line in the server's deploy log with commit, time, operator, result and, after the full freeze, the outage fix reason. Kept as a file on the server, not in the database.
- **Job**: A named background task with a schedule, retry policy and state, stored by the job runner. Owned by this feature as infrastructure. The work each job does is owned by the registering feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teammate who did not build the setup runs the full local stack and gets a passing local smoke test in under 30 minutes on a fresh machine, using only the README.
- **SC-002**: 100 percent of error responses produced by the automated contract tests match the shared envelope, and 100 percent carry a request id that can be found in the logs.
- **SC-003**: Zero secrets are found in the repository history by the secret scan, and zero secret values are found in a full day of hosted logs checked before the feature freeze.
- **SC-004**: A merged change is live on the hosted client within 10 minutes and on the hosted API within 15 minutes of running the deploy command, with the smoke test passing.
- **SC-005**: Every scheduled external port check during the hackathon and judging period finds only port 22 open.
- **SC-006**: In the restore drill, the team restores the database and passes the smoke test within 60 minutes, losing at most 24 hours of data.
- **SC-007**: A node on the wrong version is detected and refused within 60 seconds, and no payment is ever attempted through it.
- **SC-008**: Nine out of ten pull request check runs finish within 10 minutes.
- **SC-009**: Adding a pseudo locale changes 100 percent of visible strings on the sampled screens without editing any screen.
- **SC-010**: In a test that stops the process while deliveries are pending, every committed event reaches every subscriber at least once after restart and no rolled back event is ever delivered.
- **SC-011**: The main public pages meet the Lighthouse thresholds in FR-054 on every merge to `main`.

## Assumptions

- The team uses one VPS (4 vCPU, 8 GB RAM, Ubuntu 24.04) for the API, database, hub and user nodes, as in `docs/7. build-steps/01-environment-setup.md`. One API process is enough for hackathon and judging load.
- Hosting follows the Domains and hosting section of `docs/specs/README.md`. The web app runs on Vercel Pro at `https://dakika.codewitheugene.top` with preview deployments. The API, WebSockets, health and ops API run on the VPS and are published only through a Cloudflare Tunnel at `https://api.dakika.codewitheugene.top`. The VPS firewall allows only SSH inbound. Transactional email sends from `noreply@dakika.codewitheugene.top`. A status page at `status.dakika.codewitheugene.top` is Later.
- The API deploy stays a command the operator runs on the server, not an automatic deploy from CI, so CI never holds a server login. This matches the runbook in `docs/7. build-steps/09-deploy-and-operations-runbook.md`.
- The web app (`dakika.codewitheugene.top`) and the API (`api.dakika.codewitheugene.top`) are same site, so the session cookie `__Secure-dakika_session` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Domain=dakika.codewitheugene.top`, DR-006) works for fetches and WebSocket upgrades. The cookie itself is set by 004. This feature provides the `Origin` check on state changing requests.
- Public identifiers are used directly as primary keys (text with a prefix check), as decided in DR-001, which supersedes `docs/5. solution/05-data-model-and-api.md`. This avoids two ids per row.
- The domain event id (`evt_`) is the same id that 011 exposes to developers as the webhook event id, so one fact has one id everywhere.
- The input line above quotes the original request. Its mention of Caddy and of Fly is superseded. The API is published only through the Cloudflare Tunnel and Caddy is not used (DR-040), and the client runs on Vercel.
- Node 26.14.0 and pnpm 12.26.0 are the runtime and package manager, as pinned in `docs/specs/README.md`. The older "Node 20 or later" and "pnpm 9 or later" lines in `server/README.md` and the environment setup doc are out of date and are reported.
- English is the only shipped locale in the hackathon. Kiswahili and Bahasa Indonesia catalogues are Later (F32).
- The error tracker and uptime monitor use free tiers, which is acceptable for a hackathon and is rechecked before launch.
- An off server copy of backups uses the VPS provider's backup or object storage service. The exact provider is chosen on day 1 and recorded in `docs/7. build-steps/04-spikes-and-decisions.md`.
- The Fiber gateway operations (invoices, payments, channels, node provider) are owned by 006. This feature owns only the transport, allow list mechanism, hex conversion and version check they are built on.
- The health endpoint and its content are owned by 012. This feature provides only `/livez` for container health checks.
- Security headers and the Content Security Policy for the web app are owned by 014. This feature applies safe defaults on the API only.
