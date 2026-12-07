# Contract: Voice, tone and the copy check

**Version**: 1.1.0

## 1. Messaging hierarchy

| Level | Text | Where it appears |
|---|---|---|
| Promise | Get paid by the minute while you teach. | Home H1, OG default, app store and social bios |
| Pillar G1 | Paid during the lesson. Nobody ever owes you more than a minute. | Home, For tutors |
| Pillar G2 | Pay only for the minutes you get. If the call drops, the meter stops. | Tutor card, For students |
| Pillar G3 | Fair when someone does not show. A 10 minute deposit protects both of you. | Booking, How it works |
| Pillar G4 | Keep 100 percent of your rate. Students pay a 2.5 percent fee on top. | Pricing, For tutors |
| Proof | Every minute has a receipt line with a payment reference. | Receipts, Security |
| Tagline | Every minute, paid. | Footer, video end card |

The deposit length and fee in these lines are `DEPOSIT_MINUTES` and `HUB_FEE_PPM` from the constants registry `docs/specs/constants.md` (DR-014). Copy that shows them reads the constants, so a constant change updates the words.

## 2. Voice rules

| Rule | Do | Don't |
|---|---|---|
| Lead with the person's outcome | Get paid while you teach. | Real time micropayment streaming on Fiber. |
| Numbers, not adjectives | You keep 100 percent of your rate. | Industry leading low fees! |
| Glossary words | minutes, money, receipt, payment reference | node, channel, invoice, wallet, token |
| Honest states | Paused. Nobody is charged while paused. | Oops! Something went wrong. |
| One idea per sentence | Stop any time. | Long clauses joined by dashes or semicolons |
| Respect both sides | Fair for both of you. | Copy that treats students as the enemy |
| Calm in failure, specific in fixes | We could not complete this minute's payment. Tap Resume to try again. | Blame, jargon or error codes |
| Swahili as warmth | Karibu, Achieng. | Whole flows in Swahili for an English speaking student |
| Say what is simulated | Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value. | Implying real money or a licence |

## 3. Tone by moment

| Moment | Tone | Example |
|---|---|---|
| Minute paid | Small, warm | Paid. |
| Retrying | Calm, factual | Retrying this minute's payment. |
| Paused | Reassuring | Paused. Waiting for Amina to reconnect. Nobody is charged while paused. |
| Paused on a phone (DR-028) | Reassuring, explains why | Your phone paused this page while it was in the background. Use the call inside Dakika or a second device so the session keeps running. |
| Failure | Specific, no blame | We could not reach Amina's payment account. We will try again in a moment. |
| Empty state | Helpful, one next step | No sessions yet. Share your room link to start. |
| Receipts and fees | Formal, exact | Minute 12, $0.25, paid. Payment reference 0x3f9a...b21c. |
| Legal | Formal, plain | Each minute that has been paid is final. |
| Marketing headline | Confident, concrete | Get paid by the minute while you teach. |
| Support reply | Personal, accountable | Thanks, Brian. I checked your session and minute 7 was paid at 14:07. |

Plain punctuation. User facing copy avoids dashes, colons and semicolons as punctuation, uses sentence case, and uses digits for numbers.

## 4. Banned terms (`client/lib/brand/banned-terms.ts`)

| Term (and plurals) | Replacement | Allowed only in |
|---|---|---|
| tick | minute | Exempt contexts below |
| token, coin | money | Exempt contexts below |
| CKB | the display currency | Receipt and statement small print (exact keys below), exempt contexts |
| payment hash, hash | payment reference | Exempt contexts below |
| invoice | payment request (or remove) | Exempt contexts below |
| HTLC, TLC, keysend, preimage | remove | Exempt contexts below |
| node | payment account | Exempt contexts below |
| wallet | payment account, balance | Exempt contexts below |
| channel, liquidity | remove | Exempt contexts below |
| fund (verb for top ups) | add money | |
| deposit (for top ups) | add money | Review rule, not machine checked, because deposit is the correct word for the booking hold |
| escrow | deposit | |
| inflight, failed route | retrying, paused | |
| devnet, faucet | testnet demo | Exempt contexts below |
| crypto, cryptocurrency, blockchain, web3, on-chain, DeFi | remove | Exempt contexts below |
| stablecoin, RUSD | US dollar value | Exempt contexts below |

Scope. The rule covers every user facing screen and every email (DR-038).

Exempt contexts (DR-038 and DR-047), and nothing else.

* Operator console. Paths `client/app/ops/**` and `client/components/ops/**`.
* Sections labelled "For engineers" on `/demo-status` and in the developer portal. In messages, keys under any `engineers` namespace, for example `demo.engineers.*` and `developers.engineers.*`. In MDX, text inside a `<ForEngineers>` block, which renders the visible "For engineers" heading.
* The real versus mocked table source `client/content/demo/real-vs-mocked.ts` and its keys `demo.realVsMocked.*`, owned by 013 and rendered on `/security` and `/demo-status`.

Marketing pages such as `/technology`, legal pages and every other route are not exempt. They put technical words inside a "For engineers" section or use the glossary word.

Allowed exact strings. The receipt small print keys `receipts.smallPrint` and `statements.smallPrint`. The testnet banner sentence from DR-037 needs no exemption because it contains no banned term.

## 5. Copy check CLI

```text
pnpm --dir client check:copy [--json] [paths...]
```

* Scans `client/messages/*.json` (`en.json` first, DR-055), `client/content/**/*.mdx`, string literals and JSX text in `client/app/**/*.tsx` and `client/components/**/*.tsx`, and the email templates in `server/src/notifications/templates/**/*.tsx` owned by 010 (test files excluded). There is no `lib/copy.ts`.
* Matching. Whole word, case insensitive, plural and possessive forms, words inside URLs, code spans, `className` values and import paths ignored.
* Inline exemption. A comment `copy-allow: <term> <reason>` on the line or the line above. Reasons are required and listed in the output summary.
* Output. One line per finding, `path:line:column term "context" -> replacement`. With `--json`, an array of `{ path, line, column, term, replacement }`.
* Exit codes. `0` no findings, `1` findings, `2` configuration error.
* 002 owns the script and the term table. 001 runs it in CI on every pull request as a required check.

## 6. Token check CLI

```text
pnpm --dir client check:tokens
```

Fails on hex, `rgb()`, `hsl()`, `oklch()` colour literals, raw `font-family` stacks and raw `box-shadow` values in `client/app/**` and `client/components/**` outside `client/styles/**`, `client/lib/og/**` (OG images cannot read CSS variables) and test files. Same output and exit codes as the copy check.
