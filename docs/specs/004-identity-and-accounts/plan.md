# Implementation Plan: Identity and accounts

**Branch**: `004-identity-and-accounts` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `docs/specs/004-identity-and-accounts/spec.md`

## Summary

Passwordless sign in with 6 digit email codes, one role per account chosen at sign up, opaque server side sessions in the `__Secure-dakika_session` cookie scoped to `dakika.codewitheugene.top` (DR-006), account settings, email change, operator and developer access, suspension, data export, scheduled deletion that keeps anonymised payment records, a demo account hook for 013 and a minimal guardian model for minors. It is one server module (`server/src/auth`) on Fastify, Drizzle and pg-boss, and four client screens on Next.js using native forms. Codes are HMAC hashed, session tokens are SHA-256 hashed, rate limits combine `@fastify/rate-limit` per network address with a Postgres throttle row per email, and every other feature reads identity only through the `auth` service exports.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict, `erasableSyntaxOnly`) on Node.js 26.14.0

**Primary Dependencies**: Server. Fastify 5.12.8, fastify-type-provider-zod 7.0.0, zod 4.6.7, @fastify/rate-limit 11.3.0, @fastify/cookie (Fastify's official cookie plugin, version pinned by 001 with Fastify), Drizzle ORM 0.45.4 on pg 8.23.1, pg-boss 12.41.0, pino 10.4.0, `node:crypto`. Client. Next.js 16.5.0, React 19.3.1, Tailwind CSS 4.3.5, shadcn/ui on radix-ui 1.8.1 only where native elements are not enough, TanStack Query 5.108.4, next-intl 4.16.3, lucide-react 1.87.0. Email rendering and sending through 010. Direct calls only for messages with no domain event (`sendCode` for codes, `sendSecurityNotice` for `email_changed` and `email_change_address_taken`). The deletion notice is sent by 010 from `account.deletion_scheduled` (DR-030, DR-031). From 014. `recordSignupAgreement`, `carryOverFromWaitlist`, `recordPolicyAcceptance` for `api_terms` (DR-034), `exportForUser`, `onUserDeleted`. From 001. `newId`, `AppError`, `isAllowedOrigin`, the client address helper, the logger redaction list, `registerJob` and the event bus `publish(tx, ...)`.

**Storage**: PostgreSQL 18.7. Tables `users`, `sign_in_codes`, `sign_in_throttles`, `auth_sessions`, `account_deletion_requests`, `data_export_requests` (see [data-model.md](data-model.md)). Every key is a prefixed `text` id (DR-001).

**Testing**: Vitest 5.1.2 for unit and integration tests against a disposable Postgres. Playwright 1.65.2 for the sign in, sign up, sign out everywhere and demo sign in flows. Constitution principle IV makes authentication tests mandatory.

**Target Platform**: API on the VPS in Docker Compose, published only through a Cloudflare Tunnel at `https://api.dakika.codewitheugene.top` (001's hosting decision). Client on Vercel at `https://dakika.codewitheugene.top`. Browsers on mid range Android phones and desktops.

**Project Type**: Web application with `client/` and `server/`.

**Performance Goals**: `POST /app/auth/start` and `/verify` respond in under 300 ms at the 95th percentile excluding email provider latency. Session lookup adds under 5 ms per request (indexed hash lookup). Sign in screens meet the LCP under 2.5 seconds target on 4G.

**Constraints**: No secrets reach the browser. Codes, tokens and full email addresses never appear in logs (paths added to 001's redaction list in `server/src/platform/logger.ts`). Same registrable domain for client and API so `SameSite=Lax` cookies flow, and the cookie `Domain` is `dakika.codewitheugene.top` so Vercel server components and the API both receive it (DR-006). Locally the `Domain` attribute is omitted because the host is `localhost`. Resend's daily cap means code sends must be budgeted (010 returns `unavailable` with `quota_exhausted`).

**Scale/Scope**: Hackathon pilot of tens of users and judges, designed to stay correct for thousands of accounts on one VPS. Six tables, about fifteen endpoints, four screens.

### Named constants (owned by this feature, registered in `docs/specs/constants.md`)

| Constant | Value | Source |
|---|---|---|
| `SIGNIN_CODE_LENGTH` | 6 | F01 criterion 1 |
| `SIGNIN_CODE_TTL_MINUTES` | 10 | F01 criterion 1 |
| `SIGNIN_CODE_MAX_REQUESTS` | 3 | F01 criterion 4 |
| `SIGNIN_CODE_REQUEST_WINDOW_MINUTES` | 10 | F01 criterion 4 |
| `SIGNIN_RESEND_COOLDOWN_SECONDS` | 60 | Chosen here. Below the window so three requests fit in ten minutes |
| `SIGNIN_MAX_FAILED_ATTEMPTS` | 5 | F01 criterion 3 |
| `SIGNIN_LOCKOUT_MINUTES` | 15 | F01 criterion 3 |
| `SIGNIN_IP_MAX_REQUESTS_PER_HOUR` | 30 | Chosen here. Allows a classroom or cyber cafe behind one address |
| `SIGNUP_TOKEN_TTL_MINUTES` | 15 | Chosen here |
| `AUTH_SESSION_IDLE_DAYS` | 14 | Chosen here |
| `AUTH_SESSION_MAX_DAYS` | 60 | Chosen here |
| `SHARED_DEVICE_SESSION_HOURS` | 4 | Chosen here. Longer than a lesson, shorter than a cafe day |
| `OPERATOR_SESSION_HOURS` | 12 | Chosen here |
| `DATA_EXPORT_MIN_INTERVAL_HOURS` | 24 | Chosen here |
| `ACCOUNT_DELETION_GRACE_DAYS` | 7 | Chosen here |

Read from other owners. `RECORD_RETENTION_YEARS` (5, owned by 009, DR-036) for the retention of payment records kept after deletion. `DEMO_EMAIL_DOMAIN` (013).

All are read in `server/src/config.ts` from the environment with these defaults and validated by zod at startup.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How this plan satisfies it |
|---|---|---|
| I. Four guarantees | Pass | Auth never moves money. Revoking a session during a lesson only closes the WebSocket, so 007's presence timeout pauses ticks (G2). Deletion is refused while a session runs or a deposit is held (G1, G3) and keeps every payment record. `account.created` lets 006 provision payment accounts, it does not create them here |
| II. Fiber correctness | Pass | No Fiber calls. Payment account fields stay in 006. Nothing in this module imports `server/src/fiber` |
| III. Honest by default | Pass | Demo accounts are labelled through 013's banner and refuse destructive actions with an explicit "shared demo account" message. No crypto words in auth copy, checked by the copy review task. Testnet balance forfeiture on deletion is stated on screen before confirmation (DR-036). Copy comes from `client/messages/en.json` (DR-055) |
| IV. Smallest complete change, tested where it matters | Pass | One module, no auth library, native forms. Tests cover codes, throttles, lockout, sessions, origin check, role guard, email change, deletion and the demo hook (authentication is a mandatory test area) |
| V. Accessible, mobile first, fast | Pass | Single code input with `autocomplete="one-time-code"`, labelled fields, errors tied with `aria-describedby`, live region for status, 44 px targets, 360 px layout, Modern Web Guidance guides cited in research R12 |
| VI. Secure and private by design | Pass | Codes HMAC hashed with `SESSION_SECRET`, tokens SHA-256 hashed, `__Secure-dakika_session` cookie (`HttpOnly`, `Secure`, `SameSite=Lax`), Origin allow list check on every state changing request (DR-006), rate limits, no enumeration, redacted logs, minimal personal data (email, names, settings), deletion and export implement the Data Protection Act rights |
| VII. Documentation is the contract | Pass | Contracts in `contracts/`. Divergences from `docs/5. solution/05-data-model-and-api.md` (paths, id type, node fields) are listed for the docs owner in the final report |

Post design re-check after Phase 1. Pass. No new violations were introduced by the data model or contracts.

## Project Structure

### Documentation (this feature)

```text
docs/specs/004-identity-and-accounts/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── app-api-auth.md
│   ├── app-api-account.md
│   ├── service-interface.md
│   ├── events.md
│   ├── ui-routes.md
│   └── email-templates.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── auth/
│   │   ├── routes.ts           App API routes under /app/auth and /app/account, /app/me
│   │   ├── codes.ts            issue, hash, verify codes, throttle and lockout
│   │   ├── sessions.ts         create, look up, touch, revoke sessions, cookie options
│   │   ├── guard.ts            requireUser, requireRole, requireOperator, origin check hook
│   │   ├── signup.ts           signup token, account creation transaction
│   │   ├── account.ts          settings, email change, developer capability, guardian flag
│   │   ├── export.ts           export assembly from owner export functions
│   │   ├── deletion.ts         deletion request, blockers, pg-boss job
│   │   ├── admin.ts            suspend, unsuspend, role grant used by 012 and the staff script
│   │   ├── demo-hook.ts        interface 013 implements, default no-op
│   │   ├── email-domains.ts    typo suggestion list shared with the client
│   │   └── index.ts            the service exports other features use
│   ├── db/
│   │   ├── schema/auth.ts      Drizzle tables for this feature
│   │   └── migrations/         generated SQL migration for the tables above
│   └── config.ts               named constants listed in this plan
├── scripts/
│   └── grant-operator.ts       staff command to grant or remove operator role
└── test/
    └── db/auth/
        ├── codes.test.ts
        ├── sessions.test.ts
        ├── guard.test.ts
        ├── signup.test.ts
        ├── account.test.ts
        ├── deletion.test.ts
        ├── export.test.ts
        └── demo-hook.test.ts

client/
├── app/
│   ├── (app)/
│   │   ├── signin/
│   │   │   ├── page.tsx        S2 email step
│   │   │   └── verify/page.tsx code step and new account step
│   │   └── account/
│   │       ├── page.tsx        settings, email change, sign out everywhere, developer access, guardian flag
│   │       └── privacy/page.tsx export and deletion sections (014 adds consent sections on the same page)
│   └── (ops)/layout.tsx        operator gate shared with 012's pages (001's file)
├── lib/
│   └── auth.ts                 useMe query, requireRole helper, sign out, return path check
├── messages/
│   └── en.json                 auth and account namespaces (001's catalogue)
└── tests/
    └── e2e/
        ├── signin.spec.ts
        └── account.spec.ts
```

**Structure Decision**: The repository's two folder layout from `docs/7. build-steps/02-repository-structure.md`. All server code stays in the existing `server/src/auth` module named in `server/README.md`, rather than adding a new `accounts` folder, because settings, export and deletion are small and share the same tables. Client routes follow the master route map inside 001's `(app)` and `(ops)` route groups.

## Phase 0 and Phase 1 outputs

* [research.md](research.md) records 17 decisions (R1 to R17). No `NEEDS CLARIFICATION` remains.
* [data-model.md](data-model.md) defines the six tables, constraints, indexes and state machines.
* [contracts/](contracts) defines the App API, the internal service interface other features call, events, UI routes and the email templates 010 renders.
* [quickstart.md](quickstart.md) is the validation guide.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `sign_in_throttles` table in addition to the five owned entities | Lockout and per email limits must survive deploys and restarts | In memory limits reset on every deploy, which lets a guesser restart the count. Folding the counters into `sign_in_codes` rows makes lockout span codes awkwardly. The table is part of the SignInCode aggregate and is listed for the README owner |
| `@fastify/cookie` is not in the pinned stack table | Fastify needs it to parse and set cookies | Hand parsing the `Cookie` header is error prone and is exactly what the official plugin exists for |
