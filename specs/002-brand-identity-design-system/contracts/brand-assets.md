# Contract: Logo system, brand kit and shared link card

**Version**: 1.0.0

## 1. Logo system

| Mark | Construction | Use | Minimum size | Clear space |
|---|---|---|---|---|
| Wordmark | Lowercase "dakika", Bricolage Grotesque 700, outlined, i-dot as separate circle (1.15 times stem width) | Headers, footer, slides, video end card | 72 px wide (20 mm print) | 2 times the i-dot diameter on every side |
| Minute slice symbol | Ring on a 24 unit grid, stroke 2 units, filled wedge 0 to 12 degrees from twelve o'clock | App icon, social avatar, OG card corner | 32 px | One quarter of the symbol width |
| Dot glyph | Paper dot (diameter 40 percent of the tile) on a Jacaranda rounded square (radius 22 percent) | Favicon 16 to 31 px | 16 px | Tile edge is the boundary |

Approved colourways. `jacaranda-on-paper` (default), `paper-on-jacaranda`, `ink-on-paper`, `paper-on-night`, `black`, `white`. The i-dot MAY turn Paid green only during the paid minute pulse in the product.

Misuse (shown as crossed out examples in Figma page 02). Recolouring outside the colourways. Stretching or condensing. Rotating the wordmark or moving the wedge to another clock position. Outlines, drop shadows, glows, gradients. Placing on a busy photo without a 60 percent Paper or Night scrim. Capitalised "DAKIKA". Coin, currency or token shapes around the mark. M-Pesa green. Any animation other than the pulse. Lockups with the Nervos, CKB or Fiber logos. Text badges such as "Built on Fiber Network" sit apart from the mark with clear space.

Naming rules. "Dakika" in sentences. Search contexts use "Dakika, pay by the minute tutoring". Approved product names "Dakika", "Dakika for developers", "Dakika for Teams" (later). Pronunciation da-KEE-ka.

## 2. Icons in the app shell

| File | Size | Content |
|---|---|---|
| `client/app/icon.svg` | vector | Dot glyph with `prefers-color-scheme` inside the SVG kept the same in both schemes |
| `client/app/favicon.ico` | 16 and 32 | Dot glyph |
| `client/app/apple-icon.png` | 180 | Minute slice in Paper on a Jacaranda square, no transparency |
| `client/public/icon-192.png` | 192 | Same as apple icon |
| `client/public/icon-512.png` | 512 | Same as apple icon |
| `client/public/icon-maskable-512.png` | 512 | Symbol inside the central 80 percent circle, full bleed Jacaranda |
| `client/app/manifest.ts` | | `name` "Dakika, pay by the minute tutoring", `short_name` "Dakika", `theme_color` `#5B3FA8`, `background_color` `#FBF7F0`, `display` "standalone", `start_url` "/", icons above with `purpose` any and maskable |

## 3. Brand kit files (`client/public/brand/`)

Name pattern `dakika-<mark>-<colourway>[-<width>].<ext>`.

| Mark | Colourways | Formats and sizes |
|---|---|---|
| wordmark | all six | SVG, PNG 512, 1024, 2048 wide |
| symbol | jacaranda-on-paper, paper-on-jacaranda, paper-on-night, black, white | SVG, PNG 512, 1024 |
| dot | jacaranda, paper-on-night | SVG, PNG 256 |
| avatar | paper-on-jacaranda | PNG 400 by 400 |
| banner-x | jacaranda-on-paper | PNG 1500 by 500 |
| banner-linkedin | jacaranda-on-paper | PNG 1584 by 396 |
| brand-kit | | ZIP of everything above plus `README.txt` with the rules in section 1 (generated on release) |

Slide template. Figma page 06 "Slides", 1920 by 1080 frames named `slide/title`, `slide/section`, `slide/statement`, `slide/two-column`, `slide/data`, `slide/screenshot`, `slide/closing`, exported as PDF for 016. Fonts and colours from tokens. Testnet note style for any slide showing product numbers.

Press kit page (Later). Route `/press`, content from this folder plus a boilerplate paragraph and press contact. Built by 003 when it ships.

## 4. Shared link card template (`client/lib/og/card.tsx`)

Used with `next/og` `ImageResponse` by 003 (pages and tutor links) and available to 005, 007, 008 and 011.

```ts
type OgCardInput = {
  eyebrow?: string;      // "For tutors", "Pay by the minute", max 32 chars
  title: string;         // max 90 chars, wraps to at most 3 lines, shrinks one step after 60 chars
  subtitle?: string;     // max 120 chars, 2 lines
  amount?: string;       // pre formatted, for example "KES 1,950 an hour"
  footnote?: string;     // "Testnet demo", always shown when amount is present on testnet
  variant?: "default" | "tutor";
};
export function renderOgCard(input: OgCardInput): Promise<ImageResponse>; // 1200 by 630 PNG
```

Layout. Paper background, Jacaranda wordmark top left, minute slice symbol bottom right at 160 px, title in Bricolage Grotesque 700, subtitle and footnote in Inter, amount in Inter 600 tabular. Always light scheme. Fonts loaded from `client/lib/og/fonts/*.ttf`. Text is never baked into an image asset, so translations work. Output under 300 KB. Truncation adds an ellipsis and never splits a word.
