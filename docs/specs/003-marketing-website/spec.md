# Feature Specification: Marketing website

**Feature Branch**: `003-marketing-website`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Every public page of Dakika with purpose, sections, copy outline and CTAs. Home (headline 'Get paid by the minute while you teach', fee calculator, live testnet minutes counter, how it works, guarantees, social proof rules), /tutors, /students (parents), /how-it-works, /pricing (fee calculator against Preply's 33 to 18 percent), /security (trust, what is real in this demo, custody honesty), /technology (why Fiber, for judges and developers), /developers landing hand-off to 011, /about, /help and /help/[slug] (MDX help articles), /stories (MDX blog, later), /contact, /waitlist (form posts to 015), legal pages owned by 014 but linked, 404 and 500 pages, global nav and footer, SEO (titles, descriptions, sitemap, robots, structured data), Open Graph images per page and per tutor link (WhatsApp previews), performance budgets, accessibility, i18n readiness, analytics hand-off to 015, content governance (no invented logos or numbers), hackathon scope versus later."

## Context

The marketing website is the public face of Dakika at `https://dakika.codewitheugene.top`. It has three jobs. Convince a Kenyan tutor to start teaching with Dakika. Reassure a student or parent who arrived from a tutor's link. Give a judge or developer the evidence that the payments are real and the honesty to see what is simulated. It uses the brand and components from 002, links to legal pages from 014, hands waitlist sign ups and analytics to 015, hands sign in to 004, the developer landing to 011 and the demo pages to 013.

Sources are the brand research in `docs/_research/notes/I-brand-marketing-devplatform.md` (section 3), the copy in `docs/6. features/03-screens-and-copy.md`, the pricing and comparison in `docs/5. solution/07-business-model-and-metrics.md`, the evidence in `docs/4. problem/03-evidence-and-numbers.md`, the real versus mocked table in `docs/5. solution/08-real-vs-mocked-and-assumptions.md`, and the security model in `docs/5. solution/06-security-trust-and-compliance.md`.

### Hackathon scope by page

| Page or surface | Owner | Scope |
|---|---|---|
| `/` home, `/tutors`, `/how-it-works`, `/pricing`, `/security` | 003 | MVP (P1) |
| Global nav, footer, testnet banner placement, 404, 500 | 003 | MVP (P1) |
| SEO basics, sitemap, robots, structured data, OG images per page and per tutor link | 003 | MVP (P1) |
| `/technology`, `/help` with 11 articles, `/help/[slug]`, `/contact`, `/about` (short) | 003 | MVP, short versions (P2) |
| `/waitlist` and the waitlist form on `/tutors` | 003 page, 015 form component and data | Partial (built when 015's endpoint is live) |
| `/waitlist/confirm` | 015 | Confirmation page of 015's double opt in, linked from 015's email only |
| `/students` | 003 | Partial. A students and parents section on home during the hackathon, the full page later |
| `/stories`, `/stories/[slug]`, `/press`, Kiswahili and Bahasa Indonesia versions | 003 | Later |
| `/developers` | 011 | Linked from nav and footer, built by 011 |
| `/legal/*`, `/report`, `/.well-known/security.txt` | 014 | Linked from footer, forms and Security, built by 014 inside the marketing layout |
| `/demo`, `/demo-status` | 013 | Linked from home, banner and footer |
| `/signin` | 004 | Target of "Start teaching" and "Sign in" |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A Kenyan tutor understands the promise and starts (Priority: P1) MVP

Achieng, a chemistry tutor in Kisumu, taps a link in a WhatsApp group on a mid range Android phone. The home page loads fast and says "Get paid by the minute while you teach." Under it she reads that she keeps 100 percent of her rate and nobody ever owes her more than a minute. She sees a live session card ticking up, three steps, the four guarantees, and a real count of minutes paid on Fiber testnet. She opens "For tutors", reads an earnings example in KES, and taps "Start teaching", which takes her to sign in with her email.

**Why this priority**: Tutors are the acquisition side because they bring their own students. Without a clear home and tutor page the product has no front door, and the judges' first impression is the home page.

**Independent Test**: On a throttled 4G mid range Android profile, open `/` and `/tutors`, confirm the headline, sub headline, two calls to action, steps, guarantees, proof strip and testnet banner are present with the approved copy, the page meets the performance budget, and "Start teaching" lands on sign in with the tutor intent.

**Acceptance Scenarios**:

1. **Given** a first visit on a 360 px phone, **When** the home page loads, **Then** the headline, sub headline, "Start teaching" and "I'm a student" are visible without scrolling and the largest content paints in under 2.5 seconds on the 4G profile.
2. **Given** the home page, **When** the visitor taps "Start teaching", **Then** they arrive at sign in with the tutor intent preserved so that after sign in they continue to tutor setup.
3. **Given** the hub reports 1,284 minutes paid, **When** the proof strip renders, **Then** it shows "Minutes paid on Fiber testnet so far" with 1,284, the time of the count and a link to how to verify payments.
4. **Given** the minutes service is unreachable, **When** the proof strip renders, **Then** it hides the number and says the live count is unavailable right now, never showing zero or a made up figure.
5. **Given** no pilot quotes with written consent exist, **When** the home page renders, **Then** the testimonial area is absent, not filled with placeholders.
6. **Given** the hero session card animation, **When** the page loads with reduced motion requested, **Then** it shows the final static state, and without that preference it plays once, stops, and offers a replay button.
7. **Given** `/tutors`, **When** a tutor reads the earnings example, **Then** it shows a worked example in KES that uses the same fee and deposit rules as the calculator.

---

### User Story 2 - A visitor checks the fees and how a session works (Priority: P1) MVP

A tutor enters 1,950 shillings an hour. The calculator shows 32.50 a minute, that the student pays 1,998.75 an hour including Dakika's 2.5 percent fee, that the tutor receives the full 1,950, that a booked session holds a 325 shilling deposit, and what the same hour would leave after Preply's 33 to 18 percent commission or a PayPal to M-Pesa conversion. On How it works they follow the five moments of a session, including what happens if the call drops and how the deposit works.

**Why this priority**: Fees shown, not described, is the strongest persuasion pattern in the research (Wise). It turns the 100 percent claim into arithmetic anyone can check, and judges see the business model in numbers.

**Independent Test**: Enter the reference values from the calculator contract test vectors and confirm every output, switch currency, try invalid input, then read How it works end to end on a phone and with a screen reader.

**Acceptance Scenarios**:

1. **Given** USD and 15 an hour, **When** the calculator renders, **Then** it shows 0.25 a minute, the student pays 15.38 an hour (15.00 plus a 0.38 fee), the tutor receives 15.00, the deposit is 2.50, Preply would leave 10.05 to 12.30, and PayPal to M-Pesa about 14.55 if paid.
2. **Given** an empty, zero, negative or non numeric rate, **When** the visitor leaves the field, **Then** a specific message explains the valid range and results keep the last valid values or the default example.
3. **Given** JavaScript fails to load, **When** the pricing page renders, **Then** the worked example for 15 USD an hour and the comparison table are fully readable.
4. **Given** a USD rate above the testnet limit, **When** results render, **Then** a note says testnet demo rates are capped and links to what is real.
5. **Given** the comparison table, **When** a visitor reads it, **Then** every competitor figure shows its source and the date it was checked.
6. **Given** How it works, **When** a visitor reaches "If the call drops", **Then** it explains that payments pause within one billing cycle and nobody is charged while paused, using the screens doc wording.
7. **Given** a screen reader user changes the rate, **When** results update, **Then** the new per minute rate and tutor total are announced once after typing pauses, not on every keystroke.

---

### User Story 3 - A judge or sceptical parent verifies trust and honesty (Priority: P1) MVP

A hackathon judge clicks the testnet banner's "What is real" link, then the Security page. It states the four guarantees plainly, explains bounded authority (the spending cap and payment checks), says openly that in this testnet build Dakika hosts the payment accounts and therefore holds the keys, shows the same real versus mocked table as the demo status page, and lists security and safeguarding contacts. Every legal page is one click away in the footer.

**Why this priority**: Honesty is the licence line for a pre launch payments product (principle III), and judges reward a visible safety model.

**Independent Test**: From any page reach `/security`, `/demo-status` and each legal page within two clicks, and confirm the real versus mocked table on `/security` is identical to the one on `/demo-status`.

**Acceptance Scenarios**:

1. **Given** any marketing page, **When** the visitor looks at the footer, **Then** links to Terms, Privacy, Cookies, Acceptable use, Deposits and refunds, Safeguarding and What is real in this demo are present.
2. **Given** `/security`, **When** the real versus mocked section renders, **Then** it uses the single shared table owned by 013, so a change there appears on both pages.
3. **Given** `/security`, **When** a visitor reads the custody section, **Then** it says plainly that the testnet build is custodial and that the roadmap moves keys to the user's device.
4. **Given** a legal page not yet published by 014, **When** the footer renders, **Then** the link is still present and leads to a clear "being reviewed" page owned by 014, not a 404.

---

### User Story 4 - Shared links look right in WhatsApp and search (Priority: P1) MVP

A tutor shares their room link on WhatsApp. The student sees a large preview card with the tutor's name, subject, rate an hour and "Pay by the minute". When someone shares the home or pricing page, the card shows that page's headline. Search engines see unique titles, descriptions, canonical URLs, a sitemap and structured data, and never index private tutor pages.

**Why this priority**: The tutor link is how every student first meets Dakika. A broken or generic preview loses the student before the page loads.

**Independent Test**: Paste the home, pricing and one tutor room link into WhatsApp on Android and iOS, and run each marketing URL through a metadata validator, a structured data validator, and fetch `/sitemap.xml` and `/robots.txt`.

**Acceptance Scenarios**:

1. **Given** a tutor room link, **When** pasted in WhatsApp, **Then** a large preview shows the tutor's display name, subject, rate an hour with a testnet note, and the Dakika mark.
2. **Given** a tutor changes their rate, **When** the link is shared again, **Then** the preview reflects the new rate (allowing for WhatsApp's own cache).
3. **Given** a slug that does not exist, **When** its preview is fetched, **Then** the generic Dakika card is returned, never an error image.
4. **Given** any marketing page, **When** its HTML is fetched, **Then** it has a unique title of at most 60 characters, a description of at most 155 characters, a canonical URL on `https://dakika.codewitheugene.top`, Open Graph and Twitter card tags with absolute image URLs.
5. **Given** a Vercel preview deployment, **When** a crawler fetches any page, **Then** it is told not to index it.
6. **Given** `/sitemap.xml`, **When** fetched, **Then** it lists only live marketing and help pages, never room, booking, app or later pages.

---

### User Story 5 - A judge or developer understands why Fiber (Priority: P2) MVP short

A judge from the Nervos community opens Technology. A plain language opening explains why sixty payments an hour need special infrastructure. Sections labelled "For engineers" then explain the payment channel network, how hold invoices make deposits fair, how the hub's routing fee is the business model, shows an architecture diagram with a text description, names the pinned node version, and links to the repository's evidence, the health endpoint and the developer landing.

**Why this priority**: Judges score technical depth, but the tutor message must stay first. One short page carries the technical story without polluting the rest of the site with crypto words.

**Independent Test**: Read `/technology` with a screen reader, confirm the diagram has an equivalent text description, every claim links to evidence, and the copy check allows technical terms only inside sections labelled "For engineers" on this page (constitution III, DR-038).

**Acceptance Scenarios**:

1. **Given** `/technology`, **When** a judge follows "See the evidence", **Then** they reach the repository evidence section and the health endpoint.
3. **Given** `/technology`, **When** the copy check runs, **Then** banned words appear only inside sections labelled "For engineers".
2. **Given** the developer link in nav or footer, **When** 011's landing is not yet live, **Then** the link is hidden rather than leading to a missing page.

---

### User Story 6 - Visitors get answers and reach a person (Priority: P2) MVP short

A parent wonders what happens if the call drops. They open Help, see eleven common questions grouped by topic, and read a short article whose deposit wording matches the policy exactly. They can email support, safeguarding or security from Contact, and learn who built Dakika and why on About.

**Why this priority**: Support questions during the pilot (from 13 December) need a place to point people. Contact is a legal and trust requirement.

**Independent Test**: Open `/help`, read every article, check each against the policy and screens doc wording, and send a test email to each contact address.

**Acceptance Scenarios**:

1. **Given** `/help`, **When** it renders, **Then** it lists the eleven launch articles grouped by topic with titles and one line summaries.
2. **Given** `/help/deposits`, **When** read, **Then** the deposit explanation matches the booking screen copy and the deposits and refunds policy word for word.
3. **Given** an article slug that does not exist, **When** requested, **Then** the help 404 suggests the article list.
4. **Given** `/contact`, **When** a visitor taps the safeguarding address, **Then** their email app opens with the safeguarding address, separate from general support.
5. **Given** `/about`, **When** it lists the team, **Then** every named person has agreed to appear and no advisor, partner or investor is named without a written agreement.

---

### User Story 7 - Not ready yet visitors join the waitlist (Priority: P3) Partial

A tutor likes the idea but wants real money first. On For tutors or the Waitlist page they leave their email and interest and tick a separate box to receive updates. The page places 015's waitlist form, which submits to 015, asks them to confirm by email (015's double opt in), and handles errors and repeats gracefully.

**Why this priority**: Useful growth signal, but the pilot and the demo matter more in the hackathon. Depends on 015's endpoint.

**Independent Test**: Submit valid, invalid, duplicate and offline sign ups and confirm each message and that 015 records one pending sign up per email.

**Acceptance Scenarios**:

1. **Given** a valid email and the updates box ticked, **When** submitted, **Then** the visitor sees 015's "Check your email to confirm. If it's not there, look in spam or Promotions." and 015 sends one confirmation email.
2. **Given** the same email again, **When** submitted, **Then** the visitor sees the same success message (no account enumeration).
3. **Given** the updates box not ticked, **When** submitted, **Then** the form explains the box is needed to send updates, without pre ticking it.
4. **Given** the network fails, **When** submitted, **Then** the form keeps the input and offers to try again.

---

### User Story 8 - Students and parents get their own page (Priority: P3) Partial

A parent abroad reads why paying per minute is fair, how the spending cap works, how to stop any time, what the receipt shows, and how Dakika handles minors through parent controlled accounts. During the hackathon this is a section on home. The full `/students` page follows.

**Why this priority**: Students arrive through a tutor's link, so the tutor card already carries the promise. A full page is valuable but not critical in two weeks.

**Independent Test**: Read the home students section (hackathon) or `/students` (later) and confirm the cap, stop any time, receipts and safeguarding summary are present and the safeguarding link works.

**Acceptance Scenarios**:

1. **Given** home during the hackathon, **When** the visitor taps "I'm a student", **Then** they jump to the students and parents section, which tells them to ask their tutor for their Dakika link and offers the judge demo.
2. **Given** the full page (later), **When** a parent reads it, **Then** it states that under 18s use a parent controlled account and links to the safeguarding policy.

---

### User Story 9 - Stories, standalone translations and press (Priority: P3) Later

After the pilot, real tutors' stories (with consent) appear as articles. Kiswahili pages follow. A press page offers the brand kit.

**Why this priority**: Needs real pilot outcomes and translation work. Specified now so the content model and routes are ready.

**Independent Test**: Publish one story with a consent reference and one without, and confirm the second fails the content check.

**Acceptance Scenarios**:

1. **Given** a story whose subject has no consent reference, **When** the content check runs, **Then** it fails and the story is not published.
2. **Given** a Kiswahili version of a page exists, **When** the English page renders, **Then** it declares the alternate language version.

### Edge Cases

* **Live counter source down or slow.** Hide the number, keep the label with "unavailable right now", never block the page render on it, and never cache an error as a value.
* **Live counter at zero.** Before the first real session the strip says the first pilot sessions are coming and shows no number.
* **Calculator input.** Empty, zero, negative, letters, very large (above 1,000 USD or 150,000 KES an hour), many decimals, thousands separators ("1,950" or "1 950"), pasted currency symbols, switching currency with a value entered (values are not converted, the example resets to that currency's default), rounding of fees to the cent.
* **Testnet limit.** Rates above `TESTNET_RATE_MAX_USD_PER_MINUTE` are allowed in the calculator (it models production) but carry the testnet note.
* **Stale comparison facts.** Each competitor figure has a checked date. Facts older than 90 days are flagged by the content check for review before the next deploy.
* **No real testimonials.** Section hidden. Never placeholders, stock photos or invented names.
* **Downstream pages missing.** Developer landing (011), legal pages (014), demo pages (013) or waitlist endpoint (015) not ready. Links are hidden or lead to an owner provided placeholder, never to a 404, and the sitemap excludes them.
* **Tutor link preview.** Unknown slug, tutor not ready, very long names or subjects, non Latin names, tutor deleted their account (generic card), rate in a currency other than USD or KES (generic amount line), WhatsApp caching an old preview.
* **Slow networks and data saver.** No hero video, no third party scripts, fonts subset, images below the fold lazy loaded, total home page weight within budget.
* **JavaScript disabled or failed.** All content and navigation readable. Mobile menu falls back to the footer links. Calculator shows the worked example.
* **Accessibility.** 200 percent zoom, 320 px reflow, screen reader landmarks and headings, keyboard only navigation of the mobile menu, reduced motion for the hero card.
* **Old links and typos.** Unknown marketing paths show the branded 404 with search for help articles and main links. Trailing slashes and case differences resolve to the canonical URL.
* **Server errors.** The 500 page shows a plain apology, the request id when known (the `X-Request-Id` value of the failed API call, prefix `req_`), and links home and to status.
* **Crawlers and previews.** Preview deployments are never indexed. Room and booking pages are not indexed unless the tutor opts in (owned by 005).
* **Abuse of the waitlist.** Bots and repeated submissions are rate limited by 015 (`WAITLIST_SIGNUPS_PER_IP_PER_HOUR`, `WAITLIST_RESEND_MIN_MINUTES`). 015's form has a honeypot field and never reveals whether an email already exists.
* **Waitlist without JavaScript.** 015's form needs JavaScript. Without it the page shows a short note with the `hello@` address instead of a broken form.
* **Time zones.** "As of" times on the counter and article "updated" dates show in the viewer's time zone with the zone named.
* **Copy drift.** Marketing copy that repeats a guarantee, fee or deposit rule must use the same strings or constants as the product so the numbers never disagree.

## Requirements *(mandatory)*

### Functional Requirements

**Global layout**

- **FR-001**: Every marketing page MUST share one layout with the testnet banner (from 002, wording fixed by DR-037) at the top, a skip link, the site header, a single `main` landmark, and the footer.
- **FR-002**: The header MUST show the Dakika wordmark linking home, links to For tutors, How it works, Pricing, Security and Help (plus For students and Developers when those pages are live), "Sign in", and one primary action "Start teaching". On screens under 768 px the links MUST move into an accessible menu.
- **FR-003**: The footer MUST group links into Product, Company, Help, Developers and Legal, include all six legal pages owned by 014 and "What is real in this demo", the testnet statement in the DR-037 wording ("Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value."), "Built on Fiber Network" as text only with no Fiber logo (DR-057), the tagline, the open source licence line with the repository link, and the copyright line.
- **FR-004**: Navigation, footer and sitemap MUST be generated from one site map of pages with a live or later status, so a later page never appears as a link.

**Home `/`**

- **FR-005**: Home MUST show the headline "Get paid by the minute while you teach." and the sub headline from the screens doc, a primary "Start teaching" and a secondary "I'm a student", and a text link "Judging? Try it in 2 minutes" to `/demo`.
- **FR-006**: Home MUST show a hero session card that demonstrates the live counter and receipt lines, labelled as an illustration, playing once for at most 10 seconds, then stopping with a replay control, and static under reduced motion. No marketing animation loops (DR-056).
- **FR-007**: Home MUST show the proof strip with the live testnet minutes count from 012's public stats endpoint `GET /app/public/stats` (label, number, as of time, verify link), plus text badges "Built on Fiber Network", "Open source on GitHub" and "Made for the Show Me the Use Case hackathon, December 2026". It MUST hide the number when the source fails or reports zero.
- **FR-008**: Home MUST show three steps (set your rate, share your link, watch your earnings tick up while you teach), the four guarantees in plain words, a compact fee calculator linking to Pricing, the students and parents section (hackathon), and a closing call to action.
- **FR-009**: Testimonials MUST appear only when at least one pilot quote with written consent exists, showing first name, subject and town, and MUST NOT use invented quotes, star ratings, user counts, customer logos or press logos.

**For tutors `/tutors`**

- **FR-010**: For tutors MUST cover keep 100 percent, paid during the lesson, never owed more than a minute, the no-show deposit, sharing on WhatsApp, an earnings example in KES computed with the same rules as the calculator, the steps to get ready, the testnet note, and the waitlist form when 015 is live, with "Start teaching" as the only primary action.

**For students `/students`**

- **FR-011**: The students and parents content MUST cover paying only for minutes received, the spending cap, stopping any time, receipts with payment references, how to get a tutor's link, and a safeguarding summary that under 18s use parent controlled accounts with a link to the safeguarding policy. During the hackathon it is a home section. The full page is later.

**How it works `/how-it-works`**

- **FR-012**: How it works MUST explain, in order, setting a rate, sharing the link, starting a session (preflight and cap), the live meter (one payment per minute, billed at the end of each minute, partial final minute free), what happens if the call drops (pause and resume), ending and receipts, and booking with a deposit using the exact deposit copy from the screens doc and `DEPOSIT_MINUTES`.
- **FR-013**: How it works MUST include real product screenshots once screens exist, each with alt text describing what it shows, and MUST link to Pricing for the full calculator.

**Pricing `/pricing`**

- **FR-014**: Pricing MUST host the full fee calculator. Inputs are an hourly rate and a currency (USD or KES). Outputs are the rate per minute, what the student pays per hour including the fee, the fee per hour, what the tutor receives per hour, the deposit for a booked session, and the comparison. The initial currency follows DR-010 for anonymous visitors (KES when the browser time zone is Africa/Nairobi, USD otherwise), and the server rendered default is the USD example.
- **FR-015**: The calculator MUST compute the fee from `HUB_FEE_PPM` and the deposit from `DEPOSIT_MINUTES`, using integer minor units with half up rounding to the cent, and MUST match the test vectors in the calculator contract.
- **FR-016**: The comparison MUST show, for the same hourly rate, what the tutor keeps on Preply at 33 percent and 18 percent commission, through a PayPal invoice cashed out to M-Pesa at about 3 percent conversion (labelled "if the client pays"), and on Dakika (100 percent, with about 1 percent cash out in production labelled as an estimate), plus when the tutor is paid and the risk of not being paid, each with source and checked date.
- **FR-017**: Pricing MUST show the default worked example (15 USD an hour) in server rendered HTML so it reads without JavaScript, and MUST announce result changes politely once after typing pauses.
- **FR-018**: Pricing MUST explain who pays what in one sentence each (tutor pays nothing to Dakika now, student pays the fee on top, deposit rules) and note that Tutor Pro is a later idea without a price commitment.

**Security `/security`**

- **FR-019**: Security MUST state the four guarantees in plain words, explain bounded authority (cap, payee and amount checks, one payment per minute), state custody honestly for the testnet build and the roadmap, render the real versus mocked table from 013's single source, summarise data protection with a link to the privacy notice, and list responsible disclosure and security contact (from 014's `security.txt`).

**Technology `/technology`**

- **FR-020**: Technology MUST explain why per minute payments need a payment channel network, how hold invoices implement fair deposits, how the hub routing fee is the revenue, the pinned node version, an architecture diagram with an equivalent text description, the real versus mocked summary, and links to the repository evidence, the public health endpoint and the developer landing.
- **FR-021**: Banned crypto words MAY appear only inside sections labelled "For engineers" on Technology (and in 011's developer portal sections labelled the same way, DR-038), each term explained in plain words on first use. The rest of Technology, its title, description and Open Graph card use the glossary vocabulary.

**Developers hand off**

- **FR-022**: The site MUST link to `/developers` (owned by 011) from the footer and, when live, the header, and MUST provide 011 with the marketing layout, brand components and the developer audience line. If 011's page is not live, the links MUST be hidden.

**About `/about` and Contact `/contact`**

- **FR-023**: About MUST cover the mission, why Kenya, the team (names, roles and photos only with each person's agreement), the hackathon context, and the open source repository, and MUST NOT name advisors, partners or investors without written agreement.
- **FR-024**: Contact MUST list separate addresses for general support, safeguarding, security and general enquiries (`hello@`) with expected response times owned by 014, and MUST NOT collect personal data in a form during the hackathon. No page MAY show these addresses before Cloudflare Email Routing delivers each of them to the team inbox (DR-053).

**Help `/help`, `/help/[slug]`**

- **FR-025**: Help MUST list the launch articles grouped by topic. The eleven launch articles cover what Dakika is, fees, how per minute payments work, if the call drops, deposits and no-shows, spending caps, receipts and payment references, currencies and the demo rate, withdrawals on testnet, minors and safeguarding, and your data.
- **FR-026**: Each article MUST be an MDX document with validated front matter (title, description, topic, audience, order, updated date, related articles, status), MUST render with breadcrumbs, updated date and related links, and articles that restate a policy MUST reuse the policy's words.

**Stories `/stories`** (Later)

- **FR-027**: Stories MUST be MDX articles with a consent reference for every named person and photo, first name plus town only unless the person agrees otherwise, and an updated date. The list page MUST be hidden until the first story is published.

**Waitlist `/waitlist`** (Partial)

- **FR-028**: The waitlist page and the For tutors section MUST place 015's waitlist form component, which collects an email, an interest (tutor, student or parent, developer or organisation, other), an unticked consent box with 014's wording, a hidden honeypot field and the source path, submits to `POST /app/waitlist`, shows the same "check your email" message for new and repeated emails, keeps input on failure, and links to the privacy notice. Confirmation happens on 015's `/waitlist/confirm`.

**Errors**

- **FR-029**: Unknown paths MUST show a branded 404 with a plain message, links to home, help and pricing, and return status 404.
- **FR-030**: Server errors on marketing pages MUST show a branded error page with a plain apology, the request id when available, a retry action and a link home, without exposing technical details.

**SEO**

- **FR-031**: Every indexable page MUST have a unique title of at most 60 characters following the title pattern, a unique description of at most 155 characters, exactly one H1, a canonical URL on `https://dakika.codewitheugene.top`, and `lang` set.
- **FR-032**: The site MUST serve `/sitemap.xml` listing live marketing and help pages with last modified dates, and `/robots.txt` allowing marketing pages, disallowing app and operator areas, and pointing to the sitemap. Preview deployments MUST send a no index signal on every response.
- **FR-033**: Home MUST include Organization and WebSite structured data. Pricing MUST include Service structured data with the fee as an offer. Help articles MUST include BreadcrumbList. Stories (later) MUST include Article. No review or rating markup.
- **FR-034**: Search contexts MUST pair the name with the descriptor "pay by the minute tutoring".

**Open Graph**

- **FR-035**: Every marketing page MUST have an Open Graph image generated from 002's shared link card template with the page's headline, plus title, description, URL, type and a large Twitter card, all with absolute URLs.
- **FR-036**: The site MUST serve a tutor link preview image for any tutor slug, built from the tutor's public card (display name, subject, rate an hour in their display currency, "Pay by the minute", testnet note), under 300 KB, cached and refreshed when the tutor's public card changes, falling back to the generic card for unknown or unavailable tutors. 007 and 008 reference it from the room and booking pages.

**Performance**

- **FR-037**: Marketing pages MUST meet the budgets in the routes contract, at minimum largest contentful paint under 2.5 seconds, layout shift under 0.1 and interaction to next paint under 200 ms on a mid range Android phone over 4G, and MUST load no third party script except the cookieless analytics owned by 015.

**Accessibility**

- **FR-038**: Every marketing page MUST meet WCAG 2.2 AA, work from 320 px wide and at 200 percent zoom, have landmarks and ordered headings, be fully keyboard operable including the mobile menu and calculator, honour reduced motion, and convey state without colour alone.

**Internationalisation readiness**

- **FR-039**: All marketing copy MUST come from translatable message files or per language MDX documents, never hard coded or baked into images. Layouts MUST tolerate 35 percent longer text. Numbers, money and dates MUST use the viewer's locale formatting. When a second language ships, pages MUST declare alternates.

**Analytics hand off**

- **FR-040**: The site MUST emit only events from 015's event taxonomy (`cta_clicked`, `outbound_link_clicked`, `waitlist_submitted` through 015's form), sent with 015's `track()` helper, with no personal data, email, slug or free text in event properties. 015's analytics loader is mounted in the marketing layout and never on `/ops` (DR-041).

**Content governance**

- **FR-041**: Every number, claim and comparison on the site MUST come from a claims register entry with a source, a checked date and an owner. The content check MUST fail on a claim without a source, a published testimonial or photo without consent, or an invented logo.
- **FR-042**: Marketing copy MUST pass 002's copy check, and guarantees, fees and deposit wording MUST reuse the product strings and constants.

### Key Entities *(include if feature involves data)*

* **Site page.** A route with title, description, status (live or later), indexable flag, primary action, Open Graph headline and owner.
* **Navigation and footer link.** Label, destination, group and visibility condition.
* **Help article and story.** MDX document with validated front matter.
* **Claim.** A sourced fact (value, wording, source, checked date, owner) used on pages.
* **Testimonial.** A pilot quote with person's first name, subject, town and consent reference.
* **Fee calculation.** Inputs (hourly rate, currency) and derived outputs.
* **Public stats.** The read only count of minutes paid on testnet, consumed from 012.
* **Waitlist submission.** Sent to 015, not stored by this feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Home, For tutors, How it works, Pricing and Security reach largest contentful paint under 2.5 seconds and a mobile performance score of at least 90 on a mid range Android 4G profile.
- **SC-002**: All marketing pages score 100 for accessibility and SEO in automated audits and pass a manual keyboard and screen reader pass.
- **SC-003**: At least 4 of 5 tutors in hallway tests can say, after 30 seconds on home, how much of their rate they keep and when they get paid.
- **SC-004**: At least 4 of 5 testers compute the student's hourly cost for their own rate with the calculator in under 1 minute.
- **SC-005**: 100 percent of calculator outputs match the contract test vectors.
- **SC-006**: Tutor link previews render as large cards in WhatsApp on Android and iOS for 5 of 5 test tutors, each image under 300 KB.
- **SC-007**: Zero invented numbers, logos, quotes or partners at submission, verified by the claims register review and the content check.
- **SC-008**: A judge reaches the real versus mocked table from any marketing page in at most two clicks.
- **SC-009**: Every page in the site map returns 200 and every link on marketing pages resolves (no 404s) at the feature freeze (12:00 Nairobi, 17 December, DR-050) and again at submission.
- **SC-010**: At least 30 percent of visitors who reach For tutors during the pilot week click "Start teaching" or join the waitlist, measured by 015.

## Assumptions

* The canonical origin is `https://dakika.codewitheugene.top` on Vercel Pro and the API is `https://api.dakika.codewitheugene.top`, per "Domains and hosting" in `docs/specs/README.md`. Preview deployments use Vercel preview URLs.
* Contact addresses use the same domain (`hello@`, `support@`, `safeguarding@`, `security@dakika.codewitheugene.top`) and inbound mail is routed to the team inbox with Cloudflare Email Routing before any page shows them (DR-053). Response times are set by 014.
* The live minutes count comes from `GET /app/public/stats`, a public read only endpoint owned by 012 and cached 60 seconds (master map API surface). Until it exists the proof strip hides the number.
* The real versus mocked table has one source, `client/content/demo/real-vs-mocked.ts`, owned by 013, rendered by both `/demo-status` and `/security` with 013's table component and checked against the docs table by 013's test (DR-047).
* The tutor's public card data comes from 005's `GET /app/tutors/{slug}/public`, and its money formatting from 006's money module exported through 001's shared module (DR-010).
* Sign in accepts a safe relative `next` destination and the role preselection `as=tutor` or `as=student` from 004, so "Start teaching" continues to tutor setup.
* Analytics is self hosted cookieless Umami at `stats.dakika.codewitheugene.top` (015, DR-041), so no cookie banner is needed on marketing pages.
* Constants are referenced by name from `docs/specs/constants.md` (DR-014). Marketing strings live in `client/messages/en.json` (DR-055). Help articles and stories share the Fumadocs configuration in `client/source.config.ts` with 011 (DR-054).
* The calculator models production pricing in fiat and does not use the demo exchange rate or shannons. It shows the testnet cap as a note.
* Comparison facts are taken from `docs/5. solution/07-business-model-and-metrics.md` and `docs/4. problem/03-evidence-and-numbers.md` as checked on 4 December 2026.
* The students and parents content is a home section during the hackathon, matching the brand research's recommendation.
* English is the only language at submission. Kiswahili and Bahasa Indonesia are later (F32).
