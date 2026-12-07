# Analytics, research and growth research

Decisions for `plan.md`, each as Decision, Rationale, Alternatives considered. Sources are `docs/5. solution/07-business-model-and-metrics.md`, `docs/4. problem/06-user-research-plan.md`, `docs/7. build-steps/06-pilot-runbook.md`, `docs/3. what-to-build-research/06-business-model-go-to-market-and-roadmap.md`, the H tech stack note and Modern Web Guidance guides retrieved on 4 December 2026.

## R1. Umami, self hosted, cookieless

**Decision**: Run Umami 3.5.1 as a Compose service on the VPS with its own `umami` database and database role on the existing Postgres 18 server, published through the existing Cloudflare Tunnel as a second public hostname `stats.dakika.codewitheugene.top` (001 publishes the API the same way and uses no Caddy).

**Rationale**: Pinned in the stack. Umami sets no cookies and builds its daily visitor hash from a rotating salt, so no consent banner is needed, which the H note confirms while still requiring a privacy notice (014). Self hosting keeps visitor data on Dakika's VPS, which avoids a cross border transfer under the Data Protection Act and fits the "minimal data" privacy section. A separate database and role means a bug in either app cannot read the other's tables.

**Alternatives considered**: Umami Cloud Hobby (less to run, but a foreign processor and transfer clause). Plausible (cloud in the EU or community edition, similar privacy, not pinned). PostHog (sets cookies unless memory persistence is used, heavier, brings back the banner). Google Analytics (cookies, consent banner, data leaves the country, contradicts the honest by default brand).

## R2. Two channels, one taxonomy, no stitching

**Decision**: Client UI events go to Umami. Server facts derived from domain events go to Dakika's `analytics_events` table. Funnels are step counts per period across both, never per person journeys joined across systems.

**Rationale**: Payment and session facts are already authoritative in Dakika's database, so copying them to Umami adds personal data risk for no gain. Not stitching anonymous web visits to accounts is the strongest privacy property and the easiest to explain in the privacy notice. Aggregate step counts per week are enough to see where people drop off.

**Alternatives considered**: Send everything to Umami with a hashed user id (pseudonymous personal data in a second system, joinable). Send everything to the database (loses Umami's page view, referrer and device reporting, and makes anonymous marketing traffic personal data in our main database).

## R3. Manual page views with route pattern rewriting

**Decision**: Load the tracker with `data-auto-track="false"`, `data-do-not-track="true"` and `data-exclude-search="true"`. A client component calls `umami.track((props) => ({ ...props, url: toRoutePattern(pathname), referrer: referrerDomain(document.referrer) }))` on first load and on every App Router navigation. `toRoutePattern` maps the master route map's dynamic segments (`/r/[slug]`, `/b/[slug]`, `/s/[ses_id]`, `/s/[ses_id]/summary`, `/bookings/[bkg_id]`, `/receipts/[ses_id]`) to their pattern and keeps public content slugs (`/help/[slug]`, `/developers/docs/...`).

**Rationale**: Automatic tracking would record `/r/amina-math` and `?ref=` values, which identify tutors and can carry personal data. Doing it in one function gives one place to test. Umami's tracker function form lets the page view payload be replaced before sending. The attributes and callback must be confirmed against the 3.5.1 tracker in task T005, since tracker options can change between majors.

**Alternatives considered**: Umami's `data-before-send` hook (equivalent, but manual tracking also fixes single page navigation counting). Server side page view proxy (more code, and loses the visitor hash).

## R4. One tracking function with allow lists

**Decision**: `track(name, props)` in `client/lib/analytics.ts` accepts only names typed from `client/lib/analytics-taxonomy.ts`. Each name has a zod schema of allowed properties with enum values. Unknown properties are dropped, invalid values drop the event, and in development an invalid call throws so mistakes are caught early.

**Rationale**: Privacy rules enforced by code review alone fail. A typed allow list makes it impossible to pass an email or slug by accident, and enum values prevent free text.

**Alternatives considered**: Calling `umami.track` directly from components (no enforcement). A denylist regex for emails and ids (misses names and slugs).

## R5. Opt out and browser privacy signals

**Decision**: No request is made when `navigator.globalPrivacyControl` is true, when Do Not Track is `1`, or when `localStorage["umami.disabled"]` is set (Umami's documented switch, set by the `AnalyticsToggle` component placed on 014's Cookie Notice and on `/account/privacy`). Checks happen before the script is even loaded. There is no account level analytics consent, because analytics never knows who the person is.

**Rationale**: The `privacy` guide's privacy protective defaults. GPC is a legally meaningful opt out signal in several jurisdictions and costs one line.

**Alternatives considered**: A consent banner (not needed for cookieless analytics, adds friction, the guide warns about consent fatigue).

## R6. Loading the tracker without hurting performance

**Decision**: `next/script` with `strategy="lazyOnload"` and `fetchPriority="low"`, `async`, from `NEXT_PUBLIC_UMAMI_ORIGIN` (`https://stats.dakika.codewitheugene.top`) plus `/script.js`, carrying the request nonce where 014's nonce policy applies. 014's Content Security Policy lists `NEXT_PUBLIC_UMAMI_ORIGIN` in `script-src` and `connect-src` (DR-016, DR-041). The loader is mounted in the marketing, app and developer layouts and never in the ops layout.

**Rationale**: The `optimize-script-priority` guide says to deprioritise analytics with `fetchpriority="low"` and `async`. Lazy loading after the page is idle keeps LCP unchanged (SC-008) and makes analytics failures invisible (FR-006).

**Alternatives considered**: Proxying the script through the client's own origin (first party path survives more blockers, but blocked analytics is acceptable and the extra rewrite is unnecessary).

## R7. Server facts from domain events

**Decision**: `server/src/growth/facts.ts` subscribes to the master map domain events through 001's event bus and writes one `analytics_events` row per event, using the event id as a unique `source_event_id` so redelivery is idempotent. It derives `tutor_activated` when a paid `session_ended` is the tutor's second paid session with the same student, that is the first paid session with a returning student (DR-043). Facts are deleted after `ANALYTICS_FACT_RETENTION_DAYS` by a daily pg-boss job.

**Rationale**: Owners already emit these events. Subscribing keeps 015 out of their tables and their code. The unique key gives exactly once storage on top of at least once delivery.

**Alternatives considered**: Querying owner tables directly for every metric (violates data ownership). Owners calling a 015 function (couples every feature to analytics).

## R8. Metrics computed by SQL over owner read models

**Decision**: `MetricsService` computes each metric for a period and cohort using owner service reads (007 sessions summary, 008 deposit outcomes, 005 room ready times, 004 user flags, 013 demo markers) plus `analytics_events` and the research registry. Results are not cached in the MVP. Weeks start Monday 00:00 Africa/Nairobi.

**Rationale**: Pilot volumes are tiny. Live computation means the console and the submission export always agree (SC-005). The business model doc says metrics are instrumented from the database.

**Alternatives considered**: A metrics snapshot table refreshed by a job (staleness, another table). Computing from Umami (anonymous data cannot express activation).

## R9. Waitlist double opt-in that scanners cannot trigger

**Decision**: Signup stores `pending` with a SHA-256 hash of a 32 byte confirm token. The email link opens `/waitlist/confirm?t=...`, a page with a "Confirm" button that POSTs the token. Confirmation records the `marketing_email` grant in 014 with the signup as the subject. Unsubscribe uses 014's stateless consent token, and the `/unsubscribe` page and RFC 8058 one click endpoint are served by 010 (DR-033), so 015 builds no unsubscribe of its own. The confirmation page sets `Referrer-Policy: no-referrer` and removes the token from the address bar with `history.replaceState` after reading it.

**Rationale**: Mail providers and security scanners fetch links, which would confirm people without their action if GET did it. A POST from a page needs a person. Hashing the token means a database leak cannot confirm anyone. One consent store (014) means one unsubscribe works for every marketing email, as the General Regulations require. Removing the token from the address prevents it leaking to analytics or referrers.

**Alternatives considered**: GET confirmation links (scanner confirmations break proof of consent). Confirmation codes typed into the site (more friction than one tap).

## R10. Research registry is structured, notes stay in the team drive

**Decision**: Store participants with pseudonym codes, consent items, stage, optional contact and account link, structured debrief answers and a short `notes_location` label. No free text notes field exists. Approved uses (quotes, screenshots, clips) are recorded as short labels that reference the results doc, validated against consent.

**Rationale**: The research plan says notes stay in the team drive and only anonymised summaries are committed. Not having a notes field is the only reliable way to keep them out. Structured debrief answers are what the metrics need (repeat intent).

**Alternatives considered**: A spreadsheet only (cannot tag pilot sessions in metrics, no audit). A full CRM (overkill for 15 people).

## R11. Front end patterns from Modern Web Guidance

**Decision**: Waitlist form is a native `<form>` with `type="email"`, `autocomplete="email"`, a fieldset of radio buttons for interest, an optional native `<select>` for country, a consent checkbox with the statement inline, validation after interaction with `aria-invalid` synced, and a visually hidden trap field excluded from the accessibility tree and tab order. The registry list uses a semantic `<table>` with `<th scope>` that reflows on narrow screens. Withdraw confirmation uses native `<dialog>`. The north star chart has a data table alternative.

**Rationale**: Guides retrieved with `npx -y modern-web-guidance@latest retrieve <id>` on 4 December 2026.

* `privacy` (data minimisation, inline explanation next to the field, opt out as easy as opt in, privacy protective defaults, delete data when the purpose ends).
* `optimize-script-priority` (`fetchpriority="low"` and `async` for analytics).
* `forms` and `accessible-error-announcement` (labels, validation after interaction, error announcement).
* `responsive-table` (header semantics and small screen reading for the registry).
* `dialog` (native modal for withdraw confirmation).

**Alternatives considered**: A charting library alone for metrics (inaccessible without a table). shadcn data table (heavier than a semantic table for tens of rows).

## R12. Founding tutor offer and referrals are designed but deferred

**Decision**: Specify tables (`offer_enrollments`, `referrals`), constants and contracts now. Build after the hackathon. The waiver removes the student's 2.5 percent fee for that tutor's sessions by having 006 set the hub channel toward that tutor to `tlc_fee_proportional_millionths` 0 for the waiver period (restored to `HUB_FEE_PPM` after), applied by 006 by setting the hub's fee toward that tutor to zero during the waiver (or by a refund payment if 006 finds per channel fee changes unsafe on mainnet). Tutors still receive 100 percent of their rate (DR-015). Referral attribution uses a first party code carried from the landing page to 004's signup request, never a third party cookie. Referral codes are derived as a short HMAC of the referrer's user id, so no code table is needed.

**Rationale**: Both only matter with real money. G4 holds because tutors still receive their full rate, so no constitution amendment is needed (DR-015). Designing the data now keeps the hackathon schema stable.

**Alternatives considered**: Building them now (no value on testnet, risks the deadline). Coupon codes typed at checkout (Dakika has no checkout).
