# I. Brand, marketing site, developer platform and legal pages for Dakika

Prepared 4 December 2026 for the "Show Me the Use Case" Fiber Network Product Hackathon (4 to 18 December 2026). It feeds the product specs for Dakika as described in the [README](../../../README.md), [01-solution-overview.md](../../5.%20solution/01-solution-overview.md) and [03-screens-and-copy.md](../../6.%20features/03-screens-and-copy.md).

**How to read this document.** Facts carry a URL. Domain and whois results come from `dig` and `whois` runs on 4 December 2026 and can change any day. Competitor headlines were fetched from the live homepages the same day and will drift. Anything marked "practitioner guidance" is our recommendation, not a sourced fact. This is research, not legal advice. The legal section names what each page must cover so a Kenyan advocate can review a draft quickly.

---

## 0. Summary

1. **Name verdict. Keep "Dakika", with medium collision risk that is manageable.** No trademark for DAKIKA was found in public US search results, and no active fintech or edtech called Dakika was found. The real collisions are a dormant 2014 Kenyan online shop, a 2023 App Store app that sells "a guaranteed minute" of a celebrity's time (close in concept), a Turkish payroll site on dakika.co, and the word itself, which means "minute" in Swahili and Turkish and is a common word in East African telecom bundles. The name cannot be owned as a plain word, so own it as a mark plus a symbol and a domain.
2. **Domains.** dakika.com is parked and listed for sale by a Turkish domain portfolio. dakika.co is taken (Turkish payroll services). **dakika.app and dakika.io appear unregistered** and getdakika.com, usedakika.com, dakikapay.com and dakika.to are free. dakika.co.ke is registered but on serverHold and past its expiry date, so it may drop soon. Register dakika.app now for the hackathon.
3. **Brand direction.** "The honest meter". Warm, exact and human, like a good classroom with a receipt book. A jacaranda purple brand colour (distinct from M-Pesa green and fintech blue), one green reserved for money arriving, warm paper neutrals. Bricolage Grotesque for display, Inter for UI and numerals, JetBrains Mono for payment references and code. All three are SIL Open Font License fonts you can self host.
4. **Marketing site.** Thirteen page types, but the hackathon needs five. Home, For tutors, How it works with fees, Trust and "What is real in this demo", and Legal. Social proof must be real pilot evidence, never invented logos or quotes.
5. **Developer platform.** A credible portal needs a quickstart, an OpenAPI reference, test and live keys, idempotency keys, cursor pagination, one error format, signed webhooks, a sandbox, rate limits, a changelog and a status page. For the hackathon, ship a thin "Dakika for developers" slice. Create a room by API, receive `minute.paid` webhooks signed under the Standard Webhooks spec, and embed a pay by the minute room with one iframe. Treat it as a stretch goal that must not slow the core product.
6. **Legal minimum.** Terms, a privacy notice built on section 29 of the Kenya Data Protection Act 2019, a short cookie notice, acceptable use, a refund and no-show policy that mirrors guarantee G3 word for word, and a safeguarding policy. Restrict the hackathon pilot to adults (or parent run accounts) because section 33 requires parental consent and age verification for anyone under 18.

---

## 1. Name check

### 1.1 What "Dakika" already means

* Swahili for "minute" ([Memrise phrasebook](https://memrise.com/en/learn-swahili/swahili-course/phrasebook/65758608359682/how-to-say-a-minute-in-swahili)). It is also the Turkish word for minute, and "son dakika" ("breaking news") is one of the biggest Turkish news search terms, with its own site ([sondakika.com](https://www.sondakika.com/)). Expect Turkish news results to crowd generic searches for "dakika".
* In Kenya and Tanzania the word appears constantly in airtime and voice bundle marketing ("dakika" as call minutes). That helps memorability and makes the plain word impossible to own.

### 1.2 Existing uses found

| Use | What it is | Status | Risk to us | Source |
|---|---|---|---|---|
| Dakika online shop, Kenya | Kenyan e-commerce site founded August 2014, named for "one minute" | Article dated 19 Jan 2016, updated 2017. No sign of current activity | Low. Different category, appears dormant | [CIO Africa](https://cioafrica.co/online-shop-dakika-launches-in-kenya) |
| "Dakika" iOS app | "Pay for a guaranteed minute of a celebrity's time" by chat, audio or video. Developer Erick Justin Nyaluke (East African app portfolio). Version 1.0.4, last updated 20 Feb 2023, no ratings shown | Listed, looks inactive | **Medium.** Same idea of paying for minutes of a person's time, same region. App Store search for "Dakika" will surface it | [App Store (sa)](https://apps.apple.com/sa/app/dakika/id1639709610) |
| dakika.co | Turkish payroll services site ("Hızlı ve Güvenilir Bordro Hizmetleri") on GoDaddy, registered 14 Nov 2024 | Live | Low to medium. Payroll is adjacent to "get paid", but Turkish market only | `whois dakika.co`, page title fetched 4 Dec 2026 |
| dakika.com | Parked on a Turkish "these domain names are for sale" list, registered 1999 | For sale | None as a business. Purchase price unknown | `curl http://dakika.com` |
| dakika.co.ke | Registered 28 Sep 2025 through Truehost, expiry 28 Sep 2026, status `serverHold` and `inactive` | Expired, not resolving | Low. Someone in Kenya wanted the name recently. Watch for it to drop | `whois -h whois.kenic.or.ke dakika.co.ke` |
| Trademarks | Public US search results show only near marks (DAKIK, Class 21 housewares, reg. 25 Nov 2025. DAKIKOS. DAKIA, Classes 35 and 36). No DAKIKA record surfaced | Not found | Low, but unverified for Kenya, EU and UK | [DAKIK](https://www.trademarkelite.com/trademark/trademark-detail/98628648/DAKIK), [DAKIA](https://trademark.justia.com/902/63/dakia-90263920.html) |

No fintech, payments or edtech company named Dakika surfaced in web search on 4 Dec 2026.

**Checks still to run before any public launch (cannot be automated here).**
* Kenya. KIPI trademark search, Classes 9, 36, 41 and 42 ([kipi.go.ke](https://kipi.go.ke/)). Business name search on the eCitizen Business Registration Service.
* Global. WIPO Global Brand Database ([branddb.wipo.int](https://branddb.wipo.int/)), USPTO ([tmsearch.uspto.gov](https://tmsearch.uspto.gov/)), EUIPO and UK IPO, since students are abroad.
* Google Play search for "Dakika" in the KE and TZ storefronts.

### 1.3 Domains (checked 4 Dec 2026 with `dig` and `whois`)

| Domain | Result | Recommendation |
|---|---|---|
| dakika.com | Registered 1999, parked, listed for sale | Ask the price after the hackathon. Not needed now |
| dakika.co | Registered 2024, Turkish payroll site | Unavailable |
| **dakika.app** | Google Registry RDAP returns 404 "not found", no DNS | **Register now.** HTTPS only TLD, fits a web app |
| **dakika.io** | `whois` returns "Domain not found" | Register as the developer docs home (or use docs.dakika.app) |
| dakika.co.ke | Registered, expired, serverHold | Backorder through a KENIC registrar |
| dakika.money, dakika.africa | No DNS. Identity Digital RDAP 404 for .money. .africa not confirmed | Optional |
| getdakika.com, usedakika.com, dakikapay.com, paydakika.com, dakikahq.com | `whois` "No match" | Cheap .com fallback. Prefer getdakika.com |
| dakika.to | Registry says available | Not needed |

### 1.4 Verdict and fallbacks

**Keep Dakika.** It is short, pronounceable abroad (da-KEE-ka), says the product in one word, and has no active competitor in fintech or edtech. Mitigate the risk by owning a distinctive logo plus wordmark (a word mark alone is weak for a dictionary word), using dakika.app, and always pairing the name with a descriptor in search contexts ("Dakika, pay by the minute tutoring").

If a Kenya trademark search shows a conflict, these fallbacks keep the meaning and had free .com domains on 4 Dec 2026.

| Fallback | Meaning | .com status |
|---|---|---|
| **Kila Dakika** | "Every minute". Strongest fit for per minute pay | kiladakika.com free |
| **Lipa Dakika** | "Pay the minute", echoing Lipa na M-Pesa | lipadakika.com free |
| **Kipindi** | "Lesson" or "period" (as in a school period) | kipindipay.com free, kipindi.app unconfirmed |

---

## 2. Brand benchmarks and recommended direction

### 2.1 How comparable products present themselves (homepages fetched 4 Dec 2026)

| Product | Hero headline (quoted) | Pattern worth noting | Source |
|---|---|---|---|
| Preply | "Learn with a tutor who turns lessons into real progress." | Outcome led. Huge proof numbers (100,000+ tutors, 300,000+ five star reviews, 180+ tutor nationalities) | [preply.com](https://preply.com/en/) |
| italki | "Start real learning, see clear progress" | Teacher counts per language, learners from 190+ countries | [italki.com](https://www.italki.com/en) |
| Cambly | "Learn real English. Make real progress." | Monthly plans, testimonials by country, no numbers. Tutor pitch is only "earn money whenever you want" | [cambly.com](https://www.cambly.com/english?lang=en) |
| Calendly | "All the work around meetings, handled." | Free start, sign up with Google or Microsoft, integration logos as proof | [calendly.com](https://calendly.com/) |
| Wise | "Send money globally for less" | **Live fee calculator** in the hero (shows USD to KES), comparison table against named competitors, regulator and licence number stated | [wise.com](https://wise.com/) |
| Stripe | "Financial infrastructure to grow your revenue." | Infrastructure framing, volume and uptime numbers | [stripe.com](https://stripe.com/) |
| Chipper Cash | "Move Your Money Freely" | "For Africans", user and transaction counts, app ratings, licence number in footer | [chippercash.com](https://www.chippercash.com/) |
| Flutterwave | "Endless possibilities for all" | API volume figures, merchant logos, licence statements, "Read the API docs" CTA on the homepage | [flutterwave.com](https://flutterwave.com/us) |
| Kotani Pay | "Your Reliable Cash in and Cash out Partner" | Uses "stablecoin", "Web3" and "blockchain" openly because its buyers are crypto businesses | [kotanipay.com](https://kotanipay.com/) |
| Fountain | "Grow your podcast with less work" | Once known for streaming Bitcoin per minute to podcasters, its homepage no longer mentions Bitcoin, sats or streaming at all. It sells the creator outcome | [fountain.fm](https://fountain.fm/) |
| Safaricom and M-Pesa | Brand campaign "Twende Tukiuke" ("let's break barriers") | Swahili first, aspirational, community. Kiosk green is the most recognised money colour in Kenya | [Safaricom brand](https://safaricom.co.ke/about/who-we-are/our-brand), [TechWeez 2017](https://techweez.com/2017/06/19/safaricom-brand-reposition/) |

**Lessons for Dakika.**
* Every winner leads with the user's outcome, not the rail. Fountain's quiet removal of Bitcoin language is the clearest signal that per minute streaming sells only as a benefit. This matches principle 1 in the solution overview (no crypto words).
* Fees are shown, not described. Wise puts a calculator above the fold and names competitors. Dakika's "you keep 100 percent" claim deserves the same treatment.
* Proof is numeric and specific. Pre-launch, our numbers must be real testnet and pilot numbers, labelled as such (section 3.4).
* Licence lines build trust in African fintech (Chipper, Flutterwave, Wise all print them). Dakika has no licence, so say plainly "Testnet demo. No real money moves" and link the real versus mocked page. Honesty is our licence line.
* Developer CTAs on the homepage (Flutterwave, Kotani) are normal for payments brands, but for Dakika they belong in the footer and a /developers page so the tutor message stays first.

### 2.2 Visual trends in African fintech and edtech, and what to avoid

* Recent African fintech identities move away from default fintech blue toward warm, landscape derived accents (ochre, laterite, sun) and clean geometric or grotesque sans serifs, with heritage cues kept subtle ([Akim identity using #CC7722 ochre](https://contra.com/p/sOqPOeX7-akim-brand-identity), [Verve's identity for Flutterwave](https://www.creativeboom.com/work/verves-new-identity-for-flutterwave-is-a-celebration-of-african-entrepreneurial-spirit/), [Fabrik on fintech brand trends](https://fabrikbrands.com/insights/strategy/fintech-brand-trends-strategies)). These are agency case studies, not a measured survey.
* Edtech leaders (Preply, italki, Cambly) use bright, friendly palettes and real tutor faces, with numbers as proof.

**Avoid (practitioner guidance).**
* Crypto clichés. Neon gradients on black, coins, rockets, lightning bolts, chains, "to the moon", 3D glass tokens, hexagon meshes. These contradict "a good classroom, not a crypto exchange" in the screens doc.
* M-Pesa green as the brand colour. It reads as Safaricom and invites confusion about affiliation.
* Generic Africa imagery. Map silhouettes, kente pattern as decoration, savannah sunsets, poverty or "helping" imagery. Kenyan tutors are skilled professionals selling to the world.
* Stock photos of a smiling person holding a phone toward the camera.
* Dense dashboards in marketing. The live counter is the hero visual.

### 2.3 Recommended brand direction

**Brand idea. "The honest meter."** Every minute is taught, paid and receipted. Dakika is the calm, exact friend in the room who keeps the count so the tutor and student can focus on the lesson.

**Personality.** Warm, exact, plainspoken, quietly proud of Kenyan teachers. Think of a trusted mwalimu with a neat receipt book, not a trader.

**Voice and tone rules.**

| Rule | Do | Don't |
|---|---|---|
| Lead with the person's outcome | "Get paid while you teach." | "Real time micropayment streaming on Fiber." |
| Use numbers, not adjectives | "You keep 100 percent of your rate." | "Industry leading low fees!" |
| Plain words from the glossary | minutes, money, receipt, payment reference | node, channel, invoice, wallet, token |
| Honest states | "Paused. Nobody is charged while paused." | "Oops! Something went wrong." |
| Short sentences, one idea each | "Stop any time." | Long clauses joined by dashes or semicolons |
| Respect both sides | "Fair for both of you." | Copy that treats students as the enemy of tutors |
| Calm in failure, specific in fixes | "We could not complete this minute's payment. Tap Resume to try again." | Blame, jargon or error codes in the UI |
| Swahili as warmth, not decoration | "Karibu, {name}." on the tutor home, "Asante" on receipts | Whole flows in Swahili for an English speaking student abroad |

Tone shifts by moment. Celebratory but small when a minute is paid ("Paid"). Reassuring during pauses. Formal and precise on receipts, fees and legal pages.

**Logo concept directions (for a design pass, not final art).**
1. **The minute slice.** A circle with one sixtieth wedge filled in the accent colour. Reads as a clock, a pie of time, and "one minute owed at most" (guarantee G1). Works as a favicon at 16 px.
2. **The ticking dot.** Lowercase wordmark "dakika" where the dot of the "i" is the symbol. In the product it pulses once per paid minute. Cheapest to build and becomes the motion signature.
3. **Sixty ticks.** A ring of 60 short ticks with the latest tick highlighted. Doubles as the progress ring in the live session.
4. **Tick to check.** A single pulse line that ends in a check mark, joining "minute tick" and "paid". Good for the paid state icon, riskier as a primary logo because check marks are common.

Recommendation. Combine 2 and 1, a lowercase wordmark set in Bricolage Grotesque with a custom "i" dot, plus the minute slice as the standalone app icon. Avoid any coin or currency shape.

**Colour palette (contrast computed 4 Dec 2026 with the WCAG 2.x relative luminance formula).**

| Token | Hex | Use | Contrast on Paper #FBF7F0 | On white | On Night #16131F |
|---|---|---|---|---|---|
| Ink | `#1C1917` | Body text, headings | 16.4 : 1 | 17.5 : 1 | n/a |
| Muted | `#57534E` | Secondary text | 7.1 : 1 | 7.6 : 1 | n/a |
| Jacaranda (brand) | `#5B3FA8` | Logo, primary buttons, links | 7.2 : 1 | 7.7 : 1 (white text on it 7.7 : 1) | n/a |
| Jacaranda Deep | `#3F2A80` | Hover, pressed, dark headers | 10.6 : 1 | 11.3 : 1 | n/a |
| Paid (money arriving) | `#0F7A4A` | Live counter, paid ticks, success only | 5.0 : 1 | 5.4 : 1 (white text on it 5.4 : 1) | n/a |
| Ochre (warmth) | `#9C520A` | Highlights, illustration, pilot badges | 5.4 : 1 | 5.8 : 1 | n/a |
| Paused | `#8A5300` | Paused and retrying text | 5.9 : 1 | 6.3 : 1 | n/a |
| Error | `#B42318` | Errors only | 6.2 : 1 | 6.6 : 1 | n/a |
| Paper | `#FBF7F0` | Page background | n/a | n/a | 17.1 : 1 as text on Night |
| Line | `#E7E1D6` | Dividers (decorative only) | 1.2 : 1 | n/a | n/a |
| Border | `#8C857B` | Input and control borders | 3.4 : 1 (meets 3 : 1 non text) | n/a | n/a |
| Jacaranda Tint | `#EEE8FA` | Brand surfaces. Jacaranda text on it 6.5 : 1 | n/a | n/a | n/a |
| Paid Tint | `#E3F4EA` | Paid row background. Paid text on it 4.7 : 1 | n/a | n/a | n/a |
| Night | `#16131F` | Dark mode background, live session option | n/a | n/a | n/a |
| Paid on Night | `#4ADE9A` | Counter in dark mode | n/a | n/a | 10.6 : 1 |
| Jacaranda on Night | `#B9A6F2` | Links in dark mode | n/a | n/a | 8.5 : 1 |
| Ochre on Night | `#F2A65A` | Highlights in dark mode | n/a | n/a | 9.1 : 1 |

Every text pair above meets WCAG AA for normal text (4.5 : 1), and the border meets the 3 : 1 non text rule ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)). The lighter ochre `#B4610E` was tested and fails at 4.2 : 1 on Paper, so use `#9C520A` for text. Jacaranda nods to Nairobi's jacaranda season without a flag or map. Green is kept for one meaning only, money arriving, as the screens doc asks, and is a deeper teal green than Safaricom's.

**Type pairing (all SIL Open Font License 1.1, free to self host and bundle, [OFL](https://openfontlicense.org/)).**

| Role | Font | Why | Source |
|---|---|---|---|
| Display and wordmark | **Bricolage Grotesque** (variable, by Mathieu Triay, Latin and Latin Extended) | Warm, slightly quirky grotesque with personality, avoids the default fintech look | [Google Fonts](https://fonts.google.com/specimen/Bricolage+Grotesque), licence confirmed in [google/fonts METADATA](https://github.com/google/fonts/tree/main/ofl/bricolagegrotesque) |
| UI, body and the live counter | **Inter** (variable) | Excellent screen legibility, tabular figures (`font-variant-numeric: tabular-nums`) so the counter does not jitter | [Google Fonts](https://fonts.google.com/specimen/Inter) |
| Payment references, code, API docs | **JetBrains Mono** | Clear distinction of 0 and O, 1 and l in payment references and API keys | [Google Fonts](https://fonts.google.com/specimen/JetBrains+Mono) |

Alternative if the team wants a softer, more editorial feel. Fraunces (OFL) for display with Inter for body. Self host with `@font-face`, `font-display: swap`, and subset to Latin plus Latin Extended to keep pages fast on Kenyan mobile data.

**Iconography.** One open source outline set, used at a single stroke width. [Lucide](https://lucide.dev/license) (ISC licence) or [Phosphor](https://phosphoricons.com/) (MIT). Custom icons only for the four money states (paid, retrying, paused, deposit held), each with a distinct shape plus a word so colour is never the only signal.

**Illustration.** Sparse. Flat shapes in Jacaranda, Ochre and Paper, based on the minute slice and tick ring. No people illustrations when photos of real tutors exist.

**Photography (practitioner guidance).**
* Real pilot tutors teaching from home or a shared workspace in Nairobi, Kisumu or Mombasa, natural light, laptops and notebooks, shot with signed model releases and their consent to appear in marketing.
* Show competence (whiteboards, books, a student on screen) rather than gratitude.
* Never use photos of minors in marketing. Students appear as an anonymised screen or a consenting adult learner.
* Stock only as placeholders, and check the licence of each image.

**Motion principles.**
1. The counter is the heartbeat. One gentle number roll and one dot pulse per paid minute, nothing more.
2. UI transitions 150 to 250 ms, ease out. Nothing loops except the live indicator.
3. Pause is still. When payments pause, motion stops so the screen itself says "nothing is moving".
4. Respect `prefers-reduced-motion` by replacing rolls with an instant change.
5. No confetti, coin showers or celebratory bursts. Money arriving every minute should feel normal, not like a jackpot.
6. Screen readers get a polite live region at most once a minute, as already set in the screens doc.

---

## 3. Marketing website

### 3.1 Page inventory

| Page | Purpose and must have content | Hackathon? |
|---|---|---|
| Home | Promise, live counter demo, three steps, two CTAs ("I teach", "I'm a student"), the four guarantees, proof strip, testnet banner | **Yes** |
| For tutors | Keep 100 percent, paid during the lesson, never owed more than a minute, no-show deposit, share on WhatsApp, earnings example in KES | **Yes** |
| For students and parents | Pay only for minutes received, spending cap, stop any time, receipts, safeguarding summary for parents | Merge into Home for hackathon |
| How it works | Step by step with real screenshots, the deposit explained, what happens when a call drops | **Yes** (can be part of Home) |
| Pricing with fee calculator | Input hourly rate and currency. Output per minute rate, student pays rate plus 2.5 percent, tutor receives 100 percent, deposit equals 10 minutes at the tutor's rate. Comparison with Preply commission and PayPal to M-Pesa costs, each with a dated source from docs/4. problem | **Yes**, calculator is cheap and persuasive |
| Security and trust | Plain account of the four guarantees, bounded authority, what is custodial in this build, what is real versus mocked, incident contact | **Yes** (link S15 "What is real in this demo") |
| Technology, why Fiber | For judges and technical readers. Why 60 payments an hour need a payment channel network, hold invoices, routing fee as revenue, architecture diagram, link to evidence | **Yes**, short |
| Developers | Section 4 | Stretch |
| About | Team, why Kenya, mission, hackathon context | Short version |
| FAQ and help centre | Top 10 questions. Calls dropping, refunds, no-shows, currencies, withdrawal, minors, data | **Yes**, short |
| Blog and stories | Pilot stories with consent | After hackathon |
| Contact | Email, response time, safeguarding and security contacts separate | **Yes** |
| Legal | Section 5 pages in the footer | **Yes** |

### 3.2 Above the fold pattern (home)

* H1 from the screens doc. "Get paid by the minute while you teach."
* One sentence sub headline with the 100 percent and 2.5 percent numbers.
* Two buttons side by side. Primary "Start teaching" (tutor path), secondary "I'm a student". Tutors are the acquisition side because they bring their own students.
* Hero visual. An animated mock of the live session card (counter ticking every few seconds in the demo, receipt lines appearing). This is the Wise calculator equivalent. It shows the product working.
* Thin testnet banner above the header ("Testnet demo. No real money moves.") linking to the real versus mocked page.
* Proof strip directly under the fold (section 3.4).

### 3.3 Conversion paths

| Visitor | Path | Goal event |
|---|---|---|
| Kenyan tutor from WhatsApp or LinkedIn | Home or For tutors, then "Start teaching", email code sign in, rate setup, share link | Tutor ready with a shared link |
| Student or parent from a tutor's link | Tutor card (S5), "Start session" or "Book", add money (simulated), cap | First paid minute |
| Judge or Fiber developer | Home, then Technology, then Evidence or GitHub | Evidence viewed |
| Not ready yet | Waitlist email field on For tutors ("Tell me when real money is live") with explicit consent checkbox for updates | Waitlist sign up |

Practitioner guidance. One primary CTA per page. Track only first party, cookie free events during the hackathon so no consent banner is needed (section 5.3).

### 3.4 Social proof for a pre-launch product (honest patterns only)

* **Live testnet counter.** "Minutes paid on Fiber testnet so far. {n}". Pulled from the hub's real data, labelled testnet, linked to example payment references.
* **Pilot quotes.** Named tutors with photo and written consent, first name plus subject plus town ("Achieng, chemistry tutor, Kisumu"). Never invent quotes or use placeholders on the live site.
* **Badges.** "Built on Fiber Network", "Running on CKB testnet", "Show Me the Use Case hackathon, December 2026", "Open source on GitHub". Use the Fiber name and logo only as Nervos brand guidance allows.
* **Comparison facts.** Commission and payout delays of incumbents, each dated and sourced.
* **Avoid.** Fake user counts, customer logos you do not have, star ratings, press logos without coverage.

### 3.5 SEO basics

* Unique `<title>` and meta description per page, one H1, descriptive URLs (`/for-tutors`, `/pricing`), canonical tags, `sitemap.xml`, `robots.txt` ([Google SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)).
* Keywords with intent. "get paid for online tutoring Kenya", "online tutor payment M-Pesa", "pay tutor per minute". Pair the brand with a descriptor to beat the Turkish "dakika" results.
* Structured data. `Organization` and `WebSite` on home, `Product` or `Service` on pricing. `FAQPage` markup is fine but Google shows FAQ rich results only for well known government and health sites since August 2023 ([Google Search Central](https://developers.google.com/search/blog/2023/08/howto-faq-changes)), so do not expect rich results from it.
* Keep tutor room and booking pages `noindex` unless the tutor opts in, because they contain names and rates.
* Performance is SEO on Kenyan mobile data. Self hosted subset fonts, server rendered pages, no heavy hero video.
* Optional `llms.txt` at the root of the docs site so AI assistants can read the docs ([llmstxt.org](https://llmstxt.org/)).

### 3.6 Open Graph images

* Use `og:title`, `og:description`, `og:image`, `og:url`, `og:type` ([ogp.me](https://ogp.me/)) plus `twitter:card` set to `summary_large_image`.
* 1200 by 630 px images. One per main page, in brand colours, with the headline and the minute slice symbol.
* **Generate a dynamic image per tutor card** (name initial, subject, rate per hour in the tutor's currency, "Pay by the minute"). Tutors share links on WhatsApp, and the preview card is the first impression for every student. Practitioner guidance. Keep these images small (a few hundred KB, PNG or JPEG) because WhatsApp tends to drop large previews, and test the preview in WhatsApp itself before the demo.

---

## 4. Developer platform

### 4.1 Benchmarks, what each does well

| Platform | Pattern to copy | Source |
|---|---|---|
| Stripe | Key prefixes by mode and type. `pk_test_`, `sk_test_`, `rk_test_` in sandbox and `pk_live_`, `sk_live_`, `rk_live_` in live. Restricted keys recommended over secret keys. Sandbox and live objects never mix | [Stripe API keys](https://docs.stripe.com/keys) |
| Stripe | `Idempotency-Key` header on every POST, keys up to 255 characters, V4 UUIDs suggested, results kept at least 24 hours, error if parameters differ on reuse | [Stripe idempotency](https://docs.stripe.com/api/idempotent_requests) |
| Stripe | Cursor pagination (`limit`, `starting_after`, `ending_before`, `has_more`), one error object, dated changelog, status page, CLI that forwards webhooks to localhost | [Pagination](https://docs.stripe.com/api/pagination), [Errors](https://docs.stripe.com/api/errors), [Changelog](https://docs.stripe.com/changelog), [Status](https://status.stripe.com/), [CLI](https://docs.stripe.com/stripe-cli) |
| Stripe Checkout | Hosted page you redirect to, so integrators never touch payment details | [Checkout](https://docs.stripe.com/payments/checkout) |
| Twilio | Test credentials and magic values that trigger known outcomes without charges. Webhook signature in `X-Twilio-Signature` | [Test credentials](https://www.twilio.com/docs/iam/test-credentials), [Webhook security](https://www.twilio.com/docs/usage/webhooks/webhooks-security) |
| Resend | Very short quickstart, clean API reference, public changelog. Webhooks signed through Svix with `svix-id`, `svix-timestamp`, `svix-signature` headers (the Standard Webhooks shape) | [API intro](https://resend.com/docs/api-reference/introduction), [Verify webhooks](https://resend.com/docs/dashboard/webhooks/verify-webhooks-requests), [Changelog](https://resend.com/changelog) |
| Calendly embed | Inline, popup widget and popup text embeds, and `window.postMessage` events to the host page such as `calendly.event_scheduled` | [Embed options](https://help.calendly.com/hc/en-us/articles/223147027-Embed-options-overview), [Parent window events](https://developer.calendly.com/api-docs/overview/embedding/notifying-the-parent-window) |
| Lightning Labs L402 and Aperture | HTTP 402 plus a Lightning invoice. Server sends `WWW-Authenticate: L402 macaroon="...", invoice="..."`, client replies `Authorization: L402 <macaroon>:<preimage>`. Aperture is a reverse proxy that adds this to any API | [L402 overview](https://docs.lightning.engineering/the-lightning-network/l402), [Protocol spec](https://docs.lightning.engineering/the-lightning-network/l402/protocol-specification), [Aperture](https://github.com/lightninglabs/aperture) |
| Coinbase x402 | HTTP 402 with a `PAYMENT-REQUIRED` header, client retries with `PAYMENT-SIGNATURE`, server returns `PAYMENT-RESPONSE`. Facilitator `/verify` and `/settle`. Schemes include `exact` and `upto` (authorise a maximum, settle actual usage) | [x402 GitHub](https://github.com/coinbase/x402), [How it works](https://docs.cdp.coinbase.com/x402/core-concepts/how-it-works), [x402.org](https://www.x402.org/) |

**Positioning takeaway.** L402 and x402 meter API calls. Dakika meters live human time with the same "pay as it happens" logic, and x402's `upto` scheme is the same shape as Dakika's spending cap. That is a strong one line pitch for the developer page ("x402 for live sessions, on Fiber"), but present it as an analogy, not a compatibility claim.

### 4.2 What a credible developer portal includes

| Element | Minimum standard | Reference |
|---|---|---|
| Quickstart | Under 10 minutes from key to first result, copy paste `curl` first, then one language | Resend, Stripe |
| API reference | Generated from an OpenAPI 3.1 file in the repo, rendered with Scalar or Redoc, with request and response examples | [OpenAPI](https://www.openapis.org/), [Scalar](https://scalar.com/), [Redoc](https://github.com/Redocly/redoc) |
| Authentication | `Authorization: Bearer <key>`. Prefix by mode and type, for example `dk_test_` and `dk_live_` for secret keys and `dkp_test_` for publishable embed keys. Show a key once, allow rotation, never log keys | Stripe keys |
| Idempotency | `Idempotency-Key` header on every POST, stored 24 hours, 409 or 422 on parameter mismatch | Stripe, [IETF draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) |
| Pagination | Cursor based. `limit` (default 20, max 100), `starting_after`, response `has_more` | Stripe pagination |
| Errors | One shape everywhere. Recommend RFC 9457 `application/problem+json` with `type`, `title`, `status`, `detail` plus extensions `code` and `request_id` | [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) |
| Webhooks | Standard Webhooks. Headers `webhook-id`, `webhook-timestamp`, `webhook-signature` with `v1,<base64 HMAC SHA256>` over `id.timestamp.body`. Secrets prefixed `whsec_`. Payload `{type, timestamp, data}`. Retries with exponential backoff and jitter over about three days, `410 Gone` disables the endpoint. Consumers reject stale timestamps | [Standard Webhooks spec](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md), [standardwebhooks.com](https://www.standardwebhooks.com/) |
| SDKs | One TypeScript SDK at most. The official Standard Webhooks libraries handle verification, so no custom code is needed | Standard Webhooks |
| Embeds | Hosted page (Checkout pattern) and iframe or script embed (Calendly pattern) with postMessage events | Stripe Checkout, Calendly |
| Sandbox | Test mode with fake money and triggerable outcomes (a test tutor that never joins, a student whose payment fails) | Twilio magic values |
| Rate limits | `429` with `Retry-After`. Optionally the IETF `RateLimit` headers | [IETF RateLimit draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/) |
| Versioning | Dated version header (for example `Dakika-Version: 2026-12-18`) | Stripe |
| Changelog | Dated entries, breaking changes flagged | Stripe, Resend |
| Status page | Public uptime of API, hub and nodes. A free option is Upptime on GitHub Actions | [Upptime](https://github.com/upptime/upptime) |
| Request IDs | `Request-Id` on every response and in every error | Stripe |

### 4.3 Recommended hackathon scope, "Dakika for developers"

The pitch. Any website can add a pay by the minute live session in one iframe and know about every paid minute through a webhook.

**In scope (small, built on the existing session engine and API in [05-data-model-and-api.md](../../5.%20solution/05-data-model-and-api.md)).**

| Piece | Detail |
|---|---|
| Test keys only | `dk_test_` secret keys created on a tutor settings page. Everything is testnet, so there is no live mode yet. Store a hash of each key |
| `POST /v1/rooms` | Create a room for a tutor with `rate_per_minute`, `currency`, optional `metadata`. Returns `room_url` and `embed_url`. Requires `Idempotency-Key` |
| `GET /v1/rooms/{id}` and `GET /v1/sessions?room=…` | Read state, cursor pagination |
| `GET /v1/sessions/{id}/receipt` | Minute lines with payment references |
| Webhooks | One endpoint per account, signed with a `whsec_` secret under Standard Webhooks. Events `session.started`, `minute.paid`, `session.paused`, `session.resumed`, `session.ended`, `deposit.held`, `deposit.settled`, `deposit.released`, `cap.reached` |
| Embed | `<iframe src="https://dakika.app/embed/rooms/{id}" allow="camera; microphone; fullscreen">` plus `postMessage` events `dakika.minute_paid` and `dakika.session_ended`. Host pages must check `event.origin` |
| Docs | One page at /developers with a five minute quickstart (`curl` create room, paste iframe, receive webhook with a webhook.site style receiver), the OpenAPI file rendered by Scalar, and the webhook verification snippet |
| Demo | A static "Acme Coding Bootcamp" page that embeds a Dakika room, shown for 20 seconds in the demo video |

**Out of scope until after the hackathon.** Live keys, OAuth for platforms acting for many tutors, SDKs in several languages, webhook replay UI, per key permissions, usage based billing for developers, L402 or x402 compatibility.

**Risk.** This is extra surface during a two week build. Gate it behind the core Must features in the features docs and cut it first if the core slips. Iframes that carry money need a strict `frame-ancestors` policy per account and must never accept payment parameters from the host page, only from the room the API created.

---

## 5. Legal and trust pages

This list is the practical minimum for a payments adjacent edtech product run from Kenya with students abroad. Primary law is quoted from the [Data Protection Act 2019 (ODPC copy)](https://www.odpc.go.ke/wp-content/uploads/2024/02/TheDataProtectionAct__No24of2019.pdf), read on 4 Dec 2026. Have a Kenyan advocate review before real money moves.

### 5.1 Context that shapes every page

* **ODPC registration.** The registration regulations exempt controllers with turnover below KES 5 million **and** fewer than 10 employees, but the exemption does not apply to anyone processing data for purposes in the Third Schedule, which include "Operating an educational institution" and "Provision of financial services" ([Registration Regulations 2021, reg. 13 and Third Schedule](https://www.odpc.go.ke/wp-content/uploads/2024/03/THE-DATA-PROTECTION-REGISTRATION-OF-DATA-CONTROLLERS-AND-DATA-PROCESSORS-REGULATIONS-2021.pdf)). Dakika arguably touches both, so plan to register with the ODPC before the Q1 2027 pilot ([odpc.go.ke](https://www.odpc.go.ke/)).
* **Children.** Section 33 forbids processing a child's data without consent from a parent or guardian and requires "appropriate mechanisms for age verification and consent". The Children Act 2022 defines a child as under 18 ([Kenya Law](https://new.kenyalaw.org/akn/ke/act/2022/29)). Students abroad may also trigger COPPA for US children under 13 ([16 CFR Part 312](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312)) and the UK Age Appropriate Design Code.
* **Cross border transfer.** Section 48 allows transfer out of Kenya with proof of safeguards to the Data Commissioner or where it is necessary to perform a contract with the data subject. Hosting outside Kenya and serving students abroad both count.
* **Virtual assets.** The Virtual Asset Service Providers Act 2025 commenced on 4 November 2025 with CBK and CMA as licensing regulators ([Kenya Law](https://new.kenyalaw.org/akn/ke/act/2025/20), [CBK notice](https://www.centralbank.go.ke/uploads/press_releases/665231223_Public%20Notice%20on%20the%20Virtual%20Assets%20Service%20Providers%20Act%202025.pdf)), and VASP regulations were published on 22 July 2026 per [PwC Kenya](https://www.pwc.com/ke/en/assets/pdf/legal-alert-virtual-assets-service-providers-2026.pdf). A custodial mainnet Dakika would likely need a licence or a licensed partner. On testnet, say so clearly on every legal page.

**Hackathon recommendation.** Accept adults only (18 or over, declared at sign up). If a pilot student is a minor, the parent creates and controls the account, consents in writing, and is present or reachable during sessions. This avoids building age verification in two weeks.

### 5.2 Minimum content per page

| Page | What it must say at a minimum |
|---|---|
| **Terms of service** | Who operates Dakika and where (legal entity, Kenyan address, contact). That Dakika is a payment meter and platform, not the tutor's employer, and tutors are independent and responsible for their own teaching and taxes. Eligibility (18+, or parent account). How per minute payments work, that each settled minute is final (G1), that the student pays the rate plus the 2.5 percent fee and the tutor keeps 100 percent (G4). Spending caps and how to stop. The deposit rule exactly as in G3. **Testnet clause.** No real money, test tokens have no value, simulated top up and withdrawal, service may reset. Custody in this build. Suspension and termination. Limitation of liability within the Kenya Consumer Protection Act 2012 ([Kenya Law](https://new.kenyalaw.org/akn/ke/act/2012/46)). Governing law Kenya, dispute route, changes to terms with notice |
| **Privacy notice** (DPA s.29 items a to h) | That data is being collected and why, per purpose. The lawful basis (contract for running sessions and payments, consent for marketing). The data collected (email, name, subject, rate, session presence and timing, payment references, phone number for withdrawals, IP and device logs), and that video is not recorded if that is true. Third parties and processors (hosting, email delivery, Fiber nodes, future payout partner) and safeguards. Transfers outside Kenya and the s.48 basis. Security measures in plain words. Retention periods per category. Rights under s.26 (be informed, access, object, correct, delete) and how to exercise them, including by a parent for a minor (s.27). Breach handling (Data Commissioner within 72 hours, users informed, s.43). Whether giving each item is mandatory and what happens if not. Contact for the data protection lead and the right to complain to the ODPC. Children's data rules (s.33) |
| **Cookie policy** | Which cookies or storage items exist, purpose, duration, first or third party. Practitioner guidance. Use only a strictly necessary session cookie and cookie free first party analytics during the hackathon, then a short notice is enough and no banner is needed. Add a consent banner before any advertising or third party analytics cookie. The ODPC's 2026 guidance note on data protection policies includes a cookies policy section to align with ([ODPC guidance note](https://www.odpc.go.ke/wp-content/uploads/2026/07/ODPC-%E2%80%93-Guidance-Note-for-Data-Protection-Policies.pdf)) |
| **Acceptable use** | No illegal content, harassment, hate or sexual content, no contact with minors outside the platform's rules, no fraud, no fake sessions to move money (wash sessions), no use as a remittance or gambling channel, no sanctioned persons, no scraping or abuse of the API, no reverse engineering of the hub. Consequences and how to report |
| **Refund and no-show policy** | Copy G2 and G3 exactly, in the same words as the product screens. Minutes are billed only while both people are present and pause within one minute of a disconnect. Deposit is 10 minutes at the tutor's rate, pays for the first 10 minutes if both stay, returns to the student if the lesson ends sooner (only completed minutes billed) or the tutor does not join, goes to the tutor only if the student misses the session. Define "missed" (for example not joined within N minutes of the start). Settled minutes are final and cannot be charged back, so disputes about lesson quality go through support, with any goodwill credit at Dakika's discretion. How to raise a dispute and the response time. Testnet note that nothing has monetary value |
| **Safeguarding (minors)** | Named safeguarding lead and a dedicated contact. Under 18s only through a parent controlled account with parental consent (s.33). Tutors agree to a code of conduct (no private contact details exchanged with minors, no off platform sessions with minors, lessons in appropriate settings, cameras as agreed with the parent). Tutors teaching minors provide a Kenyan police clearance (Certificate of Good Conduct from the DCI) before the paid pilot. Whether sessions are recorded and for how long, and parental consent for any recording, following Outschool's practice of recording for safety with extra consent for any other use ([Outschool learner safety](https://support.outschool.com/en/articles/2612466-learner-safety-and-privacy)). How to report a concern, response time, escalation to the authorities, and that concerns override payment rules (a session can be stopped and refunded) |
| **What is real in this demo** (already planned as S15) | Real versus mocked table, custody, exchange rate source, network and version. Link it from every legal page |
| **Fees** (can sit inside Pricing) | 2.5 percent paid by the student, 0 percent for tutors, deposit rule, future cash out cost labelled as an estimate |
| **Security and responsible disclosure** | How to report a vulnerability, a `security.txt` at `/.well-known/security.txt`, no legal action for good faith research within stated scope |
| **Complaints and contact** | Who handles complaints, response time, how to escalate to the ODPC for data matters |

---

## 6. Sources index

Name and domains. [CIO Africa on Dakika shop](https://cioafrica.co/online-shop-dakika-launches-in-kenya), [Dakika iOS app](https://apps.apple.com/sa/app/dakika/id1639709610), [sondakika.com](https://www.sondakika.com/), [KIPI](https://kipi.go.ke/), [WIPO Global Brand Database](https://branddb.wipo.int/), [USPTO search](https://tmsearch.uspto.gov/), local `dig`, `whois` and RDAP runs on 4 Dec 2026.

Brand. Homepages of [Preply](https://preply.com/en/), [italki](https://www.italki.com/en), [Cambly](https://www.cambly.com/english?lang=en), [Calendly](https://calendly.com/), [Wise](https://wise.com/), [Stripe](https://stripe.com/), [Chipper Cash](https://www.chippercash.com/), [Flutterwave](https://flutterwave.com/us), [Kotani Pay](https://kotanipay.com/), [Fountain](https://fountain.fm/), [Safaricom brand](https://safaricom.co.ke/about/who-we-are/our-brand). [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [Google Fonts licences](https://github.com/google/fonts/tree/main/ofl), [OFL](https://openfontlicense.org/), [Lucide licence](https://lucide.dev/license).

Marketing. [Google SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [FAQ rich result change](https://developers.google.com/search/blog/2023/08/howto-faq-changes), [Open Graph protocol](https://ogp.me/), [llms.txt](https://llmstxt.org/).

Developer platform. [Stripe keys](https://docs.stripe.com/keys), [Stripe idempotency](https://docs.stripe.com/api/idempotent_requests), [Stripe pagination](https://docs.stripe.com/api/pagination), [Stripe errors](https://docs.stripe.com/api/errors), [Stripe webhooks](https://docs.stripe.com/webhooks), [Standard Webhooks spec](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md), [Twilio webhook security](https://www.twilio.com/docs/usage/webhooks/webhooks-security), [Resend webhooks](https://resend.com/docs/dashboard/webhooks/verify-webhooks-requests), [Calendly parent window events](https://developer.calendly.com/api-docs/overview/embedding/notifying-the-parent-window), [L402](https://docs.lightning.engineering/the-lightning-network/l402), [Aperture](https://github.com/lightninglabs/aperture), [x402](https://github.com/coinbase/x402), [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457), [OpenAPI](https://www.openapis.org/).

Legal. [Data Protection Act 2019](https://www.odpc.go.ke/wp-content/uploads/2024/02/TheDataProtectionAct__No24of2019.pdf), [Registration Regulations 2021](https://www.odpc.go.ke/wp-content/uploads/2024/03/THE-DATA-PROTECTION-REGISTRATION-OF-DATA-CONTROLLERS-AND-DATA-PROCESSORS-REGULATIONS-2021.pdf), [General Regulations 2021](https://new.kenyalaw.org/akn/ke/act/ln/2021/263), [VASP Act 2025](https://new.kenyalaw.org/akn/ke/act/2025/20), [COPPA rule](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312), [Outschool learner safety](https://support.outschool.com/en/articles/2612466-learner-safety-and-privacy).

**Not checked.** Kenya and EU trademark registers, Google Play listings, the price of dakika.com, the full text of the ODPC 2026 cookies guidance, Nervos brand usage rules for the Fiber logo, and whether VASP licensing has opened since July 2026.
