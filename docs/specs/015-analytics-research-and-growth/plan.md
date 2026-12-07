# Implementation Plan: Analytics, research and growth

**Branch**: `015-analytics-research-and-growth` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `docs/specs/015-analytics-research-and-growth/spec.md`

## Summary

Two analytics channels with one taxonomy. Client events go to a self hosted, cookieless Umami 3.5.1 through one tracking function that rewrites addresses to route patterns, drops unlisted properties and respects Do Not Track, Global Privacy Control and opt out. Server facts are written to Dakika's own `analytics_events` table by subscribing to domain events, keyed by internal ids and never sent to Umami. Product metrics (north star, activation, onboarding time, no-show accuracy, repeat intent) are computed in SQL from owner services and those facts and served to 012's console. The waitlist is a small double opt-in flow on the App API with a hashed confirm token, recording marketing consent in 014's consent store and relying on the `/unsubscribe` page and one click endpoint that 010 serves with 014's consent tokens (DR-033). Pilot operations are a research participant registry on the Ops API, a structured debrief record and a markdown export command for the results file. Founding tutor offer and referrals are specified with tables and contracts but built after the hackathon.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict) on Node.js 26.14.0

**Primary Dependencies**: Server. Fastify 5.12.8 with fastify-type-provider-zod 7.0.0, zod 4.6.7, @fastify/rate-limit 11.3.0, Drizzle ORM 0.45.4 on pg 8.23.1, pg-boss 12.41.0. From 001. `subscribe('analytics', ...)` on the event bus, `registerJob` (`growth.*` jobs), `isAllowedOrigin`, the client address helper and the list response shape. From 004. `requireOperator`, user reads. From 014. `ConsentService` (`record`, `isGranted`, `unsubscribeUrl`). From 010. The `waitlist_confirmation` template (hackathon scope, DR-031) and the `/unsubscribe` route (DR-033). Client. Next.js 16.5.0 (`next/script`), React 19.3.1, Tailwind CSS 4.3.5, TanStack Query 5.108.4, Recharts 3.11.3 for the weekly north star chart. Analytics. Umami 3.5.1 container. Email through 010 (Resend 6.41.0, React Email 6.11.18).

**Storage**: PostgreSQL 18.7. Dakika database tables `analytics_events`, `waitlist_signups`, `research_participants`, `referrals`, `offer_enrollments`. Umami uses a separate `umami` database on the same Postgres server with its own role, so Dakika code never reads it and Umami never reads Dakika tables.

**Testing**: Vitest 5.1.2 for the tracking function (pattern rewriting, property allow lists, opt out), waitlist state machine and tokens, metric definitions on fixture data, research consent rules. Playwright 1.65.2 for the waitlist flow and a network assertion that analytics requests carry no personal data.

**Target Platform**: Same VPS and Docker Compose stack as the API. Umami published at `https://stats.dakika.codewitheugene.top` as a second hostname on 001's Cloudflare Tunnel. Client on Vercel at `https://dakika.codewitheugene.top`.

**Project Type**: Web application with `client/` and `server/`.

**Performance Goals**: Analytics adds under 100 ms to LCP (SC-008), achieved by loading the tracker with `strategy="lazyOnload"`. Metric queries return in under 1 second for the pilot data and under 3 seconds for a year of data at 1,000 tutors (indexed by end time).

**Constraints**: No personal data in Umami. No cookies. No dependency on analytics for any product behaviour. Interview notes never in the repo or database.

**Scale/Scope**: Pilot of tens of people, designed for thousands of tutors. Five tables, about ten endpoints, four screens or panels, one command.

### Named constants (owned by this feature, values from `docs/specs/constants.md`)

| Constant | Value | Reason |
|---|---|---|
| `WAITLIST_CONFIRM_TTL_DAYS` | 7 | Long enough for people who check email weekly |
| `WAITLIST_RESEND_MIN_MINUTES` | 10 | Stops email bombing through repeat submits |
| `WAITLIST_SIGNUPS_PER_IP_PER_HOUR` | 10 | Allows a shared campus network |
| `WAITLIST_PENDING_PURGE_DAYS` | 30 | Unconfirmed data is not kept |
| `ANALYTICS_FACT_RETENTION_DAYS` | 730 | Two years of trend history for metrics |
| `PILOT_WINDOW_START` | 2026-12-13T00:00:00+03:00 | Pilot runbook |
| `PILOT_WINDOW_END` | 2026-12-15T23:59:59+03:00 | Pilot runbook plus debrief day |
| `RESEARCH_CONTACT_RETENTION_UNTIL` | 2027-03-31 | End of roadmap phase 1 |
| `FOUNDING_TUTOR_LIMIT` | 100 | "The first 100 tutors" in the go to market plan |
| `FOUNDING_TUTOR_CUTOFF_DATE` | 2027-03-31 | End of the pilot phase |
| `FOUNDING_TUTOR_WAIVER_MONTHS` | 3 | "Zero fees for the first three months" |
| `REFERRAL_ATTRIBUTION_DAYS` | 30 | Common attribution window |
| `REFERRAL_MAX_REWARDS` | 10 | Caps fraud exposure |

Server values live in `server/src/config.ts`. Client values `NEXT_PUBLIC_UMAMI_ORIGIN` and `NEXT_PUBLIC_UMAMI_WEBSITE_ID` live in the client environment (DR-016). Umami's own `APP_SECRET` lives in the vault and the server's root only env file. The registry in `docs/specs/constants.md` wins if this table ever disagrees with it.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How this plan satisfies it |
|---|---|---|
| I. Four guarantees | Pass | Analytics and metrics only read money data. The paid minutes metric uses 007's `minutes_paid` and `deposit_minutes`, which mirror node records. US6 (Later) waives only the student's 2.5 percent fee for founding tutors' sessions. Tutors still receive 100 percent of their rate, so G4 holds without a constitution change (DR-015) |
| II. Fiber correctness | Pass | No Fiber calls. US6 asks 006 to apply the fee change through the gateway, it never touches nodes itself |
| III. Honest by default | Pass | Exported metrics state cohort, period and testnet money (FR-042). The founding offer copy is shown only while true. No traction claims beyond what the export proves |
| IV. Smallest complete change | Pass | No analytics SDK beyond Umami's script, one tracking function, SQL metrics, no event pipeline service. Tests cover the privacy filter, waitlist tokens and state, metric definitions and consent rules, the places where a bug would leak data or misstate results |
| V. Accessible, mobile first, fast | Pass | Native forms, `<dialog>` only for withdraw confirmation, charts paired with a data table, tracker loaded lazily. Guides cited in research R11 |
| VI. Secure and private | Pass | No personal data to Umami, tokens hashed, rate limits, honeypot, operator only registry with audit, retention dates enforced by jobs, self hosted analytics so data stays on the VPS, marketing consent in 014's single consent store, unsubscribe served by 010 with 014's tokens |
| VII. Documentation is the contract | Pass | Taxonomy contract is the single list of event names. Results feed `docs/4. problem/07-research-results.md` |

Post design re-check after Phase 1. Pass. Constitution v1.1.0, decisions DR-001 to DR-058 and the constants registry applied.

## Project Structure

### Documentation (this feature)

```text
docs/specs/015-analytics-research-and-growth/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── event-taxonomy.md
│   ├── app-api-waitlist.md
│   ├── ops-api.md
│   ├── metrics-definitions.md
│   ├── ui-routes.md
│   ├── email-templates.md
│   └── later-offers-and-referrals.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── growth/
│   │   ├── facts.ts            domain event subscribers writing analytics_events, retention job
│   │   ├── fact-names.ts       server fact names and property schemas from the taxonomy
│   │   ├── metrics.ts          metric definitions as SQL, cohort filter, MetricsService
│   │   ├── waitlist.ts         signup, confirm with 014 consent grant, clean up job, conversion on account.created
│   │   ├── research.ts         participant registry, consent rules, withdrawal, contact purge job
│   │   ├── routes.ts           /app/waitlist/* and /ops/research/*, /ops/metrics/product
│   │   ├── offers.ts           founding tutor offer (Later)
│   │   ├── referrals.ts        referral programme (Later)
│   │   └── index.ts            exports for 012 (MetricsService) and 004 (eraseForUser)
│   ├── db/
│   │   ├── schema/growth.ts
│   │   └── migrations/
│   └── config.ts
├── scripts/
│   └── pilot-report.ts         prints metrics and pilot results as markdown
├── infra/
│   ├── docker-compose.yml      adds the umami service
│   └── tunnel-hostnames.md     records the stats hostname route added in the Cloudflare dashboard
└── test/
    └── db/growth/
        ├── facts.test.ts
        ├── metrics.test.ts
        ├── waitlist.test.ts
        └── research.test.ts

client/
├── app/
│   ├── (marketing)/layout.tsx  mounts the analytics loader (001's file, one line)
│   ├── (app)/layout.tsx        mounts the analytics loader (001's file, one line)
│   ├── (developers)/layout.tsx mounts the analytics loader (001's file, one line)
│   ├── (marketing)/waitlist/confirm/page.tsx
│   └── (ops)/ops/research/page.tsx   research registry inside 012's ops shell
├── components/
│   ├── analytics/Analytics.tsx       next/script loader and page view on route change
│   ├── analytics/AnalyticsToggle.tsx browser opt out switch placed by 014 and on /account/privacy
│   ├── waitlist/WaitlistForm.tsx     form used by 003 on /waitlist and other pages
│   └── metrics/ProductMetricsPanel.tsx  panel 012 places on /ops
├── lib/
│   ├── analytics.ts            track(), route pattern rewrite, allow lists, opt out checks
│   └── analytics-taxonomy.ts   client event names and property allow lists
├── messages/
│   └── en.json                 `growth` namespace for waitlist and research strings (requested from 001)
└── tests/
    ├── unit/analytics.test.ts
    └── e2e/waitlist.spec.ts
```

**Structure Decision**: One new server module `server/src/growth` holds all four owned entities, because they are small and share the operator surface. The client keeps tracking in `client/lib` and offers two components other features place (`WaitlistForm` for 003, `ProductMetricsPanel` for 012). Umami runs as one more Compose service behind the existing Cloudflare Tunnel.

## Phase 0 and Phase 1 outputs

* [research.md](research.md) records decisions R1 to R12.
* [data-model.md](data-model.md) defines the five tables, constraints and state machines.
* [contracts/](contracts) defines the event taxonomy, waitlist API, Ops API, metric definitions and MetricsService, UI routes, email templates and the Later offer and referral interfaces.
* [quickstart.md](quickstart.md) is the validation guide.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Umami as an extra Compose service with its own database | Self hosting keeps analytics data on Dakika's VPS and avoids a third country transfer under the Data Protection Act | Umami Cloud Hobby is simpler to run but sends visitor data to a foreign processor and needs a transfer clause in the privacy notice |
