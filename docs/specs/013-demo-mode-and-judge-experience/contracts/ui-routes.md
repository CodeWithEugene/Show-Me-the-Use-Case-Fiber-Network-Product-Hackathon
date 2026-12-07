# Contract: Demo pages and shared components

Both pages are in `client/app/(marketing)/` on `https://dakika.codewitheugene.top`, use the `demo` message namespace, and show the testnet banner. Static content is server rendered and readable with scripts off. Live parts are client islands that stop polling while the tab is hidden.

## `/demo` (entry page)

| Section | Content |
|---|---|
| Heading | "Try Dakika in two minutes" |
| What you will see | Three short steps. Open the tutor, open the student in a private window or on your phone, start a session and watch every minute get paid |
| Pairs | One `demo-pair-card` per pair. Shows tutor name, subject, rate, availability ("Free" or "In a session since 10:42") with icon and word. Buttons "Open as the demo tutor" and "Open as the demo student" (44 px). The suggested pair is first |
| Already signed in | If `/app/me` returns a user, a note "You are signed in as {name} in this browser" and the buttons open `switch-account-dialog` (native modal `<dialog>`, Cancel autofocus, "Switch this window") |
| Demo speed | "Demo speed. One minute's price is billed every {tick_seconds} seconds so you can see payments quickly. Real lessons bill once a minute." |
| Links | Room link and booking link of the suggested pair, each with a copy button. "What is real in this demo" link to `/demo-status` |
| All busy | "All demo pairs are in a session right now. Try again in a few minutes, or create your own tutor and student accounts." with a sign up link |
| Demo off | "The demo is not available right now." plus the `/demo-status` link |

## `/demo-status` (What is real in this demo)

Order of sections.

1. **Statement.** The honesty statement from `docs/5. solution/08-real-vs-mocked-and-assumptions.md` in plain words.
2. **Real versus mocked table.** `real-vs-mocked-table` from `client/content/demo/real-vs-mocked.ts` (DR-047, the same component 003 places on `/security`), responsive table with caption "What is real and what is simulated", status in words and icon (Real, Simulated, Mocked, Stretch).
3. **Try it in two minutes.** Numbered guide. Demo tutor and student emails with copy buttons, the fixed code with a copy button, the instruction to open the tutor in a normal window and the student in a private window or on a second device, because two normal windows share cookies (DR-049), starting a session, closing the student window to see the pause, opening the receipt, the optional no-show booking with the `{grace}` minute grace, and creating your own accounts (normal speed). Button "Start the demo" to `/demo`.
4. **Live status.** `live-status` island. "All systems working", "Working with problems" or "Down" with icon, plus Fiber release on the hub, ready connections, "Last minute paid 2 minutes ago", minutes paid in the last 24 hours, "Updated 10 seconds ago". Polls `/health` every 30 seconds. On failure, "Live status unavailable. Last checked {time}."
5. **For engineers.** Wrapped in 002's `ForEngineers` component, which renders the visible "For engineers" heading (DR-038). Every technical word on the page sits inside it. `engineer-snapshot` island. Hub public key (copy), fnn release, ready channels, 7 day tick success rate and median payment time for pilot and demo, paid minutes pilot and demo, a link to the raw health JSON at `https://api.dakika.codewitheugene.top/health`, the architecture in two sentences (student node to hub to tutor node, one invoice per minute, hold invoices for deposits, hub routing fee).
6. **Example payment references.** `payment-examples` island, part of the engineers content (keys under `demo.engineers.examples.*`, amounts shown in USD at the labelled demo rate with CKB alongside). Table of reference (shortened, copy), amount, minute, time. Demo account references only, never pilot references (DR-048). Each row has "Check this payment live", which shows "Paid, 25 CKB, checked just now" or the error text in a `role="status"` element next to the button.
7. **Links.** Repository, video, hosted product guide, health JSON.

## Shared components used by other features

| Component | Used by | Contract |
|---|---|---|
| `demo-account-banner.tsx` | 001's `(app)` layout when `/app/me` has `demo: true` | "You are using a shared demo account. Others may use it too, and it resets every night." Not dismissible, visible at 360 px |
| `real-vs-mocked-table.tsx` | 013's `/demo-status`, 003's `/security` | Renders `client/content/demo/real-vs-mocked.ts` (DR-047). 003 never copies rows |
| `demo-speed-label.tsx` | 007 live session, waiting room and summary, 005 tutor card for demo tutors | Icon plus "Demo speed" and a short explanation in a `popover` hint. On the tutor card, "Demo tutor. Sessions run at demo speed." |

## Catalogue namespaces

* `demo.*` plain language, the real versus mocked table included, subject to 002's banned word check (`pnpm --dir client check:copy`, owned by 002, run in CI by 001).
* `demo.engineers.*` is the only namespace with technical words, exempt by 002's rule for `engineers` namespaces and rendered only inside 002's `ForEngineers` section (DR-038).

## Accessibility and performance

* LCP element is the heading text, no images above the fold.
* Copy buttons follow the copy button pattern (named by `aria-label`, `role="status"` bubble outside the button, failure shown).
* Live status announces only when the overall status word changes.
* `/demo-status` is in 001's Lighthouse CI URL list.
