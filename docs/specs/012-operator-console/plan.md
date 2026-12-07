# Implementation Plan: Operator console and observability

**Branch**: `012-operator-console` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/012-operator-console/spec.md`

## Summary

Add one server module, `server/src/ops`, and one client route group, `client/app/(ops)`. The server module owns four tables (audit log entries, operator actions, alerts, health checks), the public `GET /health` served from the latest stored probe, the public `GET /app/public/stats` for the marketing counter, the Ops API under `/ops/*` for operators (with the ops router that 014 and 015 mount their `/ops/reports`, `/ops/research` and `/ops/metrics/product` routes on), an audit service that every feature calls inside its own transaction plus an `audit` event subscriber, a probe job and an alert evaluation job on pg-boss, Telegram and email notifiers, heartbeats to Better Stack (including forwarded heartbeats for 008's deposit sweep and 009's reconciliation run), operational metrics computed on read from owners' read services (product metrics are 015's, DR-042), and support actions that delegate to the owning features (007 pause and end, 004, 008, 009, 011, 013). The client renders the overview, sessions, nodes, reconciliation, users and audit pages, and hosts 014's reports pages, 015's research page and 015's product metrics panel inside the ops shell, with TanStack Query polling, native `<dialog>` confirmations, responsive tables and Recharts with table fallbacks. Hosts are `https://api.dakika.codewitheugene.top` for `/health`, `/app/public/stats` and `/ops/*`, reached only through the Cloudflare Tunnel (DR-040), and `https://dakika.codewitheugene.top/ops` for the console.

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node.js 26.14.0 (server) and Next.js 16.5.0 with React 19.3.1 (client), per 001.

**Primary Dependencies**: Server uses fastify 5.12.8 with fastify-type-provider-zod 7.0.0, drizzle-orm 0.45.4, pg-boss 12.41.0 (through 001's job registry), @fastify/rate-limit 11.3.0, zod 4.6.7, `fetch` for Telegram and Better Stack. Client uses @tanstack/react-query 5.108.4, recharts 3.11.3, next-intl 4.16.3, lucide-react 1.87.0, shadcn/ui components from 002 where they exist, native `<dialog>`.

**Storage**: PostgreSQL 18.7 tables `audit_log_entries`, `operator_actions`, `alerts`, `health_checks` (data-model.md). Everything else is read through owners' services.

**Testing**: Vitest unit tests for health status rules, alert rules and hysteresis, metric formulas, redaction of audit details and action guards. Vitest database tests for the append only trigger, audit atomicity, action idempotency and alert deduplication. Playwright smoke of the console at 360 px owned by this feature (one test).

**Target Platform**: Same as 001. Console used on desktop and on phones by the on call operator.

**Project Type**: Web application (server module plus client route group).

**Performance Goals**: `/health` p99 under 1 second (served from one indexed query plus a 10 second in process cache). Probe job completes in under 15 seconds with 20 nodes. Alert evaluation under 5 seconds. Console pages render first data in under 2 seconds on 4G.

**Constraints**: No Fiber RPC outside 006's gateway and 001's version check. No writes to other features' tables. Health output has no personal data. Audit entries are immutable at the database level. Operator actions never choose money outcomes.

**Scale/Scope**: About 20 nodes, tens of concurrent sessions, about 50,000 audit entries over the hackathon and judging, 16 alert rules, 8 console pages owned by 012 plus 3 hosted pages (`/ops/reports` from 014, `/ops/research` and `/ops/metrics/product` from 015).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Evaluation | Result |
|---|---|---|
| I. Four guarantees | Operator pause stops ticks and never moves money (G1, G2). Deposit re-run uses 008's rules only, the operator cannot choose settle or release (G3). Overdue hold alerts protect students' held money (G3, threat T7). Fees are reported, not changed (G4). | Pass |
| II. Fiber correctness | The probe uses 001's version check and 006's read operations, never raw RPC. Version mismatches raise alerts. Health reports the pinned release. | Pass |
| III. Honest by default | Health and metrics separate demo from pilot populations so the submission never inflates usage. Console uses technical words only in the staff only `ops` namespace, which DR-038 exempts from the banned word rule (see Complexity Tracking). | Pass with justified exception |
| IV. Smallest complete change, tested | No metrics store or time series database, metrics are computed on read. Polling instead of a second WebSocket channel. Tests cover alert rules, health rules, audit immutability and action guards, which protect money and safety outcomes. | Pass |
| V. Accessible, mobile first, fast | Responsive stacked tables at 360 px, 44 px targets, words plus icons for every status, table equivalents for charts, polite announcements only for alert changes, native `<dialog>` for confirmations. | Pass |
| VI. Secure and private | Operator role required on every `/ops` route, operator accounts created only by a server command, audit details redacted, health free of personal data, rate limits on health, idempotent actions, no secrets in alert messages. | Pass |
| VII. Documentation is the contract | Contracts define health, public stats, Ops API, audit service, alert rules, operational metric formulas and the owner read services this feature needs. Constants are registered in `docs/specs/constants.md`, routes in the master map, and open cross feature requests in the consistency review report. | Pass |

Post design re-check. The data model adds four tables owned by 012, matching the Data ownership table. Owner read services are requirements on other features, listed in `contracts/owner-read-services.md` and the final report. Result **Pass**.

## Project Structure

### Documentation (this feature)

```text
docs/specs/012-operator-console/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── health.md                 # GET /health and HEAD /health
│   ├── ops-api.md                # every /ops/* endpoint
│   ├── audit-service.md          # record(), subscriber, read, redaction
│   ├── alerts.md                 # rules, thresholds, notifications, heartbeats
│   ├── metrics.md                # operational metric definitions, operationalMetrics, GET /app/public/stats
│   ├── owner-read-services.md    # what 001, 004, 006, 007, 008, 009, 010, 011, 013, 014, 015 must expose
│   └── ui-routes.md              # console pages and screen contracts
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/src/ops/
├── schema.ts               # audit_log_entries, operator_actions, alerts, health_checks
├── ports.ts                # typed interfaces of the owner read services used by ops
├── audit.ts                # record(tx, entry), audit event subscriber, listAudit()
├── health.ts               # GET /health and HEAD /health, status rules, 10 s cache
├── probe.ts                # ops.health_probe job, stores HealthCheck rows, heartbeat
├── metrics.ts              # operational metric formulas, operationalMetrics export for 015 and 013
├── public-stats.ts         # GET /app/public/stats, 60 s memo, per address rate limit
├── actions.ts              # support actions with reason, confirmation token, idempotency
├── alerts/
│   ├── rules.ts            # one function per rule, pure, returns conditions
│   ├── evaluate.ts         # ops.evaluate_alerts job, dedupe, hysteresis, reminders
│   ├── notify.ts           # combines messages, fan out to channels
│   ├── telegram.ts         # Bot API sendMessage via fetch
│   └── email.ts            # uses 010's send service with template ops_alert
├── heartbeat.ts            # Better Stack heartbeat pings (health_probe, deposits_sweep, reconciliation_run)
├── prune.ts                # ops.prune_health_checks job (14 days)
├── routes.ts               # /ops/* routes with operator guard, mount point for 014 and 015 ops routes
└── cli/grant-operator.ts   # pnpm ops:grant-operator <email>, calls 004

server/src/db/migrations/   # migration with the append only trigger
server/test/unit/ops/       # health-status, alert-rules, hysteresis, metrics, redaction, actions
server/test/db/ops/         # audit-immutability, audit-atomicity, action-idempotency, alert-dedupe

client/app/(ops)/ops/
├── page.tsx                # overview: alerts, hub, nodes, treasury, holds, issues, ticks, errors, operational metrics
├── metrics/product/page.tsx  # hosts 015's ProductMetricsPanel
├── sessions/page.tsx
├── sessions/[ses_id]/page.tsx
├── nodes/page.tsx
├── reconciliation/page.tsx
├── users/page.tsx
├── users/[usr_id]/page.tsx
├── audit/page.tsx
├── reports/              # pages built by 014 (client/app/(ops)/ops/reports), shell and navigation from 012
└── research/page.tsx       # built by 015, shell and navigation from 012
client/components/ops/
├── status-label.tsx        # words plus icon for every state
├── responsive-table.tsx    # sticky headers, stacked cards under a container width
├── confirm-action-dialog.tsx  # native dialog, reason field, confirm
├── metric-card.tsx
├── metrics-chart.tsx       # Recharts plus table fallback
└── copy-value.tsx          # copy ids and payment references
client/lib/ops-api.ts       # TanStack Query hooks for /ops/*
client/messages/en.json     # ops namespace
client/tests/e2e/ops.spec.ts
```

**Structure Decision**: The server module follows `server/README.md` (`src/ops/` for health and operator endpoints and metrics) and 001's module conventions. The client pages sit in 001's `(ops)` route group, so they share its `noindex` layout.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Technical words (node, channel, invoice, payment hash) on console screens, against the user facing vocabulary rule in constitution principle III | Operators are Dakika staff diagnosing Fiber. Hiding the real terms would slow incident response and hide the actual state | Translating every Fiber state into user words loses precision during incidents. The exception is limited to the `ops` namespace and the `(ops)` route group, which only operators can open |
| Telegram Bot API is not in the pinned stack | The brief asks for email or Telegram alerts, and the team works in Telegram, so it reaches people fastest during the pilot | Email only can be slow to notice. A paging SaaS adds an account and cost. Telegram is one `fetch` call with no dependency |
