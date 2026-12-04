# Quickstart: Validate the brand identity and design system

How to prove 002 works end to end. Contracts are in [contracts/](contracts/), entities in [data-model.md](data-model.md).

## Prerequisites

* `client/` scaffolded by 001 (Next.js 16.5.0, Tailwind 4.3.5, pnpm 12.26.0, Node 26.14.0).
* `pnpm --dir client install` done.
* A phone or emulator at 360 px, a screen reader (VoiceOver or TalkBack), and Windows high contrast or Chrome's forced colours emulation.

## Scenario 1. Tokens and contrast (US1)

```bash
pnpm --dir client test lib/brand/contrast.test.ts
pnpm --dir client check:tokens
```

Expected. The contrast test lists every pair in `contracts/design-tokens.md` section 4 and passes in light and dark. The token check prints no findings. Introduce `#ff0000` in any file under `client/components/ui/` and rerun, the check exits 1 and names the file and line.

## Scenario 2. Theme from first paint (US1)

1. Set the OS to dark mode. Run `pnpm --dir client build && pnpm --dir client start`.
2. Open `/` with DevTools network throttled to "Slow 4G" and the performance panel recording.

Expected. The first frame is Night, never Paper. Native scrollbars and form controls are dark. Switching the OS to light updates the page without reload.

## Scenario 3. Fonts load without shift (US1, SC-006)

```bash
pnpm --dir client exec lhci autorun --collect.url=http://localhost:3000/ --collect.settings.preset=mobile
```

Expected. CLS at most 0.05 overall and the layout shift entries show no shift attributed to text nodes at font swap. The network panel shows two preloaded WOFF2 files totalling at most 150 KB and all fonts served from the site origin. Block the font files in DevTools, the page still reads cleanly in the fallback with tabular numbers in counters.

## Scenario 4. Gallery, every state, accessibility (US3)

```bash
pnpm --dir client dev
# open http://localhost:3000/design-system
pnpm --dir client exec playwright test tests/e2e/design-system.spec.ts
pnpm --dir client exec lhci autorun --collect.url=http://localhost:3000/design-system
```

Expected. Every component and state in `contracts/components.md` appears in light and dark panels. The Playwright suite tabs through every interactive component, opens and closes the dialog with Escape and confirms focus returns, pastes `123-456` into the code field and sees one submit, and confirms the table stacks at 360 px. Lighthouse accessibility score is 100 with zero violations. With `VERCEL_ENV=production pnpm --dir client build && pnpm --dir client start`, `/design-system` returns 404.

## Scenario 5. Live counter and pulse (US2, SC-008)

1. In the gallery's LiveCounter section press "Pay a minute" five times, then "Retry", then "Pause (presence_lost)" with "Phone hint" on, then "Resume", then "End". Also step through each of the six pause reasons once.
2. Repeat with Chrome DevTools Rendering "Emulate prefers-reduced-motion: reduce".
3. Repeat with VoiceOver or TalkBack on and "Demo speed" on, pressing "Pay a minute" four times within 30 seconds.

Expected. Each paid press rolls the totals and pulses the i-dot once. Retry, pause and resume never pulse and never change totals. Paused shows the copy for its reason, the presence pause with the phone hint adds the DR-028 sentence about the phone pausing the page, and nothing moves. No element in the gallery animates in a loop, including the busy glyph and skeletons (DR-056). Under reduced motion values change instantly and only the dot colour changes. The screen reader hears one totals announcement for the four quick presses, and one announcement for the pause.

```bash
pnpm --dir client test components/money/live-counter.test.tsx
```

Expected. Tests for "ignores repeated or lower paidMinute", "pulse key increases once per new minute" and "announces at most once per 60 seconds" pass.

```bash
pnpm --dir client test components/ui/banner.test.tsx
```

Expected. The testnet banner renders exactly "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037), has no close control and links to `/demo-status`.

## Scenario 6. States without colour (US2, SC-004)

Take a screenshot of the StatusBadge section and convert to greyscale (`magick in.png -colorspace Gray out.png`). Show it to five people.

Expected. At least four name all states correctly.

## Scenario 7. Forced colours (US1)

Chrome DevTools Rendering, "Emulate CSS media feature forced-colors: active". Visit the gallery.

Expected. Cards, inputs, badges, the focus ring and the selected card stay visible with system colours.

## Scenario 8. Copy check (US5, SC-002)

```bash
echo '{"demo":{"x":"Your wallet is ready","engineers":{"y":"Hub channel ready"}}}' > client/messages/zz-test.json
pnpm --dir client check:copy; echo "exit $?"
rm client/messages/zz-test.json
pnpm --dir client test lib/brand/banned-terms.test.ts
```

Expected. The first run prints `client/messages/zz-test.json:1:... wallet "Your wallet is ready" -> payment account, balance`, does not flag the `engineers` key (DR-038 exemption) and exits 1. The unit test covers the DR-038 exempt contexts, a failing `/technology` string outside a "For engineers" section, a failing email template string, the receipt small print key, inline exemptions and the "YouTube channel" exemption with a reason. Strings in real code live only in `client/messages/en.json` (DR-055).

## Scenario 9. Logo, favicon, manifest and link card (US4, SC-005, SC-009)

1. Open the site in Chrome, Safari and Firefox and look at the tab icon at 100 percent and 200 percent zoom.
2. On Android Chrome use "Add to home screen", then check the icon in a circular launcher mask.
3. Run `pnpm --dir client test lib/og/card.test.tsx`, which renders three inputs (short title, 90 character title, tutor variant with amount) to PNG files in `client/tests/output/`.

Expected. Tab shows the dot glyph. Home screen icon keeps the symbol inside the mask. The PNG files are 1200 by 630, under 300 KB, text wraps to at most three lines with no clipping.

## Scenario 10. Brand kit (US6)

```bash
ls client/public/brand/
```

Expected. Every file listed in `contracts/brand-assets.md` section 3 exists with the naming pattern. Open each SVG in a browser to check the colourway.

## Scenario 11. Image register (US8)

```bash
pnpm --dir client test content/brand/images.test.ts
```

Expected. The test fails a fixture record with `kind: "photo-person"`, `status: "published"` and no `consentRef`, fails one with `minor: true`, and passes the real register.
