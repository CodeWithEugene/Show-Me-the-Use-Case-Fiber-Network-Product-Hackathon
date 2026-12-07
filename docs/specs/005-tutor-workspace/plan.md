# Implementation Plan: Tutor workspace

**Branch**: `005-tutor-workspace` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-tutor-workspace/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Give a signed in tutor a four step wizard that publishes a `TutorProfile` (name, subjects, rate in shannons per minute, display currency, optional bio, languages, time zone and initials avatar) and a slug, then hands off to 006 to activate their payment account. The client shows room and booking links with a share kit (copy, WhatsApp, native share, QR, email signature), a public tutor card used by 007 and 008 on `/r/[slug]` and `/b/[slug]`, a tutor home that composes readiness and balance (006), upcoming bookings (008), recent sessions (007) and earnings (009), a students list, availability and late cancel policy, and safe profile edits. The server side is one module, `server/src/tutors`, exposing App API routes and an internal service that 007, 008, 011 and 013 call. No Fiber calls happen in this feature.

## Technical Context

**Language/Version**: TypeScript 6.0.3 strict on Node.js 26.14.0 (server) and in the browser (client)

**Primary Dependencies**: Server uses Fastify 5.12.8, fastify-type-provider-zod 7.0.0, zod 4.6.7, Drizzle ORM 0.45.4 on pg 8.23.1. Client uses Next.js 16.5.0 App Router, React 19.3.1, Tailwind CSS 4.3.5, shadcn 4.24.0 on radix-ui 1.8.1 where native elements are not enough, lucide-react 1.87.0, TanStack Query 5.108.4, next/og for link previews, next-intl 4.16.3 for strings. One new client dependency, `uqr` 0.1.3 (MIT, zero dependencies) to render QR codes as SVG, recorded in Complexity Tracking.

**Storage**: PostgreSQL 18.7 through Drizzle. One table, `tutor_profiles` (see [data-model.md](data-model.md)).

**Testing**: Vitest 5.1.2 for slug rules, rate conversion, availability arithmetic and service rules. Playwright 1.65.2 for the onboarding flow at 360 px. Lighthouse CI 0.16.1 on the public tutor card.

**Target Platform**: Mobile browsers first (Android Chrome, iOS Safari) at 360 px and up, desktop browsers. Server on the single VPS with Docker Compose, ingress through the Cloudflare Tunnel (DR-040).

**Project Type**: Web application with `client/` and `server/`.

**Performance Goals**: Public tutor card Largest Contentful Paint under 2.5 seconds on a mid range Android phone over 4G. Wizard step saves respond in under 500 ms at the 95th percentile on the VPS. Tutor home first panel visible in under 1.5 seconds.

**Constraints**: No crypto words in any screen or share text. Money is integer shannons on the server and in transport, converted for display only by 006's shared formatter (`server/src/shared/money-display.ts`, wrapped by `client/lib/money.ts`, DR-010). Rate limits use named constants only. No Fiber RPC calls (only `server/src/fiber` may call Fiber). WCAG 2.2 AA, 44 px targets.

**Scale/Scope**: Pilot of 3 to 5 tutors plus demo tutors, designed to stay correct for thousands of profiles. Six client routes or components groups, about nine App API endpoints, one internal service.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Evaluation | Result |
|---|---|---|
| I. Four guarantees | G4 is protected because the rate is set by the tutor and passed unchanged to 007 and 008 at creation time, and no edit touches a created session or booking (FR-048). G1 and G2 are unaffected because sessions cannot start until 006 reports ready (FR-021, enforced by 007). | Pass |
| II. Fiber correctness | This feature never calls Fiber RPC. Activation is requested through 006's service. Rates are stored as integer shannons (FR-005). | Pass |
| III. Honest by default | Prices on the card and in the wizard carry the "Demo rate" label on testnet. Demo tutors carry a demo marker. Readiness copy avoids crypto words (FR-023, FR-029). | Pass |
| IV. Smallest complete change, tested | One table, ShareKit derived rather than stored, availability kept as a column rather than new tables, photo upload deferred. Tests cover slug rules, rate conversion and bounds, availability checks and the no effect on live sessions rule (money adjacent logic). | Pass |
| V. Accessible, mobile first, fast | Native form validation with errors after interaction, native `progress`, Invoker Commands copy button with a status region, 360 px layouts, Lighthouse CI on the card. Modern Web Guidance consulted (see research.md R-012). | Pass |
| VI. Secure and private | Text inputs validated and escaped (FR-054). No student contact details on the students list (FR-041). Tutor pages not indexed (FR-033). No secrets in this feature. | Pass |
| VII. Documentation is the contract | Contracts in `contracts/`. Requested changes to shared docs are listed in the final report rather than edited here. | Pass |

Post design re-check after Phase 1. Still passing. The only exception is the `uqr` dependency, justified below.

## Project Structure

### Documentation (this feature)

```text
docs/specs/005-tutor-workspace/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # TutorProfile and the derived ShareKit
├── quickstart.md        # Validation scenarios
├── contracts/
│   ├── rest-api.md          # App API endpoints owned by 005
│   ├── internal-service.md  # TutorService used by 007, 008, 011, 013
│   ├── ui-routes.md         # Routes, screens, states and copy
│   └── events.md            # Audit and analytics emitted
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
server/
├── src/
│   ├── tutors/
│   │   ├── schemas.ts           # zod shapes shared with the client (profile, slug, availability)
│   │   ├── slug.ts              # generate, validate, reserved words
│   │   ├── rate.ts              # bounds in shannons from config constants
│   │   ├── availability.ts      # window checks in the tutor's time zone
│   │   ├── service.ts           # TutorService (internal contract)
│   │   ├── home.ts              # tutor home composition from 006, 007, 008, 009
│   │   ├── students.ts          # students list aggregation through 007, 008, 009 services
│   │   ├── share-kit.ts         # derived share artifacts
│   │   └── routes.ts            # /app/tutor/* and /app/tutors/{slug}/public
│   ├── db/schema/tutors.ts      # tutor_profiles table
│   └── config.ts                # reads TESTNET_RATE_MAX_USD_PER_MINUTE and friends (owned by 001)
└── test/
    ├── unit/tutors/slug.test.ts
    ├── unit/tutors/rate.test.ts
    ├── unit/tutors/availability.test.ts
    └── integration/tutors/profile.test.ts

client/
├── app/
│   ├── tutor/
│   │   ├── setup/page.tsx       # wizard shell (S3)
│   │   ├── page.tsx             # tutor home (S4)
│   │   ├── profile/page.tsx     # profile edit, slug change, availability, policy
│   │   └── students/page.tsx    # students list
│   └── r/[slug]/opengraph-image.tsx and b/[slug]/opengraph-image.tsx  # link previews, files placed in 007 and 008 route folders, rendered by components/tutor/og-card.tsx
├── components/tutor/
│   ├── wizard/step-name-subjects.tsx
│   ├── wizard/step-rate.tsx
│   ├── wizard/step-extras.tsx
│   ├── wizard/step-review.tsx
│   ├── tutor-card.tsx           # S5, used by 007 and 008
│   ├── initials-avatar.tsx
│   ├── readiness-status.tsx
│   ├── share-kit.tsx
│   ├── copy-button.tsx
│   ├── qr-code.tsx
│   ├── og-card.tsx
│   └── home-panels.tsx
├── lib/
│   ├── api/tutor.ts             # typed calls to the endpoints in contracts/rest-api.md
│   └── (client/messages/en.json) # tutor.* strings added by this feature (file owned by 001, DR-055)
└── tests/e2e/tutor-onboarding.spec.ts
```

**Structure Decision**: Web application layout fixed by the constitution and `docs/7. build-steps/02-repository-structure.md`. Server code lives in `server/src/tutors` as that document names it. Client screens live under `client/app/tutor`, and the tutor card and share kit live in `client/components/tutor` so 007 and 008 can import them for `/r/[slug]` and `/b/[slug]`. The money formatter belongs to 006 (DR-010) and is imported through `client/lib/money.ts`, not duplicated.

## Integration points

| With | Direction | What |
|---|---|---|
| 004 | reads | Signed in user, role `tutor`, account deletion hook removes the profile and keeps slugs reserved |
| 006 | calls | `activateTutor(userId)` on publish, `getReadiness(userId)`, `getBalance(userId)` for home. Imports `client/lib/money.ts` |
| 007 | provides and reads | Provides `getTutorBySlug`, `getTutorByUserId` and `getPublicCard`. Calls `ensureRoom` on publish. Reads `listSessionsForUser` for home |
| 008 | provides and reads | Provides `checkBookable`, `getPolicySnapshot`, rate and time zone. Reads upcoming bookings for home and students |
| 009 | reads | `earnedBetween(tutorUserId, fromUtc, toUtc)`. Per student totals (`totalsByStudent`) are requested from 009 and not yet in its contract |
| 003 | provides | `GET /app/tutors/{slug}/public` for the link preview |
| 010 | indirect | `tutor.ready` from 006 triggers the in app "Ready to get paid" notice, owned by 010 |
| 012 | writes and provides | Audit entries through `record(tx, entry)` for publish, rate, slug, policy and availability changes. Provides `onboardingDurations` |
| 013 | provides and calls | `upsertDemoProfile` for demo tutors. Calls `assertNotDemo` before profile, rate and slug edits |
| 015 | writes | Analytics events listed in `contracts/events.md` |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| New client dependency `uqr` 0.1.3 (not in the pinned stack) | QR codes for posters and in person sharing (US3). Encoding QR with error correction is not a few lines | Writing a QR encoder is hundreds of lines with risky edge cases. Server rendering would still need a library. A third party QR image API would leak tutor links to an outside service |
