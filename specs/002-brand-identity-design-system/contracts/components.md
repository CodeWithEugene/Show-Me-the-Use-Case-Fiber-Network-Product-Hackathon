# Contract: Component inventory

**Version**: 1.1.0. Every component is presentational. It receives data through props and never fetches, formats money from shannons, or decides payment state. Prop names are identical in code and in Figma component properties. Every state listed is rendered in the gallery (`/design-system`) in light and dark.

Shared conventions.

* All interactive components meet `--target-min` (44 px) in both dimensions, show a 2 px `--color-focus` outline with 2 px offset on `:focus-visible`, and work with keyboard alone.
* Text props are already translated strings (messages from 001's i18n setup). Components never hard code user facing copy. Accessible fallbacks passed through `labels` props default to keys in `client/messages/en.json` (next-intl, DR-055). There is no `lib/copy.ts`.
* `className` is accepted for layout only (margin, grid placement), never to override colour.
* Money values use `FormattedMoney` from `client/lib/money.ts` (owned by 006).

```ts
// Shape 002 consumes. 006 owns and produces it in client/lib/money.ts.
type FormattedMoney = {
  text: string;            // "$15.00" or "KES 1,950.00"
  accessibleText: string;  // "15 US dollars" or "1,950 Kenyan shillings"
  currency: "USD" | "KES" | "CKB" | "RUSD";
  approximate: boolean;    // true when the demo exchange rate was used
  secondary?: string;      // "1,500.00000000 CKB" small print on receipts
};
```

## Actions

### Button (`client/components/ui/button.tsx`)

| Prop | Type | Default |
|---|---|---|
| `variant` | `"primary" \| "secondary" \| "ghost" \| "destructive" \| "link"` | `"primary"` |
| `size` | `"md" \| "lg"` | `"md"` (44 px min height), `lg` 52 px |
| `loading` | boolean | false |
| `iconStart`, `iconEnd` | Lucide icon | none |
| `iconOnly` | boolean | false, requires `aria-label` |
| `asChild` | boolean | false, renders a link with button styles |
| native button props | | `type` must be explicit |

States. default, hover, focus-visible, pressed (`:active`), disabled (`disabled` attribute, muted text and border, still readable although WCAG exempts disabled controls from contrast), loading (`aria-busy="true"`, label kept, spinner before label, clicks ignored), with icon, icon only. Primary uses brand fill and on-brand text. Destructive uses error fill. Link variant underlines on hover and always in running text.

### CopyButton (`copy-button.tsx`)

Props `value: string`, `label: string`, `copiedLabel: string`. States idle, copied (icon `Check`, label swaps for 2 seconds, polite announcement), failed (falls back to selecting the text and shows "Select and copy").

## Forms

### Field wrapper (`input.tsx` exports `Field`, `Input`, `Hint`, `ErrorText`)

| Prop | Type | Notes |
|---|---|---|
| `label` | string | Visible, above the control |
| `hint` | string | Above the control, linked with `aria-describedby` |
| `error` | string | Below the control, linked, `aria-invalid="true"` set, announced through the assertive announcer on submit |
| `required`, `disabled`, `readOnly` | boolean | |

States for every input. default, hover, focus, filled, invalid after interaction (`:user-invalid` plus server errors), disabled, read only.

| Component | Element | Extra props and states |
|---|---|---|
| `Input` | `<input>` type text, email, url, search | `autoComplete` required for personal data fields |
| `MoneyInput` | `<input type="text" inputmode="decimal">` | `currency` affix shown before the value, `min`, `max`, `step` validated by the owning form, locale group separators accepted on paste |
| `Select` | native `<select>` with `appearance: base-select` where supported | Options passed as children |
| `Textarea` | `<textarea>` | `resize: vertical`, optional character count (passive, not live) |
| `Checkbox` | `<input type="checkbox">` with label after | checked, unchecked, indeterminate, invalid |
| `RadioGroup` | `<fieldset>` with `<legend>` and radios | Also used as the segmented control (currency switch) |
| `Switch` | `<input type="checkbox" role="switch">` | on, off, disabled |

### OtpInput (`otp-input.tsx`)

| Prop | Type | Notes |
|---|---|---|
| `name` | string | Form field name |
| `length` | 6 | Fixed |
| `status` | `"idle" \| "verifying" \| "wrong" \| "expired" \| "locked"` | From 004 |
| `resendAvailableAt` | Date or null | Drives the cooldown label |
| `onComplete` | () => void | Called once when six digits are present, the form then `requestSubmit()`s |
| `labels` | object | Label, hint, error strings per status, resend and cooldown |

Element. One `<input type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6">` drawn as six cells. States idle, typing, complete, verifying (input read only, spinner in submit button), wrong (error text, value selected for retype), expired (error text plus resend action), locked (input disabled, message with wait time), resend cooldown (resend button disabled with remaining seconds, updated each second visually, announced only when it becomes available).

## Money and session

### MoneyDisplay (`client/components/money/money-display.tsx`)

| Prop | Type | Default |
|---|---|---|
| `value` | `FormattedMoney \| null` | null shows the not available state |
| `size` | `"caption" \| "body" \| "heading" \| "counter-lg" \| "counter-xl"` | `"body"` |
| `tone` | `"default" \| "paid" \| "muted"` | `"default"` |
| `showSecondary` | boolean | false |
| `loading` | boolean | false |

States. default, paid tone, approximate (adds "about" before the text and a "Demo rate" toggletip explaining the demo exchange rate), with secondary small print, not available ("Not available" plus `CircleSlash` icon), loading (skeleton sized to the size token). Tabular lining figures always. `aria-label` is `accessibleText`.

### LiveCounter (`live-counter.tsx`)

| Prop | Type | Notes |
|---|---|---|
| `role` | `"tutor" \| "student"` | Chooses the copy |
| `state` | `"waiting" \| "live" \| "retrying" \| "paused" \| "ended"` | From 007 |
| `pauseReason` | `"presence_lost" \| "cap_reached" \| "low_balance" \| "payment_failed" \| "preflight_failed" \| "service_interrupted" \| "operator"` | Required when paused. Same values as 007's `Session.pause_reason` |
| `paidMinute` | integer | Highest confirmed paid minute number |
| `amount` | FormattedMoney | Earned (tutor) or spent (student) |
| `cap` | FormattedMoney | Student only |
| `capWarningMinutes` | integer or null | Shows "About {n} minutes left of your {cap} limit." |
| `counterpartName` | string | Used in paused presence copy |
| `demoSpeed` | boolean | Shows the "Demo speed" label |
| `phoneHint` | boolean | 007 sets it on phones. Adds the phone background sentence to the presence pause (DR-028) |

Copy (screens doc S9). Tutor "Earned {amount}. {n} minutes paid." Student "{n} minutes, {spent} of {cap}." Retrying "Retrying this minute's payment." Paused `presence_lost` "Paused. Waiting for {name} to reconnect. Nobody is charged while paused." With `phoneHint` it adds "Your phone paused this page while it was in the background. Use the call inside Dakika or a second device so the session keeps running." (DR-028). Paused `payment_failed` "Paused. We could not complete this minute's payment. You are not being charged. We will try again when you tap Resume." Paused `cap_reached`, `low_balance`, `preflight_failed` and `service_interrupted` use the screens doc S9 strings under the message keys `session.paused.<reason>`, each ending "Nobody is charged while paused." Cap warning as above. All strings live in `client/messages/en.json`.

Behaviour. Totals change only when `paidMinute` increases. On increase the digits roll and the `PulseDot` pulses once (reduced motion, instant change and colour only). State badge from the state mapping is shown beside the totals. Polite announcement of totals at most once per 60 seconds. Pause, failure and cap messages announced once through the assertive channel. Layout adapts to its container (stacked under 24rem, side by side above).

### ReceiptLine (`receipt-line.tsx`)

| Prop | Type | Notes |
|---|---|---|
| `time` | string | Pre formatted local time |
| `minute` | integer | Minute number |
| `amount` | FormattedMoney | |
| `status` | `"paid" \| "retrying" \| "deposit_applied"` | |
| `paymentReference` | string or null | Shown in mono, middle truncated (first 10 and last 6 characters), full value in `title` and on the copy button |
| `isNew` | boolean | Enters with a 200 ms fade and slide under no-preference, instant otherwise |
| `variant` | `"ticker" \| "receipt"` | Ticker in the live session, receipt in S12 |

Ticker copy "{time}, minute {n}, {amount}, paid." Print style shows the full reference wrapped.

### StatusBadge (`status-badge.tsx`)

Props `state` (one of the eight state mapping values), `size` (`"sm" \| "md"`). Renders icon plus word, full rounded, tint background and tone text. Never colour only.

### PulseDot (`client/components/brand/pulse-dot.tsx`)

Props `pulseKey: number`, `paused: boolean`. Renders the i-dot. When `pulseKey` increases and `paused` is false, plays one pulse. Used inside `Wordmark` (`animated` prop) and `LiveCounter`.

## Feedback

### Banner (`banner.tsx`)

| Prop | Type | Notes |
|---|---|---|
| `kind` | `"testnet" \| "demo-speed" \| "pause" \| "info" \| "success" \| "warning" \| "error"` | |
| `title` | string | Optional |
| `children` | node | Body |
| `action` | node | Optional single action |
| `dismissible` | boolean | Never true for testnet, demo-speed or pause |

Testnet banner is a thin bar at the top of every page while `NEXT_PUBLIC_NETWORK_LABEL` is set, text exactly "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037, key `banner.testnet`) plus link "What is real" to the real versus mocked table on `/demo-status` (DR-047). Error banners use `role="alert"`, others are static or announced politely by the owner. Icons from the state mapping.

### Toast (`toast.tsx`, `ToastHost` in the root layout)

API `toast({ kind: "success" | "info" | "warning" | "error", message: string, action?: { label, onSelect } })`. `popover="manual"` container in the top layer, newest on top, max three visible, success and info auto dismiss after 6 seconds (paused on hover and focus), warning and error persist with a close button. Announced with `ariaNotify()` or the polite region (assertive for error). Queued while a modal dialog is open. Actions must duplicate an action available elsewhere.

### EmptyState (`empty-state.tsx`)

Props `icon`, `title`, `description`, `action?`. Variants by usage, no sessions, no students, no receipts, no bookings, no results. Heading level passed by the parent.

### Skeleton (`skeleton.tsx`)

Props `shape` (`"text" \| "block" \| "circle"`), `lines`, size props. Static sunken surface, no animation. Parent container sets `aria-busy="true"` and includes a visually hidden "Loading" label.

### Spinner (`spinner.tsx`)

Only inside buttons and short inline waits. A static busy glyph (Lucide `LoaderCircle`, no rotation in any mode, DR-056) shown with the busy label. Hidden from assistive technology (the parent carries `aria-busy`).

## Overlays

### Dialog (`dialog.tsx`)

| Prop | Type | Notes |
|---|---|---|
| `open` | boolean | Calls `showModal()` and `close()` |
| `onClose` | () => void | Fired on the native `close` event |
| `title` | string | Rendered as the heading, wired with `aria-labelledby` |
| `description` | string | Optional, `aria-describedby` |
| `closedBy` | `"any" \| "closerequest" \| "none"` | Default `"closerequest"`, `"none"` for blocking confirmations |
| `size` | `"sm" \| "md"` | Full height sheet under 36rem |
| `initialFocus` | `"primary" \| "safe"` | Puts `autofocus` on that control |

States. closed, open, submitting (buttons loading), blocking (no Escape). No `role="dialog"`, `aria-modal` or manual focus trap. Page scroll behind prevented with `overscroll-behavior: contain` on the dialog and `:has(dialog[open])` scrollbar gutter rule. Focus returns to the opener natively.

### Toggletip (`toggletip.tsx`)

A 44 px "i" button with `popovertarget` and a `popover` panel with `role="tooltip"`, `aria-expanded` synced on `toggle`. Used for "Demo rate" and fee explanations.

## Structure

### Card (`card.tsx`)

Variants `base`, `link` (whole card is one link with a stretched pseudo element, heading is the link text), `stat` (label, MoneyDisplay or number, optional trend word), `guarantee` (G number, title, one sentence, icon), `profile` (initial avatar, name, subject, rate, slot for actions, used by 005). States default, hover (link only, border becomes brand), focus within (focus ring on card), selected (`aria-current` or checked input, brand tint plus check icon). `container-type: inline-size` on the card.

### Navigation (`nav.tsx`)

| Export | Props | Notes |
|---|---|---|
| `SkipLink` | `href="#main"` | First focusable element on every page |
| `SiteHeader` | `logoHref`, `links: {href, label, current}[]`, `secondary`, `primary` | Desktop inline links. Under 48rem a "Menu" button opens a `popover` panel with the same links. Current link has `aria-current="page"` and an underline bar |
| `AppHeader` | `title`, `start`, `end` slots | For product areas (004 to 013) |

States link default, hover, focus, current. Menu closed, open. Wordmark links home with accessible name "Dakika home".

### Footer (`footer.tsx`)

Props `columns: {heading, links}[]`, `legal: {href, label}[]`, `notes: string[]` (testnet statement, "Built on Fiber Network", licence line). Uses `<footer>` with `<nav aria-label="Footer">`. Stacks to one column under 36rem.

### Table (`table.tsx`)

Props `caption`, `columns: {key, header, align, numeric}[]`, `rows`, `state` (`"ready" \| "loading" \| "empty" \| "error"`), `empty`, `error`. Numeric columns right aligned with tabular figures. Sticky header when the table scrolls. Under 36rem container width each row becomes a card with `data-label` labels (MWG `responsive-table`). Loading shows three skeleton rows. Empty renders EmptyState inside the table region. Error renders an error Banner with retry action passed by the owner.

### ChartFrame (`chart-frame.tsx`) and chart theme (`client/lib/charts/theme.ts`)

Props `title`, `summary` (one sentence), `table: {columns, rows}`, `children` (a Recharts chart). Renders `<figure>`, `<figcaption>` with summary, the chart with `aria-hidden="true"`, and a `<details>` "Show data as a table" containing a Table. Theme sets series colours from `--chart-1` to `--chart-5`, dashed stroke for series 2 and above, axis text `--color-fg-muted` caption size with tabular figures, grid `--color-line`. States ready, loading (skeleton block), empty (EmptyState), error.

## Brand

### Wordmark (`client/components/brand/wordmark.tsx`)

Props `colourway` (`"auto" \| "jacaranda" \| "ink" \| "paper" \| "white" \| "black"`), `height`, `animated` (enables PulseDot with `pulseKey`), `title` default "Dakika". Inline SVG with `role="img"` and `<title>`. `auto` uses brand colour in light and paper in dark.

### Symbol and DotGlyph (`symbol.tsx`, `dot-glyph.tsx`)

Props `size`, `colourway`, `decorative` (adds `aria-hidden`). Symbol refuses sizes under 32 and renders DotGlyph instead.

## Ownership of data per component

| Component | Data owner |
|---|---|
| LiveCounter, ReceiptLine ticker, pause Banner | 007 |
| ReceiptLine receipt variant, Table on receipts and statements | 009 |
| MoneyDisplay values | 006 (`client/lib/money.ts`) |
| Deposit StatusBadge states | 008 |
| OtpInput status | 004 |
| Card profile | 005 |
| SiteHeader, Footer content | 003 |
| ChartFrame data | 005, 009, 012 |
