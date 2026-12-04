# Quickstart: Validate the marketing website

Runnable checks that prove 003 works. Page details are in [contracts/routes.md](contracts/routes.md), SEO in [contracts/seo-and-og.md](contracts/seo-and-og.md), integrations in [contracts/integrations.md](contracts/integrations.md).

## Prerequisites

* 001 scaffold and 002 tokens and components merged.
* `pnpm --dir client install`.
* For live data, the server running locally or `NEXT_PUBLIC_API_URL=https://api.dakika.codewitheugene.top`.
* An Android phone with WhatsApp and an iPhone with WhatsApp for preview checks.

## Scenario 1. Content and calculator tests (US2, SC-005, SC-007)

```bash
pnpm --dir client test lib/fee-calculator.test.ts content/site
```

Expected. All seven vectors and every parsing vector in `contracts/fee-calculator.md` pass. Content tests pass for the real content and fail for fixtures with a claim older than 90 days, a published testimonial without `consentRef`, a testimonial collected before 2026-12-13, a team member without `agreedOn`, an unknown related slug, and a `live` page without a route.

## Scenario 2. Home and For tutors on a slow phone (US1, SC-001)

```bash
pnpm --dir client build && pnpm --dir client start
pnpm --dir client exec lhci autorun --collect.url=http://localhost:3000/ --collect.url=http://localhost:3000/tutors --collect.settings.preset=mobile
```

Expected. Performance at least 90, accessibility 100, SEO 100, LCP under 2.5 s, CLS under 0.1, JavaScript and transfer within research D18. The LCP element is the H1. Manually at 360 px, the H1, sub headline and both buttons are visible without scrolling. "Start teaching" goes to `/signin?as=tutor&next=/tutor/setup`.

## Scenario 3. Live minutes counter states (US1)

1. With the stats endpoint returning a count, open `/`. Expected. Label, number, as of time in your time zone, verify link.
2. Stop the server (or point `NEXT_PUBLIC_API_URL` to an unreachable host), wait 60 seconds, reload. Expected. Page renders at full speed, the number is replaced by the unavailable copy.
3. With a fresh database (count 0). Expected. "First sessions coming" copy, no number.

## Scenario 4. Calculator in the browser (US2, SC-004)

1. On `/pricing` type `1,950`, choose KES. Expected. 32.50 a minute, student pays 1,998.75, you receive 1,950.00, deposit 325.00, Preply 1,306.50 to 1,599.00, PayPal to M-Pesa about 1,891.50 if paid, sources with dates under the table.
2. Type `abc`, tab away. Expected. Field error after leaving the field, last valid results kept.
3. Choose USD, type `31`. Expected. Testnet cap note appears.
4. Disable JavaScript, reload. Expected. The USD 15 worked example and the comparison table read fully.
5. With VoiceOver or TalkBack, type a new rate. Expected. One announcement after typing stops.

## Scenario 5. Trust paths (US3, SC-008)

From `/`, `/pricing` and `/help/fees`, reach the real versus mocked table. Expected. At most two clicks (footer "What is real in this demo" or header "Security"). The table on `/security` is 013's component over `client/content/demo/real-vs-mocked.ts` and matches `/demo-status` row for row. Every legal link in the footer returns 200.

## Scenario 6. SEO files and metadata (US4)

```bash
curl -s http://localhost:3000/sitemap.xml | head -40
curl -s http://localhost:3000/robots.txt
curl -s http://localhost:3000/pricing | grep -E '<title>|rel="canonical"|og:image|application/ld\+json'
```

Expected. Sitemap lists only live marketing and published help URLs on `https://dakika.codewitheugene.top`. Robots matches the production block when `VERCEL_ENV=production`, else disallows all. Pricing has a unique title, canonical, absolute OG image and Service JSON-LD. On a Vercel preview, `curl -sI <preview-url>/ | grep -i x-robots-tag` shows `noindex`.

## Scenario 7. Tutor link previews in WhatsApp (US4, SC-006)

```bash
curl -s -o /tmp/og.png -w '%{http_code} %{size_download} %{content_type}\n' https://dakika.codewitheugene.top/og/tutor/<demo-tutor-slug>
curl -s -o /dev/null -w '%{http_code}\n' https://dakika.codewitheugene.top/og/tutor/does-not-exist
```

Expected. `200`, under 300000 bytes, `image/png`, 1200 by 630 showing name, subject, rate an hour and the testnet note. Unknown slug returns 200 with the generic card. Paste `https://dakika.codewitheugene.top/r/<demo-tutor-slug>` into WhatsApp on Android and iOS for five demo tutors. Expected. Large preview cards. Change a tutor's rate, share again with a new `v`, the new rate shows.

## Scenario 8. Help, contact, about (US6)

Open `/help` and every article. Expected. Eleven articles grouped by topic, breadcrumbs, updated dates, related links. The deposit article matches the S7 copy and 014's policy text. `/help/nope` shows the 404 with the article list. On `/contact`, each `mailto:` opens the right address. Send a test email to each address, including `hello@`, and confirm Cloudflare Email Routing delivers it to the team inbox before the addresses go live (DR-053).

## Scenario 9. Waitlist (US7)

```bash
pnpm --dir client exec playwright test tests/e2e/marketing.spec.ts -g waitlist
```

Expected. 015's form is placed on `/waitlist` and `/tutors`. Valid sign up shows "Check your email to confirm". Same email again shows the same message. Unticked consent shows the field message. Offline (route aborted) keeps the input and shows the retry message. Honeypot filled shows the same message but 015 records nothing. With JavaScript disabled `/waitlist` shows the `hello@` note. The confirmation page itself is tested by 015.

## Scenario 10. Navigation, errors and accessibility (FR-001 to FR-004, FR-029, FR-030, FR-038)

```bash
pnpm --dir client exec playwright test tests/e2e/marketing.spec.ts
```

Expected. Keyboard only, the skip link is first, the mobile menu opens and closes with Enter and Escape at 360 px, focus is visible throughout. Every header and footer link returns 200. `/does-not-exist` returns status 404 with the branded page. A forced server error on a test route shows the 500 page with a request id and no stack trace. At 200 percent zoom and 320 px nothing scrolls sideways. With reduced motion the hero card is static.

## Scenario 11. Copy and claims review before the feature freeze (SC-007)

```bash
pnpm --dir client check:copy
pnpm --dir client test content/site
```

Expected. No banned terms anywhere except inside the sections labelled "For engineers" on `/technology`. The footer and banner show the DR-037 testnet wording and the text only "Built on Fiber Network" badge. Every number on every page traces to a claim with a source and date. No testimonial, logo or partner without consent or agreement.

## Scenario 12. Analytics hand off (FR-040)

Open `/` and `/pricing` with the browser network panel filtered to `stats.dakika.codewitheugene.top`. Press "Start teaching". Expected. One `cta_clicked` event with `cta` `i_teach` and a `placement`, no email, slug or free text in any payload. Open `/ops` signed in as an operator. Expected. No request to the analytics host.
