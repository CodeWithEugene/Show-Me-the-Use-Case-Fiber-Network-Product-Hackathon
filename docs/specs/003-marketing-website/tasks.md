---

description: "Task list for 003 marketing website"
---

# Tasks: Marketing website

**Input**: Design documents from `/specs/003-marketing-website/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md. Depends on 001 (scaffold, i18n, constants, CI) and 002 (tokens, components, OG card).

**Tests**: Included for the fee calculator (money logic, constitution IV) and content guards (principle III, honest proof). Navigation, 404 and waitlist flows get one Playwright file. Budgets checked with Lighthouse CI.

**Organization**: Grouped by user story. Requirement ids in brackets show traceability.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [ ] T001 Create `client/app/(marketing)/`, `client/components/marketing/`, `client/content/site/`, `client/content/help/en/` and the `marketing` namespace in `client/messages/en.json` (DR-055) per plan.md [FR-039]
- [ ] T002 [P] Add the `help` and `stories` collections with `helpFrontmatter` and `storyFrontmatter` to `client/source.config.ts` (shared with 011, add collections only, DR-054) and the zod schemas to `client/lib/content.ts` (contracts/content-schema.md), enforcing data-model.md `HelpArticle.slug` kebab case and unique per locale, `HelpArticle.title` at most 60, `HelpArticle.description` at most 155, `HelpArticle.topic` enum, `HelpArticle.audience` enum, `HelpArticle.order` integer, `HelpArticle.updated` ISO date, `HelpArticle.related` at most 4, `HelpArticle.policyRef` under `/legal/`, `HelpArticle.status` enum, and `Story.consentRef` required, `Story.status` enum [FR-026, FR-027]
- [ ] T003 [P] Confirm 001's client constants module exposes `HUB_FEE_PPM`, `DEPOSIT_MINUTES`, `TESTNET_RATE_MAX_USD_PER_MINUTE` and `FIBER_VERSION` with the names and values in `docs/specs/constants.md` (DR-014), and request it if missing [FR-015]

---

## Phase 2: Foundational

**Purpose**: Layout, site map and content guards every page needs.

- [ ] T004 Write the site map `client/content/site/pages.ts` with every route in contracts/routes.md and initial statuses, enforcing data-model.md `SitePage.id` kebab case, `SitePage.path` unique and in the master route map, `SitePage.owner` enum, `SitePage.status` enum, `SitePage.indexable` false for `later` and `hidden`, `SitePage.titleKey` at most 60, `SitePage.descriptionKey` at most 155, `SitePage.ogHeadlineKey` at most 90, `SitePage.navGroup` enum, `SitePage.updatedOn` ISO date, `SitePage.primaryCta` exactly one, `CtaRef.id` and `CtaRef.placement` from 015's taxonomy, `CtaRef.as` `tutor` or `student` [FR-004]
- [ ] T005 [P] Write `client/content/site/claims.ts` with the claims in research D14, enforcing data-model.md `Claim.value` as a constant name from `docs/specs/constants.md` for own constants, `Claim.sourceUrl` and `Claim.sourceLabel` required, `Claim.checkedOn` within 90 days, `Claim.owner` and `Claim.kind` enums [FR-041]
- [ ] T006 [P] Create empty `client/content/site/testimonials.ts` and `client/content/site/team.ts` with schemas for data-model.md `Testimonial.firstName` first name only, `Testimonial.photo` needing its own consent in 002, `Testimonial.quote` at most 240, `Testimonial.consentRef` required, `Testimonial.status` enum, `Testimonial.collectedOn` ISO date, `TeamMember.bio` at most 200, `TeamMember.agreedOn` required [FR-009, FR-023]
- [ ] T007 Write `client/content/site/content.test.ts` covering stale claims, unknown claim ids, testimonials and stories without consent, `Testimonial.collectedOn` before 2026-12-13, team without agreement, unknown related slugs, live pages without a route file [FR-041, FR-027, FR-009]
- [ ] T008 Implement `client/components/marketing/site-chrome.tsx` composing 002's `SiteHeader` and `Footer` from the site map, footer notes with the DR-037 testnet wording and the text only "Built on Fiber Network" badge (DR-057), and 015's `track("cta_clicked", { cta, placement })` on CTAs [FR-002, FR-003, FR-004, FR-040]
- [ ] T009 Implement `client/app/(marketing)/layout.tsx` with `metadataBase` `https://dakika.codewitheugene.top`, title template, 002's testnet banner (DR-037), skip link, header, `main`, footer, and 015's `Analytics` loader (marketing group only, never `(ops)`, DR-041) [FR-001, FR-031, FR-040]
- [ ] T010 [P] Implement `client/app/not-found.tsx` (404 with links and article list) [FR-029]
- [ ] T011 [P] Implement `client/app/(marketing)/error.tsx` (500 with the `X-Request-Id` value when the failure came from an API call, retry, link home) [FR-030]
- [ ] T012 [P] Implement `client/components/marketing/json-ld.tsx` [FR-033]
- [ ] T013 [P] Add the marketing copy skeleton under the `marketing` namespace of `client/messages/en.json`, reusing the product namespace for S1, S5, S7, S9 and testnet banner strings [FR-039, FR-042]

**Checkpoint**: Empty pages render with chrome, 404 and 500 work.

---

## Phase 3: User Story 1, home and For tutors (Priority: P1) MVP

**Goal**: Tutors understand the promise and start.

**Independent Test**: quickstart.md scenarios 2 and 3.

- [ ] T014 [P] [US1] Implement `client/lib/public-stats.ts` (server fetch of `GET /app/public/stats` from `NEXT_PUBLIC_API_URL`, `revalidate: 60`, 2 second timeout, typed data-model.md `PublicStats.minutes_paid_total` integer and `PublicStats.as_of` ISO time, error or zero returns null) [FR-007]
- [ ] T015 [P] [US1] Implement `client/components/marketing/live-minutes.tsx` and `proof-strip.tsx` with number, as of time, unavailable and zero states, wrapped in `Suspense` [FR-007]
- [ ] T016 [P] [US1] Implement `client/components/marketing/hero.tsx` and `hero-session-card.tsx` (server final state, client replay once under no-preference, Replay button, Illustration label) using 002's LiveCounter and ReceiptLine, no loop (DR-056) [FR-005, FR-006]
- [ ] T017 [P] [US1] Implement `client/components/marketing/steps.tsx`, `guarantees.tsx`, `cta-band.tsx`, `testimonials.tsx` (renders nothing when no published testimonials) [FR-008, FR-009]
- [ ] T018 [US1] Build `client/app/(marketing)/page.tsx` with sections in contracts/routes.md order, including the `#students` section [FR-005, FR-008, FR-011]
- [ ] T019 [US1] Build `client/app/(marketing)/tutors/page.tsx` with the KES earnings example from `calculateFees` (depends on T022) [FR-010]
- [ ] T020 [P] [US1] Add `opengraph-image.tsx` to `client/app/(marketing)/` and `client/app/(marketing)/tutors/` using 002's `renderOgCard` [FR-035]

**Checkpoint**: Home and For tutors shippable on day 3.

---

## Phase 4: User Story 2, fees and how it works (Priority: P1) MVP

**Goal**: Fee calculator, comparison and the session walkthrough.

**Independent Test**: quickstart.md scenarios 1 and 4.

- [ ] T021 [P] [US2] Write `client/lib/fee-calculator.test.ts` with every vector and parsing case in contracts/fee-calculator.md, expectations derived from constants, covering data-model.md `FeeInput.hourlyRateMinor` range per currency and `FeeInput.currency` enum, and every `FeeResult` rule (`FeeResult.perMinuteMinor`, `FeeResult.feePerHourMinor`, `FeeResult.depositMinor`, `FeeResult.aboveTestnetCap`) [FR-015, SC-005]
- [ ] T022 [US2] Implement `client/lib/fee-calculator.ts` (`parseRate`, `calculateFees`, `formatMinor`) in integer minor units with half up rounding, enforcing data-model.md `FeeInput.hourlyRateMinor` 1 to 100,000 USD cents or 1 to 15,000,000 KES cents and computing `FeeResult.studentPaysPerHourMinor`, `FeeResult.tutorReceivesPerHourMinor` and `FeeResult.comparisons` (depends on T021) [FR-014, FR-015, FR-016]
- [ ] T023 [P] [US2] Implement `client/components/marketing/comparison-table.tsx` on 002's Table with sources and checked dates from claims [FR-016, FR-041]
- [ ] T024 [US2] Implement `client/components/marketing/fee-calculator.tsx` with compact and full variants, server rendered USD default, DR-010 initial currency on hydration with reserved result height, disabled inputs without JavaScript, debounced polite announcement, no analytics event until 015 defines one [FR-014, FR-017]
- [ ] T025 [US2] Build `client/app/(marketing)/pricing/page.tsx` with Service JSON-LD and the who pays what section [FR-014, FR-016, FR-018, FR-033]
- [ ] T026 [US2] Build `client/app/(marketing)/how-it-works/page.tsx` with the nine sections and screens doc copy, screenshots added on day 9 with alt text [FR-012, FR-013]
- [ ] T027 [P] [US2] Add `opengraph-image.tsx` to `pricing/` and `how-it-works/` [FR-035]

---

## Phase 5: User Story 3, security and honesty (Priority: P1) MVP

**Goal**: Trust page and legal links.

**Independent Test**: quickstart.md scenario 5.

- [ ] T028 [P] [US3] Place 013's `client/components/demo/real-vs-mocked-table.tsx` over `client/content/demo/real-vs-mocked.ts` (DR-047) on `/security` and a summary on `/technology`, with no copied rows and no second renderer [FR-019, FR-020]
- [ ] T029 [US3] Build `client/app/(marketing)/security/page.tsx` with guarantees, bounded authority, custody, real versus mocked, data and contacts linking `/legal/responsible-disclosure`, `/.well-known/security.txt` and `/report` [FR-019]
- [ ] T030 [US3] Confirm every footer legal link resolves (014 page or 014 placeholder) and flip site map statuses as 014 publishes, and check the real versus mocked table is at most two clicks from every page [FR-003, SC-008]
- [ ] T031 [P] [US3] Add `opengraph-image.tsx` to `security/` [FR-035]

---

## Phase 6: User Story 4, SEO and link previews (Priority: P1) MVP

**Goal**: Correct metadata, sitemap, robots and WhatsApp previews.

**Independent Test**: quickstart.md scenarios 6 and 7.

- [ ] T032 [P] [US4] Implement `client/app/sitemap.ts` from the site map and published help articles [FR-032]
- [ ] T033 [P] [US4] Implement `client/app/robots.ts` with production and non production rules from contracts/seo-and-og.md, including the `/embed/`, `/unsubscribe`, `/waitlist/confirm`, `/developers/keys` and `/developers/webhooks` disallows [FR-032]
- [ ] T034 [US4] Ask 001 to add the `X-Robots-Tag: noindex, nofollow` header for non production in `client/next.config.ts` and verify on a preview [FR-032]
- [ ] T035 [US4] Add `generateMetadata` titles, descriptions, canonicals and Twitter card to every marketing page from the site map, and a test in `client/content/site/content.test.ts` that titles are unique and at most 60 characters and descriptions at most 155 [FR-031, FR-034]
- [ ] T036 [US4] Implement `client/app/og/tutor/[slug]/route.tsx` with 005's `GET /app/tutors/{slug}/public` (data-model.md `TutorPublicCard.display_name`, `TutorPublicCard.subject`, `TutorPublicCard.rate_per_minute` decimal string shannons, `TutorPublicCard.display_currency` `USD` or `KES`, `TutorPublicCard.ready`, `TutorPublicCard.card_version`), 006's money formatting, fallback card, cache headers (contracts/seo-and-og.md) [FR-036]
- [ ] T037 [US4] Send 007 and 008 the `openGraph.images` snippet for `/r/[slug]` and `/b/[slug]` and confirm previews in WhatsApp on Android and iOS for five demo tutors [FR-036, SC-006]

---

## Phase 7: User Story 5, technology and developers hand off (Priority: P2) MVP short

**Independent Test**: spec US5 scenarios and quickstart.md scenario 11 copy check.

- [ ] T038 [US5] Build `client/app/(marketing)/technology/page.tsx` with the nine sections, sections 2 to 7 inside 002's `ForEngineers` with strings under `marketing.technology.engineers.*` (DR-038), an inline SVG architecture diagram with `<title>` and a text description, `#verify` section, evidence and health links, `outbound_link_clicked` with `target` `github` on repository links [FR-020, FR-021, FR-040]
- [ ] T039 [US5] Add the developers entry to the site map as `hidden`, give 011 the layout and audience line, and flip to `live` when 011 ships [FR-022]
- [ ] T040 [P] [US5] Add `opengraph-image.tsx` to `technology/` [FR-035]

---

## Phase 8: User Story 6, help, contact and about (Priority: P2) MVP short

**Independent Test**: quickstart.md scenario 8.

- [ ] T041 [P] [US6] Write the eleven launch articles in `client/content/help/en/*.mdx` per contracts/routes.md, policy wording via `PolicyQuote`, figures via `MoneyExample` [FR-025, FR-026]
- [ ] T042 [P] [US6] Implement `client/components/marketing/help-article-layout.tsx` with breadcrumbs, updated date, related links and BreadcrumbList JSON-LD [FR-026, FR-033]
- [ ] T043 [US6] Build `client/app/(marketing)/help/page.tsx` and `client/app/(marketing)/help/[slug]/page.tsx` with `generateStaticParams` and 404 for unknown slugs [FR-025, FR-026]
- [ ] T044 [P] [US6] Build `client/app/(marketing)/contact/page.tsx` with the four `mailto:` addresses and 014's response times, published only after a test message to each address reaches the team inbox through Cloudflare Email Routing (DR-053) [FR-024]
- [ ] T045 [P] [US6] Build `client/app/(marketing)/about/page.tsx` from `client/content/site/team.ts` [FR-023]
- [ ] T046 [P] [US6] Add `opengraph-image.tsx` to `help/`, `contact/`, `about/` [FR-035]

---

## Phase 9: User Story 7, waitlist (Priority: P3) Partial

**Independent Test**: quickstart.md scenario 9.

- [ ] T047 [US7] Place 015's `client/components/waitlist/WaitlistForm.tsx` with `placement="section"` and `defaultInterest="tutor"` in the For tutors section of `client/app/(marketing)/tutors/page.tsx`, with no 003 copy of the form [FR-028, FR-010]
- [ ] T048 [US7] Build `client/app/(marketing)/waitlist/page.tsx` placing 015's `WaitlistForm` with `placement="page"` and a no JavaScript note with the `hello@` address [FR-028]
- [ ] T049 [US7] Flip the `waitlist` site page to `live` after 015's endpoint passes its smoke test [FR-004]

---

## Phase 10: User Story 8, students and parents (Priority: P3) Partial

- [ ] T050 [US8] (Later) Build `client/app/(marketing)/students/page.tsx` from the home section content with safeguarding link, add its OG image, flip to `live` [FR-011, FR-035]

---

## Phase 11: User Story 9, stories, translations, press (Priority: P3) Later

- [ ] T051 [US9] (Later) Build `client/app/(marketing)/stories/page.tsx` and `client/app/(marketing)/stories/[slug]/page.tsx` with Article JSON-LD, hidden until a story is published [FR-027, FR-033]
- [ ] T052 [US9] (Later) Add Kiswahili messages in `client/messages/sw.json` and help articles under `client/content/help/sw/`, with `alternates.languages` [FR-039]
- [ ] T053 [US9] (Later) Build `client/app/(marketing)/press/page.tsx` from 002's brand kit (route already in the master map) and flip the `press` site page to `live` [FR-004]

---

## Phase 12: Polish

- [ ] T054 Write `client/tests/e2e/marketing.spec.ts` covering skip link, mobile menu keyboard, every header and footer link status, 404 status, 500 page, reduced motion hero, 320 px reflow, waitlist placement and no JavaScript note, and that `cta_clicked` payloads hold only taxonomy values [FR-038, FR-040, SC-002, SC-009]
- [ ] T055 [P] Add Lighthouse CI assertions for the budgets in research D18 to 001's Lighthouse config for `/`, `/tutors`, `/how-it-works`, `/pricing`, `/security` [FR-037, SC-001]
- [ ] T056 [P] Run 002's copy check and the content test over all marketing content, confirm banned words appear only under `marketing.technology.engineers.*`, and fix findings [FR-021, FR-042, SC-007]
- [ ] T057 [P] Hallway tests with five tutors, notes in the pilot notes [SC-003, SC-004]
- [ ] T058 Replace placeholder screenshots on How it works with real app screenshots under 80 KB each (day 12) [FR-013]
- [ ] T059 Run every quickstart.md scenario on the Vercel preview and on `https://dakika.codewitheugene.top` before the feature freeze at 12:00 Nairobi on 17 December, and the link check again before the `v1.0.0-hackathon` tag (DR-050) [SC-009]

---

## Dependencies & Execution Order

```text
Setup (T001-T003) ─► Foundational (T004-T013) ─┬─► US1 (T014-T020) ──┐
                                               ├─► US2 (T021-T027) ──┤  T019 needs T022
                                               ├─► US3 (T028-T031) ──┼─► Polish (T054-T059)
                                               ├─► US4 (T032-T037) ──┤  T036 needs 005 and 006
                                               ├─► US5 (T038-T040) ──┤
                                               ├─► US6 (T041-T046) ──┘
                                               └─► US7, US8, US9 when owners are ready
```

* Cross feature. 002 components (all phases), 001 constants (T003), 001 `next.config.ts` (T034), 012 stats endpoint (T014), 005 public card and 006 money module (T036), 007 and 008 metadata (T037), 013 real versus mocked module (T028), 014 legal pages and policy strings (T030, T041), 015 form, endpoint, taxonomy and analytics loader (T008, T009, T047 to T049), 011 developer landing (T039), 004 `as` and `next` (T018).

## Parallel Example: User Story 2

```bash
Task: "Write client/lib/fee-calculator.test.ts"
Task: "Implement client/components/marketing/comparison-table.tsx"
Task: "Add opengraph-image.tsx to pricing/ and how-it-works/"
```

## Implementation Strategy

### MVP first, matched to the day plan (`docs/7. build-steps/03-day-by-day-plan.md`)

1. Day 2 and 3 (5 and 6 Dec). Setup and Foundational after 002's tokens. US1 home and For tutors with the proof strip hiding its number until 012's endpoint exists. Deploy to the production domain early so the link can be shared with interviewees.
2. Day 4 (7 Dec). US2 calculator with tests, Pricing and How it works text.
3. Day 5 to 7. US3 Security with the shared table, US4 sitemap, robots and metadata. The tutor preview route lands once 005's public card exists (day 3 to 5).
4. Day 8 (11 Dec). US5 Technology and US6 help articles, contact, about.
5. Day 9 (12 Dec). Polish T054 to T056 with the mobile and accessibility pass. WhatsApp preview check before the pilot.
6. Day 10 onward. US7 waitlist when 015 is ready, testimonials only after consented pilot quotes. Day 12 real screenshots (T058). Day 14 feature freeze run (T059), link check again before the submission tag.
7. After submission. US8, US9.
- [ ] T060 [P] Call 015's `track()` with `fee_calculator_used` when a visitor changes the fee calculator and with `outbound_link_clicked` (target `status_page`) on the footer status link, in the calculator component and `client/components/marketing/site-chrome.tsx`, using only the event names in 015's taxonomy (015 contracts, DR-041)
- [ ] T061 [P] Add a "Was this helpful" yes or no control to `client/app/(marketing)/help/[slug]/page.tsx` that sends 015's `help_article_rated` event with the article slug and the answer only, no free text (015 contracts)
