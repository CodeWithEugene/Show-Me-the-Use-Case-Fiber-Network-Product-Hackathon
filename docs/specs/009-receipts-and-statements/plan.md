# Implementation Plan: Receipts and statements

**Branch**: `009-receipts-and-statements` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/009-receipts-and-statements/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Every session gets a receipt at `/receipts/[ses_id]` assembled live from 007's ticks and 008's deposit line, never copied. When the session ends and every line is final, a single `receipts` row freezes the totals (computed in `bigint` shannons by one module) and emits `receipt.ready` exactly once. A pg-boss job every `RECONCILE_INTERVAL_MINUTES` checks each final line against both payment accounts through the gateway (`get_invoice` on the tutor node for status and amount, `get_payment` on the student node for status and fee), compares session totals with 007's, opens deduplicated issues for 012 and closes them automatically when data matches. Participants can verify any line on demand. History at `/sessions` and tutor earnings at `/tutor/earnings` read the `receipts` table. CSV is built in the browser so display conversion stays in the client money module, and PDF comes from a print stylesheet. Statements and share links are specified for later.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict) on Node.js 26.14.0 (server), Next.js 16.5.0 with React 19.3.1 (client)

**Primary Dependencies**: Fastify 5.12.8, fastify-type-provider-zod 7.0.0, zod 4.6.7, Drizzle ORM 0.45.4 on pg 8.23.1, pg-boss 12.41.0, @fastify/rate-limit 11.3.0, the Fiber gateway in `server/src/fiber` (fnn 0.10.1), TanStack Query 5.108.4, Recharts 3.11.3, Tailwind CSS 4.3.5, lucide-react 1.87.0. No PDF or CSV library

**Storage**: PostgreSQL 18.7. New tables `receipts`, `reconciliation_checks`, `reconciliation_runs`, `reconciliation_issues`. Later `statements`, `receipt_share_links`

**Testing**: Vitest 5.1.2 (totals property test, line assembly, finalisation, reconciliation rules, permissions, CSV). `pnpm test:fiber` reconciliation on fiber-forge. Playwright 1.65.2 for the receipt page and download

**Target Platform**: Linux VPS with Docker Compose for API and jobs behind the Cloudflare Tunnel at `api.dakika.codewitheugene.top`, Vercel for the client at `dakika.codewitheugene.top`, mobile browsers first

**Project Type**: Web application (`client/` and `server/`)

**Performance Goals**: Receipt final within 30 seconds of session end (SC-004). Every line checked within 15 minutes (SC-002). Verify answers within 5 seconds (SC-005). Receipt page LCP under 2.5 seconds on a mid range Android over 4G

**Constraints**: Lines owned by 007 and 008 are read through their services only. Only the gateway calls Fiber RPC, one call at a time per node. Integer shannons only, display conversion only through 006's formatter used by `client/lib/money.ts` (DR-010). Participants only. WCAG 2.2 AA, 360 px

**Scale/Scope**: Pilot and judging. Hundreds of lines a day, sessions up to a few hours (at most a few hundred lines per receipt), a handful of user nodes per run

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How |
|---|---|---|
| I. Four guarantees | Pass | G1 and G2 become checkable. Only paid lines count, failed attempts are never counted, and reconciliation looks specifically for `paid_not_recorded` (a student charged for a minute not on the receipt). G3 is visible through deposit lines and deposit only entries. G4 is visible as "You received" equal to minutes times rate with the fee on top. Money truth stays in the nodes, the database is checked against them |
| II. Fiber correctness | Pass | Only `get_invoice` and `get_payment`, through 006's read only `verifyInvoice` and `verifyPayment` on top of `server/src/fiber`, sequential per node, back off on 429. No hex outside the gateway. `bigint` totals in one module |
| III. Honest by default | Pass | Demo rate label on every display amount, "Demo speed" on demo receipts, testnet label in CSV and PDF. Users see "payment reference" and "payment account", never hash or node |
| IV. Smallest complete change, tested | Pass | Receipts are a view plus one finalisation row. No server PDF or CSV. Tests for money totals, reconciliation rules (a money correctness check) and permissions |
| V. Accessible, mobile first, fast | Pass | Real tables with a stacked layout under 600 px, native `<details>`, `<dialog>`, `<search>`, icons and words for check states, chart with a table equivalent, Modern Web Guidance applied (research R14) |
| VI. Secure and private | Pass | Participants only with `404` otherwise, operators audited, display names only, retention and deletion rules (R13), verify rate limited, share links hashed (later) |
| VII. Documentation is the contract | Pass | Constants are in `docs/specs/constants.md` (DR-014), the `rrn_`, `rci_`, `rsl_` prefixes are registered (DR-004) and `ReconciliationCheck` is in the master map's data ownership table. The analyze pass is recorded in `analysis.md` |

Re-check after Phase 1 design. Still passing.

## Project Structure

### Documentation (this feature)

```text
docs/specs/009-receipts-and-statements/
├── plan.md              # This file
├── research.md          # Phase 0 decisions R1 to R15
├── data-model.md        # receipts, checks, runs, issues, statements, share links
├── quickstart.md        # Validation scenarios
├── contracts/
│   ├── rest-app-api.md       # receipt, history, verify, earnings, later statements and share links
│   ├── internal-services.md  # ReceiptsService for 011, 012, 015 and the calls 009 makes
│   ├── events.md             # receipt.ready, reconciliation.issue
│   ├── ui-receipts.md        # routes, structure, all copy
│   └── downloads.md          # CSV columns and print layout
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── receipts/
│   │   ├── index.ts            # ReceiptsService exports
│   │   ├── routes.ts           # /app/sessions/{id}/receipt, /app/receipts, verify, /app/tutor/earnings
│   │   ├── schemas.ts          # zod shapes shared with the client
│   │   ├── lines.ts            # assemble lines from 007 ticks and 008 deposit line
│   │   ├── totals.ts           # the only place receipt totals are computed (bigint)
│   │   ├── finalise.ts         # receipt-finalise job, receipt.ready
│   │   ├── reconcile.ts        # comparison rules (pure) and the reconciliation-run job, pings 012's reconciliation_run heartbeat
│   │   ├── issues.ts           # upsert, auto close, acknowledge, resolve
│   │   ├── history.ts          # history query, outcome grouping, earnings
│   │   └── retention.ts        # receipts-retention job
│   ├── db/
│   │   ├── schema/receipts.ts
│   │   └── migrations/
│   └── config.ts               # adds RECONCILE_INTERVAL_MINUTES, RECORD_RETENTION_YEARS
└── test/
    ├── receipts/
    │   ├── totals.test.ts      # property test
    │   ├── lines.test.ts
    │   ├── finalise.test.ts
    │   ├── reconcile.test.ts   # every row of research R5
    │   ├── issues.test.ts
    │   ├── history.test.ts
    │   └── permissions.test.ts
    └── fiber/
        └── reconcile.fiber.test.ts

client/
├── app/
│   ├── receipts/[ses_id]/
│   │   ├── page.tsx            # server component header and totals
│   │   ├── receipt-lines.tsx   # client component, live updates, table
│   │   └── print.css           # print layout for Save as PDF
│   ├── sessions/page.tsx       # history with filters
│   └── tutor/earnings/page.tsx # earnings and chart
├── components/
│   └── receipts/
│       ├── verify-dialog.tsx   # also used by 008's booking detail
│       ├── check-status.tsx
│       └── history-filters.tsx
├── lib/
│   ├── api.ts                  # adds receipt, history, verify, earnings calls
│   ├── money.ts                # adds totals conversion and CKB string formatting if missing (006's formatter, DR-010, coordinate)
│   └── receipt-csv.ts          # CSV builder
├── messages/
│   └── en.json                 # adds receipt.*, history.*, verify.*, earnings.* strings (next-intl, DR-055)
└── tests/
    ├── money.test.ts
    ├── receipt-csv.test.ts
    └── receipt.spec.ts         # Playwright
```

**Structure Decision**: Web application with the constitution's two code folders. Server code lives in `server/src/receipts`, matching `server/README.md` (receipts, reconciliation job). `client/README.md` plans `sessions/` for history, summary and receipts, and the route map in `docs/specs/README.md` places receipts at `/receipts/[ses_id]`, which this plan follows. Ops screens for reconciliation are 012's and use `ReceiptsService`.

## Phase notes

* **Day plan fit.** Day 7 (Thu 10 Dec) is receipts and reconciliation. US1 and US2 land then, with US4 (history) on the same day as the day plan says (F23 with F13). US3 and US5 on day 8 or 9 if on track. US6 if time remains after day 11.
* **Dependencies.** 007's `getTicks` (with the `minutes` field) and 008's `getDepositLine` before US1. 006's `verifyInvoice` and `verifyPayment` hooks (already in 006's MoneyService contract) before US2.
* **Integration with 012 and 013.** 012 reads `reconciliation.lastRun()` and `reconciliation.openIssues()` and calls `reconciliation.markReviewed()` (its `owner-read-services.md`), its `reconciliation_issue` alert rule reads open issues, and the run pings the `reconciliation_run` heartbeat. 013's resets never touch receipts (FR-044, DR-048).
* **Cut order.** Downloads (US5) second, history beyond the last session (US4) third, following the day plan's cut list. US1 and US2 are never cut.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| None | | |
