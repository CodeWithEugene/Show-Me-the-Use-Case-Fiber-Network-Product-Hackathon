# Contract: Design tokens

**Version**: 1.0.0 | **Source of truth**: `client/styles/tokens.css` | **Mirror**: Figma variables (same names)

Every client feature styles screens with these names only. Raw colour values, raw font stacks and raw shadows outside `client/styles/` fail `client/scripts/check-tokens.ts`.

## 1. Colour primitives

| Primitive | Hex | Source |
|---|---|---|
| `--color-ink` | `#1C1917` | Brand research |
| `--color-muted` | `#57534E` | Brand research |
| `--color-jacaranda` | `#5B3FA8` | Brand research |
| `--color-jacaranda-deep` | `#3F2A80` | Brand research |
| `--color-jacaranda-tint` | `#EEE8FA` | Brand research |
| `--color-paid` | `#0F7A4A` | Brand research |
| `--color-paid-tint` | `#E3F4EA` | Brand research |
| `--color-ochre` | `#9C520A` | Brand research |
| `--color-paused` | `#8A5300` | Brand research |
| `--color-paused-tint` | `#FDF0DC` | Research D3 |
| `--color-error` | `#B42318` | Brand research |
| `--color-error-tint` | `#FDE8E6` | Research D3 |
| `--color-paper` | `#FBF7F0` | Brand research |
| `--color-paper-sunken` | `#F3EEE5` | Research D3 |
| `--color-white` | `#FFFFFF` | |
| `--color-line` | `#E7E1D6` | Brand research (decorative only) |
| `--color-border` | `#8C857B` | Brand research |
| `--color-night` | `#16131F` | Brand research |
| `--color-night-raised` | `#211C2E` | Research D3 |
| `--color-night-sunken` | `#110F18` | Research D3 |
| `--color-night-muted` | `#B5AEC2` | Research D3 |
| `--color-night-border` | `#7A7290` | Research D3 |
| `--color-night-line` | `#2E2840` | Research D3 (decorative only) |
| `--color-paid-night` | `#4ADE9A` | Brand research |
| `--color-paid-night-tint` | `#12352A` | Research D3 |
| `--color-jacaranda-night` | `#B9A6F2` | Brand research |
| `--color-jacaranda-night-strong` | `#CFC2F7` | Research D3 |
| `--color-jacaranda-night-tint` | `#2A2245` | Research D3 |
| `--color-ochre-night` | `#F2A65A` | Brand research |
| `--color-paused-night` | `#F0B860` | Research D3 |
| `--color-paused-night-tint` | `#3A2A12` | Research D3 |
| `--color-error-night` | `#FF8A80` | Research D3 |
| `--color-error-night-tint` | `#3D1A1A` | Research D3 |

## 2. Semantic colour tokens

Declared as `light-dark(<light>, <dark>)`. Tailwind utilities come from `@theme` names (`--color-surface` gives `bg-surface`, `text-surface` and so on).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg` | paper | night | Page background |
| `--color-surface` | white | night-raised | Cards, inputs, dialogs |
| `--color-surface-sunken` | paper-sunken | night-sunken | Skeletons, code blocks, table stripes |
| `--color-fg` | ink | paper | Body text and headings |
| `--color-fg-muted` | muted | night-muted | Secondary text, captions |
| `--color-line` | line | night-line | Decorative dividers only |
| `--color-border-strong` | border | night-border | Input and control borders, card borders |
| `--color-brand` | jacaranda | jacaranda-night | Links, primary buttons, logo, focus |
| `--color-brand-strong` | jacaranda-deep | jacaranda-night-strong | Hover and pressed primary |
| `--color-brand-tint` | jacaranda-tint | jacaranda-night-tint | Brand surfaces, selected rows |
| `--color-on-brand` | white | night | Text on brand fills |
| `--color-paid` | paid | paid-night | Counter, paid badge, paid ticks only |
| `--color-paid-tint` | paid-tint | paid-night-tint | Paid row background |
| `--color-on-paid` | white | night | Text on paid fills |
| `--color-paused` | paused | paused-night | Paused and retrying text and icons |
| `--color-paused-tint` | paused-tint | paused-night-tint | Pause banner background |
| `--color-error` | error | error-night | Errors only |
| `--color-error-tint` | error-tint | error-night-tint | Error banner background |
| `--color-on-error` | white | night | Text on error fills |
| `--color-highlight` | ochre | ochre-night | Highlights, pilot badges, illustration |
| `--color-focus` | jacaranda | jacaranda-night | Focus ring |

## 3. shadcn/ui variable aliases

| shadcn variable | Dakika token |
|---|---|
| `--background` | `--color-bg` |
| `--foreground` | `--color-fg` |
| `--card`, `--popover` | `--color-surface` |
| `--card-foreground`, `--popover-foreground` | `--color-fg` |
| `--primary` | `--color-brand` |
| `--primary-foreground` | `--color-on-brand` |
| `--secondary`, `--accent` | `--color-brand-tint` |
| `--secondary-foreground`, `--accent-foreground` | `--color-fg` |
| `--muted` | `--color-surface-sunken` |
| `--muted-foreground` | `--color-fg-muted` |
| `--destructive` | `--color-error` |
| `--border`, `--input` | `--color-border-strong` |
| `--ring` | `--color-focus` |
| `--radius` | `--radius-md` |
| `--chart-1` to `--chart-5` | brand, paid, highlight, fg-muted, brand-strong |

## 4. Contrast table (measured 4 December 2026, WCAG 2.x)

| Foreground | Background | Kind | Light | Dark | Min |
|---|---|---|---|---|---|
| fg | bg | text | 16.4 | 17.1 | 4.5 |
| fg | surface | text | 17.5 | 15.5 | 4.5 |
| fg | surface-sunken | text | 15.1 | 17.8 | 4.5 |
| fg-muted | bg | text | 7.1 | 8.5 | 4.5 |
| fg-muted | surface | text | 7.6 | 7.7 | 4.5 |
| fg-muted | surface-sunken | text | 6.6 | 8.9 | 4.5 |
| brand | bg | text | 7.2 | 8.5 | 4.5 |
| brand | surface | text | 7.7 | 7.7 | 4.5 |
| brand | brand-tint | text | 6.5 | 6.9 | 4.5 |
| fg | brand-tint | text | 14.6 | 13.9 | 4.5 |
| on-brand | brand | text | 7.7 | 8.5 | 4.5 |
| on-brand | brand-strong | text | 11.3 | 11.1 | 4.5 |
| paid | bg | text | 5.0 | 10.6 | 4.5 |
| paid | surface | text | 5.4 | 9.6 | 4.5 |
| paid | paid-tint | text | 4.7 | 7.8 | 4.5 |
| on-paid | paid | text | 5.4 | 10.6 | 4.5 |
| paused | bg | text | 5.9 | 10.2 | 4.5 |
| paused | surface | text | 6.3 | 9.2 | 4.5 |
| paused | paused-tint | text | 5.6 | 7.7 | 4.5 |
| error | bg | text | 6.2 | 8.0 | 4.5 |
| error | surface | text | 6.6 | 7.2 | 4.5 |
| error | error-tint | text | 5.6 | 6.8 | 4.5 |
| on-error | error | text | 6.6 | 8.0 | 4.5 |
| highlight | bg | text | 5.4 | 9.0 | 4.5 |
| highlight | surface | text | 5.8 | 8.2 | 4.5 |
| border-strong | bg | non text | 3.4 | 4.0 | 3 |
| border-strong | surface | non text | 3.6 | 3.7 | 3 |
| border-strong | surface-sunken | non text | 3.2 | 4.2 | 3 |
| border-strong | brand-tint | non text | 3.1 | 3.3 | 3 |
| focus | bg | non text | 7.2 | 8.5 | 3 |
| focus | surface | non text | 7.7 | 7.7 | 3 |

`--color-line` (1.2 to 1.3) is decorative only and MUST NOT be the only boundary of a control. Ochre `#B4610E` fails (4.2) and is not used.

## 5. Forced colours

Inside `@media (forced-colors: active)`. Cards and badges keep `border: 1px solid CanvasText`. Focus ring uses `Highlight`. Selected states use `Highlight` and `HighlightText`. Status badge icons keep `currentColor`. No `forced-color-adjust: none` except the chart swatches in legends, which also carry text.

## 6. Typography tokens

| Token | Value |
|---|---|
| `--font-display` | Bricolage Grotesque variable, fallback `ui-sans-serif, system-ui, sans-serif` |
| `--font-sans` | Inter variable, fallback `ui-sans-serif, system-ui, sans-serif` |
| `--font-mono` | JetBrains Mono variable, fallback `ui-monospace, SFMono-Regular, Menlo, monospace` |
| `--text-display` and the scale | As research D6, each with `--text-<name>--line-height` and weight |
| `--numeric-money` | `tabular-nums lining-nums` |
| `--measure-prose` | `68ch` |

## 7. Spacing, radius, elevation, layout

| Token | Value | Use |
|---|---|---|
| `--spacing` | `0.25rem` | Tailwind base, allowed steps 0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24 |
| `--space-section` | `clamp(3rem, 2rem + 4vw, 6rem)` | Vertical rhythm between page sections |
| `--radius-sm` | `6px` | Badges in tables, checkboxes |
| `--radius-md` | `10px` | Buttons, inputs |
| `--radius-lg` | `16px` | Cards, banners |
| `--radius-xl` | `24px` | Dialogs, hero cards |
| `--radius-full` | `9999px` | Status badges, avatars, the dot |
| `--shadow-0` | none, border only | Flat cards |
| `--shadow-1` | `0 1px 2px rgb(28 25 23 / 0.06), 0 1px 1px rgb(28 25 23 / 0.04)` | Raised cards |
| `--shadow-2` | `0 4px 12px rgb(28 25 23 / 0.08)` | Popovers, toasts |
| `--shadow-3` | `0 16px 40px rgb(28 25 23 / 0.16)` | Dialogs |
| Dark shadows | same geometry with `rgb(0 0 0 / 0.4)` | Paired with the raised surface colour |
| `--container-prose`, `--container-content`, `--container-wide` | `68ch`, `72rem`, `80rem` | Max inline sizes |
| `--target-min` | `2.75rem` (44 px) | Minimum block and inline size of interactive targets |

## 8. Motion tokens

| Token | Value | Reduced motion |
|---|---|---|
| `--duration-fast` | `150ms` | colour and opacity only |
| `--duration-base` | `200ms` | colour and opacity only |
| `--duration-slow` | `250ms` | colour and opacity only |
| `--duration-roll` | `400ms` | instant |
| `--duration-pulse` | `600ms` | colour only |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | |

## 9. Changelog

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-04 | First release of all tokens above |
| 1.1.0 | 2026-12-04 | Component and voice contracts aligned with `docs/specs/decisions.md` (DR-028 phone pause copy, DR-037 banner, DR-038 exempt contexts, DR-055 messages file, DR-056 static busy glyph). Tokens unchanged |
