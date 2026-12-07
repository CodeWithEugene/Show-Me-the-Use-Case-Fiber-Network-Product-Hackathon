# Implementation Plan: Live Sessions

**Branch**: `007-live-sessions` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/007-live-sessions/spec.md`

## Summary

Live sessions are the meter and the money. A student joins a tutor's room, confirms a cap, and once preflight proves both payment accounts can transact, a server side engine bills one minute at the end of every tick through 006's Fiber gateway, one invoice per minute, guarded and idempotent on `(session_id, seq)`. Presence comes from a session WebSocket with app heartbeats and transport pings, and pauses billing within `PRESENCE_TIMEOUT_SECONDS`. Booked sessions hand the first `DEPOSIT_MINUTES` to 008's deposit and settle it at minute 10. The client renders server confirmed counters, a receipt ticker, pause and cap states with native `<dialog>`, one polite and one assertive live region, and the call either embedded (spike D4) or in the pair's own tool.

The approach keeps the state machine a pure function (`state, event -> state, effects`) so it can be tested exhaustively, runs ticks in process (pg-boss is minute granular and not suited, per H-tech-stack), and treats Postgres row locks plus the unique `(session_id, seq)` key as the double payment barrier, with Fiber node records as the money truth.

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node.js 26.14.0 (pinned stack in `docs/specs/README.md`)

**Primary Dependencies**: Server uses Fastify 5.12.8, @fastify/websocket 11.3.8, fastify-type-provider-zod 7.0.0, zod 4.6.7, Drizzle ORM 0.45.4 on pg 8.23.1, pino 10.4.0, @fastify/rate-limit 11.3.0, and 006's gateway in `server/src/fiber`. Client uses Next.js 16.5.0 App Router, React 19.3.1, TanStack Query 5.108.4, Tailwind CSS 4.3.5, shadcn on radix-ui only where native elements are not enough, lucide-react 1.87.0, next-intl 4.16.3. Native `WebSocket`, `<dialog>`, Screen Wake Lock API and Page Visibility API. No new dependency. The embedded call uses the D4 provider's hosted page in an `<iframe>` with a REST call from the server (`fetch`), no SDK.

**Storage**: PostgreSQL 18.7 through Drizzle. Tables `rooms`, `sessions`, `ticks`, `presence_events` (see [data-model.md](data-model.md)). Live presence (last seen per connection) is in process memory and rebuilt from reconnects after a restart.

**Testing**: Vitest 5.1.2 for the state machine, cap math, tick engine with a fake gateway and fake clock, presence timers, recovery, routes and WebSocket contract. Integration on a fiber-forge network through `pnpm test:fiber`. Playwright 1.65.2 two browser test in `client/tests`.

**Target Platform**: Linux VPS with Docker Compose, ingress through the Cloudflare Tunnel with no published ports (DR-040), which carries WebSockets without extra config. Browsers are current Chrome, Safari, Firefox and Samsung Internet on Android and iOS at 360 px and up.

**Project Type**: Web application, `client/` and `server/`.

**Performance Goals**: Minute boundary to confirmed paid median under 5 s and 95th percentile under 15 s. Paid line on both screens within 2 s of confirmation. Pause applied within `PRESENCE_TIMEOUT_SECONDS` of the last sign of life. Preflight median under 5 s. Boundary jitter under 1 s. Up to 50 concurrent live sessions on one VPS in the hackathon (about one payment per second through the hub at normal speed).

**Constraints**: Integer shannons as `bigint` in code and decimal strings on the wire. No Fiber RPC outside the gateway. One payment in flight per session and never concurrent for the same node (fiber issue 1742). No floating point in money. WCAG 2.2 AA. No crypto words in copy. One engine process, guarded by a Postgres advisory lock.

**Scale/Scope**: 3 pilot tutors, 3 demo tutors, about 10 students, sessions of up to 90 minutes, judges through February 2027.

**Constants used**, from `docs/specs/constants.md` (DR-014) and read in `server/src/config.ts`, are `TICK_SECONDS`, `DEMO_TICK_SECONDS` (013), `DEPOSIT_MINUTES` (008), `PRESENCE_HEARTBEAT_SECONDS`, `PRESENCE_TIMEOUT_SECONDS`, `ABANDON_AFTER_MINUTES`, `TICK_RETRY_DELAYS_SECONDS`, `TICK_INVOICE_EXPIRY_SECONDS`, `HUB_FEE_PPM` (006), `STUDENT_MAX_FEE_RATE` (006), and 001's `FIBER_CURRENCY` and `FIBER_VERSION`. The client reads `NEXT_PUBLIC_WS_URL` and `NEXT_PUBLIC_CALL_ORIGIN` (DR-016).

**Constants owned by this feature**, registered in `docs/specs/constants.md` under 007 with these values.

| Name | Proposed default | Why |
|---|---|---|
| `DEFAULT_CAP_MINUTES` | 60 | F11 "or 60 minutes" for walk-in sessions |
| `CAP_WARNING_PERCENT` | 80 | F11 warning threshold |
| `TICK_PAYMENT_TIMEOUT_SECONDS` | 30 | The `timeout` of `0x1e` in the tick `send_payment` example, given a name |
| `PREFLIGHT_TIMEOUT_SECONDS` | 20 | Upper bound so preflight never hangs, covers the route retry ladder |
| `MAX_CONNECTIONS_PER_PARTICIPANT` | 3 | Allows two tabs and a phone, bounds abuse |
| `SHORT_SESSION_FLAG_COUNT` | 3 | Short session abuse signal per pair per UTC day |

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How this plan satisfies it |
|---|---|---|
| I. Four guarantees | Pass | G1. A minute shows as paid only after `Success` on the student node and `Paid` on the tutor node (FR-048). Exposure is one minute plus the retry window, cut at the next boundary (FR-053), and the deposit secures booked minutes 1 to 10. Both are the bounded G1 exceptions stated in constitution v1.1.0 (DR-027), disclosed on screen as "Retrying" and "Covered by deposit". G2. Billing at the end of each tick, partial minutes free, server side presence pause, cap check before every payment and pause right after the last affordable minute (FR-031, FR-043, FR-069). G3. Settle exactly once at minute 10 through 008, early end pays completed minutes then releases (FR-060, FR-063). G4. Tutor receives the tick amount in full, the student pays the hub fee on top, recorded per tick (FR-058) |
| II. Fiber correctness | Pass | Only `server/src/fiber` calls RPC. 007 calls gateway methods `createInvoice`, `dryRun`, `payInvoice`, `paymentStatus`, `invoiceStatus`, `cancelInvoice` (to withdraw open preflight and superseded invoices, research R5). Guards for payee, amount, currency, cap and session state run before every payment. One invoice per tick, never keysend. Unique `(session_id, seq)` |
| III. Honest by default | Pass | No mocks in this feature. "Demo speed" labelled, applied only for demo tutors (DR-029). All copy from `client/messages/en.json` (DR-055) with the glossary word list, checked by a test |
| IV. Smallest complete change, tested | Pass | No new dependency, no queue, no state machine library. Tests cover the state machine, cap math, guards input, tick idempotency, retries, recovery, deposit timing and the WebSocket contract, as the constitution requires |
| V. Accessible, mobile first, fast | Pass | Native `<dialog>` for cap and end, two live regions, words and icons for states, 360 px layout, 44 px targets, tabular numerals, reduced motion respected. Modern Web Guidance consulted (research R14 to R18) |
| VI. Secure and private | Pass | Cookie auth and Origin allow list on the WebSocket upgrade, role filtered payloads, ids only in payment descriptions, pino redaction, call credentials short lived and never logged, IP and user agent stored only as salted hashes with 30 day retention |
| VII. Documentation is the contract | Pass | The feature data model supersedes `docs/5. solution/05-data-model-and-api.md` (DR-001). Constants are in `docs/specs/constants.md`. Cross feature interfaces are copied from the owners' contracts in `contracts/service-interfaces.md` |

Post design re-check (after Phase 1). Pass. The data model adds fields but no new owned entity beyond Room, Session, Tick and PresenceEvent. Contracts use the shared error envelope and id prefixes.

## Project Structure

### Documentation (this feature)

```text
docs/specs/007-live-sessions/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Room, Session, Tick, PresenceEvent and the state machine
├── quickstart.md        # Validation scenarios
├── contracts/
│   ├── rest-api.md          # App API endpoints owned by 007
│   ├── websocket.md         # /ws/sessions/{ses_id} message contract
│   ├── events.md            # session.* domain events
│   ├── service-interfaces.md # What 007 exposes to and consumes from other features
│   └── ui-routes.md         # /r/[slug], /s/[ses_id], /s/[ses_id]/summary screens, states and copy
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── config.ts                    # constants incl. the six proposed ones (shared, 001 owns the file)
│   ├── db/
│   │   ├── schema/sessions.ts       # rooms, sessions, ticks, presence_events (Drizzle)
│   │   └── migrations/              # generated by drizzle-kit
│   └── sessions/
│       ├── state-machine.ts         # pure transition function and guards on state
│       ├── cap.ts                   # fee estimate, default cap, headroom, minutes left
│       ├── rooms.ts                 # room creation, lookup by slug, waiting list, call mode
│       ├── service.ts               # create, start, cap, resume, end, reads, used by routes and other features
│       ├── preflight.ts             # ordered checks and dry run
│       ├── engine.ts                # boundary scheduler, abandon timers, advisory lock, startup recovery
│       ├── ticks.ts                 # one tick, retries, idempotency, early end bundle
│       ├── booked.ts                # deposit window, settle at minute 10, early end with 008
│       ├── presence.ts              # WebSocket hub, heartbeats, pings, broadcast, snapshots
│       ├── events.ts                # session.* event payload builders, written through 001's outbox
│       ├── risk.ts                  # same network and short session flags
│       ├── call.ts                  # D4 provider room and participant tokens
│       ├── ops.ts                   # 012 sessions.* read functions and operator pause
│       └── routes.ts                # /app/rooms, /app/sessions, /ws/sessions/:id
└── test/
    └── sessions/                    # unit and integration tests (see tasks.md)

client/
├── app/
│   ├── r/[slug]/page.tsx            # room page (S5) and tutor waiting list
│   └── s/[ses_id]/
│       ├── page.tsx                 # waiting room, preflight, live, paused (S8, S9, S10)
│       └── summary/page.tsx         # summary (S11)
├── components/session/
│   ├── waiting-room.tsx
│   ├── live-counter.tsx
│   ├── receipt-ticker.tsx
│   ├── state-banner.tsx             # paused, retrying, preflight failure, demo speed
│   ├── cap-dialog.tsx               # native <dialog>
│   ├── end-dialog.tsx               # native <dialog>
│   ├── call-panel.tsx               # embedded iframe or own call note
│   └── announcer.tsx                # one polite and one assertive live region
├── lib/
│   ├── socket.ts                    # session WebSocket, heartbeat, reconnect
│   ├── session-store.ts             # reducer over snapshots and messages, version ordering
│   └── money.ts                     # wrapper over 006's shared display formatter (DR-010), used for display and cap input
├── messages/en.json                 # session.* strings (shared, DR-055)
└── tests/
    ├── session-store.test.ts
    └── e2e/live-session.spec.ts
```

**Structure Decision**: Follows `docs/7. build-steps/02-repository-structure.md` and the server and client READMEs. All session logic lives in `server/src/sessions` and calls Fiber only through 006's gateway in `server/src/fiber`. The live session screen lives at `/s/[ses_id]` as in the master route map, which supersedes the client README note that put it under `/r/[slug]`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| In process tick scheduler instead of the pinned job runner (pg-boss) | Ticks need second level timing and one in flight payment per session | pg-boss cron is minute granular and the tech stack note says not to drive per session ticks with it. Correctness still comes from Postgres locks and the unique key |
| Third party call provider iframe (if D4 picks embed) | F22 embedded call | Building video is out of scope. Own call mode remains the fallback and the default until D4 passes |
