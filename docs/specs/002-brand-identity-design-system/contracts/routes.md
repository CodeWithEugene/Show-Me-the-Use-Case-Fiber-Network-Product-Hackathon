# Contract: Routes owned by 002

## `/design-system` (development and preview only)

| Item | Value |
|---|---|
| File | `client/app/design-system/page.tsx` |
| Availability | Development and preview builds only. Rendered when `VERCEL_ENV` is not `production`. Production returns the 404 page |
| Indexing | `robots: { index: false, follow: false }` and excluded from the sitemap |
| Auth | None (preview URLs are not public links) |
| Rendering | Static, client components only where a state needs interaction |

Sections in order, each with a heading and an anchor. Tokens (colour swatches with contrast values, type scale, spacing, radius, elevation, motion), Brand (wordmark colourways, symbol, dot glyph, PulseDot with a "Pay a minute" button), Buttons, Inputs, OtpInput, MoneyDisplay, LiveCounter (state stepper with buttons for paid, retry, pause for each of the six 007 pause reasons, a phone hint toggle, resume, end, and a demo speed toggle), ReceiptLine, StatusBadge, Banners (testnet banner with the DR-037 sentence), Cards, Dialog, Toast, EmptyState, Skeleton, Navigation, Footer, Table, Charts.

Every section renders twice side by side, once inside a `color-scheme: light` panel and once inside `color-scheme: dark`, to exercise per section schemes. A query string `?section=<anchor>` renders one section for screenshots.

Test hooks. Each state wrapper has `data-testid="<component>-<state>-<scheme>"` for Playwright.

## `/press` (Later)

Route reserved for the press kit (FR-059). Content and files from `contracts/brand-assets.md` section 3. Already listed as `/press` (later) under the marketing routes owned by 003 in `docs/specs/README.md`.
