# Feature Specification: Brand identity and design system

**Feature Branch**: `002-brand-identity-design-system`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Brand identity and design system for Dakika. Positioning and messaging hierarchy, naming rules, logo system (wordmark, symbol, app icon, favicon, clear space, minimum sizes, misuse), colour system with light and dark tokens and contrast table, typography scale, spacing, radius, elevation, iconography, illustration and photography direction with consent, motion principles (the i-dot pulse per paid minute, reduced motion), voice and tone with the banned crypto word list, design tokens in the Tailwind v4 theme, a component library with every state (buttons, inputs, OTP input, money display, live counter, receipt line, status badge, banners, cards, dialog, toast, empty state, skeleton, nav, footer, tables, charts), brand kit deliverables, accessibility in design, a Figma file structure, ownership and governance."

## Context

Dakika is "the honest meter". Every minute is taught, paid and receipted. The brand has to make a stream of small payments feel calm, exact and human, never like a crypto exchange. This feature owns the name, the look, the words and the shared building blocks every other feature uses to draw a screen. It does not own any data or money logic. Components here are presentational. The feature that owns the data (for example 007 for the live counter's numbers, 006 for money formatting) wires them.

Sources this spec is built from are the brand research in `docs/_research/notes/I-brand-marketing-devplatform.md` (sections 1 and 2), the screens and copy in `docs/6. features/03-screens-and-copy.md`, the glossary in `docs/5. solution/00-glossary.md`, the constitution (principles I, III and V) and the shared conventions in `docs/specs/README.md`, the binding cross feature decisions in `docs/specs/decisions.md` (DR-028, DR-037, DR-038, DR-047, DR-055, DR-056, DR-057) and the constants registry `docs/specs/constants.md`.

### Positioning (fixed by this feature)

* **Positioning statement.** For independent tutors in Kenya who teach students abroad, Dakika is the honest meter that pays them during the lesson, minute by minute, so nobody ever owes them more than a minute. Unlike marketplaces that keep 18 to 33 percent and pay days later, tutors keep 100 percent of their rate.
* **Promise (level 1).** Get paid by the minute while you teach.
* **Proof pillars (level 2), one per guarantee.** Paid during the lesson (G1). Pay only for minutes you get (G2). Fair when someone does not show (G3). Keep 100 percent of your rate (G4).
* **Reason to believe (level 3).** Every minute has a receipt line with a payment reference. Testnet numbers are real and labelled. What is simulated is said out loud.
* **Tagline.** Every minute, paid.
* **Audience lines.** Tutors hear the promise. Students and parents hear "Pay only for the minutes you get. Stop any time." Judges and developers hear "Sixty real payments an hour, one per minute, on Fiber Network."

## User Scenarios & Testing *(mandatory)*

Scope key. **MVP** is built for the 18 December 2026 submission. **Partial** has an MVP slice now and the rest later. **Later** is specified now and built after the hackathon.

### User Story 1 - Builders style any screen from one set of brand tokens (Priority: P1) MVP

A front end builder on any feature (tutor setup, live session, receipts, marketing) picks colours, type, spacing, radius, elevation and motion from one named set of tokens. The same screen renders correctly in the light and dark theme, every text and control pair passes contrast, fonts load without the page jumping, and nobody types a raw colour value.

**Why this priority**: Every other screen in the hackathon depends on it. Without shared tokens each feature invents its own look and the product reads as unfinished, which costs the "user friendliness" judging criterion.

**Independent Test**: Render a sample screen built only with the tokens in light and dark mode at 360 px and 1280 px wide, run the automated contrast check over the token contract and an automated accessibility audit over the sample, and confirm zero failures and no visible layout shift when fonts arrive.

**Acceptance Scenarios**:

1. **Given** a device set to dark mode, **When** a visitor opens any Dakika page, **Then** the page renders in the dark theme from the first paint with no flash of the light theme.
2. **Given** the token contract, **When** the automated contrast check runs, **Then** every listed text pair meets 4.5 to 1 and every listed control boundary meets 3 to 1 in both themes.
3. **Given** a slow 4G connection, **When** a page loads, **Then** text is readable before the brand fonts arrive and the swap moves no content by more than the layout shift budget.
4. **Given** Windows high contrast (forced colours) mode, **When** a page with cards, buttons, inputs and badges renders, **Then** every boundary, focus ring and state remains visible.
5. **Given** a pull request that adds a raw hex colour to a feature component, **When** checks run, **Then** the check fails and names the file and line.

---

### User Story 2 - Tutors and students read money and session state at a glance (Priority: P1) MVP

During a live session the tutor sees "Earned {amount}. {n} minutes paid." grow once per paid minute, with the dot of the "i" in the wordmark pulsing once as each minute lands. The student sees minutes, spend and cap. Every receipt line shows time, minute number, amount, status and a payment reference that can be copied. Paid, retrying, paused and ended are always words plus icons, never colour alone. A persistent testnet banner says what is real.

**Why this priority**: The live counter is the hero of the demo video and the product. It must carry guarantee G1 visually (the number moves only for a settled minute) and principle V (state in words and icons).

**Independent Test**: In the component gallery, step a live counter fixture through waiting, live, paid, retrying, paused and ended, with reduced motion on and off, in light and dark, in greyscale, and with a screen reader. Confirm the visible number changes only on a paid event, the pulse fires once per paid event and never on retry or pause, and the screen reader hears at most one counter announcement per minute.

**Acceptance Scenarios**:

1. **Given** a live counter showing 4 minutes paid, **When** a paid event for minute 5 arrives, **Then** the amount and count roll to the new values once, the i-dot pulses once, and no other element moves.
2. **Given** the same counter, **When** a retrying event arrives, **Then** the number does not change, the status reads "Retrying this minute's payment." with the retry icon, and there is no pulse.
3. **Given** a paused session, **When** the counter renders, **Then** all motion stops, the status reads the matching paused copy, and the counter keeps the last paid values.
4. **Given** the operating system setting to reduce motion, **When** a minute is paid, **Then** the values change instantly, the i-dot changes colour without moving, and nothing scales, slides or rolls.
5. **Given** demo speed (one billed minute every few seconds), **When** four paid events arrive within one minute, **Then** the polite screen reader announcement fires once with the latest totals.
6. **Given** a greyscale screenshot of the four status badges, **When** a tester names each state, **Then** each is identifiable from its icon shape and word alone.
7. **Given** any page in the product, **When** it renders on testnet, **Then** the testnet banner shows "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037) with a link to what is real in this demo, and it cannot be dismissed.
8. **Given** a student on a phone whose browser suspended the page while it was in the background, **When** the counter shows the presence pause, **Then** the copy explains that the phone paused the page and recommends the call inside Dakika or a second device (DR-028).

---

### User Story 3 - Builders assemble flows from a complete, accessible component library (Priority: P1) MVP

A builder composes the sign in form, the cap dialog, the add money screen, the receipt table and the marketing footer from one library. Each component documents its props and draws every state (default, hover, focus, active, disabled, loading, error, empty, success where relevant) in both themes. A gallery page shows every component in every state for review and automated checks.

**Why this priority**: The core screens S2 to S14 are built during days 2 to 9 of the plan. A shared library with tested states is the cheapest way to get consistent, accessible, mobile first screens.

**Independent Test**: Open the gallery in a development build, confirm every component in the inventory renders every listed state in light and dark, complete each interactive component by keyboard only and with a touch emulator at 360 px, and run the automated accessibility audit with zero violations.

**Acceptance Scenarios**:

1. **Given** a primary button in the loading state, **When** a screen reader focuses it, **Then** it announces its label and that it is busy, and a second activation does nothing.
2. **Given** the sign in code field, **When** the user pastes "123 456" or "123-456", **Then** the field keeps "123456" and submits once when six digits are present.
3. **Given** an input left invalid, **When** the user moves focus away, **Then** a specific error message appears below it, is linked to the field and is announced, and it does not appear before the user has interacted.
4. **Given** an open dialog, **When** the user presses Escape or uses the back gesture, **Then** it closes unless it is a blocking confirmation, and focus returns to the control that opened it.
5. **Given** three toasts in quick succession, **When** they appear, **Then** at most three are visible, each is announced once, and any information in them is also available elsewhere on the page.
6. **Given** a data table on a 360 px screen, **When** it renders, **Then** rows stack into labelled cards with no horizontal page scroll.
7. **Given** a production build, **When** anyone requests the gallery route, **Then** it returns not found.

---

### User Story 4 - Everyone recognises Dakika from the logo, favicon and shared link card (Priority: P1) MVP

A student who receives a tutor's link on WhatsApp sees a clean branded preview card. A judge with twenty tabs open finds the Dakika tab from its favicon. The wordmark in the product header is the same mark that pulses in a live session.

**Why this priority**: First impressions happen in a WhatsApp preview and a browser tab. A distinctive mark plus a descriptor is also how a dictionary word like "dakika" becomes ownable.

**Independent Test**: Install the favicon set and web app manifest, open the site in desktop and mobile browsers and add it to a phone home screen, render the shared link card template with three example titles, and check sizes, clear space and contrast against the logo contract.

**Acceptance Scenarios**:

1. **Given** a browser tab strip at 16 px icon size, **When** the site is open, **Then** the favicon shows the small size variant (the dot glyph), not a scaled down detailed symbol.
2. **Given** an Android home screen with circular masks, **When** the app is added, **Then** the icon's symbol sits fully inside the maskable safe zone.
3. **Given** the shared link card template, **When** it renders the longest allowed title, **Then** the text wraps to at most three lines, never overflows, and the file is under the size budget.
4. **Given** the wordmark on a dark background, **When** it renders, **Then** it uses the approved Paper on Night colourway and keeps its clear space.

---

### User Story 5 - Every word on screen sounds like Dakika and never like crypto (Priority: P2) MVP

A builder writes copy for a new state. The voice guide gives the rule and an example for that moment (paid, paused, failure, receipt, legal). An automated check fails the build if user facing copy (screens and emails) contains a banned word such as wallet, node, channel, invoice, token or hash outside the places where it is allowed. The only exempt places are the operator console and sections labelled "For engineers" on `/demo-status` and in the developer portal (DR-038).

**Why this priority**: Principle III makes "no crypto words in new copy" a merge gate. An automated check is cheaper than reviewing every string by hand during a two week build.

**Independent Test**: Seed the copy sources with one banned word in a tutor screen string, one in a "For engineers" section, and one allowed exact string, run the check, and confirm only the first fails with file, line, term and suggested replacement.

**Acceptance Scenarios**:

1. **Given** a string "Your wallet is ready" in `client/messages/en.json`, **When** the copy check runs, **Then** it exits with failure and suggests "Your payment account is ready".
2. **Given** the word "channel" inside the "For engineers" section of `/demo-status`, **When** the copy check runs, **Then** it passes because that section is exempt (DR-038).
3. **Given** a receipt's small print showing the CKB amount, **When** the copy check runs, **Then** it passes because that exact usage is allowed.
4. **Given** the Swahili greeting "Karibu", **When** it appears in an English page, **Then** it is marked as Swahili for screen readers.
5. **Given** the word "node" on the `/technology` marketing page outside a "For engineers" section, **When** the copy check runs, **Then** it fails.

---

### User Story 6 - The team and partners use a ready brand kit outside the product (Priority: P3) Partial

The demo video, pitch deck, social profiles and a future press kit page reuse the same logo files, colours, type and card templates. Partners can download approved files.

**Why this priority**: Feature 016 needs a slide template, screenshots and a video lower third in brand. A press kit page is useful only after launch.

**Independent Test**: Download every file listed in the brand kit contract, open each at the listed size, and confirm colourways, formats and file names match.

**Acceptance Scenarios**:

1. **Given** the brand kit folder, **When** a teammate needs a logo for a slide, **Then** they find SVG and PNG files in every approved colourway with clear names.
2. **Given** the slide template, **When** 016 builds the pitch deck, **Then** title, section, statement, data and closing layouts exist in 16 by 9 with brand type and colour.
3. **Given** the press kit page (Later), **When** it ships, **Then** it offers the logo pack, a short description, approved screenshots and a contact, and nothing invented.

---

### User Story 7 - Earnings and operator charts read clearly for everyone (Priority: P3) Partial

A tutor reads earnings by week. An operator reads tick success and latency. Charts share the brand palette, never rely on colour alone, and always offer a text summary and a table.

**Why this priority**: Charts appear in Should and Could features (F30 earnings, operator metrics). A shared chart theme prevents five different chart styles.

**Independent Test**: Render the chart fixtures (bar, line, single number with sparkline) in the gallery in both themes, in greyscale and with a screen reader, and confirm series are distinguishable and the summary and table are reachable.

**Acceptance Scenarios**:

1. **Given** a two series line chart, **When** viewed in greyscale, **Then** the series differ by line style or direct labels as well as colour.
2. **Given** any chart, **When** a screen reader user reaches it, **Then** they hear a one sentence summary and can open the data as a table.

---

### User Story 8 - Imagery, Figma and governance keep the brand consistent over time (Priority: P3) Partial

The designer works in a Figma file whose variables and components use the same names as the code. Photos of real tutors appear only with signed, revocable consent. Changes to tokens or components follow one review path and a version number.

**Why this priority**: The rules are cheap to write now and prevent the most expensive brand mistakes (an invented testimonial, a photo used without consent, a token renamed in code but not in Figma). Most of the work runs after the hackathon.

**Independent Test**: Review the Figma file against the token contract names, attempt to publish a photo without a consent reference in the image register and confirm the content check fails, and walk one token change through the governance steps.

**Acceptance Scenarios**:

1. **Given** a photo in the image register with no consent reference, **When** the content check runs, **Then** it fails.
2. **Given** a tutor withdraws consent, **When** the team is told, **Then** the photo is removed from every live page within 7 days and the register records the withdrawal date.
3. **Given** a renamed token, **When** the change is proposed, **Then** the pull request updates the token file, the token contract, the Figma variables and the design system changelog together.

---

### Edge Cases

* **Long and large values.** Tutor names up to 60 characters, subjects up to 40, KES amounts up to 1,000,000.00, receipts with 240 lines (four hours), payment references of 66 characters. Text wraps or truncates in the middle with the full value available, never overflows at 360 px.
* **Zero and missing values.** A counter at zero minutes before the first paid minute shows "0 minutes paid" not a blank. A money value that is not available shows "Not available" with an icon, never "0" or "NaN".
* **Demo speed.** One billed minute every `DEMO_TICK_SECONDS` (see `docs/specs/constants.md`). Pulses may fire every few seconds, so each pulse must be short and announcements throttled to once a minute. The demo speed label must be visible.
* **Out of order or duplicate events.** If the counter receives the same paid minute twice or an older minute after a newer one, it does not move backwards or pulse twice. The component renders whatever totals the owning feature passes and pulses only when the paid minute number increases.
* **Reduced motion, reduced transparency, increased contrast, forced colours.** Each is honoured. No information depends on shadows, gradients or background images.
* **Colour vision deficiency.** Paid green, paused amber and error red differ in icon shape and wording, so deuteranopia and protanopia lose nothing.
* **Zoom and text spacing.** At 200 percent zoom and with WCAG text spacing overrides, buttons, badges and cards grow with their text and nothing is clipped.
* **Font failure.** If a brand font fails to load (blocked, offline, data saver), the metric matched fallback keeps layout and the counter stays tabular.
* **Dark mode with brand imagery.** Logos and illustrations have dark mode variants or sit on a surface with the right scheme. OG images are always rendered in the light scheme.
* **Printing.** Receipts and statements print in the light scheme with black text, without banners, navigation or motion.
* **Paste and autofill in the code field.** Spaces, dashes and a leading or trailing newline are stripped. A seven digit paste is truncated to six with a hint. Autofill from email apps on iOS and Android is not blocked.
* **Toast while a dialog is open.** Toasts are queued until the dialog closes, so they are not lost behind an inert page.
* **Slow networks.** Skeletons hold the final layout size so content does not jump when data arrives. Skeletons and busy indicators are static and never animate in a loop (DR-056).
* **Swahili words in English copy.** "Karibu" and "Asante" carry a Swahili language tag. Full Swahili and Bahasa Indonesia interfaces are later (F32), so components must tolerate text up to 35 percent longer.
* **Copy check false positives.** Words such as "channel" in "YouTube channel" are handled by an inline, reviewed exemption, and technical words for engineers go inside a labelled "For engineers" section, never by turning the check off.
* **Phone in the background.** Mobile browsers suspend a backgrounded page, which pauses the session. The pause copy says why and recommends the call inside Dakika or a second device (DR-028).
* **Logo misuse by partners.** Approved files only. No recolouring, stretching, outlines, gradients, coin shapes or lockups that imply endorsement by Nervos or Fiber.
* **Name collisions.** "Dakika" is a dictionary word in Swahili and Turkish. Search contexts always pair the name with a descriptor.

## Requirements *(mandatory)*

### Functional Requirements

**Positioning, naming and voice**

- **FR-001**: The brand MUST publish one positioning statement, one promise, four proof pillars mapped to G1 to G4, one tagline and audience lines (tutors, students and parents, judges and developers), and every public headline MUST trace to one of these levels.
- **FR-002**: The product name MUST be written "Dakika" in sentences and only as the lowercase wordmark in the logo. It MUST NOT be written in capitals in prose, combined into new product names other than "Dakika for developers" (and "Dakika for Teams" later), or used without the descriptor "pay by the minute tutoring" in page titles, store listings and social bios.
- **FR-003**: The voice guide MUST define rules with a do and a don't example for each moment. Paid, paused, retrying, failure, empty state, receipts and fees, legal, marketing headline and support reply. Tone MUST be small and warm for a paid minute, reassuring during a pause, formal and precise on receipts, fees and legal pages.
- **FR-004**: Swahili MAY be used only as warmth ("Karibu, {name}." on tutor home, "Asante" on receipts), never for whole flows in the English interface, and every Swahili word in English copy MUST be marked with the Swahili language tag.
- **FR-005**: The vocabulary MUST follow the glossary. A banned term list MUST define, for each term, the replacement and the only contexts where it is allowed (at minimum tick, token, coin, CKB, payment hash, hash, invoice, HTLC, TLC, node, wallet, channel, liquidity, fund as a verb for top ups, escrow, inflight, failed route, devnet, faucet, crypto, blockchain, web3, on-chain, stablecoin, keysend, preimage).
- **FR-006**: An automated copy check MUST scan every user facing copy source (the interface messages in `client/messages/en.json`, MDX content, component text and the email templates) and fail with file, line, term and suggested replacement when a banned term appears outside its allowed contexts. Allowed contexts MUST be limited to those in DR-038, the operator console and sections labelled "For engineers" on `/demo-status` and in the developer portal, plus the real versus mocked table source owned by 013 (DR-047) and exact approved strings such as the receipt small print. Inline exemptions MUST carry a reason and be visible in review.
- **FR-007**: Money copy MUST always show a currency (code or symbol), MUST label amounts converted with the demo exchange rate as approximate and as a demo rate, MUST NOT use "free", "guaranteed income" or superlatives without proof, and MUST use the exact screens doc strings for counters, pauses and deposits. The testnet banner MUST read exactly "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037).

**Logo system**

- **FR-008**: The wordmark MUST be the lowercase word "dakika" set in the display family with custom spacing, delivered as outlined vector paths, with the dot of the "i" as a separate shape so it can change colour and pulse in the product.
- **FR-009**: The symbol MUST be the minute slice (a circle with one minute marked from the twelve o'clock position, drawn with an optical minimum angle so it stays visible) for use at 32 px and above, plus a small size variant (the dot glyph, a Paper dot on a Jacaranda rounded square) for 16 to 31 px.
- **FR-010**: Approved colourways MUST be limited to Jacaranda on Paper, Paper on Jacaranda, Ink on Paper, Paper on Night, and one colour black and one colour white. The i-dot MAY change to Paid green only during the paid minute pulse.
- **FR-011**: Clear space MUST be at least twice the i-dot diameter on every side of the wordmark and one quarter of the symbol width around the symbol. Minimum sizes MUST be 72 px (20 mm in print) wordmark width, 32 px for the minute slice and 16 px for the dot glyph.
- **FR-012**: The guidelines MUST show misuse examples, at minimum recolouring outside the approved colourways, stretching, rotating, outlines, shadows, gradients, placing on busy photos without a scrim, capitalised wordmarks, coin or currency shapes, M-Pesa green, animating other than the approved pulse, and lockups that imply endorsement by Nervos, CKB or Fiber Network.
- **FR-013**: The product MUST ship a favicon set (vector icon, 32 and 16 px raster fallback), an Apple touch icon at 180 px, web app manifest icons at 192 and 512 px, and a maskable 512 px icon whose symbol stays inside the central 80 percent safe zone.

**Colour**

- **FR-014**: The colour system MUST define primitives (the research palette) and semantic tokens (background, surface, raised surface, sunken surface, text, muted text, line, border, brand, brand strong, brand tint, on brand, paid, paid tint, on paid, paused, paused tint, error, error tint, on error, highlight, focus) with a light and a dark value for each.
- **FR-015**: Every text and background pair in the token contract MUST meet 4.5 to 1, every control boundary, focus indicator and meaningful icon MUST meet 3 to 1 against adjacent colours, in both themes, and an automated test MUST fail when a token change breaks a listed pair.
- **FR-016**: Paid green MUST be used only for money arriving or paid (counter, paid ticks, paid badge). Error red only for errors. Jacaranda for brand and primary actions. Ochre only for highlights and illustration. M-Pesa green and neon or gradient brand surfaces MUST NOT be used.
- **FR-017**: The theme MUST follow the operating system light or dark preference from the first paint without a flash of the other theme. Native controls and scrollbars MUST follow the theme. A section of a page MUST be able to force one scheme (for example a dark live session panel on a light page) without breaking text and background pairs.
- **FR-018**: In forced colours mode every boundary, focus indicator, badge and selected state MUST remain visible through borders or outlines using system colours.

**Typography**

- **FR-019**: Three families MUST be used, Bricolage Grotesque for display and the wordmark, Inter for interface, body and numerals, JetBrains Mono for payment references, codes and API keys. All MUST be served from Dakika's own origin, subset to Latin and Latin Extended, and shipped with their licence files.
- **FR-020**: A named type scale MUST cover display, three headings, large body, body, small body, caption, label, mono and two counter sizes, using relative units so user font size settings apply. Fluid sizes MUST keep their maximum within 2.5 times their minimum.
- **FR-021**: Every number that changes in place or lines up in columns (counters, money, tables, receipt lines, timers) MUST use tabular, lining figures.
- **FR-022**: Text MUST render immediately in a metric matched fallback while fonts load, and the font swap MUST NOT shift layout beyond the budget in SC-006. Running text MUST be capped at about 70 characters per line.

**Spacing, radius, elevation and layout**

- **FR-023**: Spacing MUST use a 4 px base scale with named steps. Radius MUST use named steps (small, medium, large, extra large, full) with one assigned use each. Elevation MUST have four levels, each paired with a visible border so meaning survives when shadows are removed.
- **FR-024**: Layout MUST work from 360 px wide, use content width tokens (prose, content, wide), and components whose layout depends on their own width (cards, money display, live counter, fee calculator, tables) MUST adapt to their container rather than the viewport.

**Iconography, illustration and photography**

- **FR-025**: Icons MUST come from one outline set (Lucide) at one stroke width, in three sizes (16, 20, 24 px). Decorative icons MUST be hidden from assistive technology, and an icon MUST NOT be the only carrier of meaning.
- **FR-026**: A fixed mapping MUST assign one icon and one word to each money and session state (live, paid, retrying, paused, ended, deposit held, deposit paid to tutor, deposit returned), with shapes distinct enough to tell apart in greyscale.
- **FR-027**: Illustration MUST be sparse flat shapes built from the minute slice and the sixty tick ring in Jacaranda, Ochre and Paper. Crypto clichés (coins, rockets, lightning, chains, neon on black, glass tokens, hexagon meshes) and generic Africa imagery (map silhouettes, kente as decoration, savannah sunsets, poverty or "helping" imagery) MUST NOT be used.
- **FR-028**: Photography MUST show real tutors (natural light, home or shared workspace, competence over gratitude). A photo of a person MUST NOT be published without a signed, revocable consent reference in the image register covering the scope of use. Photos of minors MUST NOT be used in marketing. Stock images of people MUST NOT be presented as Dakika users. On withdrawal of consent the image MUST be removed from live pages within 7 days.

**Motion**

- **FR-029**: Motion tokens MUST define durations (fast 150 ms, base 200 ms, slow 250 ms, pulse 600 ms, roll 400 ms) and two easings. Interface transitions MUST use 150 to 250 ms. Nothing MAY loop or auto play continuously, including loaders, spinners, skeletons and the live indicator (DR-056). Confetti, coin showers and celebratory bursts MUST NOT be used.
- **FR-030**: The i-dot pulse MUST fire exactly once when a new paid minute is confirmed, MUST NOT fire on retry, pause, resume, cap warning or a repeated event, MUST stop entirely while paused or ended, and MUST NOT exceed three flashes per second under any speed.
- **FR-031**: With reduced motion requested, nothing MAY move, scale, slide or roll. Values change instantly, the i-dot pulse is replaced by a colour change (DR-056), and colour or opacity changes remain so state changes are still perceivable. Every element MUST end in its final visible state.
- **FR-032**: Cross page transitions MAY be used only as a progressive enhancement that is off under reduced motion and never delays navigation.

**Design tokens**

- **FR-033**: All tokens MUST live in one source consumed by every client screen and by the utility classes, with names identical to the token contract. Feature code MUST NOT use raw colour values, raw font stacks or raw shadow values, and a check MUST report violations.
- **FR-034**: The component library's base variables MUST map to Dakika semantic tokens so generated library components inherit the brand without per component overrides.

**Components** (props and states are in `contracts/components.md`)

- **FR-035**: Buttons MUST offer primary, secondary, ghost, destructive and link variants, with default, hover, focus visible, pressed, disabled and loading states, optional leading or trailing icon, icon only with an accessible name, and a touch target of at least 44 by 44 px.
- **FR-036**: Inputs MUST cover text, email, money amount (decimal keypad, currency affix), select, textarea, checkbox, radio group and switch, each with a visible label above, optional hint above the field, default, hover, focus, filled, invalid after interaction, disabled and read only states, and an error message linked to the field.
- **FR-037**: The one time code input MUST be a single field for six digits with numeric keypad and one time code autofill, MUST strip spaces and dashes on paste, MUST submit once when six digits are present, and MUST show verifying, wrong code, expired code, too many attempts and resend cooldown states.
- **FR-038**: The money display MUST render a pre formatted amount from the money module with currency, optional secondary amount (for example the CKB small print on receipts), an approximate and demo rate label when applicable, sizes from caption to counter, a not available state and a loading state, and an accessible label that reads naturally ("15 US dollars").
- **FR-039**: The live counter MUST render tutor and student variants with waiting, live, retrying, paused (one copy per pause reason owned by 007, `presence_lost`, `cap_reached`, `low_balance`, `payment_failed`, `preflight_failed`, `service_interrupted`), cap warning and ended states using the screens doc copy, MUST show the phone background hint with a presence pause on phones (DR-028), MUST change its visible totals only when the owning feature passes a higher paid minute number, MUST show a demo speed label when applicable, and MUST announce totals politely at most once per minute.
- **FR-040**: The receipt line MUST show local time, minute number, amount, status and payment reference (monospaced, middle truncated, full value on demand, copy button with confirmation), with paid, retrying, deposit applied and newly added states, and a print style.
- **FR-041**: The status badge MUST render live, paid, retrying, paused, ended, deposit held, deposit paid to tutor and deposit returned, each with the mapped icon and word, in a compact and a regular size.
- **FR-042**: Banners MUST include the testnet banner (persistent, not dismissible, on every page while on testnet, with the exact DR-037 sentence, linking to the real versus mocked table on `/demo-status`), the demo speed banner, the session pause banner, and info, success, warning and error banners. Error banners MUST be announced immediately and others politely.
- **FR-043**: Cards MUST include a base card, a link card with a single focusable target, a stat card, a guarantee card and a profile card shell, with hover, focus within and selected states, and layouts that adapt to their container.
- **FR-044**: Dialogs MUST use the platform's modal dialog, be named by their heading, put initial focus on the primary or the safe control, close on Escape and back gesture unless blocking, return focus to the opener, prevent page scroll behind them, and fill the screen height on narrow screens.
- **FR-045**: Toasts MUST appear in the top layer, announce their text once, auto dismiss after 6 seconds except errors which persist until closed, stack at most three, be queued while a dialog is open, and never be the only place information or an action is available.
- **FR-046**: Empty states MUST include an icon, a title, one sentence of help and at most one primary action, with variants for no sessions, no students, no receipts, no bookings and no results.
- **FR-047**: Skeletons and busy indicators MUST reserve the final layout size, be static (no shimmer, pulse or rotation loop, DR-056), and expose a busy state with a hidden "Loading" label.
- **FR-048**: Navigation MUST include a site header (logo, links, sign in, one primary action, a mobile menu that is keyboard and screen reader operable), an app header slot for product areas, a skip link to main content, and a current page indicator not based on colour alone.
- **FR-049**: The footer MUST provide column groups, the legal links owned by 014, the "What is real in this demo" link, the testnet statement and the licence line, and stack to one column at 360 px.
- **FR-050**: Tables MUST have a caption, column headers, right aligned tabular numbers, a sticky header on long tables, a stacked labelled layout on narrow containers, and empty, loading and error states.
- **FR-051**: Charts MUST use the chart palette, distinguish series by more than colour, include a one sentence text summary and an accessible data table, and use tabular figures on axes.
- **FR-052**: Every component MUST be shown in every listed state in both themes on the gallery page `/design-system`, available in development and preview builds only and not found in production.

**Accessibility in design**

- **FR-053**: Every component and token MUST meet WCAG 2.2 AA, including focus visible with a 3 to 1 indicator, keyboard operation, 44 px touch targets, reflow at 320 px, text resize to 200 percent and text spacing overrides without loss.
- **FR-054**: Each page MUST have at most one polite and one assertive live region managed centrally, and money values MUST have accessible names that read currency and amount naturally.

**Brand kit**

- **FR-055**: A brand kit MUST provide the wordmark, symbol and dot glyph in every approved colourway as SVG and PNG (512, 1024 and 2048 px wide), named by a fixed pattern.
- **FR-056**: A shared link card template MUST render 1200 by 630 px images from text inputs (eyebrow, title, optional subtitle, optional amount), always in the light scheme, under 300 KB, used by 003 for pages and tutor links and available to 005, 007, 008 and 011.
- **FR-057**: Social profile assets MUST include a 400 px avatar and banners for X (1500 by 500) and LinkedIn (1584 by 396).
- **FR-058**: A 16 by 9 slide template MUST provide title, section, statement, two column, data, screenshot and closing layouts for 016.
- **FR-059** (Later): A press kit page MUST offer the logo pack, boilerplate description, approved screenshots and a press contact, and nothing invented.

**Figma and governance**

- **FR-060**: The Figma file MUST mirror the code. Variable collections and component properties MUST use the token and prop names in the contracts, with light and dark modes.
- **FR-061**: Governance MUST name owners (brand, tokens, components, copy), define one change path (proposal, review by the owner, update of code, contract, Figma and changelog in one pull request), version the design system with semantic versioning, and deprecate tokens for one minor version before removal.
- **FR-062** (Later): Before any public launch beyond the hackathon, the name MUST pass Kenyan (KIPI classes 9, 36, 41, 42), WIPO, USPTO, EUIPO and UK trademark searches, with the fallback names recorded in research.

### Key Entities *(include if feature involves data)*

* **Colour primitive and semantic colour token.** Named colour values and the light and dark pair each semantic role resolves to.
* **Type style, spacing step, radius step, elevation level, motion token, layout token.** Named design values with one assigned use each.
* **State mapping.** One money or session state with its icon, word, colour token and screen reader text.
* **Component specification.** A component's props, variants, states and accessibility contract.
* **Logo asset and brand asset.** A logo or template file with colourway, size, format and allowed uses.
* **Banned term.** A word that must not appear in user facing copy, with its replacement and allowed contexts.
* **Image record.** A photo or illustration with its source, licence or consent reference, scope and status.
* **Design system release.** A version with date and the changes it contains.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 percent of text and control pairs in the token contract meet WCAG 2.2 AA in both themes, verified automatically on every change.
- **SC-002**: Zero banned terms appear in user facing copy outside allowed contexts at the feature freeze (12:00 Nairobi, 17 December, DR-050).
- **SC-003**: The gallery shows 100 percent of inventory components in 100 percent of listed states in both themes, with zero automated accessibility violations and an accessibility score of 100.
- **SC-004**: At least 4 of 5 people shown greyscale screenshots of the live counter correctly name the paid, retrying, paused and ended states.
- **SC-005**: At least 4 of 5 people find the Dakika tab among ten open tabs from its favicon within 5 seconds.
- **SC-006**: Font loading adds no more than 0.01 to cumulative layout shift on the home page, and all preloaded fonts together weigh no more than 150 KB.
- **SC-007**: Zero raw colour values appear in feature components at the feature freeze.
- **SC-008**: With reduced motion on, zero elements move on the live session and home pages, and with it off, the i-dot pulses exactly once per paid minute across a 10 minute recorded session.
- **SC-009**: Every shared link card produced from the template is under 300 KB and renders a large preview in WhatsApp on Android and iOS.
- **SC-010**: A teammate new to the codebase can build a new screen state using only the gallery and contracts, without asking for a colour, size or word, in under 30 minutes.

## Assumptions

* The logo concepts in the research are directions, not final art. The designer (role D) produces final vectors on day 1 within the rules here.
* The minute slice cannot show a literal 6 degree wedge at small sizes, so the symbol uses an optical minimum angle at 32 px and above and the dot glyph below, which keeps the "one minute" idea honest without unreadable detail.
* No looping animation at all, which is stricter than the research's "nothing loops except the live indicator", so the live session needs no pause control under WCAG 2.2.2.
* The theme follows the operating system preference. A manual theme switch is later and would be stored by 004 as an account preference.
* Sign in codes arrive by email (004), so the code field does not use the SMS one time code API, only autofill hints.
* Money formatting is owned by 006 in the client money module. Components here receive formatted values and never convert shannons.
* Fiber and Nervos names appear only as text badges ("Built on Fiber Network") until Nervos brand guidance allows the logo, never as a logo lockup (DR-057).
* User interface strings live in `client/messages/en.json` through next-intl (DR-055). There is no `lib/copy.ts`.
* The real versus mocked table has one source, `client/content/demo/real-vs-mocked.ts`, owned by 013 (DR-047). The testnet banner links to it and this feature only styles it.
* The canonical public origin is `https://dakika.codewitheugene.top` and email comes from `noreply@dakika.codewitheugene.top`, as set in `docs/specs/README.md`.
* Figma Starter plan is enough during the hackathon. The code token file is the source of truth and Figma mirrors it by hand.
* Photos of real tutors arrive only after the pilot (13 December) and only with signed releases. Until then imagery is the symbol, tick ring and product screenshots.
