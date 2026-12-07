# Implementation Plan: Trust, safety and legal

**Branch**: `014-trust-safety-and-legal` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/014-trust-safety-and-legal/spec.md`

## Summary

Publish eight versioned policy drafts (including the API Terms of DR-034, plus Responsible Disclosure) as static MDX pages, record versioned acceptance and an 18 plus attestation atomically with account creation and the API Terms acceptance atomically with 004 turning on developer access, keep consent as an append only event log and provide the signed unsubscribe links that 010's `/unsubscribe` page verifies (DR-033), give everyone a "Report a problem" form whose reports flow into 012's console and alerts, and apply a tested security baseline (two tier CSP, HSTS, the `__Secure-dakika_session` cookie of DR-006, exact Origin checks against `APP_ORIGINS` for a shared parent zone, `security.txt`, dependency and secret scanning). Testnet disclaimers are enforced by a coverage test over a single list of money routes. Blocks, material change re-acceptance, parent controlled accounts, tracked rights requests, retention jobs, automated abuse detection and the pre launch compliance work are specified and tasked as Later. All legal text is a v1 draft for review by a Kenyan advocate.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict) on Node.js 26.14.0, pnpm 12.26.0

**Primary Dependencies**: Client. Next.js 16.5.0 App Router (`proxy.ts` for nonces), React 19.3.1, Tailwind CSS 4.3.5, fumadocs-mdx 15.6.5 for the `legal` content collection, zod 4.6.7, next-intl 4.16.3 (English only now). Server. Fastify 5.12.8, fastify-type-provider-zod 7.0.0, `@fastify/helmet` 13.2.0, `@fastify/cors` 11.4.3, `@fastify/rate-limit` 11.3.0, Drizzle ORM 0.45.4 with drizzle-kit 0.31.11 on `pg` 8.23.1, pg-boss 12.41.0 (Later retention job), pino 10.4.0 redaction, `node:crypto` for HMAC signatures and hashes. `@fastify/helmet` and `@fastify/cors` are not in the pinned stack table of `docs/specs/README.md`, so they are recorded in Complexity Tracking.

**Storage**: PostgreSQL 18.7. Primary and foreign keys are prefixed `text` ids (DR-001). Tables `policy_documents`, `policy_acceptances`, `consent_records`, `abuse_reports`, `abuse_report_events`, and Later `user_blocks`, `privacy_requests` (see [data-model.md](data-model.md)). Policy texts in `client/content/legal/` under git.

**Testing**: Vitest 5.1.2 for the acceptance service (version checks, atomicity, idempotency), consent current state and token verification, report state machine, rate limit and burst logic, origin and Fetch Metadata guard. Playwright 1.65.2 for the sign up agreement, report form, `/account/privacy` consents and the disclaimer coverage check (010 tests its `/unsubscribe` page against this feature's token verifier). A header check script against the hosted stack. These cover the constitution IV categories this feature touches (authentication related flows and guards).

**Target Platform**: Web app on Vercel Pro at `https://dakika.codewitheugene.top`. API on the VPS behind Cloudflare Tunnel at `https://api.dakika.codewitheugene.top`. Email through Resend from `noreply@dakika.codewitheugene.top`.

**Project Type**: Web application (`client/` and `server/`)

**Performance Goals**: Legal pages are static and meet LCP under 2.5 seconds on a mid range Android over 4G. The sign up agreement adds under 100 ms server time to account creation. Report submission responds in under 500 ms at p95. Urgent report alert within one minute.

**Constraints**: No crypto words in summaries and product copy. Integer free (no money stored here). Secrets (`CONSENT_TOKEN_SECRET`, `PSEUDONYM_KEY`) never logged or sent to browsers. Shared parent zone `codewitheugene.top` means no HSTS preload and exact Origin checks. Freeze on 17 December and submission on 18 December 2026. Pages live before the pilot on 13 December.

**Scale/Scope**: Pilot of 5 to 8 tutors and their students, judges on demo accounts, at most a few hundred accounts through February 2027. Nine documents (eight policies plus Responsible Disclosure), five tables in the MVP, about 11 endpoints, 4 client route groups.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How |
|---|---|---|
| I. Four guarantees are invariants | Pass | The Deposits and Refunds Policy states G2 and G3 in the screen copy's exact words, checked in CI (SC-010). Terms state G1 and G4. Safety actions (Later "Report and end") end sessions through 007 so settled minutes stay final and unsettled deposits follow the G3 earlier end rule. This feature moves no money |
| II. Fiber correctness over cleverness | Pass | No Fiber RPC is called. The security baseline reinforces that node RPC is never exposed (API reachable only through the tunnel) |
| III. Honest by default | Pass | Testnet clause on every policy, the DR-037 banner wording, no banned crypto words in any policy text (FR-010, technical words only inside 002's `ForEngineers` sections per DR-038, no blanket legal page exemption), draft notice until advocate review, disclaimer coverage test on every money route, no claims of ODPC registration or licences (FR-069), custody and balance forfeiture on deletion stated plainly (FR-072) |
| IV. Smallest complete change, tested where it matters | Pass | MVP is static pages, one agreement step, one form, one privacy page and headers. Later stories are specified but not built. Tests cover acceptance, consent tokens, the report state machine, rate limits and origin guards |
| V. Accessible, mobile first, fast | Pass | Native forms, fieldsets and dialog, state in words, 360 px layouts, static legal pages, Modern Web Guidance guides cited in research R23 |
| VI. Secure and private by design | Pass | This feature is the baseline. Minimal data (attestation instead of date of birth, child first name only per DR-035, no uploads, no IP stored with reports), pseudonymised evidence after deletion, redaction, rate limits, scanning, `CONSENT_TOKEN_SECRET` and `PSEUDONYM_KEY` held as secrets |
| VII. Documentation is the contract | Pass | Policies are versioned files reviewed in pull requests. Contracts list every interface. Binding cross feature choices follow `docs/specs/decisions.md`. Requested changes to `docs/specs/README.md`, `docs/specs/constants.md`, the operations runbook and other features are listed in `analysis.md` |

Post design re-check (after Phase 1). Still passing. One deliberate trade-off is recorded in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
docs/specs/014-trust-safety-and-legal/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── policy-pages.md
│   ├── legal-and-consent-api.md
│   ├── abuse-report-api.md
│   ├── security-headers.md
│   ├── ui-flows.md
│   └── incident-response.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
client/
├── content/legal/
│   ├── schema.ts                     zod frontmatter schema for the legal collection
│   ├── terms.mdx  privacy.mdx  cookies.mdx  acceptable-use.mdx  api-terms.mdx
│   ├── deposits-and-refunds.mdx  safeguarding.mdx  testnet-demo.mdx  responsible-disclosure.mdx
│   └── archive/                      <slug>@<version>.mdx for superseded versions
├── source.config.ts                  adds the `legal` collection (shared with 003 and 011)
├── proxy.ts                          per request nonce and Tier A CSP
├── next.config.ts                    Tier B CSP and common headers
├── app/
│   ├── (marketing)/legal/page.tsx                index
│   ├── (marketing)/legal/[slug]/page.tsx         current version
│   ├── (marketing)/legal/[slug]/versions/page.tsx
│   ├── (marketing)/legal/[slug]/v/[version]/page.tsx
│   ├── (marketing)/report/page.tsx             report form and confirmation
│   ├── (app)/account/privacy/page.tsx agreements, consents, reports, data links
│   └── (ops)/ops/reports/page.tsx and [rpt_id]/page.tsx   report queue and detail inside 012's ops layout
├── components/legal/
│   ├── SignupAgreement.tsx           used by 004 on /signin/verify
│   ├── ApiTermsAgreement.tsx         used by 004 where developer access is turned on (DR-034)
│   ├── PolicyLayout.tsx              draft notice, testnet notice, summary, toc
│   ├── ReportForm.tsx
│   ├── ConsentToggles.tsx
│   └── ReportLink.tsx                used by 005, 007, 008, 009
├── lib/legal/
│   ├── schemas.ts                    zod shapes mirrored from the server
│   ├── money-routes.ts               single list of routes that must show the disclaimer
│   └── csp.ts                        directive builders for both tiers
├── messages/en.json                  legal.* keys (next-intl, shared file, DR-055)
├── public/.well-known/security.txt
└── tests/
    ├── legal-copy.test.ts            G2, G3 and banner sentences match client/messages/en.json
    ├── legal-banned-words.test.ts    no banned crypto words in legal content and strings
    └── e2e/legal-signup.spec.ts  legal-report.spec.ts  legal-disclaimers.spec.ts  legal-consents.spec.ts

server/
├── src/legal/
│   ├── index.ts                      LegalService and ConsentService exports
│   ├── policy-registry.ts            published versions with content hashes
│   ├── acceptance.service.ts
│   ├── consent.service.ts
│   ├── consent-token.ts              HMAC unsubscribe links, built and verified here, served by 010
│   ├── schemas.ts
│   └── routes.ts                     /app/legal/*, /app/consents (GET, PUT)
├── src/safety/
│   ├── index.ts                      SafetyService exports
│   ├── reports.service.ts            create, state machine, export
│   ├── reports.routes.ts             /app/reports
│   ├── reports.ops-routes.ts         /ops/reports (registered on 012's ops router)
│   ├── blocks.service.ts             Later
│   └── privacy-requests.service.ts   Later
├── src/security/
│   ├── headers.ts                    helmet configuration
│   ├── origin.ts                     CORS and Fetch Metadata guard on top of 001's shared Origin hook
│   ├── client-ip.ts                  CF-Connecting-IP keying
│   ├── rate-limits.ts                named limits from the contract
│   └── security-txt.ts
├── src/db/schema/legal.ts            policy_documents, policy_acceptances, consent_records
├── src/db/schema/safety.ts           abuse_reports, abuse_report_events, Later tables
├── src/config.ts                     014 constants and secrets (shared file)
├── scripts/
│   ├── check-policy-registry.ts
│   ├── check-headers.ts
│   └── record-consent.ts
└── test/
    ├── legal/acceptance.test.ts  api-terms.test.ts  consent.test.ts  consent-token.test.ts
    ├── safety/reports.test.ts  reports-state-machine.test.ts
    └── security/origin.test.ts  rate-limits.test.ts  client-ip.test.ts

.github/
├── dependabot.yml                    (001 owns the folder, 014 adds entries)
├── workflows/ci.yml                  audit, secrets, policy-registry, copy-guarantees jobs
└── .gitleaks.toml  (repository root)
```

**Structure Decision**: Web application with the repository's two code folders. Legal content and pages live in `client/`, services in three server modules. `legal` (policies and consent), `safety` (reports, blocks, privacy requests) and `security` (cross cutting baseline used by 001's bootstrap). Server modules expose services through `index.ts` only, per the data ownership rule.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Static public pages use `script-src 'self' 'unsafe-inline'` plus the analytics origin instead of nonces | Next.js nonces force dynamic rendering, which would put marketing and legal pages at risk of the LCP target in principle V | Nonces everywhere would make every public page dynamic. The tier rule (no user generated text on Tier B) keeps the XSS exposure near zero, and hash based tightening is possible later |
| `@fastify/helmet` 13.2.0 and `@fastify/cors` 11.4.3 added beyond the pinned stack | Header defaults and credentialed CORS are security code that is easy to get wrong by hand | Hand written hooks would duplicate maintained, widely reviewed plugins. Both are official Fastify plugins with no transitive runtime weight worth noting |
| CI reads files across `client/` and `server/` | The server must know the exact policy versions users accept, and the texts must stay reviewable as files | A shared package breaks the two folder layout. Runtime fetching would make legal pages depend on the API |
