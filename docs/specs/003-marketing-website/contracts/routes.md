# Contract: Marketing routes and pages

Origin `https://dakika.codewitheugene.top`. All pages below live in `client/app/(marketing)/` and share the marketing layout (testnet banner, skip link, header, `main`, footer). Rendering is static unless noted. Titles use the template `%s | Dakika, pay by the minute tutoring` and must fit 60 characters (shorter forms below where needed). Copy outlines are English defaults stored in `client/messages/en.json` under the `marketing` namespace (DR-055). Strings quoted from `docs/6. features/03-screens-and-copy.md` must stay identical.

## Global chrome

**Header.** Wordmark (link home, name "Dakika home"). Links For tutors `/tutors`, How it works `/how-it-works`, Pricing `/pricing`, Security `/security`, Help `/help`, and when live For students `/students`, Developers `/developers`. Right side "Sign in" (`/signin`) and primary "Start teaching" (`/signin?as=tutor&next=/tutor/setup`). Under 768 px a "Menu" button opens the popover panel.

**Footer.**

| Group | Links |
|---|---|
| Product | For tutors, For students (when live), How it works, Pricing, Security, Technology |
| Company | About, Stories (when live), Contact, Press (later) |
| Help | Help centre, What is real in this demo (`/demo-status`), Try the demo (`/demo`) |
| Developers | Developers (`/developers`, when live), GitHub repository |
| Legal | Terms `/legal/terms`, Privacy `/legal/privacy`, Cookies `/legal/cookies`, Acceptable use `/legal/acceptable-use`, Deposits and refunds `/legal/deposits-and-refunds`, Safeguarding `/legal/safeguarding` |

Notes row. "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037) "Built on Fiber Network." (text only, no Fiber logo, DR-057) "Every minute, paid." "Code released under the MIT licence." "© 2026 Dakika."

Contact addresses appear in the footer and on `/contact` only after Cloudflare Email Routing delivers each to the team inbox (DR-053).

## `/` Home (MVP)

| Item | Value |
|---|---|
| Purpose | Convert tutors, reassure students, route judges to proof |
| Title | Dakika, get paid by the minute while you teach (full title, no template) |
| Description | Students anywhere pay you live, every minute. Keep 100 percent of your rate. Nobody ever owes you more than a minute. |
| OG headline | Get paid by the minute while you teach. |
| Primary CTA | Start teaching (`cta: i_teach`, `placement: hero`) |
| Secondary | I'm a student (`#students`, `cta: im_student`), text link "Judging? Try it in 2 minutes" (`/demo`, `cta: try_demo`) |
| Data | Public stats (revalidate 60 s) |
| Structured data | Organization, WebSite |

Sections and copy outline.

1. **Hero.** H1 "Get paid by the minute while you teach." Sub headline (screens doc S1) "Your students anywhere in the world pay you live, every minute. You keep 100 percent of your rate, and students pay a small 2.5 percent fee. Nobody ever owes you more than a minute." Buttons. Hero session card (Illustration label, plays once, Replay, no loop, DR-056).
2. **Proof strip.** "Minutes paid on Fiber testnet so far" {n} "as of {time}" with link "How to check a payment" (`/technology#verify`). Badges as text. Hidden number states per spec FR-007.
3. **How it works in three steps.** "1. Set your rate. 2. Share your link. 3. Watch your earnings tick up while you teach." Link "See a full session" (`/how-it-works`).
4. **The four guarantees.** Cards G1 to G4 with the pillar lines from 002 `voice-and-copy.md`.
5. **Fee calculator (compact).** Rate and currency in, per minute, student pays, you receive. Link "Compare with other platforms" (`/pricing`).
6. **For students and parents** (`id="students"`). "Pay only for the minutes you get. Stop any time." Cap, receipts, safeguarding summary, "Ask your tutor for their Dakika link." Link "Try the demo" (`/demo`).
7. **Testimonials.** Only when consented quotes exist.
8. **Closing CTA band.** "Your next lesson can pay you as you teach." Start teaching.

## `/tutors` For tutors (MVP)

| Item | Value |
|---|---|
| Purpose | Make the tutor case in detail and capture not ready tutors |
| Title | For tutors |
| Description | Keep 100 percent of your rate, get paid during every lesson, and protect your time from no-shows. |
| OG headline | Keep 100 percent. Get paid during the lesson. |
| Primary CTA | Start teaching (`cta: i_teach`, `placement: hero`) |

Sections. 1 Hero "Teach. Get paid every minute." 2 Keep 100 percent (G4) with the fee on top sentence. 3 Paid during the lesson, never owed more than a minute (G1). 4 No-show deposit (G3), screens doc S7 wording, `DEPOSIT_MINUTES`. 5 Share on WhatsApp, the room link and booking link. 6 Earnings example in KES (1,950 an hour, 32.50 a minute, a 45 minute lesson pays 1,462.50 during the lesson). 7 Get ready in three steps, "usually takes a minute or two". 8 Testnet note "During the testnet demo no real money moves. Real payouts to M-Pesa come with a licensed partner." 9 015's waitlist form, `placement="section"`, heading "Tell me when real money is live" (when 015 is live). 10 FAQ links to help articles.

## `/students` For students and parents (Later, home section in hackathon)

Title For students and parents. Description "Pay your tutor only for the minutes you get. Set a cap, stop any time, and keep a receipt for every minute." Sections, why per minute is fair (G2), the spending cap ("Stop me at {amount}, including fees"), stop any time, receipts and payment references, deposits for booked lessons (G3), safeguarding and minors (parent controlled accounts, link `/legal/safeguarding`), how to start (ask your tutor for their link). Primary CTA "Try the demo" (`/demo`).

## `/how-it-works` How it works (MVP)

| Item | Value |
|---|---|
| Purpose | Walk through a session end to end, including failure cases |
| Title | How it works |
| Description | Set a rate, share a link, and get paid each minute. See what happens if a call drops or someone does not show. |
| OG headline | One payment a minute, while you teach. |
| Primary CTA | Start teaching |

Sections. 1 Set your rate (per hour and per minute). 2 Share your room or booking link. 3 Before the session (preflight "Checking the connection to {tutor}'s payment account", student cap). 4 The live meter (paid at the end of each minute, partial last minute free, counter copy from S9). 5 If the call drops (presence pause copy, nobody is charged, resume). 6 If a payment fails (retrying copy, failure pause copy). 7 Ending and the receipt (summary and receipt lines). 8 Booking and the deposit (S7 before and after copy). 9 Compact calculator and link to Pricing. Screenshots from the real app once screens exist (day 9), with alt text.

## `/pricing` Pricing (MVP)

| Item | Value |
|---|---|
| Purpose | Show fees as arithmetic and compare honestly |
| Title | Pricing and fees |
| Description | Tutors keep 100 percent of their rate. Students pay a 2.5 percent fee on top. Compare with marketplaces and PayPal. |
| OG headline | Tutors keep 100 percent. Students pay 2.5 percent on top. |
| Primary CTA | Start teaching |
| Structured data | Service with an Offer describing the 2.5 percent fee |

Sections. 1 Hero with the two sentence model. 2 Full fee calculator (contract `fee-calculator.md`). 3 Comparison table for the entered rate (Preply 33 to 18 percent, PayPal to M-Pesa about 3 percent if paid, Dakika 100 percent) with when paid and risk rows, sources and checked dates under the table. 4 Who pays what (tutor pays Dakika nothing now, student pays the fee on top as part of each minute, deposit rule, production cash out about 1 percent estimate). 5 Testnet note. 6 Help links (fees, currencies and the demo rate).

## `/security` Security and trust (MVP)

| Item | Value |
|---|---|
| Purpose | Earn trust with plain facts and admitted limits |
| Title | Security and trust |
| Description | How Dakika protects tutors and students, what is real in this testnet demo, and who holds the keys. |
| OG headline | Honest by default. |
| Primary CTA | Try the demo (`/demo`) |

Sections. 1 The four guarantees as promises with how each is kept. 2 Bounded authority ("A session can only pay the agreed tutor, at the agreed rate, up to the student's cap. One payment per minute, never twice."). 3 Who holds the keys ("In this testnet build Dakika hosts the payment accounts for tutors and students, so we hold their keys. That is custodial. Our production design moves keys to your own device."). 4 What is real in this demo (013's `real-vs-mocked-table.tsx` over `client/content/demo/real-vs-mocked.ts`, DR-047, link to `/demo-status`). 5 Your data (summary, link to privacy). 6 Report a problem (security contact, `/legal/responsible-disclosure` and `/.well-known/security.txt` from 014, safeguarding contact, `/report`).

## `/technology` Why Fiber (MVP short)

| Item | Value |
|---|---|
| Purpose | Technical story for judges and developers |
| Title | Technology, why Fiber Network |
| Description | Sixty real payments an hour, one each minute. How Dakika uses Fiber Network to pay tutors live and hold fair deposits. |
| OG headline | Sixty real payments an hour, one per minute. |
| Primary CTA | See the evidence (repository README evidence section) |

Sections. 1 The problem in numbers (60 payments an hour per session), glossary words only. Sections 2 to 7 sit under a visible "For engineers" heading, the only place on the marketing site where banned words may appear (constitution III, DR-038), each term explained in plain words on first use. The heading is 002's `ForEngineers` component and the strings sit under `marketing.technology.engineers.*` so 002's copy check exempts exactly them. 2 Why a payment channel network (Fiber on CKB, off chain, instant, cents of cost). 3 How a minute is paid (student payment account to hub to tutor payment account, one invoice per minute). 4 Deposits as hold invoices (settled at minute 10 or on a student no-show, released otherwise, DR-021). 5 Revenue as a routing fee (`HUB_FEE_PPM`). 6 Architecture diagram (SVG with `<title>` and a text description list). 7 Versions and evidence (fnn 0.10.1, testnet, health endpoint `https://api.dakika.codewitheugene.top/health`, `#verify` how to check a payment reference). 8 Real versus mocked summary from 013's single source (DR-047). 9 For developers (link `/developers` when live).

## `/about` About (MVP short)

Title About Dakika. Description "Why we are building per minute pay for Kenyan tutors, and who we are." Sections mission, why Kenya (tutors teaching abroad, late and missing payments, with claims), team (only agreed members), built for the Show Me the Use Case hackathon, open source. Primary CTA Start teaching.

## `/contact` Contact (MVP short)

Title Contact. Description "Reach the Dakika team for support, safeguarding or security." Sections general support `support@dakika.codewitheugene.top`, safeguarding concerns `safeguarding@dakika.codewitheugene.top` (separate, response time from 014), security reports `security@dakika.codewitheugene.top` with link to `security.txt`, press and partnerships `hello@dakika.codewitheugene.top`. No form.

## `/help` and `/help/[slug]` Help centre (MVP short)

`/help` title Help centre, description "Answers about fees, sessions, deposits, receipts and safety." Lists published articles grouped by topic. `/help/[slug]` renders an article with breadcrumbs (Help, topic, title), updated date, related articles and "Still stuck? Email support". Statically generated from the collection. Unknown slug returns the 404 page.

Launch articles (slug, title).

| Slug | Title | Topic |
|---|---|---|
| `what-is-dakika` | What is Dakika? | getting-started |
| `fees` | What does Dakika cost? | payments |
| `per-minute-payments` | How do per minute payments work? | payments |
| `call-drops` | What happens if the call drops? | sessions |
| `deposits-and-no-shows` | How do deposits and no-shows work? | bookings |
| `spending-cap` | How does the spending cap work? | sessions |
| `receipts` | What is on my receipt? | payments |
| `currencies-and-demo-rate` | Which currencies do you show? | payments |
| `withdrawals` | How do withdrawals work in the demo? | payments |
| `minors-and-safeguarding` | Can students under 18 use Dakika? | safety |
| `your-data` | What data do you keep? | account-and-data |

The deposit article reuses the S7 copy and links `/legal/deposits-and-refunds`.

## `/waitlist` Waitlist (Partial)

Title Join the waitlist. Description "Get an email when real money is live on Dakika." Places 015's `WaitlistForm` with `placement="page"`. Fields, success ("Check your email to confirm"), errors and the double opt in follow 015's contracts. Without JavaScript the page shows a note with the `hello@` address. Shown in nav only through the For tutors section.

## `/stories` and `/stories/[slug]` (Later)

List of published stories (hidden until one exists). Article pages with consent backed details. Structured data Article.

## `/press` (Later)

Brand kit download from 002's brand assets, the short product description and the `hello@` press contact. Status `later` in the site map until built.

## Error pages

| Page | File | Copy |
|---|---|---|
| 404 | `client/app/not-found.tsx` | "We could not find that page." Links Home, Help centre, Pricing, and the help article list. Status 404 |
| 500 | `client/app/(marketing)/error.tsx` | "Something on our side went wrong. Your money is not affected." Request id when available, "Try again" button, link Home. No stack traces |

## Pages linked, owned elsewhere

| Path | Owner | 003 provides |
|---|---|---|
| `/developers` | 011 | Marketing layout and components, audience line "Add a pay by the minute live session to any website with one iframe." |
| `/legal/*`, `/report`, `/.well-known/security.txt` | 014 | Layout under `(marketing)`, footer and Security links |
| `/waitlist/confirm` | 015 | Nothing, reached only from 015's confirmation email. Excluded from nav, footer and sitemap |
| `/demo`, `/demo-status` | 013 | Links in banner, home and footer. 003 reuses 013's real versus mocked component on `/security` |
| `/signin` | 004 | `as` and `next` query parameters |
| `/og/tutor/[slug]` | 003 | Image route used by 007 (`/r/[slug]`) and 008 (`/b/[slug]`) |
