---

description: "Task list for 002 brand identity and design system"
---

# Tasks: Brand identity and design system

**Input**: Design documents from `/specs/002-brand-identity-design-system/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included where the constitution or a user story needs them. Contrast (US1), live counter display rules and announcement throttle (US2, protects the G1 display rule and the once per minute rule), testnet banner wording (US2, DR-037), copy check (US5, principle III gate), OG card budget (US4), image consent register (US8). Other UI has no unit tests and is covered by the gallery runs in quickstart.md.

**Organization**: Grouped by user story. Requirement ids in brackets show traceability.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [ ] T001 Create folders `client/styles/`, `client/components/ui/`, `client/components/brand/`, `client/components/money/`, `client/lib/brand/`, `client/lib/og/fonts/`, `client/lib/charts/`, `client/content/brand/`, `client/public/brand/`, `client/app/fonts/` per plan.md [FR-033]
- [ ] T002 [P] Add scripts `check:copy`, `check:tokens` and `test` entries to `client/package.json` (no new dependencies) [FR-006, FR-033]
- [ ] T003 [P] Run `pnpm dlx shadcn@4.24.0 init` in `client/` with CSS variables on, base colour neutral, components path `client/components/ui`, and delete any generated colour values from `client/app/globals.css` (they come from tokens in T005) [FR-034]
- [ ] T004 [P] Create the Figma file "Dakika Brand and Design System" with pages 00 Cover and changelog, 01 Foundations, 02 Logo, 03 Icons, 04 Components, 05 Patterns, 06 Marketing templates and Slides, 07 Illustration, 08 Archive, and variable collections Primitives, Semantic (Light, Dark), Type, Space [FR-060]

---

## Phase 2: Foundational

**Purpose**: Tokens, fonts and shared helpers every story needs.

- [ ] T005 Write `client/styles/tokens.css` with every primitive in an `@theme` block, semantic tokens as `light-dark()` pairs on `:root` with `color-scheme: light dark`, the `@supports not (color: light-dark(#000, #fff))` fallback, shadcn aliases, typography, spacing, radius, elevation, layout, target and motion tokens, exactly as `contracts/design-tokens.md`. Fields data-model.md `ColorPrimitive.name`, `ColorPrimitive.hex`, `ColorPrimitive.roleNote`, `SemanticColorToken.name`, `SemanticColorToken.light`, `SemanticColorToken.dark`, `SemanticColorToken.utility`, `TypeStyle.name`, `TypeStyle.family`, `TypeStyle.size`, `TypeStyle.lineHeight`, `TypeStyle.weight`, `TypeStyle.tracking`, `TypeStyle.numeric`, `SpacingStep.name`, `SpacingStep.value`, `RadiusStep.name`, `RadiusStep.value`, `RadiusStep.use`, `ElevationLevel.level`, `ElevationLevel.shadowLight`, `ElevationLevel.shadowDark`, `ElevationLevel.border`, `LayoutToken.name`, `LayoutToken.maxInlineSize`, `BreakpointToken.name`, `BreakpointToken.minWidth`, `BreakpointToken.containerName`, `MotionToken.name`, `MotionToken.value`, `MotionToken.reducedMotion` [FR-014, FR-016, FR-017, FR-020, FR-023, FR-029, FR-033, FR-034]
- [ ] T006 Import `tailwindcss`, `../styles/tokens.css` and `../styles/base.css` in `client/app/globals.css` (file owned by 001, add the imports only) [FR-033]
- [ ] T007 [P] Write `client/styles/base.css` with body type, `font-size-adjust: from-font`, `text-wrap: balance` on h1 to h3, `text-wrap: pretty` on p, prose measure, `:focus-visible` outline from `--color-focus`, `accent-color`, `::selection`, forced colours rules, print rules (light scheme, hide banners and nav), and `@view-transition { navigation: auto }` inside `prefers-reduced-motion: no-preference` [FR-018, FR-022, FR-032, FR-053]
- [ ] T008 [P] Add subset WOFF2 files and `OFL.txt` for Bricolage Grotesque, Inter and JetBrains Mono to `client/app/fonts/`, and static TTF instances to `client/lib/og/fonts/` [FR-019]
- [ ] T009 Define the three families with `next/font/local` in `client/app/fonts.ts` (`display: "swap"`, `adjustFontFallback`, preload true for Inter and Bricolage Grotesque, false for JetBrains Mono, CSS variables `--font-sans`, `--font-display`, `--font-mono`) [FR-019, FR-022]
- [ ] T010 Add font variable classes, `<meta name="color-scheme" content="light dark">`, `lang="en"`, the `SkipLink`, `ToastHost` and announcer region mount points to `client/app/layout.tsx` (file owned by 001, coordinate in the same pull request) [FR-017, FR-048, FR-054]
- [ ] T011 [P] Implement the state mapping in `client/lib/brand/states.ts` with the eight states, Lucide icons, message keys and tone tokens from research D11 and data-model StateMapping, importing Lucide icons one by one at 16, 20 and 24 px with `aria-hidden`. Fields data-model.md `StateMapping.state`, `StateMapping.icon`, `StateMapping.word`, `StateMapping.tone`, `StateMapping.srText` [FR-025, FR-026]
- [ ] T012 [P] Implement the central announcer in `client/lib/brand/announce.ts` (one polite and one assertive region, `ariaNotify()` when present, queue while a modal dialog is open) [FR-045, FR-054]
- [ ] T013 [P] Implement `client/scripts/check-tokens.ts` per `contracts/voice-and-copy.md` section 6 [FR-033]

**Checkpoint**: Pages render with brand tokens and fonts in both themes.

---

## Phase 3: User Story 1, tokens and theme (Priority: P1) MVP

**Goal**: Any screen styled from tokens passes contrast in both themes and loads fonts without shifting.

**Independent Test**: quickstart.md scenarios 1, 2, 3, 7.

- [ ] T014 [P] [US1] Write `client/lib/brand/contrast.test.ts` that parses `client/styles/tokens.css`, resolves each semantic token's light and dark hex, and asserts every pair in `contracts/design-tokens.md` section 4 meets its minimum (data-model ContrastPair). Fields data-model.md `ContrastPair.foreground`, `ContrastPair.background`, `ContrastPair.kind`, `ContrastPair.minimum`, `ContrastPair.measuredLight`, `ContrastPair.measuredDark`, `SemanticColorToken.pairs` [FR-015, SC-001]
- [ ] T015 [P] [US1] Add a fixture `client/scripts/check-tokens.test.ts` proving a raw hex in `client/components/ui/` fails and one in `client/styles/` passes [FR-033]
- [ ] T016 [US1] Verify the theme follows the OS from first paint and forced colours keep boundaries, record results in the gallery Tokens section of `client/app/design-system/page.tsx` [FR-017, FR-018]
- [ ] T017 [US1] Run Lighthouse mobile on `/` and record font bytes and CLS in `docs/specs/002-brand-identity-design-system/quickstart.md` results notes if they exceed the budget [FR-022, SC-006]

**Checkpoint**: US1 independently verifiable.

---

## Phase 4: User Story 2, money and session state components (Priority: P1) MVP

**Goal**: Live counter, money display, receipt line, status badge, banners and the i-dot pulse.

**Independent Test**: quickstart.md scenarios 5 and 6.

- [ ] T018 [P] [US2] Write `client/components/money/live-counter.test.tsx` covering ignored repeated and lower `paidMinute`, one pulse key change per new minute, no pulse on retrying or paused, and at most one polite announcement per 60 seconds using fake timers [FR-030, FR-039, FR-054]
- [ ] T019 [P] [US2] Implement `client/components/brand/pulse-dot.tsx` with one 600 ms pulse per confirmed paid minute under `prefers-reduced-motion: no-preference`, a colour change only under reduce, no iteration count above 1 (DR-056), keyed by `pulseKey`, inert when `paused` [FR-030, FR-031]
- [ ] T020 [P] [US2] Implement `client/components/money/money-display.tsx` consuming `FormattedMoney` from `client/lib/money.ts` (owned by 006, use a local fixture until it lands), with approximate, secondary, not available and loading states [FR-007, FR-038]
- [ ] T021 [P] [US2] Implement `client/components/money/status-badge.tsx` from `client/lib/brand/states.ts` in sm and md sizes [FR-041]
- [ ] T022 [US2] Implement `client/components/money/live-counter.tsx` with tutor and student copy from `client/messages/en.json`, all states and the six 007 pause reasons (`presence_lost`, `cap_reached`, `low_balance`, `payment_failed`, `preflight_failed`, `service_interrupted`), the `phoneHint` background sentence (DR-028), digit roll, demo speed label, container query layout, and calls to `announce()` (depends on T012, T019, T020, T021) [FR-039, FR-021, FR-024]
- [ ] T023 [P] [US2] Implement `client/components/money/receipt-line.tsx` with ticker and receipt variants, middle truncated mono reference and `CopyButton` [FR-040]
- [ ] T024 [P] [US2] Implement `client/components/ui/copy-button.tsx` [FR-040]
- [ ] T025 [P] [US2] Implement `client/components/ui/banner.tsx` with testnet (not dismissible, exact DR-037 sentence from key `banner.testnet`, link to the real versus mocked table on `/demo-status`), demo speed, pause, info, success, warning and error kinds [FR-042, FR-007]
- [ ] T026 [US2] Render the testnet banner from `client/app/layout.tsx` when `NEXT_PUBLIC_NETWORK_LABEL` is set (coordinate with 001) [FR-042]
- [ ] T027 [US2] Add MoneyDisplay, LiveCounter (state stepper), ReceiptLine, StatusBadge and Banner sections to `client/app/design-system/page.tsx` [FR-052]
- [ ] T072 [P] [US2] Add a `client/components/ui/banner.test.tsx` asserting the testnet banner renders the exact DR-037 sentence, cannot be dismissed and links to `/demo-status` [FR-042, FR-007]

**Checkpoint**: 007 and 009 can wire real data.

---

## Phase 5: User Story 3, component library and gallery (Priority: P1) MVP

**Goal**: Every inventory component with every state, plus the gallery.

**Independent Test**: quickstart.md scenario 4.

- [ ] T028 [US3] Create the gallery shell `client/app/design-system/page.tsx` with light and dark panels per section, `?section=` filter, `noindex`, and `notFound()` when `VERCEL_ENV` is `production` (contracts/routes.md) [FR-052]
- [ ] T029 [P] [US3] Implement `client/components/ui/button.tsx` with five variants, two sizes, loading, icon and icon only states [FR-035]
- [ ] T030 [P] [US3] Implement `client/components/ui/spinner.tsx` as a static busy glyph with no rotation in any mode (DR-056) [FR-029, FR-047]
- [ ] T031 [P] [US3] Implement `client/components/ui/input.tsx` (Field, Input, Hint, ErrorText) with `:user-invalid` styling and `aria-describedby` wiring [FR-036]
- [ ] T032 [P] [US3] Implement `client/components/ui/money-input.tsx`, `select.tsx`, `textarea.tsx`, `checkbox.tsx`, `radio-group.tsx`, `switch.tsx` [FR-036]
- [ ] T033 [P] [US3] Implement `client/components/ui/otp-input.tsx` as one field with paste cleaning and single `onComplete`, all statuses, and `client/components/ui/otp-input.test.tsx` for paste of `123 456`, `123-456` and a seven digit string [FR-037]
- [ ] T034 [P] [US3] Implement `client/components/ui/card.tsx` with base, link, stat, guarantee and profile variants and container queries [FR-043]
- [ ] T035 [P] [US3] Implement `client/components/ui/dialog.tsx` on native `<dialog>` with `closedBy`, `initialFocus`, sheet layout under 36rem and scroll containment [FR-044]
- [ ] T036 [P] [US3] Implement `client/components/ui/toast.tsx` (`toast()` API and `ToastHost` with `popover="manual"`, max three, timing rules, queue while a dialog is open) [FR-045]
- [ ] T037 [P] [US3] Implement `client/components/ui/toggletip.tsx` [FR-038]
- [ ] T038 [P] [US3] Implement `client/components/ui/empty-state.tsx` and `client/components/ui/skeleton.tsx` [FR-046, FR-047]
- [ ] T039 [P] [US3] Implement `client/components/ui/nav.tsx` (SkipLink, SiteHeader with popover mobile menu, AppHeader) [FR-048]
- [ ] T040 [P] [US3] Implement `client/components/ui/footer.tsx` [FR-049]
- [ ] T041 [P] [US3] Implement `client/components/ui/table.tsx` with caption, numeric alignment, sticky header, stacked layout under 36rem and loading, empty and error states [FR-050]
- [ ] T042 [US3] Add every Phase 5 component and state to `client/app/design-system/page.tsx` with `data-testid` hooks [FR-052]
- [ ] T043 [US3] Write `client/tests/e2e/design-system.spec.ts` covering keyboard paths, dialog Escape and focus return, toast limit, code paste, table stacking at 360 px, reduced motion, and production 404 [FR-053, SC-003]

**Checkpoint**: Features 004 to 013 can compose screens.

---

## Phase 6: User Story 4, logo, icons and link card (Priority: P1) MVP

**Goal**: Wordmark, symbol, favicon set, manifest and the shared link card template.

**Independent Test**: quickstart.md scenario 9.

- [ ] T044 [US4] Draw the wordmark, minute slice and dot glyph in Figma page 02 per `contracts/brand-assets.md` section 1, with clear space, minimum sizes and misuse examples [FR-008, FR-009, FR-010, FR-011, FR-012]
- [ ] T045 [P] [US4] Implement `client/components/brand/wordmark.tsx`, `symbol.tsx` and `dot-glyph.tsx` as inline SVG with colourways and the animated i-dot hook [FR-008, FR-009]
- [ ] T046 [P] [US4] Export `client/app/icon.svg`, `client/app/favicon.ico`, `client/app/apple-icon.png`, `client/public/icon-192.png`, `client/public/icon-512.png`, `client/public/icon-maskable-512.png` [FR-013]
- [ ] T047 [P] [US4] Write `client/app/manifest.ts` per contracts/brand-assets.md section 2 [FR-013]
- [ ] T048 [US4] Implement `client/lib/og/card.tsx` (`renderOgCard`) with title fitting and truncation rules, and `client/lib/og/card.test.tsx` asserting 1200 by 630 output under 300 KB for three inputs [FR-056, SC-009]

---

## Phase 7: User Story 5, voice and copy check (Priority: P2) MVP

**Goal**: Voice guide and an automated banned word gate.

**Independent Test**: quickstart.md scenario 8.

- [ ] T049 [P] [US5] Write `client/lib/brand/banned-terms.ts` from `contracts/voice-and-copy.md` section 4 (data-model BannedTerm). Fields data-model.md `BannedTerm.term`, `BannedTerm.replacement`, `BannedTerm.allowedPaths`, `BannedTerm.allowedKeys`, `BannedTerm.allowedExact`, `BannedTerm.note` [FR-005]
- [ ] T050 [P] [US5] Write `client/lib/brand/banned-terms.test.ts` for whole word matching, plurals, the DR-038 exempt contexts (ops paths, `engineers` key namespaces, `<ForEngineers>` MDX blocks, the real versus mocked table source), a failing `/technology` string outside a "For engineers" section, a failing email template string, the exact receipt small print key, inline exemptions with reasons, and ignored code spans and URLs [FR-006]
- [ ] T051 [US5] Implement `client/scripts/check-copy.ts` per contracts/voice-and-copy.md section 5, scanning `client/messages/*.json`, MDX, JSX text and `server/src/notifications/templates/**` (depends on T049) [FR-006]
- [ ] T052 [US5] Ask 001 to add `check:copy` and `check:tokens` as required CI steps in their workflow file, and confirm the run on a pull request [FR-006, FR-033]
- [ ] T053 [P] [US5] Add the English voice defaults, the `banner.testnet` DR-037 sentence, state words, counter and pause copy, and Swahili warmth strings with a `<sw>` rich text tag rendered as `<span lang="sw">` to `client/messages/en.json` (next-intl, owned by 001, add keys only, DR-055) [FR-003, FR-004, FR-007]
- [ ] T054 [P] [US5] Add the voice guide pages (hierarchy, rules, tone by moment, banned terms) to Figma page 00 and keep `contracts/voice-and-copy.md` as the text source [FR-001, FR-002, FR-003]
- [ ] T071 [P] [US5] Implement `client/components/ui/for-engineers.tsx` (`<ForEngineers>` with a visible "For engineers" heading) for `/demo-status` and the developer portal, and recognise it in `client/scripts/check-copy.ts` as the DR-038 exemption [FR-006]

---

## Phase 8: User Story 6, brand kit (Priority: P3) Partial

**Independent Test**: quickstart.md scenario 10.

- [ ] T055 [P] [US6] Export wordmark, symbol and dot files in every colourway and size to `client/public/brand/` with the naming pattern. Fields data-model.md `LogoAsset.id`, `LogoAsset.mark`, `LogoAsset.colourway`, `LogoAsset.format`, `LogoAsset.size`, `LogoAsset.minSize` [FR-055]
- [ ] T056 [P] [US6] Export avatar and X and LinkedIn banners to `client/public/brand/` [FR-057]
- [ ] T057 [P] [US6] Build the seven slide layouts in Figma page 06 and export a PDF for 016 [FR-058]
- [ ] T058 [US6] Later. Hand the press kit content to 003 for `/press` [FR-059]

---

## Phase 9: User Story 7, charts (Priority: P3) Partial

**Independent Test**: gallery Charts section in light, dark and greyscale with a screen reader.

- [ ] T059 [P] [US7] Write `client/lib/charts/theme.ts` from tokens with dashed secondary series [FR-051]
- [ ] T060 [US7] Implement `client/components/ui/chart-frame.tsx` with figure, summary and data table, and add bar, line and stat with sparkline fixtures to the gallery [FR-051]

---

## Phase 10: User Story 8, imagery, Figma and governance (Priority: P3) Partial

**Independent Test**: quickstart.md scenario 11 and a walk through of one token change.

- [ ] T061 [P] [US8] Create `client/content/brand/images.ts` (data-model ImageRecord) and `client/content/brand/images.test.ts` that fails published person photos without `consentRef`, any `minor: true`, and withdrawn records still referenced after `removeBy`. Fields data-model.md `ImageRecord.id`, `ImageRecord.file`, `ImageRecord.kind`, `ImageRecord.alt`, `ImageRecord.decorative`, `ImageRecord.source`, `ImageRecord.consentRef`, `ImageRecord.scope`, `ImageRecord.status`, `ImageRecord.consentDate`, `ImageRecord.withdrawnDate`, `ImageRecord.removeBy`, `ImageRecord.licence`, `ImageRecord.minor` [FR-028]
- [ ] T062 [P] [US8] Add illustration rules, the do and don't board and photography direction to Figma pages 07 and 00 [FR-027, FR-028]
- [ ] T063 [P] [US8] Mirror every token in `contracts/design-tokens.md` as Figma variables with identical names and Light and Dark modes, and every component property name from `contracts/components.md`. Fields data-model.md `ComponentSpec.name`, `ComponentSpec.file`, `ComponentSpec.props`, `ComponentSpec.states`, `ComponentSpec.a11y`, `ComponentSpec.dataOwner` [FR-060]
- [ ] T064 [US8] Add the governance section (owners, change path, versioning, deprecation) to the Figma cover page and confirm it matches plan.md [FR-061]
- [ ] T065 [US8] Later. Run KIPI, WIPO, USPTO, EUIPO and UK trademark searches and record results in `docs/7. build-steps/04-spikes-and-decisions.md` through its owner [FR-062]

---

## Phase 11: Polish

- [ ] T066 Run the copy check and token check over the whole client and the email templates before the feature freeze at 12:00 Nairobi on Thursday 17 December (DR-050) and fix findings with feature owners [SC-002, SC-007]
- [ ] T067 [P] Run five person greyscale and favicon tests and note results in the pilot notes [SC-004, SC-005]
- [ ] T068 [P] Record a 10 minute demo speed session with reduced motion off and on and count pulses [SC-008]
- [ ] T069 Run every quickstart.md scenario on the Vercel preview and on `https://dakika.codewitheugene.top` [SC-003, SC-010]
- [ ] T070 Bump `contracts/design-tokens.md` changelog to the released version before the full freeze tag `v1.0.0-hackathon` (DR-050). Fields data-model.md `DesignSystemRelease.version`, `DesignSystemRelease.date`, `DesignSystemRelease.changes` [FR-061]

---

## Dependencies & Execution Order

```text
Setup (T001-T004) ─► Foundational (T005-T013) ─┬─► US1 (T014-T017)
                                               ├─► US2 (T018-T027, T072) ─┐
                                               ├─► US3 (T028-T043) ─┼─► Polish (T066-T070)
                                               ├─► US4 (T044-T048) ─┤
                                               ├─► US5 (T049-T054, T071) ─┘
                                               └─► US6, US7, US8 (any time after Foundational)
```

* T027 and T042 need T028 (gallery shell). T022 needs T012, T019, T020, T021. T051 needs T049. T048 needs T008 and T044.
* Cross feature. T006, T010, T026 edit files owned by 001. T020 consumes 006's `client/lib/money.ts`. T052 needs 001's CI workflow.

## Parallel Example: User Story 3

```bash
Task: "Implement client/components/ui/button.tsx"
Task: "Implement client/components/ui/input.tsx"
Task: "Implement client/components/ui/otp-input.tsx and its test"
Task: "Implement client/components/ui/dialog.tsx"
Task: "Implement client/components/ui/table.tsx"
```

## Implementation Strategy

### MVP first, matched to the day plan (`docs/7. build-steps/03-day-by-day-plan.md`)

1. Day 1 (Fri 4 Dec, role D). T004, T044 name, logo, colour and type choices. Role W runs T001 to T003 with the scaffold.
2. Day 2 (Sat 5 Dec). Foundational T005 to T013 and US1. Sign in (004) needs Button, Input, OtpInput, so T029, T031, T033 come first in US3.
3. Day 3 (Sun 6 Dec). Rest of US3 needed by tutor setup (Card, MoneyInput, Select, Toast) and US4 icons and manifest.
4. Day 4 and 5 (7 and 8 Dec). US2 before the live session UI lands (day 5), including the pulse and announcer.
5. Day 6 and 7. Dialog, Table, Banner refinements for booking and receipts. US5 copy check in CI by day 7.
6. Day 9 (Sat 12 Dec). Polish T066 with the copy review and accessibility pass, repeated before the feature freeze on 17 December.
7. After the pilot (13 Dec). US6 kit for the video and deck (day 13), US8 image register before any pilot photo is used. US7 only if F30 is built.

### Incremental delivery

Each story is merged when its quickstart scenario passes on a Vercel preview. Later items (T058, T065) stay open after the full freeze and continue in the new `dakika` repository with its `next` deployment (DR-050).
