# Implementation Plan: Brand identity and design system

**Branch**: `002-brand-identity-design-system` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-brand-identity-design-system/spec.md`

## Summary

Give every Dakika screen one identity and one kit of parts. The brand (positioning, name rules, logo, colour, type, voice) is fixed in the contracts. The kit is a single CSS token file wired into the Tailwind v4 theme with light and dark values, self hosted fonts, a presentational component library built from shadcn/ui code and native `dialog` and `popover`, a money and session state set (money display, live counter with the i-dot pulse, receipt line, status badge, banners), a copy check that blocks crypto words, a shared link card template for `next/og`, a brand kit folder, and a development only gallery that shows every component state for review and automated accessibility runs. Nothing here touches money logic or the server.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict) on Node.js 26.14.0, CSS (Tailwind v4 syntax)

**Primary Dependencies**: Next.js 16.5.0 App Router, React 19.3.1, Tailwind CSS 4.3.5 with `@tailwindcss/postcss`, shadcn 4.24.0 (code copied into the repo), radix-ui 1.8.1 (only where a native element is not enough, none in the MVP inventory besides `Slot`), lucide-react 1.87.0, Recharts 3.11.3, `next/font/local`, `next/og`. No new dependencies.

**Storage**: None. Tokens, assets, term lists and the image register are files in `client/`.

**Package and runtime**: pnpm 12.26.0 installed directly (no Corepack), Node.js 26.14.0.

**Testing**: Vitest 5.1.2 for the contrast check, copy check, counter announcement throttle and pulse trigger. Playwright 1.65.2 for gallery keyboard and reduced motion runs. Lighthouse CI 0.16.1 for accessibility and font loading on the gallery and home page.

**Target Platform**: Evergreen browsers, primary target mid range Android Chrome on 4G at 360 px, plus desktop Chrome, Safari and Firefox. Hosted on Vercel at `https://dakika.codewitheugene.top`.

**Project Type**: Web application, client only (`client/`).

**Performance Goals**: Preloaded fonts at most 150 KB total. Font swap adds at most 0.01 CLS. Token CSS under 12 KB compressed. Shared link card PNG under 300 KB rendered in under 1 second.

**Constraints**: WCAG 2.2 AA, 44 px touch targets, 360 px minimum width, no animation loops anywhere including spinners and skeletons (DR-056), no crypto vocabulary outside the DR-038 exempt contexts, no raw colours in feature code, light and dark from first paint, UI strings only in `client/messages/en.json` (DR-055), testnet banner wording from DR-037, constants by name from `docs/specs/constants.md` (DR-014).

**Scale/Scope**: About 60 tokens, 25 components with about 150 state combinations, 8 state mappings, 1 copy check, 1 OG template, about 30 brand kit files, 1 gallery route.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How this feature satisfies it |
|---|---|---|
| I. Four guarantees | Pass | The live counter changes totals only when the owning feature passes a higher paid minute number (G1 shown truthfully). Paused copy says nobody is charged and explains phone background pauses (G2, DR-028). Deposit badges show held, paid to tutor and returned (G3). Fee lines show the student fee on top (G4). No money logic lives here |
| II. Fiber correctness | Pass, not applicable | No Fiber calls, no amounts computed. Money display receives formatted values from 006's money module |
| III. Honest by default | Pass | Persistent testnet banner with the DR-037 sentence linking to the real versus mocked table (DR-047), demo rate label on money display, demo speed label on the counter, copy check gate for banned words over screens and emails with only the DR-038 exemptions, image register with consent, no invented proof in brand kit |
| IV. Smallest complete change, tested | Pass | Reuses shadcn code, native elements and built in `next/font` and `next/og`. Tests only where they protect rules (contrast, banned words, announcement throttle, pulse trigger) |
| V. Accessible, mobile first, fast | Pass | Every component specified with keyboard, focus, target size, reduced motion and forced colours behaviour. States in words and icons. Native dialog and popover. Fonts budgeted. MWG checked (research.md) |
| VI. Secure and private | Pass | No secrets. Consent documents stay outside the repository and are referenced by id. Gallery not served in production |
| VII. Documentation is the contract | Pass | Contracts mirror code names one to one, governance requires code, contract, Figma and changelog to change together |

Post design re-check (after Phase 1). Still passes. The only cross feature touch points are the root layout (owned by 001) where fonts and the colour scheme meta are added, and the money module (owned by 006) whose `FormattedMoney` shape is consumed. Both are listed in the final report.

## Project Structure

### Documentation (this feature)

```text
docs/specs/002-brand-identity-design-system/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── design-tokens.md      token names, light and dark values, utilities, contrast table
│   ├── components.md         inventory with props, states, accessibility
│   ├── brand-assets.md       logo system, brand kit files, icons, OG template API
│   ├── voice-and-copy.md     voice rules, banned terms, copy check CLI
│   └── routes.md             gallery route and later press kit page
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
client/
├── app/
│   ├── layout.tsx                    owned by 001, 002 adds font variables, color-scheme meta, toast host, announcer, testnet banner slot
│   ├── globals.css                   owned by 001, imports tailwindcss then styles/tokens.css and styles/base.css
│   ├── fonts.ts                      next/font/local definitions for Bricolage Grotesque, Inter, JetBrains Mono
│   ├── fonts/                        WOFF2 subsets and OFL.txt files
│   ├── icon.svg                      dot glyph favicon (vector)
│   ├── favicon.ico                   16 and 32 px raster fallback
│   ├── apple-icon.png                180 px
│   ├── manifest.ts                   web app manifest with 192, 512 and maskable icons
│   └── design-system/page.tsx        development gallery (not found in production)
├── styles/
│   ├── tokens.css                    every token, @theme block, light-dark values, shadcn aliases, forced colours
│   └── base.css                      element defaults, focus ring, selection, text wrap, print
├── components/
│   ├── ui/                           button, input, money-input, select, textarea, checkbox, radio-group, switch,
│   │                                 otp-input, card, dialog, toast, empty-state, skeleton, banner, table,
│   │                                 nav, footer, skip-link, toggletip, spinner, copy-button, chart-frame
│   ├── brand/                        wordmark, symbol, dot-glyph, pulse-dot
│   └── money/                        money-display, live-counter, receipt-line, status-badge
├── lib/
│   ├── brand/
│   │   ├── banned-terms.ts           term table and allow lists
│   │   ├── states.ts                 state to icon, word and token mapping
│   │   └── announce.ts               central polite and assertive announcer
│   ├── og/
│   │   ├── card.tsx                  shared link card template for next/og
│   │   └── fonts/                    static TTF files for next/og
│   └── charts/theme.ts               Recharts theme from tokens
├── messages/en.json                  next-intl strings (owned by 001), 002 adds banner, state, counter, voice and Swahili warmth keys
├── content/brand/images.ts           image register with consent references
├── public/brand/                     brand kit files (logos, avatars, banners) and icon-192/512 PNGs
├── scripts/
│   ├── check-copy.ts                 banned term check
│   └── check-tokens.ts               raw colour check over feature code
└── tests/e2e/design-system.spec.ts   gallery keyboard, reduced motion and theme runs
```

**Structure Decision**: Everything lives in `client/` as specified by `client/README.md` and `docs/7. build-steps/02-repository-structure.md`. `components/ui` holds generic primitives, `components/brand` the logo parts, and `components/money` the money and session state set, which matches the README note that components hold the counter, receipt ticker, banners and cards. Unit tests sit next to the code (`*.test.ts`). The money module `client/lib/money.ts` is owned by 006 and only consumed here. UI strings live in `client/messages/en.json` (DR-055), there is no `lib/copy.ts`. The copy check also reads 010's email templates in `server/src/notifications/templates/` without editing them.

## Phase outputs

* Phase 0. [research.md](research.md), 19 decisions and the Modern Web Guidance guides used.
* Phase 1. [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md).
* Phase 2. [tasks.md](tasks.md).

## Ownership and governance

| Area | Owner (role from the day plan) | Reviewer |
|---|---|---|
| Positioning, voice, banned terms | P (product) | D |
| Logo, colour, type, imagery, Figma | D (design) | P |
| Tokens and components | W (web) | D |
| Copy check and token check in CI | W, wired by 001 | F |

Change path. A proposal issue names the token, component or rule, the reason and the affected features. One pull request updates `client/styles/tokens.css` or the component, the matching contract file, the Figma library and the changelog in `contracts/design-tokens.md`, with a semantic version bump (major for removed or renamed tokens and props, minor for additions, patch for value tweaks that keep contrast). Deprecated tokens stay one minor version with a comment before removal.

## Complexity Tracking

No constitution violations. No dependencies beyond the pinned stack.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| None | | |
