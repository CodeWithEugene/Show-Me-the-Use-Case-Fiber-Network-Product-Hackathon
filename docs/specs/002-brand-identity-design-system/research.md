# Research: Brand identity and design system

Phase 0 output for [plan.md](plan.md). Each decision records what was chosen, why, and what else was considered. Facts about the brand come from `docs/_research/notes/I-brand-marketing-devplatform.md` (cited as "brand research"). Front end patterns come from Modern Web Guidance (MWG), retrieved on 4 December 2026 with `npx -y modern-web-guidance@latest retrieve <id>`.

## Modern Web Guidance guides used

| Guide id | Used for | Key rule we adopt |
|---|---|---|
| `dark-mode` | Theme tokens | `<meta name="color-scheme" content="light dark">` plus `color-scheme` on `:root`, light and dark tokens, fallback without `light-dark()` |
| `component-specific-light-dark-theme` | Forced scheme sections (dark live panel, light OG and print) | Set `color-scheme` only on elements with a background. Do not register token custom properties as `<color>` |
| `color` | Contrast, forced colours, tints | 4.5 to 1 text, 3 to 1 non text. System colour fallbacks under `forced-colors: active`. Tints with `color-mix(in oklab, ...)` never `in oklch` with neutrals |
| `browser-ui-theming` | Native controls | `accent-color`, `::selection`, `:user-invalid` instead of `:invalid`, `<button>` not `<input type=button>` |
| `typography` | Type scale | `rem`, unitless line height, `clamp()` with max at most 2.5 times min, `text-wrap: balance` on headings and `pretty` on paragraphs, line length cap |
| `visually-stable-font-fallbacks` | Font loading | `font-size-adjust: from-font` on text containers |
| `performance` (web fonts, LCP) | Font preload | Preload only above the fold fonts with `crossorigin`, subset, never `fetchpriority` on fonts |
| `motion` | Motion tokens and pulse | Animate `transform` and `opacity` only. Opt in with `prefers-reduced-motion: no-preference` for motion that should not exist under reduce. No global `0.01ms` hack. Keep final state. WCAG 2.2.2 and 2.3.1 |
| `cross-document-transitions` | Page transitions | `@view-transition { navigation: auto }` inside `no-preference`, progressive enhancement only |
| `size-aware-styling` | Cards, money display, counter, tables | `container-type: inline-size` and `@container` with a stacked default |
| `dialog` | Dialog component | Native `<dialog>` with `showModal()`, no `role="dialog"`, `aria-modal`, focus trap or Escape handler. `closedby` chosen deliberately. No `overflow: hidden` scroll lock |
| `declarative-dialog-popover-control` | Opening dialogs and popovers | `commandfor` and `command` with explicit `type="button"`, feature detect `commandForElement` |
| `persistent-toast-notifications` | Toasts | `popover="manual"`, announce with `ariaNotify()` and a pre rendered live region fallback, no toasts in or behind modal dialogs |
| `interest-triggered-tooltips` | Tooltips and toggletips | Prefer a toggletip button with `popover` for important hints, tooltips only for redundant labels, WCAG 1.4.13 |
| `forms`, `validate-input-after-interaction`, `accessible-error-announcement` | Inputs | Visible label above, hints above the field, `aria-describedby`, `aria-invalid`, errors shown after interaction |
| `sms-otp-form` | Code input | One field, `type="text"`, `inputmode="numeric"`, `autocomplete="one-time-code"`, never split boxes, `requestSubmit()` |
| `responsive-table` | Tables | Stacked layout with per cell labels on narrow containers, sticky headers |
| `accessibility` (live regions, target sizes, skip links) | All | One polite and one assertive region per page, debounce frequent updates, 24 px minimum (we use 44 px), skip link |
| `spinner` | Loading button | Read for context. We go stricter than the guide, the busy glyph never rotates because DR-056 forbids loops |

## Decisions

### D1. Token source and Tailwind v4 integration

* **Decision.** One CSS file, `client/styles/tokens.css`, holds every primitive and semantic token. Primitives are declared in a Tailwind v4 `@theme` block so utilities such as `bg-surface`, `text-fg-muted` and `rounded-card` exist. Semantic colour tokens use `light-dark(<light>, <dark>)` and resolve against `color-scheme`. A `@supports not (color: light-dark(#000, #fff))` block re declares the dark values under `@media (prefers-color-scheme: dark)` as the MWG fallback.
* **Rationale.** Tailwind v4 is CSS first (no `tailwind.config.js`), so tokens in CSS are the native shape and need no build pipeline. `light-dark()` lets a section force a scheme with one `color-scheme` declaration (MWG `component-specific-light-dark-theme`).
* **Alternatives considered.** Style Dictionary or a JSON token pipeline feeding CSS and Figma (rejected as tooling nobody asked for in a two week build). Class based dark mode (`.dark`) with Tailwind's `dark:` variant on every element (rejected, doubles class lists and cannot express per section schemes cleanly). Media query only tokens (kept only as the fallback).

### D2. Mapping to shadcn/ui variables

* **Decision.** Define the shadcn base variables (`--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--border`, `--input`, `--ring`, `--radius`, `--chart-1` to `--chart-5`) as aliases of Dakika semantic tokens.
* **Rationale.** Components copied in with the shadcn CLI then render in brand with zero per component overrides (FR-034).
* **Alternatives considered.** Rewriting each shadcn component to use Dakika names (more diff, harder upgrades).

### D3. Colour palette and dark values

* **Decision.** Keep the brand research light palette unchanged. Add the dark and tint values below, all measured with the WCAG 2.x relative luminance formula on 4 December 2026 (script in the quickstart).

| Added token | Hex | Measured pair |
|---|---|---|
| Night raised surface | `#211C2E` | Paper text 15.5, muted on night 7.7 |
| Night sunken surface | `#110F18` | Paper text 17.8 |
| Muted on Night | `#B5AEC2` | 8.5 on Night, 7.7 on raised |
| Border on Night | `#7A7290` | 4.0 on Night, 3.7 on raised, 3.3 on brand tint |
| Line on Night (decorative) | `#2E2840` | 1.3 (decorative only) |
| Paused on Night | `#F0B860` | 10.2 on Night, Night text on it 10.2 |
| Error on Night | `#FF8A80` | 8.0 on Night, Night text on it 8.0 |
| Brand strong on Night (hover) | `#CFC2F7` | Night text on it 11.1 |
| Paper sunken (light) | `#F3EEE5` | Ink 15.1, Muted 6.6, Border 3.2 |
| Paused tint (light) | `#FDF0DC` | Paused text 5.6 |
| Error tint (light) | `#FDE8E6` | Error text 5.6 |
| Paid tint (dark) | `#12352A` | Paid on Night text 7.8 |
| Brand tint (dark) | `#2A2245` | Jacaranda on Night 6.9 |
| Paused tint (dark) | `#3A2A12` | Paused on Night 7.7 |
| Error tint (dark) | `#3D1A1A` | Error on Night 6.8 |

  Our measurement of Ochre on Night is 9.0 to 1 (the research table says 9.1). Both pass. The contract uses our measured values.
* **Rationale.** The research gives full light pairs but only a few dark pairs. Every new value was chosen to keep AA with margin and keep the warm, violet tinted night rather than neutral grey.
* **Alternatives considered.** Generating dark values with `oklch()` lightness shifts (MWG `color` warns that browsers do not gamut map yet, so results are unpredictable). Pure grey dark neutrals (lose the brand warmth).

### D4. Theme selection

* **Decision.** Follow the operating system preference only, with `<meta name="color-scheme" content="light dark">` and `color-scheme: light dark` on `:root`. No toggle in the MVP. Sections may force `color-scheme: dark` (live session option) or `light` (OG images, print).
* **Rationale.** No flash of the wrong theme without a blocking inline script, and no preference storage to build. Matches MWG `dark-mode`.
* **Alternatives considered.** A toggle with `localStorage` and an inline head script (later, stored as a 004 account preference so it follows the user).

### D5. Fonts

* **Decision.** Self host three variable fonts with `next/font/local` from `client/app/fonts/` (Bricolage Grotesque, Inter, JetBrains Mono), subset to Latin and Latin Extended as WOFF2, `display: swap`, `adjustFontFallback` on, and `font-size-adjust: from-font` on body text. Preload Inter and Bricolage Grotesque (the home LCP is the display headline). JetBrains Mono is not preloaded. Ship each `OFL.txt`. Static TTF instances of Bricolage Grotesque Bold and Inter Regular and Semibold live in `client/lib/og/fonts/` for `next/og`, which does not read WOFF2.
* **Rationale.** The pinned stack leaves "Self hosted (final choice in 002)". `next/font/local` is built in, serves from our origin, generates metric matched fallbacks and adds no dependency. MWG `performance` says preload only above the fold fonts.
* **Alternatives considered.** `next/font/google` (downloads at build time, fine but less control over subsetting). `@fontsource-variable/*` packages (extra dependencies for what a file copy does). Geist (not the brand choice). Fraunces for display (research alternative, softer and more editorial, rejected for the warmer grotesque voice).

### D6. Type scale

* **Decision.** Scale in `rem`, fluid only for display and counter sizes, each `clamp()` maximum at most 2.5 times its minimum (MWG `typography`).

| Token | Size | Line height | Family and weight |
|---|---|---|---|
| `display` | `clamp(2.25rem, 1.5rem + 3.2vw, 4rem)` | 1.05 | Bricolage Grotesque 700, tracking -0.02em |
| `heading-1` | `clamp(1.75rem, 1.4rem + 1.6vw, 2.5rem)` | 1.15 | Bricolage Grotesque 700 |
| `heading-2` | `clamp(1.375rem, 1.2rem + 0.8vw, 1.75rem)` | 1.2 | Bricolage Grotesque 600 |
| `heading-3` | `1.125rem` | 1.3 | Inter 600 |
| `body-lg` | `1.125rem` | 1.6 | Inter 400 |
| `body` | `1rem` | 1.5 | Inter 400 |
| `body-sm` | `0.875rem` | 1.45 | Inter 400 |
| `caption` | `0.8125rem` | 1.4 | Inter 500 |
| `label` | `0.875rem` | 1.3 | Inter 600 |
| `mono` | `0.875rem` | 1.5 | JetBrains Mono 400 |
| `counter-xl` | `clamp(3rem, 2rem + 6vw, 5.5rem)` | 1 | Inter 600, tabular lining figures |
| `counter-lg` | `2.25rem` | 1.05 | Inter 600, tabular lining figures |

* **Rationale.** Body never drops below 16 px on phones. The counter is the hero visual and must read across a room on a laptop.
* **Alternatives considered.** A strict modular ratio (1.25) for every step (produced a 13 px caption that felt cramped on Android at 360 px).

### D7. Motion and the i-dot pulse

* **Decision.** The pulse is a single 600 ms animation on the i-dot (`transform: scale(1 to 1.35 to 1)` with the fill moving from Jacaranda to Paid and back), triggered by a key change when the paid minute number increases. It runs only inside `@media (prefers-reduced-motion: no-preference)`. Under reduce, the dot only changes fill colour for 600 ms. The counter number roll uses `translate` on the changed digits for 400 ms under `no-preference` and an instant swap under reduce. Nothing loops.
* **Rationale.** MWG `motion` says opt in to motion that should not exist under reduce and keep non spatial changes. WCAG 2.2.2 requires a pause control for auto moving content longer than 5 seconds shown with other content. A single short pulse per event avoids that, and the research's looping live indicator is replaced by a static dot. At `DEMO_TICK_SECONDS` the pulse rate stays far below three flashes per second (WCAG 2.3.1).
* **Alternatives considered.** A continuously breathing live dot (needs a pause control). JavaScript spring physics (more code, no benefit). Web Animations API (fine, but CSS keyed by a React `key` is less code).

### D8. Screen reader announcements for the counter

* **Decision.** The live counter does not own a live region. It calls the shared `announce()` helper (one polite and one assertive region per page, `ariaNotify()` when available, else the pre rendered region) at most once every 60 seconds of wall clock time with the latest totals. Pause, failure and cap messages go through the assertive channel once per state change.
* **Rationale.** Screens doc requires at most one counter announcement per minute. Demo speed would otherwise announce every few seconds. MWG `accessibility` says centralise and debounce.
* **Alternatives considered.** `aria-live="polite"` on the counter element itself (announces every change, which floods at demo speed).

### D9. Dialog, popover, toast and tooltip primitives

* **Decision.** Native `<dialog>` wrapped in a small `Dialog` component opened with `showModal()` from React (and `command="show-modal"` where a plain button suffices). Toasts use `popover="manual"` in one top layer container. Toggletips use `popover` with `popovertarget`. Mobile navigation uses `popover`. Radix primitives are not used for these. No polyfills are loaded, because popover (Baseline January 2025) and dialog are supported on the mid range Android Chrome and Safari versions we target, and every popover action has a visible non popover path.
* **Rationale.** The pinned stack says native dialog and popover where enough, and "do not mix two dialog systems". Fewer kilobytes on public pages.
* **Alternatives considered.** shadcn Dialog and Sonner on Radix (heavier, duplicate focus management the platform already does). Invoker commands as the only opener (Baseline only since December 2025, so React handlers remain the primary path).

### D10. One time code input

* **Decision.** One `<input type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6">` styled as six visual cells with `letter-spacing` and JetBrains Mono. Paste handler strips non digits. When six digits are present the form calls `requestSubmit()` once.
* **Rationale.** MWG `sms-otp-form` forbids split boxes because they break autofill, paste and screen readers. Codes come by email, so WebOTP does not apply.
* **Alternatives considered.** Six separate inputs (the shadcn input-otp pattern), rejected for the reasons above.

### D11. Icons

* **Decision.** `lucide-react` with default stroke width 2, sizes 16, 20 and 24 px. State mapping (FR-026).

| State | Icon | Word |
|---|---|---|
| live | static filled dot (the i-dot glyph) | Live |
| paid | `CircleCheck` | Paid |
| retrying | `RefreshCw` (no spin) | Retrying |
| paused | `CirclePause` | Paused |
| ended | `CircleStop` | Ended |
| deposit held | `Lock` | Deposit held |
| deposit paid to tutor | `BadgeCheck` | Deposit paid to tutor |
| deposit returned | `Undo2` | Deposit returned |

* **Rationale.** Distinct silhouettes (check, arrows, bars, square, padlock, rosette, curved arrow) survive greyscale. No coin shapes. Lucide icon names have changed between majors, so the implementation imports by name and the type check catches a rename.
* **Alternatives considered.** Phosphor (also good, but Lucide matches shadcn). Custom drawn state icons (the research suggested them, deferred until the pilot shows a need).

### D12. Logo construction

* **Decision.** Wordmark in Bricolage Grotesque 700 at optical size 96, letter spacing tightened by 2 percent, converted to outlines, with the i-dot replaced by a perfect circle sized to 1.15 times the stem width. Minute slice symbol is a 2 unit ring on a 24 unit grid with a filled wedge from 0 to 12 degrees (optical minimum, documented as "the first minute, drawn to be seen"). Below 32 px the dot glyph (Paper dot on a Jacaranda rounded square, radius 22 percent) replaces it.
* **Rationale.** A literal 6 degree wedge is 0.84 px of arc at 16 px, invisible. The dot glyph ties the favicon to the wordmark's moving part.
* **Alternatives considered.** Sixty tick ring as the primary symbol (too detailed below 48 px, kept as an illustration motif). Tick to check (common check mark, weak as a mark).

### D13. Copy check

* **Decision.** A Node script `client/scripts/check-copy.ts` reads the banned term table from `client/lib/brand/banned-terms.ts`, scans `client/messages/*.json` (DR-055), `client/content/**/*.mdx`, JSX text in `client/app/**` and `client/components/**`, and 010's email templates in `server/src/notifications/templates/**`, applies the DR-038 exempt contexts (operator console, "For engineers" sections, the real versus mocked table source) and exact allowed strings, honours `copy-allow: <term> <reason>` comments, prints `file:line term -> suggestion`, and exits 1 on any finding. 001 wires it into CI.
* **Rationale.** Principle III gate. A word list with whole word, case insensitive matching is enough. No dependency.
* **Alternatives considered.** An ESLint plugin (only sees JSX, not JSON or MDX). Manual review (does not scale to 14 features).

### D14. Testnet banner wording

* **Decision.** The banner reads exactly "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." as fixed by DR-037. The older screens doc wording with "test tokens" is superseded, so no exact string exemption is needed for the banner.
* **Rationale.** DR-037 binds every folder and keeps the word "token" banned without an exception.
* **Alternatives considered.** Allow listing the older string (superseded by DR-037).

### D15. Gallery route

* **Decision.** `client/app/design-system/page.tsx` renders every component state in light and dark side by side, and calls `notFound()` unless `process.env.VERCEL_ENV !== "production"`. It is `noindex`.
* **Rationale.** One page for review, Lighthouse accessibility runs and screenshots, at near zero cost. Storybook would add a dependency and a second build.
* **Alternatives considered.** Storybook (heavier), Figma only (does not test the real code).

### D16. Charts

* **Decision.** Recharts with a `chartTheme` object of token references (`--chart-1` Jacaranda, `--chart-2` Paid, `--chart-3` Ochre, `--chart-4` Muted, `--chart-5` Brand strong), dashed strokes for secondary series, direct labels where there are two or fewer series, and a `ChartFrame` wrapper that renders a `<figure>` with a `<figcaption>` summary and a `<details>` data table.
* **Rationale.** Pinned stack. MWG `accessibility` (complex images and charts) requires a text alternative.
* **Alternatives considered.** Hand written SVG sparklines only (fine for one chart, not for the earnings dashboard).

### D17. Skeletons and loaders

* **Decision.** Static skeleton blocks in the sunken surface token. The busy glyph inside buttons is static in every mode (DR-056), with `aria-busy` and the busy label carrying the state. Long waits use `<progress>` with text.
* **Rationale.** "Nothing loops" and fewer distractions on slow networks.
* **Alternatives considered.** Shimmer skeletons and rotating spinners (looping motion, forbidden by DR-056).

### D18. Image register and consent

* **Decision.** `client/content/brand/images.ts` lists every photo or illustration used on public pages with `consentRef` (an opaque reference to the signed release stored outside the repository by 014), scope, status and expiry. The content check fails if a published image of a person lacks `consentRef`.
* **Rationale.** Keeps personal documents out of git (principle VI) while making the rule enforceable.
* **Alternatives considered.** Storing releases in the repository (personal data in git). No register (unenforceable).

### D19. Name protection

* **Decision.** Keep "Dakika". Always pair with the descriptor in search contexts. Record fallbacks Kila Dakika, Lipa Dakika and Kipindi. Run KIPI, WIPO, USPTO, EUIPO and UK searches before any launch beyond the hackathon (FR-062).
* **Rationale.** Brand research section 1.4. Domain is settled by `docs/specs/README.md` (`dakika.codewitheugene.top`), so no domain purchase is planned.
* **Alternatives considered.** Renaming now (no conflict found that justifies it).

### D20. Where technical words are allowed

* **Decision.** The copy check exempts only the contexts in DR-038 and DR-047. Paths under `client/app/ops/**`, message keys under any `engineers` namespace (the "For engineers" sections on `/demo-status` and in the developer portal), MDX text inside a `<ForEngineers>` block, and the real versus mocked table source `client/content/demo/real-vs-mocked.ts` owned by 013. Email templates are scanned too, because DR-038 covers every email.
* **Rationale.** DR-038 narrowed the earlier allow list, which exempted the whole technology page, the whole developer portal and legal pages. A namespace and a wrapper component make the exemption visible on screen and in review.
* **Alternatives considered.** Path allow lists for whole pages (too broad under DR-038). Turning the check off for developer content (hides regressions).

