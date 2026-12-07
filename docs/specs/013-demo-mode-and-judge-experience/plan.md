# Implementation Plan: Demo mode and judge experience

**Branch**: `013-demo-mode-and-judge-experience` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/013-demo-mode-and-judge-experience/spec.md`

## Summary

Add a server module `server/src/demo` and two public pages, `/demo` and `/demo-status`, in the marketing route group. The module owns two tables (the demo account marker and demo reset runs), a pure demo policy function that 007 and 008 call when creating sessions and bookings, guards that 004, 005, 006 and 011 call to refuse changes on demo accounts, one tap demo sign in through 004, a public snapshot built from 012's operational metrics and health and 015's product metrics (DR-042), recent demo payment references from 007 (demo accounts only, DR-048), a live payment check through 006's gateway read, an idempotent provisioning command, and two pg-boss jobs (hourly liquidity check, nightly reset) that move money in the existing loop between the demo accounts and the hub. The pages are server rendered with small client islands for live status, snapshot, examples, copy buttons and the account switch dialog. Hosts are `https://dakika.codewitheugene.top/demo`, `https://dakika.codewitheugene.top/demo-status` and `https://api.dakika.codewitheugene.top/app/demo/*`.

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict, Node.js 26.14.0, Next.js 16.5.0 with React 19.3.1, per 001.

**Primary Dependencies**: Server uses fastify 5.12.8, fastify-type-provider-zod 7.0.0, drizzle-orm 0.45.4, pg-boss 12.41.0 through 001's registry, @fastify/rate-limit 11.3.0, zod 4.6.7. Client uses next-intl 4.16.3, @tanstack/react-query 5.108.4 for the live islands, lucide-react 1.87.0, native `<dialog>`.

**Storage**: PostgreSQL 18.7 tables `demo_accounts` and `demo_resets` (data-model.md). Sessions, ticks, bookings, balances and profiles are read and changed only through their owners' services.

**Testing**: Vitest unit tests for the demo policy matrix, fixed code acceptance, guards and refill arithmetic. Vitest database tests that maintenance never selects a non demo account and skips busy pairs. A content test comparing `client/content/demo/real-vs-mocked.ts` (DR-047) with `docs/5. solution/08-real-vs-mocked-and-assumptions.md`. A Playwright test of the judge path with two browser contexts against the local stack with fiber-forge, and against the hosted stack nightly.

**Target Platform**: Public web pages on Vercel at `dakika.codewitheugene.top` for phones and desktops, server jobs on the VPS behind the Cloudflare Tunnel at `api.dakika.codewitheugene.top`.

**Project Type**: Web application (server module plus two public pages).

**Performance Goals**: `/demo-status` Largest Contentful Paint under 2.5 seconds on mobile (Lighthouse CI from 001). Snapshot endpoint under 300 ms from a one minute memo. Payment check under 3 seconds. Nightly reset under 10 minutes for 3 idle pairs.

**Constraints**: Demo rules must never affect non demo pairs. No new on chain transactions for routine refills. No personal data on public endpoints. Demo settings forbidden on mainnet. Works unattended through February 2027 with the deployment frozen.

**Scale/Scope**: 3 demo pairs, tens of judge trials a day at peak, 24 hourly checks and 1 reset a day.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Evaluation | Result |
|---|---|---|
| I. Four guarantees | Demo speed bills a full minute's price per demo minute at its end, so G1 and G2 hold at demo speed (the tutor is owed at most one demo minute, partial minutes are free). Demo grace only shortens waiting, the settle and release rules of G3 are unchanged. G4 unchanged, the hub fee still applies. Pilot pairs are never affected (FR-007 to FR-009, tests in the policy matrix). | Pass |
| II. Fiber correctness | Refills are normal invoice payments through the gateway with its guards (tutor pays a hub invoice, hub pays a student invoice). The payment check is a read (`get_invoice`) through the gateway. No new RPC methods beyond 001's allow list. | Pass |
| III. Honest by default | `/demo-status` carries the real versus mocked table with a drift check, demo speed is labelled on every demo session, demo accounts carry a shared account banner, demo traffic is excluded from pilot metrics. Technical words are confined to a labelled "For engineers" section (see Complexity Tracking). | Pass with justified exception |
| IV. Smallest complete change, tested | Three shared pairs rather than per judge accounts (Later). Refills reuse existing payment paths. Tests cover the policy matrix and maintenance selection, which protect pilot users' money. | Pass |
| V. Accessible, mobile first, fast | Server rendered static content, small islands, 360 px layouts, copy buttons with announced results, status in words and icons, native dialog for the account switch. | Pass |
| VI. Secure and private | Fixed code limited to demo emails and testnet, one tap sign in rate limited and audited, no webhooks on demo accounts, public endpoints carry no personal data and are rate limited, payment check limited to demo account references, pilot references never published (DR-048), demo accounts never emailed and cannot register webhooks (DR-045). | Pass |
| VII. Documentation is the contract | Contracts define the demo API, policy and guard services, configuration, jobs and pages. Constants are in `docs/specs/constants.md` (DR-014), the judge guide rule is DR-049, and the analyze pass is recorded in `analysis.md`. | Pass |

Post design re-check. Two tables owned by 013, matching the Data ownership table (DemoAccount marker, DemoReset). Policy and guard calls are requirements on 004 to 008 and 011, listed in `contracts/demo-policy-service.md`. Result **Pass**.

## Project Structure

### Documentation (this feature)

```text
docs/specs/013-demo-mode-and-judge-experience/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── demo-api.md              # /app/demo/* public and signed in endpoints
│   ├── demo-policy-service.md   # policy, guards and services other features call
│   ├── demo-configuration.md    # demo settings and their validation
│   ├── maintenance-jobs.md      # provisioning command, hourly check, nightly reset
│   └── ui-routes.md             # /demo, /demo-status, banner and label components
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/src/demo/
├── schema.ts              # demo_accounts, demo_resets
├── policy.ts              # demoPolicy(), isDemoUser(), demoUserIds(), acceptsFixedCode(), assertNotDemo()
├── seed-profiles.ts       # seed display names, subjects, slugs per pair
├── routes.ts              # /app/demo/accounts, /signin, /snapshot, /payments, /payments/{hash}
├── snapshot.ts            # public snapshot from 012 metrics and health, 60 s memo
├── payments.ts            # recent demo account references (007) and live check (006), never pilot references (DR-048)
├── maintenance.ts         # refillTutor, refillStudent, runReset, liquidityCheck, lastReset, liquidityStatus
├── jobs.ts                # demo.liquidity_check (hourly), demo.nightly_reset (DEMO_RESET_CRON)
└── cli/provision.ts       # pnpm demo:provision
server/test/unit/demo/     # policy matrix, fixed code, guards, refill amounts
server/test/db/demo/       # maintenance selection, busy pair skip, idempotent provisioning

client/app/(marketing)/demo/page.tsx
client/app/(marketing)/demo-status/page.tsx
client/components/demo/
├── demo-pair-card.tsx        # pair availability and one tap buttons
├── switch-account-dialog.tsx # native dialog when already signed in
├── live-status.tsx           # reads /health every 30 s while visible
├── engineer-snapshot.tsx     # snapshot, hub pubkey copy
├── payment-examples.tsx      # recent demo references, check button
├── real-vs-mocked-table.tsx  # responsive table from content, also placed by 003 on /security
├── demo-account-banner.tsx   # used by the (app) layout for demo accounts
└── demo-speed-label.tsx      # used by 007's session screens and 005's tutor card
client/content/demo/real-vs-mocked.ts   # single source of the rows (DR-047), checked against docs by a test
client/messages/en.json             # demo namespace
client/tests/unit/real-vs-mocked.test.ts
client/tests/e2e/judge-path.spec.ts
```

**Structure Decision**: Server code sits in its own module per 001's conventions. Both pages are in 001's marketing route group because they are public and indexable. Components that other features render (banner, demo speed label) live in `client/components/demo/` and are imported by 004, 005 and 007's screens.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Technical Fiber words (hub, node, channel, payment hash, fnn) on a public page, against constitution principle III's vocabulary rule | Judges are protocol engineers and the real versus mocked table itself names Fiber nodes and channels. Evidence without the real terms is not checkable | Removing the terms hides the evidence judges reward. The exception is limited to 002's `ForEngineers` section on `/demo-status`, under the `demo.engineers.*` message keys that 002's banned word check exempts (DR-038). The check is owned by 002 and run in CI by 001. The real versus mocked table itself stays in plain words |
| A fixed, published sign in code | F27 requires zero setup for judges | Per judge codes by email need a judge to own an inbox the demo can reach and slow the two minute path. The risk is bounded because demo accounts hold only testnet money and cannot change settings |
