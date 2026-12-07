# Research: Operator console and observability

## R1. Serve health from a stored probe

**Decision.** `ops.health_probe` runs every `HEALTH_PROBE_SECONDS` (default 60) on the leader, writes one `health_checks` row per component, and `GET /health` reads the latest row per component (one indexed query), memoised in process for 10 seconds. If the newest probe is older than three intervals, status is `degraded` with `"stale": true`.

**Rationale.** The endpoint is public. Contacting Fiber nodes per request would let anyone load the hub's RPC. A stored probe also gives history for the console.

**Alternatives considered.** Live checks per request with a cache (still lets a cold cache hit RPC under a flood). A separate status service (another process to keep alive).

## R2. Status codes for monitors

**Decision.** `ok` and `degraded` return 200. `down` returns 503 with the same JSON body. `HEAD /health` returns the same status with no body.

**Rationale.** Better Stack and most monitors alert on non 2xx. `degraded` should be visible on the console and in the JSON without paging everyone at 3am.

**Alternatives considered.** Always 200 with a keyword check (fragile, and the deploy script and smoke test prefer status codes).

## R3. Audit log design

**Decision.** `record(tx, entry)` inserts into `audit_log_entries` inside the caller's transaction. A database trigger `audit_log_entries_no_change` raises on `UPDATE` and `DELETE`, and a statement trigger raises on `TRUNCATE`, so the application role cannot alter history. An `audit` subscriber on the 001 event bus records every domain event once (idempotent through 001's `event_deliveries`). The details object passes through 001's redaction list and a size limit of 8 KiB. Hash chaining is Later (User Story 8).

**Rationale.** Atomic with the change it describes. Immutable even if application code has a bug. Events are audited without every feature calling `record` twice.

**Alternatives considered.** Writing audit only through events (would miss non event transitions such as a tick moving to `paying`, and would lag). Revoking privileges with a separate database role (the app already uses one role for migrations and runtime in 001, so a trigger is simpler). Hash chain now (needs a serialising lock on every insert, which would contend with tick transactions, deferred).

## R4. Alert evaluation

**Decision.** `ops.evaluate_alerts` runs every minute (pg-boss cron on the leader). Each rule in `alerts/rules.ts` is a pure function from a snapshot (latest health checks, owner read services, job status) to a list of conditions `{ rule, subjectKey, severity, summary, details }`. The evaluator upserts by `(rule, subject_key)` where state is open or acknowledged, counts consecutive clear evaluations (`clear_streak`) and resolves at 2, and reopens a resolved alert with the same key if it resolved less than an hour ago.

**Rationale.** Minute granularity meets the 2 minute notification target. Pure rules are easy to test. Hysteresis avoids flapping.

**Alternatives considered.** Evaluating inside each feature at the moment of failure (spreads alert logic everywhere and misses "nothing happened" conditions such as stale payments). Prometheus and Alertmanager (heavy for one VPS).

## R5. Notification channels

**Decision.** Telegram via `POST https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/sendMessage` with `chat_id` `TELEGRAM_CHAT_ID`, plain text, no personal data. Email via 010's transactional send service with template `ops_alert` to `OPS_ALERT_EMAILS` from `noreply@dakika.codewitheugene.top`. Each evaluation sends at most one combined message per channel. Sends are made after the alert rows commit, recorded in `alerts.last_notified_at`, and retried on the next evaluation if they failed.

**Rationale.** Two independent channels. One message per evaluation prevents storms.

**Alternatives considered.** Better Stack incidents for every rule (its free tier limits monitors and it cannot see inside the app). Slack (the team uses Telegram).

## R6. Uptime monitoring and heartbeats

**Decision.** Better Stack free tier. Monitors on `https://api.dakika.codewitheugene.top/health` (expect 2xx), `https://dakika.codewitheugene.top/` and `https://dakika.codewitheugene.top/demo-status`, every 3 minutes, alerting email and Telegram (Better Stack's Telegram integration). Heartbeats from `ops.health_probe` (every 5 minutes, grace 10 minutes), `pg-backup.sh` (daily, grace 2 hours) and `demo.nightly_reset` (daily, grace 2 hours). URLs are secrets in `BETTERSTACK_HEARTBEAT_URLS` (JSON map of name to URL).

**Rationale.** An outside view catches the cases where the server, the tunnel or the leader process is dead and nothing inside can alert. Pinned in `docs/specs/README.md`.

**Alternatives considered.** UptimeRobot (fewer heartbeat features on free tier). Self hosted Uptime Kuma (on the same VPS it would die with it).

## R7. Metrics computed on read

**Decision.** `metrics.ts` computes each operational metric on request from owners' read services (007 tick and session aggregates, 008 resolution stats, 006 liquidity and fee totals, 012's own alerts), for a window and population. Results are memoised for 30 seconds per (window, population). Product metrics (north star, activation, onboarding, funnels, repeat intent) are computed by 015 and shown through its panel on `/ops/metrics/product` (DR-042).

**Rationale.** Data volumes are small (thousands of ticks). No duplicate store to reconcile.

**Alternatives considered.** Materialised views (owned tables of other features, violates ownership). A metrics database such as Prometheus (more infrastructure, and the numbers needed are business aggregates).

## R8. Population filter

**Decision.** `population=pilot` excludes any session, tick, deposit or account where either participant is a demo account (from 013's `demoUserIds()`). `demo` includes only those. `all` includes everything. Default on the console is `pilot`.

**Rationale.** The submission must not count judges' and our own demo traffic as pilot usage (constitution III).

**Alternatives considered.** Tagging every row with a demo flag (requires every owner to add columns, more drift).

## R9. Console refresh and UI patterns

**Decision.** TanStack Query `refetchInterval` of 10 seconds (overview) and 5 seconds (sessions) with `refetchIntervalInBackground: false`, so polling stops in hidden tabs. Tables follow the Modern Web Guidance `responsive-table` guide (semantic `<table>`, caption, `role="region"` wrapper with `tabindex="0"`, sticky headers, container query stacked layout with labels injected from `data-label`). Confirmations follow the `dialog` guide (native `<dialog>` opened with `showModal()`, `form method="dialog"`, no extra ARIA, `overscroll-behavior: contain`). Ids and payment references use the `copy-button` guide (button with `aria-label` naming the value, a `role="status"` bubble outside the button). Alert changes are announced with a `role="status"` region, other refreshes are silent. Charts use Recharts with a visible "Show as table" toggle and a `<table>` fallback.

**Rationale.** Polling is enough for operators and needs no new channel. Native patterns are accessible with less code (constitution V).

**Alternatives considered.** A WebSocket ops channel (more server code, reconnection logic). A data grid library (heavy, unnecessary for these row counts).

## R10. Vocabulary exception

**Decision.** Technical Fiber terms are allowed only in the `ops` catalogue namespace. 001's copy check skips `ops.*` keys. The `(ops)` layout is only reachable by operators.

**Rationale.** Staff need precise terms. Users never see them.

**Alternatives considered.** Banning the words in the console (slows incident response).

## R11. Creating operators

**Decision.** `pnpm ops:grant-operator <email>` run inside the API container calls 004's `users.createOperator(email)`, which creates or upgrades an account with role `operator`. There is no web route to grant the role.

**Rationale.** Removes privilege escalation through the web app.

**Alternatives considered.** An admin page (one more attack surface). Seeding from configuration (operator emails in env, easy to forget to remove).

## R12. Idempotent support actions

**Decision.** Every `POST /ops/...` action requires an `Idempotency-Key` header (UUID generated by the console when the dialog opens). `operator_actions` has a unique index on `(operator_id, idempotency_key)`. A repeat returns the stored result. The action and its audit entry commit in the same transaction as the owner's change when the owner exposes a transactional call, otherwise the action row is written as `requested` first and updated to `succeeded` or `failed`.

**Rationale.** Double taps on phones are common during incidents.

**Alternatives considered.** 011's `IdempotencyRecord` (scoped to the public API and API keys).

## R13. Probe concurrency and timeouts

**Decision.** The probe checks the hub first, then user nodes with at most 5 concurrent checks and a 3 second timeout each, using `Promise.allSettled`. Treasury balance has a 5 second timeout and falls back to the last known value with its time.

**Rationale.** One slow node must not delay the whole probe or the heartbeat.

**Alternatives considered.** Sequential checks (20 nodes times 3 seconds could exceed the interval).

## R14. Rate limits

**Decision.** `/health` 60 requests per minute per client address, `Cache-Control: public, max-age=10`. `/ops/*` 300 per minute per operator. Telegram sends are naturally limited to one per channel per evaluation.

**Rationale.** Keeps the public endpoint cheap and the console responsive.

**Alternatives considered.** No limit on health (the in process cache already protects the database, but a limit also protects bandwidth and logs).

## R15. Public stats for the marketing counter

**Decision.** `GET /app/public/stats` (master map API surface, owner 012) returns all time paid minutes, completed sessions, last paid time and `as_of`, computed from 007's tick aggregates, memoised in process for 60 seconds, with `Cache-Control: public, max-age=60` and the same per address limit as `/health`. It returns the last good figures when an owner read fails.

**Rationale.** 003 needs one cheap public number. 012 already aggregates ticks for health, so no new store is needed. Counts carry no personal data.

**Alternatives considered.** Reading 015's product metrics (adds a dependency on analytics for a public page and mixes cohorts). Computing it in 003 (the client cannot read 007's data).

## R16. Forwarded job heartbeats

**Decision.** The probe forwards Better Stack heartbeats `deposits_sweep` and `reconciliation_run` when 001's `jobStatus()` shows 008's sweep and 009's reconciliation run completed recently, instead of asking 008 and 009 to ping Better Stack themselves.

**Rationale.** Keeps monitoring secrets and URLs in one module, needs no change in 008 or 009, and still alerts from outside when either job stalls.

**Alternatives considered.** Pings from inside each job (spreads `BETTERSTACK_HEARTBEAT_URLS` across modules). Internal alerts only (`job_failed` misses a job that silently stops being scheduled).

## Modern Web Guidance used

Searched and retrieved on 2026-12-04 with `npx -y modern-web-guidance@latest`.

* `responsive-table` for every console table.
* `dialog` for action confirmations.
* `copy-button` for ids and payment references.
* `efficient-background-processing` and the TanStack option above for pausing refresh when hidden.
* `security` section 1.4 for `frame-ancestors 'none'` on console pages (headers owned by 014).
