# Research: Marketing website

Phase 0 output for [plan.md](plan.md). Facts come from the brand research (`docs/_research/notes/I-brand-marketing-devplatform.md`, section 3), the pinned stack in `docs/specs/README.md` and `docs/_research/notes/H-tech-stack-2026-12.md`. Front end patterns come from Modern Web Guidance (MWG), retrieved 4 December 2026 with `npx -y modern-web-guidance@latest retrieve <id>`. The token, component and motion decisions are in `docs/specs/002-brand-identity-design-system/research.md` and are not repeated.

## Modern Web Guidance guides used

| Guide id | Used for | Rule adopted |
|---|---|---|
| `performance` (LCP, web fonts, third party) | Budgets, hero | LCP element in the server HTML, no client rendered hero, preload only above the fold fonts, no third party scripts beyond analytics |
| `optimize-image-priority` | Screenshots and photos | `fetchpriority="high"` only on an image LCP candidate (none on home, the H1 is the LCP), `loading="lazy"` below the fold, explicit width and height |
| `size-aware-styling` | Fee calculator, cards, comparison table | Container queries with a stacked default |
| `cross-document-transitions` | Page to page | Opt in `@view-transition` only under no-preference, progressive enhancement (set in 002) |
| `motion` | Hero session card | Play once, under 10 seconds, replay control, static under reduce (WCAG 2.2.2) |
| `forms`, `validate-input-after-interaction`, `accessible-error-announcement` | Calculator and waitlist | Labels above, hints above, errors after interaction, `aria-describedby`, `type="submit"` button, POST |
| `responsive-table` | Comparison table | Stacked labelled rows on narrow containers |
| `accessibility` (landmarks, headings, skip link, live regions) | Layout | One `main`, one H1, skip link first, calculator results announced politely and debounced |
| `declarative-dialog-popover-control` | Mobile menu | `popover` with `popovertarget` |
| `dark-mode` | All pages | Pages follow the OS theme through 002 tokens. OG images always light |
| `typography` | Long form help and stories | Prose measure, `text-wrap: pretty`, headings balanced |

## Decisions

### D1. Route group and rendering

* **Decision.** All marketing routes live in `client/app/(marketing)/` with a shared `layout.tsx` (banner, header, footer). Pages are React Server Components rendered statically at build time. The live minutes strip is a small server component fetched with `revalidate: 60` (incremental static regeneration on Vercel), wrapped in `Suspense` so it never blocks the page. Only the calculator, mobile menu, hero replay and 015's waitlist form are client components.
* **Rationale.** Static HTML from Vercel's edge is the fastest path to the LCP budget on Kenyan mobile data. Route groups share a layout without changing URLs. 014's legal pages can reuse the same layout by living under the same group.
* **Alternatives considered.** Fully dynamic rendering (slower, no benefit). Client side fetch of the stats (adds JavaScript and a layout shift). A separate marketing app (the constitution requires one `client/`).

### D2. Content storage

* **Decision.** Short page copy in the next-intl message file `client/messages/en.json` under the `marketing` namespace, namespaced by page (DR-055, there is no `lib/copy.ts`). Long form help articles and stories in MDX under `client/content/help/en/` and `client/content/stories/en/`, compiled with `fumadocs-mdx` collections declared in the shared `client/source.config.ts` (DR-054) and front matter validated by zod. Site map, claims register and testimonials in typed modules under `client/content/site/`.
* **Rationale.** next-intl is 001's i18n framework, so marketing strings are translatable from day one. `fumadocs-mdx` is already pinned for 011's portal, so help and stories add no dependency. Typed modules give compile time checks for claims and links.
* **Alternatives considered.** A headless CMS (new service, accounts, cost). Contentlayer (unmaintained). Plain `@next/mdx` without collections (no front matter validation or listing). Fumadocs UI layouts for help (heavier than the eleven article help centre needs, kept for 011).

### D3. Fee calculator math

* **Decision.** A pure function `calculateFees({ hourlyRateMinor, currency })` in `client/lib/fee-calculator.ts` using integer minor units (cents) and `bigint`. Per minute is `hourly / 60` with half up rounding. Fee per hour is `hourly * HUB_FEE_PPM / 1_000_000` with half up rounding. Deposit is `perMinute * DEPOSIT_MINUTES`. Comparisons use integer basis points (Preply 3300 and 1800, PayPal to M-Pesa 300, production cash out 100). Constants come by name from `docs/specs/constants.md` (DR-014) through 001's client constants module mirroring `server/src/config.ts`.
* **Rationale.** Principle IV requires tests for money logic, and floating point rounding would show 15.37 versus 15.38 inconsistencies. The calculator models production pricing in fiat and never touches shannons, so it stays outside 006's money module (which converts shannons for display).
* **Alternatives considered.** Floating point with `toFixed` (rounding errors). Putting it in `client/lib/money.ts` (owned by 006, wrong concern). Server side API (unneeded round trip).
* **Note.** Real sessions bill per minute in shannons, so a real hour's fee may differ by a fraction of a cent from this hourly estimate. The calculator labels its figures as an estimate per hour.

### D4. No JavaScript fallback for the calculator

* **Decision.** The server renders the default worked example (15 USD) inside the calculator markup. The client component hydrates and takes over, switching to the KES example (1,950 an hour) when the browser time zone is Africa/Nairobi, the anonymous visitor default in DR-010. The results box reserves its height so the switch causes no layout shift. Without JavaScript the inputs are disabled with a note and the worked example remains.
* **Rationale.** Keeps `/pricing` static. A GET form round trip would make the page dynamic for a rare case.
* **Alternatives considered.** `<form method="get">` with server computed results (forces dynamic rendering, slower for everyone).

### D5. Live minutes counter source

* **Decision.** Consume `GET https://api.dakika.codewitheugene.top/app/public/stats` (requested from 012) returning counts and an `as_of` time. Fetch on the server with `revalidate: 60` and a 2 second timeout. On error, non 200, or a zero count, render the unavailable or "first sessions coming" copy. Never cache an error as a value.
* **Rationale.** Real, labelled testnet numbers are the honest proof the research recommends. A server fetch keeps the API origin and any rate limits away from browsers.
* **Alternatives considered.** Reading the database from the client app (the client has no database access). Hard coding a number (dishonest). The health endpoint (wrong concern, health must stay small).

### D6. Tutor link preview image

* **Decision.** A route handler `client/app/og/tutor/[slug]/route.tsx` returns a PNG from 002's `renderOgCard` with the tutor variant. It fetches 005's public tutor card, formats the rate with 006's money module, sets `Cache-Control: public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800`, and returns the generic card for unknown or unavailable slugs with status 200. 007 and 008 set `openGraph.images` on `/r/[slug]` and `/b/[slug]` to `/og/tutor/{slug}?v={card_version}` so a rate change busts caches.
* **Rationale.** Keeps file ownership clean (the route folders `/r` and `/b` belong to 007 and 008) while one feature owns the image. WhatsApp shows large previews for 1200 by 630 images and drops very large files, so the card stays under 300 KB (brand research 3.6).
* **Alternatives considered.** `opengraph-image.tsx` files inside `/r/[slug]` and `/b/[slug]` (writes into other features' folders). Static images per tutor (stale on rate change).

### D7. Per page OG images

* **Decision.** An `opengraph-image.tsx` (and `twitter-image` reuse) in each marketing route folder calls `renderOgCard` with the page's OG headline from the site map. Generated at build time.
* **Rationale.** Next's file convention writes the meta tags with absolute URLs from `metadataBase`.
* **Alternatives considered.** One generic image for all pages (weaker previews when sharing Pricing or Security).

### D8. SEO configuration

* **Decision.** `metadataBase = new URL("https://dakika.codewitheugene.top")` in the marketing layout. Title template `%s | Dakika, pay by the minute tutoring` truncated to fit 60 characters (home uses the full promise). `client/app/sitemap.ts` and `client/app/robots.ts` generated from the site map. On Vercel preview (`VERCEL_ENV !== "production"`), `robots.ts` disallows everything and `client/next.config.ts` (owned by 001) adds `X-Robots-Tag: noindex` headers. JSON-LD rendered with a small `JsonLd` server component.
* **Rationale.** Google's SEO starter guide basics (brand research 3.5). FAQPage markup is skipped because Google limits FAQ rich results to authoritative government and health sites since August 2023.
* **Alternatives considered.** `next-sitemap` package (unneeded dependency). FAQPage markup (no benefit).

### D9. Robots and private pages

* **Decision.** `robots.txt` disallows `/tutor`, `/wallet`, `/sessions`, `/receipts`, `/bookings`, `/account`, `/ops`, `/s/`, `/signin`, `/design-system`, `/embed/`, `/unsubscribe`, `/waitlist/confirm`, `/developers/keys`, `/developers/webhooks`. It does not disallow `/r/` or `/b/`, because those pages carry `noindex` meta set by 005, 007 and 008 and a crawler must be able to read that tag. Link preview fetchers then still reach the Open Graph tags.
* **Rationale.** A disallowed page can still be indexed from links without content, while `noindex` reliably removes it.
* **Alternatives considered.** Disallowing `/r/` and `/b/` (risks indexed bare URLs and may block some preview fetchers).

### D10. Analytics

* **Decision.** Mount 015's `Analytics` loader (self hosted cookieless Umami at `stats.dakika.codewitheugene.top`, DR-041) in the `(marketing)` layout, never in `(ops)`. 015's loader sets `data-auto-track="false"`, so Umami's `data-umami-event` attributes do nothing. Call sites use 015's `track()` from `client/lib/analytics.ts` with events and values from 015's taxonomy only, `cta_clicked` (`cta`, `placement`) and `outbound_link_clicked` (`target`). `waitlist_submitted` is sent by 015's form. A calculator event is not sent until 015 adds one to its taxonomy.
* **Rationale.** One owner for names and privacy allow lists. No cookies, no banner.
* **Alternatives considered.** Umami data attributes (disabled by 015's loader). A custom analytics wrapper (code nobody asked for). PostHog (sets cookies by default).

### D11. Help centre search

* **Decision.** No search in the hackathon. The eleven articles are grouped on one page and the 404 page lists them. Fumadocs search can be added later when articles exceed about 25.
* **Rationale.** Smallest complete change. Eleven titles are faster to scan than a search box.
* **Alternatives considered.** Fumadocs Orama search (bundle and index for eleven pages).

### D12. Mobile menu

* **Decision.** 002's `SiteHeader` with a `popover` panel opened by a `popovertarget` button. Without popover support or JavaScript the footer holds every link.
* **Rationale.** Native light dismiss, Escape and top layer for free. MWG `declarative-dialog-popover-control`.
* **Alternatives considered.** Radix NavigationMenu (heavier), `<details>` (no light dismiss).

### D13. Hero session card

* **Decision.** A server rendered card in the final state (for example "Earned KES 162.50. 5 minutes paid." with three receipt lines) plus a client island that, under `prefers-reduced-motion: no-preference`, replays from zero to five minutes over 8 seconds once, then shows a "Replay" button. It is labelled "Illustration" and uses 002's LiveCounter and ReceiptLine with fixture data.
* **Rationale.** Shows the product working (the Wise calculator equivalent) without a video, keeps LCP on the H1, and avoids a looping animation that would need a pause control.
* **Alternatives considered.** Autoplay video (heavy on mobile data). Looping animation (WCAG 2.2.2).

### D14. Comparison facts and claims register

* **Decision.** Every number on the site is a `Claim` in `client/content/site/claims.ts` with `value`, `wording`, `sourceUrl`, `checkedOn`, `owner`. Pages import claims by id. A Vitest check fails on a missing source, a `checkedOn` older than 90 days at build time, or a claim id used on a page that does not exist.
* **Rationale.** Principle III forbids invented proof. A register makes review fast and keeps dates honest.
* **Alternatives considered.** Inline numbers in copy (unreviewable).

| Claim id | Value | Source (checked 2026-12-04) |
|---|---|---|
| `preply-commission-range` | 33 to 18 percent | Preply help centre, commission model, via `docs/4. problem/03-evidence-and-numbers.md` |
| `paypal-mpesa-conversion` | about 3 percent | Safaricom PayPal terms (2023), same doc |
| `dakika-fee` | `HUB_FEE_PPM` (2.5 percent) | `docs/specs/constants.md` (DR-014) |
| `dakika-deposit` | `DEPOSIT_MINUTES` (10 minutes) | same |
| `cash-out-estimate` | about 1 percent, production estimate | `docs/5. solution/07-business-model-and-metrics.md` |
| `fiber-version` | fnn 0.10.1 | `docs/specs/README.md` pinned stack |

### D15. Contact without a form

* **Decision.** `mailto:` links for support, safeguarding, security and `hello@`. No contact form in the hackathon. Each address appears only after Cloudflare Email Routing delivers a test message to the team inbox (DR-053).
* **Rationale.** No personal data stored, no spam handling, nothing to build. 014 owns response times and `security.txt`.
* **Alternatives considered.** A form posting to the API (storage, rate limits, privacy notice changes).

### D16. Waitlist form

* **Decision.** Place 015's `WaitlistForm` (`client/components/waitlist/WaitlistForm.tsx`, `placement` `page` on `/waitlist` and `section` on `/tutors`). It posts to `POST /app/waitlist`, answers `202 { "status": "check_email" }`, and 015 confirms on `/waitlist/confirm`. Without JavaScript the page shows a note with the `hello@` address.
* **Rationale.** 015 owns the form, the double opt in and the consent wording. 003 builds no second form.
* **Alternatives considered.** A 003 form with a native POST and a redirect (duplicates 015's component and its contract has no redirect). A Next.js route handler proxy (extra hop and code).

### D17. Students page in the hackathon

* **Decision.** A students and parents section on home with anchor `#students`. The header link "For students" appears only when `/students` is live.
* **Rationale.** Brand research table 3.1 says merge into home for the hackathon.
* **Alternatives considered.** Building the full page now (time better spent on the core flows).

### D18. Performance budgets

| Page | LCP | CLS | INP | JS (compressed, first load) | Total transfer |
|---|---|---|---|---|---|
| `/` | under 2.5 s | under 0.1 | under 200 ms | at most 130 KB | at most 450 KB |
| `/tutors`, `/how-it-works`, `/security`, `/technology`, `/about`, `/contact`, `/help/*` | under 2.0 s | under 0.05 | under 200 ms | at most 110 KB | at most 350 KB |
| `/pricing` | under 2.5 s | under 0.05 | under 200 ms | at most 130 KB | at most 400 KB |

Measured with Lighthouse CI mobile preset on the production build (pinned 0.16.1). Fonts count against the transfer budget. 002 self hosts Bricolage Grotesque, Inter and JetBrains Mono with `next/font/local` and keeps preloaded fonts at most 150 KB.
