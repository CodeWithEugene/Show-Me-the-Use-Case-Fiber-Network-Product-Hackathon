# Data model: Brand identity and design system

This feature owns no database tables (see Data ownership in `docs/specs/README.md`). Its entities are design and content records kept as files in `client/`. Each entity below lists where it lives, its fields, constraints and, where relevant, its lifecycle. Values are in [contracts/design-tokens.md](contracts/design-tokens.md) and [contracts/brand-assets.md](contracts/brand-assets.md).

## ColorPrimitive

Lives in `client/styles/tokens.css` (`@theme` block) and the Figma "Primitives" collection.

| Field | Type | Constraints |
|---|---|---|
| name | string | `--color-<family>-<variant>`, kebab case, unique, for example `--color-jacaranda`, `--color-night-raised` |
| hex | string | Six digit sRGB hex, uppercase |
| roleNote | string | One sentence |

## SemanticColorToken

Lives in `client/styles/tokens.css` (`:root`) and the Figma "Semantic" collection with Light and Dark modes.

| Field | Type | Constraints |
|---|---|---|
| name | string | `--<role>`, unique, one of the roles in FR-014 |
| light | ColorPrimitive ref | Required |
| dark | ColorPrimitive ref | Required |
| utility | string | Tailwind utility stem (`bg-surface`, `text-fg-muted`) |
| pairs | list of ContrastPair | Every text or control use must be listed |

**ContrastPair.** `foreground` token, `background` token, `kind` (text, large text, non text), `minimum` (4.5, 3), `measuredLight`, `measuredDark`. Validation rule. `measuredLight >= minimum` and `measuredDark >= minimum`, enforced by `client/lib/brand/contrast.test.ts`.

## TypeStyle

| Field | Type | Constraints |
|---|---|---|
| name | string | One of the scale names in research D6 |
| family | enum | display, ui, mono |
| size | CSS length | `rem` or `clamp()` with max at most 2.5 times min |
| lineHeight | number | Unitless |
| weight | integer | 400 to 800 within the variable axis |
| tracking | em | Optional |
| numeric | enum | normal, tabular-lining |

## SpacingStep, RadiusStep, ElevationLevel, LayoutToken, BreakpointToken

| Entity | Fields | Constraints |
|---|---|---|
| SpacingStep | `name`, `value` | 4 px multiples from the contract list only |
| RadiusStep | `name`, `value`, `use` | Five steps, one use each |
| ElevationLevel | `level` (0 to 3), `shadowLight`, `shadowDark`, `border` | Every level has a `border` token |
| LayoutToken | `name` (prose, content, wide), `maxInlineSize` | `ch` for prose, `rem` for the rest |
| BreakpointToken | `name`, `minWidth`, `containerName` | Viewport breakpoints sm 640, md 768, lg 1024, xl 1280. Container thresholds 24rem, 36rem, 48rem |

## MotionToken

| Field | Type | Constraints |
|---|---|---|
| name | string | `--duration-fast`, `--duration-base`, `--duration-slow`, `--duration-pulse`, `--duration-roll`, `--ease-out`, `--ease-standard` |
| value | duration or easing | Interface durations between 150 and 250 ms |
| reducedMotion | enum | none (removed), instant, colour-only |

## StateMapping

Lives in `client/lib/brand/states.ts`. The single map used by StatusBadge, LiveCounter, ReceiptLine and Banner.

| Field | Type | Constraints |
|---|---|---|
| state | enum | `live`, `paid`, `retrying`, `paused`, `ended`, `deposit_held`, `deposit_settled`, `deposit_released` |
| icon | Lucide component | Unique silhouette per state |
| word | message key | Key in `client/messages/en.json` (DR-055), English default in research D11 |
| tone | semantic token | paid, paused, error, brand or muted |
| srText | message key | Full sentence for screen readers, in `client/messages/en.json` |

Display names keep the domain event names (`deposit.settled`, `deposit.released` in `docs/specs/README.md`) internal and show "Deposit paid to tutor" and "Deposit returned" to people.

## LiveCounterView (presentational state, not stored)

Props come from 007. The component derives only what it shows.

```text
waiting ──start──► live ──paid(n>last)──► live (pulse once, roll)
   live ──retry──► retrying ──paid──► live
   live|retrying ──pause(reason)──► paused ──resume──► live
   reason is 007's Session.pause_reason (presence_lost, cap_reached, low_balance, payment_failed, preflight_failed, service_interrupted)
   any ──end──► ended (terminal)
```

Rules. The visible totals change only when `paidMinute` is greater than the last rendered value. A repeated or lower value is ignored. The pulse key is the paid minute number. In `paused` and `ended` no animation runs. No animation loops in any state (DR-056), and under reduced motion the pulse is a colour change only. Announcements are throttled to one per 60 seconds of wall clock time.

## ComponentSpec

Lives in [contracts/components.md](contracts/components.md) and the Figma "Components" page.

| Field | Type | Constraints |
|---|---|---|
| name | string | PascalCase, same in code and Figma |
| file | path | Under `client/components/ui`, `brand` or `money` |
| props | list of Prop | Name, type, required, default, same names as Figma properties |
| states | list | Every state rendered in the gallery |
| a11y | text | Role, name, keyboard, announcements |
| dataOwner | feature id | Who supplies data, if any |

## LogoAsset and BrandAsset

Lives in `client/public/brand/` and `client/app/` (icons).

| Field | Type | Constraints |
|---|---|---|
| id | string | `dakika-<mark>-<colourway>[-<size>].<ext>` |
| mark | enum | wordmark, symbol, dot, avatar, banner-x, banner-linkedin, og-template, slide-template |
| colourway | enum | jacaranda-on-paper, paper-on-jacaranda, ink-on-paper, paper-on-night, black, white |
| format | enum | svg, png, ico, pdf, fig |
| size | px | Required for raster |
| minSize | px | From FR-011 |

## BannedTerm

Lives in `client/lib/brand/banned-terms.ts`.

| Field | Type | Constraints |
|---|---|---|
| term | string | Lowercase, matched as a whole word, case insensitive, plural forms included |
| replacement | string | Glossary term or "remove" |
| allowedPaths | glob list | Only the DR-038 and DR-047 exempt paths in `contracts/voice-and-copy.md` section 4 (`client/app/ops/**`, `client/components/ops/**`, `client/content/demo/real-vs-mocked.ts`) |
| allowedKeys | key pattern list | Message key namespaces for "For engineers" sections and the real versus mocked table (`*.engineers.*`, `demo.realVsMocked.*`) |
| allowedExact | string list | Exact approved strings or message keys, for example `receipts.smallPrint` |
| note | string | Why it is banned |

## ImageRecord

Lives in `client/content/brand/images.ts`.

| Field | Type | Constraints |
|---|---|---|
| id | string | Unique slug |
| file | path | Under `client/public/images/` |
| kind | enum | photo-person, photo-place, illustration, screenshot |
| alt | string | Required unless decorative is true |
| decorative | boolean | |
| source | enum | own-shoot, pilot-participant, team, licensed-stock |
| consentRef | string | Required when kind is photo-person. Opaque id of the signed release held by 014 outside the repo |
| scope | enum list | website, social, press, video |
| status | enum | proposed, consented, published, withdrawn, removed |
| consentDate, withdrawnDate, removeBy | ISO date | `removeBy` is `withdrawnDate` plus 7 days |
| licence | string | Required for licensed-stock |
| minor | boolean | Must be false for any published photo-person |

Lifecycle.

```text
proposed ──release signed──► consented ──used on a page──► published
published|consented ──consent withdrawn──► withdrawn ──removed from all pages by removeBy──► removed
```

Validation. The content check fails when a `published` photo-person has no `consentRef`, when `minor` is true, or when a `withdrawn` record is still referenced by a page after `removeBy`.

## DesignSystemRelease

Lives in the changelog section of `contracts/design-tokens.md`.

| Field | Type | Constraints |
|---|---|---|
| version | semver | Major for removed or renamed tokens or props, minor for additions, patch for value tweaks |
| date | ISO date | |
| changes | list | Token or component, change, affected features |

Token lifecycle. `proposed` to `active` to `deprecated` (kept for one minor version) to `removed`.
