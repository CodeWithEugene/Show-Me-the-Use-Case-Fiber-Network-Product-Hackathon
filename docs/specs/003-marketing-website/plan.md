# Implementation Plan: Marketing website

**Branch**: `003-marketing-website` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-marketing-website/spec.md`

## Summary

Build Dakika's public site at `https://dakika.codewitheugene.top` as statically rendered Next.js App Router pages in a `(marketing)` route group, styled entirely with 002's tokens and components. The site map module drives nav, footer, sitemap and Open Graph headlines. Copy lives in next-intl messages (`client/messages/en.json`, DR-055) and MDX (help, stories, sharing 011's Fumadocs configuration, DR-054). Two small pieces of logic carry tests, the fee calculator (integer minor units from `HUB_FEE_PPM` and `DEPOSIT_MINUTES`) and the content checks (claims, testimonials, front matter). Dynamic data is limited to the cached live minutes count from 012 and the tutor link preview image built from 005's public card. Waitlist sign ups go through 015's form component, analytics through 015's cookieless Umami loader and `track()` helper, sign in to 004, developers to 011, legal to 014, demo pages to 013.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), Node.js 26.14.0

**Primary Dependencies**: Next.js 16.5.0 (App Router, `next/og`, metadata files), React 19.3.1, Tailwind CSS 4.3.5 via 002 tokens, next-intl 4.16.3 (framework set up by 001), fumadocs-mdx 15.6.5 for help and stories collections, zod 4.6.7 for front matter and content schemas, lucide-react 1.87.0. No new dependencies.

**Storage**: None owned. Content is files in `client/content/` and `client/messages/en.json`. Reads 012's `GET /app/public/stats` and 005's `GET /app/tutors/{slug}/public` over HTTPS from `NEXT_PUBLIC_API_URL`. Waitlist writes belong to 015. Constants come by name from `docs/specs/constants.md` through 001's client constants module (DR-014).

**Testing**: Vitest 5.1.2 for the fee calculator, content schemas, claims register and site map consistency. Playwright 1.65.2 for navigation, calculator, 404 and waitlist flows. Lighthouse CI 0.16.1 for performance, accessibility and SEO budgets.

**Target Platform**: Vercel Pro (production at `https://dakika.codewitheugene.top`, previews on Vercel URLs). Primary device is a mid range Android phone on 4G at 360 px.

**Project Type**: Web application, client only (`client/`).

**Performance Goals**: Budgets in research D18. LCP under 2.5 s on every page, under 2.0 s on content pages.

**Constraints**: WCAG 2.2 AA, no third party scripts except 015's self hosted analytics, no cookies, no crypto vocabulary outside sections labelled "For engineers" on `/technology` (constitution III, DR-038), no animation loops (DR-056), testnet banner wording from DR-037, honest proof only, every link resolves at the feature freeze (DR-050).

**Scale/Scope**: The 16 marketing routes of the master map (11 built for the hackathon, `/students`, `/stories`, `/stories/[slug]` and `/press` later, `/waitlist` partial), 11 help articles, 1 image route, sitemap and robots, about 14 marketing components.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How this feature satisfies it |
|---|---|---|
| I. Four guarantees | Pass | Guarantees are stated in the product's own words and constants (G1 to G4). The calculator shows tutors keep 100 percent and students pay the fee on top (G4). Deposit wording mirrors G3 exactly |
| II. Fiber correctness | Pass, not applicable | No Fiber calls. The calculator uses fiat minor units, never shannons. Rate display in tutor previews uses 006's money module |
| III. Honest by default | Pass | Testnet banner on every page in the DR-037 wording, banned words only inside "For engineers" sections of `/technology`, live count only from real data and hidden on failure, claims register with sources and dates, no invented testimonials or logos, `/security` shows the shared real versus mocked table and custody honesty |
| IV. Smallest complete change, tested | Pass | Static pages, reuse of 002 components and pinned packages, tests only for the calculator (money logic) and content guards |
| V. Accessible, mobile first, fast | Pass | Budgets in research D18 enforced by Lighthouse CI, WCAG 2.2 AA, 360 px first, native popover menu, reduced motion hero, MWG checked |
| VI. Secure and private | Pass | No personal data stored, no cookies, no secrets in the client, analytics without personal data, contact by email links, honeypot on the waitlist form |
| VII. Documentation is the contract | Pass | Copy reuses screens doc strings and constants, site map module is the single source for nav, footer and sitemap, routes contract mirrors the README route map |

Post design re-check. Passes. Cross feature touch points (012 stats endpoint, 005 public card, 015 waitlist form, endpoint, taxonomy and analytics loader, 004 `as` and `next` parameters, 013 real versus mocked source and table component, 007 and 008 setting the tutor preview image, 001 `next.config.ts` preview headers) are listed in the final report.

## Project Structure

### Documentation (this feature)

```text
docs/specs/003-marketing-website/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── routes.md              every page, purpose, sections, copy outline, CTAs, metadata, status
│   ├── content-schema.md      site map, MDX front matter, claims, testimonials, team
│   ├── fee-calculator.md      function contract and test vectors
│   ├── seo-and-og.md          titles, sitemap, robots, structured data, OG images, tutor preview route
│   └── integrations.md        consumed endpoints, hand offs and analytics events
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
client/
├── app/
│   ├── (marketing)/
│   │   ├── layout.tsx                 banner, header, footer, metadataBase
│   │   ├── page.tsx                   home
│   │   ├── opengraph-image.tsx        per route OG (one per folder below)
│   │   ├── error.tsx                  500 for marketing routes
│   │   ├── tutors/page.tsx
│   │   ├── students/page.tsx          later (home section in hackathon)
│   │   ├── how-it-works/page.tsx
│   │   ├── pricing/page.tsx
│   │   ├── security/page.tsx
│   │   ├── technology/page.tsx
│   │   ├── about/page.tsx
│   │   ├── contact/page.tsx
│   │   ├── waitlist/page.tsx          partial
│   │   ├── help/page.tsx
│   │   ├── help/[slug]/page.tsx
│   │   └── stories/                   later, page.tsx and [slug]/page.tsx
│   ├── og/tutor/[slug]/route.tsx      tutor link preview image
│   ├── not-found.tsx                  branded 404 for the whole site
│   ├── sitemap.ts
│   └── robots.ts
├── components/marketing/
│   ├── hero.tsx, hero-session-card.tsx
│   ├── proof-strip.tsx, live-minutes.tsx
│   ├── steps.tsx, guarantees.tsx
│   ├── fee-calculator.tsx, comparison-table.tsx
│   ├── testimonials.tsx, cta-band.tsx
│   ├── help-article-layout.tsx, json-ld.tsx
│   └── site-chrome.tsx                composes 002 SiteHeader and Footer with site map data
├── content/
│   ├── site/pages.ts                  site map (pages, nav, footer, OG headlines)
│   ├── site/claims.ts                 claims register
│   ├── site/testimonials.ts           consented quotes (empty at start)
│   ├── site/team.ts                   team members with agreement flag
│   ├── help/en/*.mdx                  eleven launch articles
│   └── stories/en/*.mdx               later
├── lib/
│   ├── fee-calculator.ts (+ .test.ts)
│   ├── public-stats.ts                server fetch of 012 stats with timeout
│   └── content.ts                     fumadocs-mdx collections and zod schemas
├── messages/en.json                    page copy under the `marketing` namespace (DR-055)
├── source.config.ts                    fumadocs-mdx collection definitions (shared with 011, DR-054)
└── tests/e2e/marketing.spec.ts
```

**Structure Decision**: The real versus mocked table is 013's `client/components/demo/real-vs-mocked-table.tsx` over `client/content/demo/real-vs-mocked.ts` (DR-047) and the waitlist form is 015's `client/components/waitlist/WaitlistForm.tsx`, both placed by 003 and not rebuilt. Pages in a `(marketing)` route group so the shared layout does not change URLs and 014's `/legal/*` pages can join the group. The root `not-found.tsx` serves the whole site. Components that only the marketing site uses live in `components/marketing`, everything generic comes from 002. Content modules in `content/site` keep facts and links typed and testable. `source.config.ts` is shared with 011 (fumadocs-mdx expects one config), so 003 adds the help and stories collections and 011 adds its docs collection.

## Phase outputs

* Phase 0. [research.md](research.md), 18 decisions and the MWG guides used.
* Phase 1. [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md).
* Phase 2. [tasks.md](tasks.md).

## Content governance

| Content | Owner | Review |
|---|---|---|
| Page copy and site map | P (product) | D for voice, W for build |
| Claims register | P | Second teammate checks each source link before the feature freeze |
| Help articles | P | 014 owner for any policy wording |
| Testimonials, stories, team photos | P | Consent reference checked by the content test, release held by 014 |
| Technology page | F (Fiber engineer) | P for plain language |

Every claim is rechecked when older than 90 days. Pilot numbers quoted on the site come from 012's metrics and carry their date.

## Complexity Tracking

No constitution violations. No dependencies beyond the pinned stack.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| None | | |
