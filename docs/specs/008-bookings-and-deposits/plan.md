# Implementation Plan: Bookings and deposits

**Branch**: `008-bookings-and-deposits` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/008-bookings-and-deposits/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Students book a tutor through `/b/[slug]` for a start time within `BOOKING_MAX_LEAD_HOURS` and hold a deposit of `DEPOSIT_MINUTES` at the tutor's rate. The deposit is a Fiber hold invoice on the tutor's node, created with a payment hash whose preimage the API generates and keeps encrypted, and paid by the student's node without the short tick timeout and with `tlc_expiry_limit` set to `TLC_EXPIRY_LIMIT_MS`. The booking is confirmed only when the tutor node reports `Received`. A pg-boss sweep every minute resolves every deposit by fixed rules (settle on student no-show or late cancel to the tutor, release on tutor no-show, neither present, not started, timely cancel, tutor cancel or safety), and the session engine (007) settles at minute 10 or releases on an earlier end through 008's service. Each decision is recorded under a row lock before any node call and is final, so retries and crashes never pay twice or reverse an outcome. Bookings get a list and detail page, a calendar file, reminders scheduled through 010 and events published on 001's event bus. 008 never calls 010 for outcome messages, which follow from its events (DR-030). Demo behaviour comes from 013's `demoPolicy`, decided by the tutor and frozen on the booking (DR-029). Rescheduling and deferred deposits are specified for later.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict) on Node.js 26.14.0 (server), Next.js 16.5.0 with React 19.3.1 (client)

**Primary Dependencies**: Fastify 5.12.8 with fastify-type-provider-zod 7.0.0, zod 4.6.7, Drizzle ORM 0.45.4 on pg 8.23.1, pg-boss 12.41.0, pino 10.4.0, @fastify/rate-limit 11.3.0, node:crypto (preimage and AES-256-GCM), the Fiber gateway in `server/src/fiber` (fnn 0.10.1), TanStack Query 5.108.4, Tailwind CSS 4.3.5, lucide-react 1.87.0

**Storage**: PostgreSQL 18.7. New tables `bookings` and `deposits`, enums, the `btree_gist` extension for the overlap exclusion constraint

**Testing**: Vitest 5.1.2 for rules, state machines, preimage handling, calendar output and service integration against a test database. `pnpm test:fiber` on fiber-forge for hold, settle and cancel. Playwright 1.65.2 for the booking flow in `client/tests`

**Target Platform**: Linux VPS with Docker Compose (API, jobs, nodes) behind the Cloudflare Tunnel at `api.dakika.codewitheugene.top`, Vercel for the client at `dakika.codewitheugene.top`, mobile browsers first

**Project Type**: Web application (`client/` and `server/`)

**Performance Goals**: "Deposit held" within 15 seconds of submit on testnet (SC-001). Deposit outcomes within 2 minutes of `resolution_at` in 95 percent of cases (SC-005). Booking page LCP under 2.5 seconds on a mid range Android over 4G

**Constraints**: Bookings start within `BOOKING_MAX_LEAD_HOURS`. Hold lifetime `HOLD_FINAL_EXPIRY_MS`. No preimage in logs, responses or browsers. Only the gateway calls Fiber RPC. Integer shannons only. WCAG 2.2 AA, 360 px, 44 px targets

**Scale/Scope**: Pilot of 3 to 5 tutors and 6 students plus demo accounts used by judges through February 2027. Tens of bookings a day. At most `OPEN_BOOKINGS_MAX_PER_STUDENT` open bookings per student

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How |
|---|---|---|
| I. Four guarantees | Pass | G3 is the feature. G1 holds because minute 11 is not paid until the deposit is confirmed settled, and the deposit is settled before it is shown as paid. G2 holds because an early end releases the deposit and 007 bills only whole completed minutes. G4 holds because the tutor receives the full deposit and the hub fee is paid by the student on top. Money truth is the node's `get_invoice` and `get_payment` status, mirrored in `node_invoice_status` and `node_payment_status` |
| II. Fiber correctness | Pass | Calls only through `server/src/fiber`. Hold invoices use `payment_hash` with `hash_algorithm: sha256` and `final_expiry_delta` of `HOLD_FINAL_EXPIRY_MS`. Deposit payments have no `timeout` and set `tlc_expiry_limit` to `TLC_EXPIRY_LIMIT_MS`. Guards check payee, amount, currency and payment hash. Amounts are `bigint`, hex only in the gateway. Exempt from the stuck `Inflight` rule as doc 04 says |
| III. Honest by default | Pass | Testnet banner on the booking page, demo rate label on amounts, "Demo speed" on demo slots. Copy uses deposit, balance and payment reference only |
| IV. Smallest complete change, tested | Pass | One sweep job, two tables, no new runtime dependency on the happy path. Tests for deposit rules, both state machines, preimage secrecy, guards, idempotency and concurrency, as the constitution requires for deposit resolution |
| V. Accessible, mobile first, fast | Pass | Native form controls, native dialog, polite live region, icons plus words for every state, Modern Web Guidance checked (research R14) |
| VI. Secure and private | Pass | Preimage AES-256-GCM encrypted with AAD, redacted from logs, absent from schemas. Participants only, `404` otherwise. Payment descriptions carry ids only. Rate limits on booking creation |
| VII. Documentation is the contract | Pass | Constants come from `docs/specs/constants.md` (DR-014), state names follow DR-021 and event reasons DR-022. Spec, plan and tasks exist before code, and `analysis.md` records the analyze pass |

Re-check after Phase 1 design. Still passing. The data model keeps the decision step and the node step separate (R7), which is what makes principle II's "never pay twice" true for deposits.

## Project Structure

### Documentation (this feature)

```text
docs/specs/008-bookings-and-deposits/
├── plan.md              # This file
├── research.md          # Phase 0 decisions R1 to R17
├── data-model.md        # Booking and Deposit, enums, state machines
├── quickstart.md        # Validation scenarios
├── contracts/
│   ├── rest-app-api.md       # /app/booking-pages, /app/bookings, cancel, calendar
│   ├── internal-services.md  # BookingService for 005, 006, 007, 009, 012 and calls 008 makes
│   ├── events.md             # booking.* and deposit.* payloads, messages for 010
│   └── ui-booking.md         # routes, screen structure, every deposit state's copy
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── bookings/
│   │   ├── index.ts            # BookingService exports (contracts/internal-services.md)
│   │   ├── routes.ts           # /app/booking-pages, /app/bookings routes
│   │   ├── schemas.ts          # zod request and response shapes, shared with the client
│   │   ├── rules.ts            # pure rules. slots, no-show decision, cancel outcome, times
│   │   ├── service.ts          # create, confirm, cancel, attachSession, settleDepositForSession, releaseDepositForSession
│   │   ├── deposit.ts          # gateway orchestration. hold, pay, confirm, settle, release, error mapping
│   │   ├── preimage.ts         # random preimage, sha256, AES-256-GCM seal and open
│   │   ├── sweep.ts            # pg-boss deposits-sweep job, pings 012's deposits_sweep heartbeat
│   │   └── calendar.ts         # RFC 5545 text
│   ├── db/
│   │   ├── schema/bookings.ts  # Drizzle tables and enums
│   │   └── migrations/         # generated migration plus raw SQL for btree_gist and the exclusion constraint
│   └── config.ts               # adds the 008 constants from docs/specs/constants.md (BOOKING_*, DEPOSIT_*, HOLD_*, LATE_CANCEL_WINDOW_HOURS, NO_SHOW_GRACE_MINUTES, OPEN_BOOKINGS_MAX_PER_STUDENT, TLC_EXPIRY_LIMIT_MS)
└── test/
    ├── bookings/
    │   ├── rules.test.ts
    │   ├── deposit-state.test.ts
    │   ├── deposit.test.ts       # gateway orchestration with a fake gateway, error mapping
    │   ├── preimage.test.ts
    │   ├── calendar.test.ts
    │   ├── service.test.ts       # against the test database, concurrency and idempotency
    │   └── sweep.test.ts
    └── fiber/
        └── deposits.fiber.test.ts  # fiber-forge. hold, settle, cancel on Received (spike D3)

client/
├── app/
│   ├── b/[slug]/
│   │   ├── page.tsx            # server component. tutor card and booking page data
│   │   └── booking-form.tsx    # client component. form, holding state, result
│   └── bookings/
│       ├── page.tsx            # list
│       └── [bkg_id]/page.tsx   # detail
├── components/
│   └── booking/
│       ├── deposit-state.tsx   # icon plus words for every state and outcome
│       ├── cancel-dialog.tsx   # native dialog
│       └── upcoming-bookings.tsx  # used on tutor home (005)
├── lib/
│   ├── api.ts                  # adds booking calls
│   └── time.ts                 # Intl formatting helpers for zones
├── messages/
│   └── en.json                 # adds booking.* and deposit.* strings (next-intl, DR-055)
└── tests/
    └── booking.spec.ts         # Playwright. book, hold, cancel, no-show on demo speed
```

**Structure Decision**: Web application with the two code folders the constitution fixes. All 008 server code lives in `server/src/bookings`, matching `server/README.md` and `docs/7. build-steps/02-repository-structure.md`. The only code outside it is the schema file, the migration and config constants. Calls into 008 from 007 (`attachSession`, `settleDepositForSession`, `releaseDepositForSession`) are made by 007's code against the interface in `contracts/internal-services.md`.

## Phase notes

* **Day plan fit.** Day 6 (9 December) is deposits. US1, US2 and US3 core land that day with spike D3 run as `deposits.fiber.test.ts`. US4 and US5 land on day 7 alongside receipts. US6 only if time remains after day 11.
* **Spike D3 gate.** If cancel on `Received` fails, `deposit.ts` swaps release for settle plus a refund payment (doc 04 fallback) behind the same `releaseDeposit` function. Nothing else changes.
* **Integration order with 007.** `attachSession` and `settleDepositForSession` must exist before 007 builds booked sessions. A stub `findAttachableBooking` that returns `null` lets 007 proceed for walk in sessions (DR-023).
* **Integration with 012.** 012 reads `deposits.unresolved()` and `deposits.resolutionStats()` and calls `deposits.rerunResolution()` (its `owner-read-services.md`). Its `hold_unresolved` and `deposit_needs_review` rules read `unresolved()`, and the sweep pings the `deposits_sweep` heartbeat through `server/src/ops/heartbeat.ts`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| `btree_gist` Postgres extension | Exclusion constraint that makes overlapping bookings impossible under concurrency (R10) | Application level overlap checks need a per tutor lock and are easy to get wrong |
