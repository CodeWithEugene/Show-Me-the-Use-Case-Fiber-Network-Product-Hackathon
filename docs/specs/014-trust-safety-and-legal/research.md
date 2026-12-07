# Research: Trust, safety and legal

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Date**: 2026-12-04

Each decision is recorded as Decision, Rationale and Alternatives considered. Legal points are practitioner analysis for a Kenyan advocate to confirm, not legal advice. Sources are the research note `docs/_research/notes/I-brand-marketing-devplatform.md` section 5, the Data Protection (General) Regulations 2021 (Legal Notice 263 of 2021, ODPC copy, text extracted and read on 4 December 2026), and the Modern Web Guidance guides listed in R23.

## R1. Where policy texts live and how versions are tracked

**Decision.** Policy texts are MDX files in `client/content/legal/<slug>.mdx`, compiled by a `legal` collection in fumadocs-mdx (pinned 15.6.5) with a zod frontmatter schema (`slug`, `title`, `version`, `effective_at`, `material`, `review_status`, `summary`, `change_summary`). Earlier versions are kept as `client/content/legal/archive/<slug>@<version>.mdx`. The server holds a registry file `server/src/legal/policy-registry.ts` listing every published version with its SHA-256 content hash, and seeds the `policy_documents` table from it at migration time. A CI script `server/scripts/check-policy-registry.ts` reads the client files, recomputes hashes and fails if any file changed without a new version or if the registry and files disagree.

**Rationale.** Lawyers and reviewers edit text in pull requests, git history is the audit trail, pages render statically (no API dependency for legal pages, fast LCP), and the server can still validate the exact version a user accepted. fumadocs-mdx is already pinned for the docs portal and help centre, so no new dependency.

**Alternatives considered.** Storing texts in the database with an admin editor (needs an editor, auth and review flow, more code, weaker review trail). Fetching texts from the API at render time (legal pages go down when the API does). Plain markdown with a new parser (a new dependency when MDX is already pinned). A shared package between client and server (the repo deliberately has two independent folders, and a CI only cross read is enough).

## R2. Version numbering and material change

**Decision.** `MAJOR.MINOR`. Major means material, requiring acceptance before the next session or booking. Minor means non material, change log only. Version 1.0 of each document is the hackathon draft. Advocate edits before the pilot that change obligations become 2.0, pure wording becomes 1.1.

**Rationale.** Two levels are enough to drive the only behaviour that differs (re-acceptance or not). Semantic patch levels add nothing for legal text.

**Alternatives considered.** Date based versions (harder to compare, ambiguous for same day fixes). Full semver (a third level with no behaviour).

## R3. How acceptance is captured at sign up

**Decision.** 004's verify step, for a new email only, renders the `SignupAgreement` component from this feature. On submit, 004's account creation handler calls `legal.recordSignupAgreement(tx, ...)` inside the same database transaction that inserts the user. One required checkbox agrees to the Terms, which incorporate Acceptable Use, Deposits and Refunds, Safeguarding and Testnet Demo by reference. A second required checkbox is the age attestation. Privacy and Cookie notices are acknowledged by display and link. One acceptance row per document version is written. A stale version aborts the transaction with `policy_version_stale`.

**Rationale.** Atomicity means no account exists without its acceptances (SC-002). Incorporation by reference is common practice and keeps the step under 30 seconds. Separate rows per document let a later material change to one document target only that document.

**Alternatives considered.** A checkbox per document (five boxes, slower, more abandonment, no legal gain). Accepting after account creation (accounts without acceptances if the browser closes). Click wrap on every sign in (annoying, no benefit).

## R4. "Data processing consent" versus lawful basis

**Decision.** The service's core processing relies on contract (and legitimate interests for security, fraud prevention and safety), not consent. The system records an acknowledgement of the Privacy Notice version shown. Consent is used only for optional purposes (marketing email, research participation, parental consent for a minor during the pilot). Finer research consents such as named quotes are recorded in 015's research registry, the single record for them (DR-032).

**Rationale.** Section 32 of the Act lets consent be withdrawn at any time. If the whole service rested on consent, withdrawal would oblige Dakika to stop processing needed to pay tutors and keep receipts. The research note already lists contract for sessions and payments and consent for marketing. Regulation 6(4) and 6(5) of the General Regulations require fresh consent for incompatible new purposes, which the consent model supports.

**Alternatives considered.** A blanket "I consent to processing" checkbox (legally weak, bundled, and misleading about what withdrawal does).

## R5. Consent record shape and unsubscribe

**Decision.** Append only event rows (`grant` or `withdraw`) per subject and purpose, current state is the latest row. Subjects are `user` or `waitlist_signup`. Marketing email unsubscribe uses a stateless HMAC signature over `(subject_type, subject_id, purpose = marketing_email, action = withdraw)` keyed by `CONSENT_TOKEN_SECRET`. This feature builds the link (`unsubscribeUrl`, pointing at `https://dakika.codewitheugene.top/unsubscribe?t=...`) and verifies it (`verifyUnsubscribeToken`). 010 serves the `/unsubscribe` page and its `GET` and `POST` (RFC 8058 one click) endpoints, adds the `List-Unsubscribe` and `List-Unsubscribe-Post` headers, and records the withdrawal through `ConsentService.record` (DR-033).

**Rationale.** An event log is proof of consent (section 32 puts the burden of proof on the controller) and never loses history. Withdrawal only tokens are harmless if forwarded. One click unsubscribe satisfies regulation 17 (opt out instructions in every message) and mailbox provider bulk sender rules.

**Alternatives considered.** A mutable boolean on the user (loses evidence). Database stored random tokens (more storage and expiry handling for no extra safety, because the token can only withdraw).

## R6. Age assurance in the MVP and later

**Decision.** MVP. Self attestation checkbox "I am 18 or older", stored on the Terms acceptance as `attestation = adult_18_plus`. No date of birth. Minors only via a parent's account, with the child's first name only (DR-035) and written consent recorded by an operator (`parental_consent_minor`). Later. Parent controlled accounts with child profiles holding first name and an age band (`under_13`, `13_to_15`, `16_to_17`), an in product parental consent flow informing the parent of risks and safeguards (regulation 13(2)(c)), and an age verification method chosen in the DPIA. No under 13s in the United States until a COPPA compliant verifiable parental consent method exists.

**Rationale.** Section 33 requires parental consent and appropriate age verification for children's data. Building verification in two weeks is not feasible, so the research note recommends adults only. The Modern Web Guidance privacy guide recommends collecting the lowest granularity needed, so an attestation or an age band, never a birth date.

**Alternatives considered.** Date of birth at sign up (more data, no real verification). ID document checks (disproportionate, new processor, high risk data). Blocking parents entirely (loses the Fatima persona, a core paying customer).

## R7. Report form design

**Decision.** One form at `/report` with ten categories, optional context references prefilled from query parameters that carry only public ids (`ses_`, `bkg_`, `tut_`), description 20 to 5,000 characters, optional contact email for signed out reporters, a hidden honeypot field, no uploads. Urgent categories show emergency numbers first. Stored as plain text. Severity derived from category, never chosen by the reporter.

**Rationale.** A single form is easy to link from every surface. No uploads avoids malware, illegal imagery storage and large personal data. Derived severity stops everything being marked urgent. Public ids in URLs are fine (no personal data in query strings, per the Privacy rules).

**Alternatives considered.** Separate forms per category (more pages, same backend). A third party help desk (another processor holding sensitive safeguarding data, and harder to link to sessions). Allowing image evidence (Later, after a DPIA and a scanning approach).

## R8. Operator handling split with 012

**Decision.** This feature owns the `AbuseReport` table, its state machine, and the service and ops endpoints (`/ops/reports...`) implemented in `server/src/safety/` and registered on 012's ops router behind 012's operator authentication. 012 renders the queue at `/ops/reports`, fires alerts and writes audit entries through its service. Actions on users go through 012's operator actions and the owning feature (004 suspend, 007 end session).

**Rationale.** Data ownership in `docs/specs/README.md` gives `AbuseReport` to 014 and the console, alerts and audit log to 012. Keeping the state machine with the owner and the UI with the console respects both.

**Alternatives considered.** 012 owning reports entirely (contradicts the ownership table). 014 building its own ops screen (duplicates console chrome and auth).

## R9. Content Security Policy on the web app

**Decision.** Two tiers. Signed in and user generated content routes (`/r`, `/s`, `/b`, `/account`, `/tutor`, `/wallet`, `/bookings`, `/sessions`, `/receipts`, `/ops`, `/developers/keys`, `/developers/webhooks`, `/signin`, `/report`) get a per request nonce CSP with `'strict-dynamic'` from `client/proxy.ts` (Next 16 renamed `middleware.ts` to `proxy.ts`). These routes render dynamically anyway. Static public routes (marketing, legal, help, developer docs) get a static header from `next.config.ts` that enforces every non script directive and allows `script-src 'self' 'unsafe-inline'` plus the analytics origin `NEXT_PUBLIC_UMAMI_ORIGIN` (`https://stats.dakika.codewitheugene.top`, DR-041). The Umami loader and its origin are never present on `/ops` (DR-041). A page that starts rendering user generated text moves to the strict tier in the same change. `require-trusted-types-for 'script'` ships report only everywhere in the hackathon and is enforced later after a clean report period. Reports go to Sentry's security report endpoint through `Reporting-Endpoints`.

**Rationale.** The Modern Web Guidance security guide makes nonce plus `'strict-dynamic'` the core XSS defence and says to wire reporting first. Next.js nonces force dynamic rendering, which would cost static public pages their LCP budget (constitution V). Static public pages contain no user generated text, so the residual XSS risk there is low. Hash based policies can tighten this tier later without making the pages dynamic. Trusted Types enforcement in React 19 and Next 16 is unproven for this codebase, so it starts report only, as the guide's staged rollout advises.

**Alternatives considered.** Nonce CSP on every page (all pages dynamic, slower marketing pages). Hash based CSP with Next's experimental SRI (experimental flag, fragile with the pinned version). Domain allow lists in `script-src` (the guide warns they are bypassable).

## R10. API headers, CORS and CSRF on a shared parent zone

**Decision.** Fastify uses `@fastify/helmet` 13.2.0, `@fastify/cors` 11.4.3 and `@fastify/rate-limit` 11.3.0 (versions from the tech stack note). API responses send `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Cross-Origin-Resource-Policy: same-site`, `Cache-Control: no-store` on authenticated responses, `Referrer-Policy: no-referrer` and `nosniff`. CORS allows credentials only for the origins in `APP_ORIGINS` (`https://dakika.codewitheugene.top` in production). State changing `/app/*` and `/ops/*` requests must carry an `Origin` exactly equal to one of `APP_ORIGINS` (DR-006). Fetch Metadata checks reject `cross-site` non navigation requests on `/app/*` and `/ops/*`. `/v1/*` is exempt from Origin and Fetch Metadata checks because it is server to server with bearer keys (011), and it sends no CORS headers at all, so browsers cannot call it (DR-052).

**Rationale.** The parent zone `codewitheugene.top` has a wildcard record and other subdomains belong to the owner's other projects, so every one of them is "same site" with the app. The session cookie `__Secure-dakika_session` is scoped with `Domain=dakika.codewitheugene.top` so the Vercel server components and the API both receive it (DR-006), and `SameSite=Lax` cookies and `Sec-Fetch-Site: same-site` therefore do not prove the request came from Dakika. An exact Origin check closes that gap, as the guide's caution on `same-site` advises.

**Alternatives considered.** CSRF tokens (more code, the Origin check is sufficient for modern browsers and the API is JSON only). Moving to a dedicated apex domain (best long term, listed as an open question, not in hackathon scope).

## R11. HSTS on Vercel and Cloudflare

**Decision.** Both hosts send `Strict-Transport-Security: max-age=300` on first deploy, raised to `max-age=31536000` (`HSTS_MAX_AGE_SECONDS`) once both hosts are confirmed working, at the latest before the pilot on 13 December. `includeSubDomains` is set on the web app host, which covers the API host and the future status host. `preload` is never set, because preload applies to the registrable domain `codewitheugene.top`, which is shared.

**Rationale.** The guide recommends ramping `max-age`. Preloading the parent would force HTTPS on every unrelated subdomain the owner runs, which is not Dakika's call.

**Alternatives considered.** Setting HSTS at Cloudflare's edge for the whole zone (affects unrelated hosts). Skipping HSTS (fails the baseline).

## R12. Embedding and frame-ancestors

**Decision.** The embed route `/embed/[sln_id]` (owned by 011, DR-051) sends `frame-ancestors` with the exact `https` origins on the allow list of the API key that created the session link, and omits `X-Frame-Options`. All other routes send `frame-ancestors 'none'` and `X-Frame-Options: DENY`. Inside the frame the student signs in through 004 and holds a separate embed session cookie (`Secure; HttpOnly; SameSite=None; Partitioned`) bound to the session link, as 004 and 011 design it (DR-006). The normal session cookie is never used in a frame, and the embed never accepts payment parameters from the host page.

**Rationale.** The guide says cross origin allow lists must use `frame-ancestors` and omit `X-Frame-Options`, since `ALLOW-FROM` is obsolete. The research note requires money carrying iframes to have a strict per account policy.

**Alternatives considered.** Allowing any origin to frame the embed (clickjacking of the end session and cap controls). Reusing the normal session cookie in the frame (not sent cross site with `SameSite=Lax`, and unpartitioned third party cookies are being blocked).

## R13. Client addresses behind Cloudflare Tunnel

**Decision.** Rate limits and report burst detection key on the `CF-Connecting-IP` header when present, which Cloudflare sets and overwrites on every request through the tunnel. The VPS has no inbound ports except SSH, so every production request arrives through the tunnel. In local development the socket address is used. Addresses are used in memory for rate limiting and never stored with reports.

**Rationale.** Without this, every request appears to come from the tunnel connector and one abuser would rate limit everyone.

**Alternatives considered.** `X-Forwarded-For` with `trustProxy` (spoofable if misconfigured, and Cloudflare's own header is authoritative).

## R14. Dependency and secret scanning

**Decision.** Dependabot alerts and security updates for the `client` and `server` pnpm workspaces and GitHub Actions. A CI job runs `pnpm audit --prod --audit-level high` in each folder. A CI job runs gitleaks from its official container image pinned by digest over the full history on the default branch and the diff on pull requests. If the repository is public, GitHub secret scanning with push protection is enabled as well.

**Rationale.** Judges get repository access, which suggests a private repository, where GitHub's own secret scanning needs a paid plan. Dependabot alerts are free on private repositories. gitleaks is free and runs anywhere. Constitution VI forbids committing secrets.

**Alternatives considered.** CodeQL code scanning (needs a paid plan on private repositories, Later). Snyk or Socket (another account and processor for the same signal).

## R15. security.txt and disclosure

**Decision.** A static `client/public/.well-known/security.txt` and an identical route on the API (`server/src/security/security-txt.ts`). Fields `Contact: mailto:security@dakika.codewitheugene.top`, `Expires` under one year, `Policy: https://dakika.codewitheugene.top/legal/responsible-disclosure`, `Preferred-Languages: en, sw`, `Canonical` for each host. No PGP key in the MVP. The disclosure page offers a safe harbour for good faith research within scope, asks for no testing against other users' accounts or payment accounts, no denial of service, no social engineering, and states an acknowledgement time of 3 days and that there is no bug bounty.

**Rationale.** RFC 9116 is the expected format, and a disclosure policy is in the research note's minimum page list.

**Alternatives considered.** A bug bounty platform (cost and claims we cannot back).

## R16. Retention schedule basis

**Decision.** The schedule in `data-model.md` follows regulation 19 of the General Regulations (purpose, period, periodic audit, deletion when the period ends). Key anchors are six years after account closure for acceptances and consent records (the Limitation of Actions Act limit for contract claims), `RECORD_RETENTION_YEARS` for real money payment records on mainnet (tax record keeping, DR-036, pending advocate review), 90 days for fine grained presence events, two years after closure for normal reports and six years for safeguarding reports involving a minor, and the testnet purge by 28 February 2027.

**Rationale.** Each period ties to a purpose that can be explained in the Privacy Notice. Long periods are only for evidence that protects users or Dakika in a dispute.

**Alternatives considered.** Keeping everything for the life of the service (breaches section 39 of the Act). Deleting everything at account deletion (loses evidence needed for safeguarding and legal claims, which regulation 12(4)(e) allows keeping).

## R17. Rights request deadlines

**Decision.** From the General Regulations. Access 7 days (regulation 9(4)). Rectification 14 days, refusal within 7 days with reasons (regulation 10). Portability 30 days, refusal within 7 days (regulation 11). Erasure 14 days (regulation 12(3)). Restriction 14 days, refusal within 14 days (regulation 7). Objection 14 days, and absolute for direct marketing (regulation 8). Restriction of direct marketing by a third party 7 days (regulation 18). All free of charge except portability, where a reasonable fee is allowed but Dakika charges none.

**Rationale.** These are the statutory clocks, and the self serve export (004) meets access and portability instantly.

**Alternatives considered.** A single 30 day target for everything (breaches the 7 and 14 day rules).

## R18. ODPC registration and DPIA

**Decision.** Register as a data controller with the ODPC before the Q1 2027 pilot. Complete a DPIA using the Third Schedule template before any minors processing, and in any case before the real money pilot.

**Rationale.** The registration regulations exempt small controllers only when they do not process for Third Schedule purposes, which include operating an educational institution and providing financial services (research note 5.1). Regulation 49(1) lists processing data relating to children and innovative use of new technology as high risk, and Dakika's per minute payments over a payment channel network is plausibly innovative. Regulation 51 gives the Data Commissioner sixty days when prior consultation is required, so the DPIA must start early.

**Alternatives considered.** Relying on the small business exemption (likely unavailable). Skipping the DPIA for an adults only pilot (defensible for testnet, not for real money).

## R19. Incident response approach

**Decision.** A four level severity scale with named roles (incident lead, communications, scribe) in `contracts/incident-response.md`. Personal data breaches follow section 43 (Data Commissioner within 72 hours of awareness, data subjects informed without undue delay unless the data was protected so that it is unintelligible) and regulations 37 and 38 (notifiable categories include account identifiers together with access codes, and the notification contents). Testnet money incidents follow the operations runbook and are communicated with the testnet disclaimer.

**Rationale.** Dakika stores sign in codes, session cookies and custodial node keys, so a key or credential leak is the most likely notifiable breach.

**Alternatives considered.** No written runbook until mainnet (the pilot handles real personal data now).

## R20. Mainnet compliance roadmap

**Decision.** Dakika stays a technology provider and moves real value only through licensed partners.

| Area | Kenya | Indonesia | Path |
|---|---|---|---|
| Virtual assets | VASP Act 2025 in force since 4 November 2025, CBK and CMA license, regulations published July 2026. A custodial Dakika would likely need a licence | OJK supervises crypto assets. Bank Indonesia does not recognise crypto or stablecoins as a payment instrument and domestic payments must be in rupiah | Partner with a licensed VASP for custody and conversion. Move to non custodial keys on device (W03), which may change the licensing analysis |
| Payments | CBK authorisation for payment service providers under the National Payment System Act if Dakika handles funds | Bank Indonesia payment licensing | Licensed on and off ramp partner holds fiat. Dakika never holds fiat |
| AML and sanctions | VASPs are reporting institutions under anti money laundering law. KYC and sanctions screening by the partner | Same through the partner | Partner KYC at on ramp and payout, Dakika screens nothing itself but forbids sanctioned persons in the Acceptable Use Policy |
| Data protection | ODPC registration, DPIA, section 48 transfers | Personal Data Protection Law 2022 | Local privacy notices per market |
| Consumer protection | Consumer Protection Act 2012, clear refund and no-show policy | Consumer protection law | Deposits and Refunds Policy shown before booking |
| Tax | Tutors as contractors handle their own tax. Platform level taxes on digital services apply to Dakika | Same logic | Income statements for tutors (009) |

**Rationale.** Matches `docs/5. solution/06-security-trust-and-compliance.md` and the research note, and keeps the hackathon honest about what is not licensed.

**Alternatives considered.** Applying for Dakika's own VASP licence first (cost and time far beyond a pilot stage company).

## R21. Disclaimer coverage enforcement

**Decision.** A single list of money routes in `client/lib/legal/money-routes.ts` drives a Playwright test that loads each route with a demo account and asserts the disclaimer text and both links. The disclaimer wording is the DR-037 sentence and lives in `client/messages/en.json` under `legal.testnetBanner` (next-intl, DR-055). 010's email templates use the same string.

**Rationale.** A test fails loudly when a new money screen forgets the banner, which code review alone will miss in a two week build.

**Alternatives considered.** A lint rule (cannot know which screens show money). Manual review (does not scale to the freeze).

## R22. Abuse detection signals (Later)

**Decision.** Self dealing. Tutor and student accounts that share a device signature (hash of user agent plus a coarse network prefix, kept 30 days) or plus addressed variants of one mailbox, and that hold more than three sessions between them under two minutes each in a day. Treasury abuse. More than three new accounts from one network prefix hitting 006's simulated top up limit within 24 hours. Account takeover. A sign in from a new device signature followed by a withdrawal within 24 hours. Each creates one system report per subject per day. No automatic restriction on testnet.

**Rationale.** Simple, explainable rules an operator can verify, using data held only briefly. Automatic punishment of false positives would harm real tutors.

**Alternatives considered.** Machine learning risk scores (no data to train on, opaque). No detection at all before mainnet (leaves the operator blind during the pilot).

## R23. Front end patterns (Modern Web Guidance)

Guides retrieved on 4 December 2026 with `npx -y modern-web-guidance@latest retrieve <id>`.

| Guide | Used for |
|---|---|
| `security` | CSP with nonce and `'strict-dynamic'`, report only rollout, cookie attributes (the `__Host-` prefix was weighed and replaced by `__Secure-` with a `Domain` per DR-006, with exact Origin checks as the compensating control), partitioned cookies for the embed, `frame-ancestors` tiers, HSTS ramp, COOP, CORP, Fetch Metadata, Permissions Policy, WebSocket Origin checks |
| `privacy` | Lowest granularity age data, no tokens in `localStorage`, PII scrubbing from logs, easy withdrawal, no dark patterns in consent |
| `forms` | Native `form` with `method="post"`, visible labels, `fieldset` and `legend` for categories, `required` plus `aria-describedby` help text, explicit submit wording |
| `accessible-error-announcement` | Showing errors only after interaction and syncing `aria-invalid` with `:user-invalid` on the agreement and report forms |
| `dialog` | The material change dialog (Later) as a native modal `dialog` opened with `showModal()`, named by its heading, closed only by explicit choice (`closedby="none"`) |

**Decision.** Use native `form`, `fieldset`, checkboxes and `dialog`. No form library for these forms. The consent switches are checkboxes with visible "On" and "Off" text, not colour alone.

**Rationale.** Constitution V prefers native platform features and requires state in words.

**Alternatives considered.** shadcn Switch and Dialog (fine visually, more JavaScript, and native elements already meet the need).

## R24. Block semantics (Later)

**Decision.** A block is one directional in storage and two directional in effect. Neither party can start a session or booking with the other. Only the blocker can remove it. The blocked user sees "not available" with no reason.

**Rationale.** Two directional effect stops a blocked person circumventing it by inviting the blocker. Silence protects the blocker.

**Alternatives considered.** Notifying the blocked user (can escalate harassment).

## R25. Languages

**Decision.** English is authoritative. Kiswahili and Bahasa Indonesia translations, when added through next-intl, are marked "Translation for convenience. The English text prevails" until reviewed by a qualified translator and the advocate.

**Rationale.** Avoids two binding texts that disagree.

**Alternatives considered.** Machine translated binding texts (unreviewed legal meaning).

## R26. API Terms and developer access (DR-034)

**Decision.** A ninth document, API Terms (`api-terms`, served at `/legal/api-terms`), versioned and hashed like the others, with acceptance kind `accept` and acceptance gate `developer_access`. When 004 turns on developer access it calls `legal.recordPolicyAcceptance(tx, { userId, slug: 'api-terms', version, captureMethod: 'developer_access', requestId })` inside the same transaction, so no account has developer access without an acceptance. A stale version fails with `policy_version_stale`. A later major version of the API Terms asks for acceptance only from accounts with developer access.

**Rationale.** Developers take on duties the general Terms do not cover (key security, rate limits, webhook handling, the embed allow list, their own users' data). Recording the acceptance at the moment access is granted gives the same evidence as sign up, without slowing sign up for the majority who never use the API.

**Alternatives considered.** Folding API duties into the general Terms (every tutor and student agrees to text that does not apply to them). A click wrap on first key creation in 011 (key creation and developer access are separate steps, and DR-034 puts the gate on access).

## R27. Balance forfeiture on deletion (DR-036)

**Decision.** The Privacy Notice (P9), the Testnet Demo Disclaimer (X6) and the deletion warning string this feature provides to 004 (`legal.deletion.balanceForfeit` in `client/messages/en.json`) say plainly that a student's testnet balance is forfeited when the account is deleted, and that payment records are kept for `RECORD_RETENTION_YEARS`.

**Rationale.** The balance is test money with no value, but people should never lose anything they did not expect to lose. One string reused in three places cannot drift.

**Alternatives considered.** Refunding testnet balances to the treasury silently (true but surprising). Blocking deletion until the balance is zero (adds a withdraw step to a rights request, which the Act does not allow as a precondition).
