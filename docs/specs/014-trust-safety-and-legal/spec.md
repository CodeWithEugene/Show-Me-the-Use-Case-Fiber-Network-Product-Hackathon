# Feature Specification: Trust, safety and legal

**Feature Branch**: `014-trust-safety-and-legal`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Trust, safety and legal for Dakika. Policy documents with versioning and acceptance tracking (Terms of Service, Privacy Notice, Cookie Notice for cookieless analytics, Acceptable Use, Deposits and Refunds policy stating guarantees G2 and G3 precisely, Safeguarding policy for minors, Testnet Demo disclaimer), plain language summaries, acceptance at sign up and on material change. Consent records (data processing, marketing email, research participation). Children and minors (adults only pilot or parent controlled accounts, age attestation, parental consent flow later). Safeguarding (in session reporting, block, escalation, session metadata retention, no recording by default). Abuse and fraud (self dealing, card testing later, rate limits, treasury abuse, account takeover), abuse report flow and operator handling in 012. Security baseline (CSP, HSTS, frame-ancestors for embed, cookie flags, dependency scanning, secret scanning, vulnerability disclosure page and security.txt). Data subject rights (access, export, deletion, correction) with response timelines. Data retention schedule. ODPC registration and DPIA as pre launch tasks. Incident response runbook. Compliance roadmap for mainnet (VASP partner, CBK, Indonesian OJK and BI constraints). Disclaimers everywhere money is mocked. Legal text is drafts for review by a Kenyan advocate. Hackathon scope is policies v1 drafts, acceptance at sign up, testnet disclaimers, security headers, abuse report form and the adults only pilot rule. The rest is later."

> **Legal status of this feature.** Every policy text this feature produces is a **v1 draft written for review by a Kenyan advocate**. It is not legal advice and has not been reviewed. Each published policy page says so until the advocate signs it off (FR-006). Legal sources are the Kenya Data Protection Act 2019 (the Act), the Data Protection (General) Regulations 2021 (the General Regulations), the Data Protection (Registration of Data Controllers and Data Processors) Regulations 2021, the Children Act 2022, the Consumer Protection Act 2012 and the Virtual Asset Service Providers Act 2025, as summarised in `docs/_research/notes/I-brand-marketing-devplatform.md` section 5 and checked against the General Regulations text on 4 December 2026.

## Hackathon scope at a glance

| Story | Priority | Hackathon scope |
|---|---|---|
| US1 Read the policies | P1 | MVP |
| US2 Accept the terms and confirm age at sign up | P1 | MVP |
| US3 See an honest disclaimer wherever money is simulated | P1 | MVP |
| US4 Security baseline and responsible disclosure | P1 | MVP |
| US5 Report a problem, and the operator handles it | P2 | MVP (form, storage, operator alert, status updates) |
| US6 Manage my consents and see my agreements | P2 | MVP (view and withdraw, unsubscribe link) |
| US7 Accept a materially changed policy | P3 | Later |
| US8 Safeguarding in the room (block, end on report, parent controlled accounts) | P3 | Later |
| US9 Exercise data rights with tracked deadlines and enforced retention | P3 | Later (self serve export and deletion come from 004 in the MVP) |
| US10 Detect fraud and abuse automatically | P3 | Later (rate limits ship in the MVP) |
| US11 Pre launch compliance and the mainnet roadmap | P3 | Later (non software, tracked as tasks) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read the policies (Priority: P1)

A visitor, tutor, student, parent or judge opens any page and follows the footer link to the legal centre. They find eight documents. Terms of Service, Privacy Notice, Cookie Notice, Acceptable Use Policy, Deposits and Refunds Policy, Safeguarding Policy, the Testnet Demo Disclaimer and the API Terms for developers, plus a Responsible Disclosure page. Each page opens with a plain language summary ("The short version"), then the full text. Each shows its version, effective date and last change summary, says plainly that it is a draft awaiting review by a Kenyan advocate, says that this is a testnet demo where no real money moves, and links to the "What is real in this demo" page.

**Why this priority**: Real tutors and students join the pilot on day 10 (13 December). The pilot cannot lawfully start without a privacy notice (section 29 of the Act) and terms that state the testnet nature, custody and the deposit rule. Judges also read these pages as evidence of a visible safety model.

**Independent Test**: Open `/legal` on a phone at 360 px wide without signing in. Every document opens, shows its summary first, its version and effective date, the draft notice and the testnet notice, and passes an automated accessibility check.

**Acceptance Scenarios**:

1. **Given** a visitor on any public or app page, **When** they activate the "Legal" footer link, **Then** `/legal` lists the eight documents and the Responsible Disclosure page with one line descriptions, versions and effective dates.
2. **Given** a visitor on `/legal/deposits-and-refunds`, **When** the page loads, **Then** the summary states guarantees G2 and G3 in the same words as the booking screen copy (S7) and the no-show messages, and the full text defines "missed", "did not join" and "ended sooner" by reference to the named constants `NO_SHOW_GRACE_MINUTES`, `DEPOSIT_MINUTES` and `PRESENCE_TIMEOUT_SECONDS`.
3. **Given** a policy whose review status is draft, **When** any reader opens it, **Then** a notice above the summary says "Draft for review by a Kenyan advocate. This text has not yet been reviewed and may change."
4. **Given** a reader using a screen reader, **When** they open a policy, **Then** the page has one `h1`, an ordered heading outline, a table of contents with in page links, and every section is reachable by keyboard.
5. **Given** a reader with a slow connection, **When** they open a policy, **Then** the page is readable without client side JavaScript and loads within the public page performance target.
6. **Given** a reader who wants an older version, **When** they follow "Previous versions", **Then** they see the list of earlier versions with dates and change summaries and can open the full text of each.

---

### User Story 2 - Accept the terms and confirm age at sign up (Priority: P1)

A new tutor or student enters their email and code (004). Before the account is created they see a short "Before you start" step. It tells them in one sentence that this is a testnet demo where no real money moves. It asks them to confirm they are 18 or older and to agree to the Terms of Service, which incorporate the Acceptable Use, Deposits and Refunds, Safeguarding and Testnet Demo documents, with links to each. It tells them how their data is used with a link to the Privacy Notice and the Cookie Notice. It offers two optional, unticked choices, product update emails and taking part in user research. Only when both required boxes are ticked does the account exist.

**Why this priority**: Section 33 of the Act requires parental consent and age verification for anyone under 18. The adults only pilot rule avoids building parental verification in two weeks, and the record of which version each person agreed to is the only evidence that the terms bind them.

**Independent Test**: Sign up with a fresh email on the hosted stack. Without the age box the account is not created and the parent guidance is shown. With both boxes, the account is created and the database holds one acceptance per incorporated document at the current version and one consent record per optional choice the person made.

**Acceptance Scenarios**:

1. **Given** a new email that passed code verification, **When** the person submits the step without ticking "I am 18 or older", **Then** no account is created, the field is marked invalid with a text message, and the page explains that learners under 18 join through a parent or guardian who creates and runs the account.
2. **Given** both required boxes are ticked, **When** the person submits, **Then** the account is created and acceptances are recorded for Terms, Acceptable Use, Deposits and Refunds, Safeguarding and Testnet Demo, and acknowledgements for the Privacy Notice and Cookie Notice, each with the exact version shown on screen, in the same transaction as the account.
3. **Given** the person ticked "Send me product updates", **When** the account is created, **Then** a consent record for marketing email is stored as granted with the wording version, time and capture method. **Given** they left it unticked, **Then** no marketing consent exists and no marketing email is ever sent.
4. **Given** a policy was updated between the moment the step was displayed and the moment it was submitted, **When** the submission arrives with an old version, **Then** the account is not created, the person sees "Our terms changed a moment ago. Please review the updated version", and the step reloads with the new version.
5. **Given** a returning user signs in, **When** their latest acceptances match the current versions, **Then** they never see the step again.
6. **Given** a demo account used by judges (013), **When** it is seeded, **Then** its acceptances are recorded with capture method `demo_seed` and it never shows the step.
7. **Given** a person who states they are a parent signing up to pay for their child, **When** they confirm they are 18 or older and agree, **Then** the account is theirs, they are the student of record, they give the child's first name only (DR-035, held by 004), and the Safeguarding policy rules for minors in sessions apply (parent present or reachable, written consent for the pilot).
8. **Given** a signed in user turning on developer access in 004, **When** they confirm, **Then** they must tick agreement to the API Terms version in force, the acceptance is recorded with capture method `developer_access` in the same transaction that turns developer access on, and a stale version refuses the change with `policy_version_stale` (DR-034).

---

### User Story 3 - See an honest disclaimer wherever money is simulated (Priority: P1)

Every screen that shows or moves money (add money, balances, withdraw, booking with deposit, live session counters, session summary, receipts, earnings, the developer sandbox and the embed) shows the testnet disclaimer "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037) with a link to the Testnet Demo Disclaimer and the "What is real in this demo" page. Every legal page carries a testnet clause. Emails that mention amounts carry the same line.

**Why this priority**: Constitution principle III makes honest labelling non negotiable, and the VASP Act 2025 makes it essential that nobody believes Dakika holds or moves real value in this build.

**Independent Test**: Run the disclaimer coverage check against the hosted stack. Every route in the money screens list shows the disclaimer text and both links, and no money screen lacks it.

**Acceptance Scenarios**:

1. **Given** a student on `/wallet/add`, **When** the page renders, **Then** the disclaimer is visible above the amount choices before any action, in text and with an icon, not colour alone.
2. **Given** a tutor on `/wallet/withdraw`, **When** they enter a phone number, **Then** the screen also says "Simulated M-Pesa withdrawal. No money is sent to this number."
3. **Given** any amount shown in USD or KES on testnet, **When** it renders, **Then** the "Demo exchange rate" label is reachable from the amount (existing 006 rule), and the disclaimer is on the same screen.
4. **Given** a receipt or statement download, **When** it is generated, **Then** the file contains the disclaimer line in its header.
5. **Given** a transactional email that shows an amount, **When** it is sent, **Then** it contains the disclaimer line and a link to the Testnet Demo Disclaimer.
6. **Given** a narrow 360 px screen, **When** the disclaimer renders, **Then** it wraps without hiding the primary action and stays at least AA contrast.

---

### User Story 4 - Security baseline and responsible disclosure (Priority: P1)

A security researcher, judge or attacker probes Dakika. Every web response carries a strict set of security headers, session cookies cannot be read by scripts or sent cross site, the product cannot be framed except the embeddable room on origins its owner allowed, and dependency and secret scanning run on every change. A researcher who finds a problem reads `/.well-known/security.txt`, follows it to the Responsible Disclosure page and emails the security contact under a good faith safe harbour.

**Why this priority**: The hackathon build is custodial on testnet. Judges are protocol engineers who reward a visible safety model, and a header scan is the first thing many of them run.

**Independent Test**: Run the header check script against `https://dakika.codewitheugene.top` and `https://api.dakika.codewitheugene.top`. Every required header is present with the specified value, `security.txt` validates, and the CI pipeline shows the dependency and secret scanning jobs passing on the latest commit.

**Acceptance Scenarios**:

1. **Given** any HTML response from the web app, **When** its headers are inspected, **Then** it has a Content Security Policy with `object-src 'none'`, `base-uri 'none'`, `form-action 'self'` and `frame-ancestors 'none'` (except embed routes), plus HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`, exactly as in `contracts/security-headers.md`.
2. **Given** a signed in page that shows user generated text (tutor card, session, receipts), **When** it is served, **Then** scripts are allowed only by a per request nonce with `'strict-dynamic'`.
3. **Given** an embed URL `/embed/[sln_id]` (DR-051), **When** a host page not on the allow list of the API key that created the session link frames it, **Then** the browser refuses to render it. **When** an allowed origin frames it, **Then** it renders.
4. **Given** the session cookie, **When** it is set, **Then** it is named `__Secure-dakika_session` and is `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` with `Domain=dakika.codewitheugene.top` (DR-006), so both the web app and the API receive it, and every state changing request is still checked against the exact Origin allow list.
5. **Given** a state changing request to the app API from an origin other than `https://dakika.codewitheugene.top`, including another subdomain of `codewitheugene.top`, **When** it arrives, **Then** it is rejected with a `permission` error before any work is done.
6. **Given** a pull request that adds a dependency with a known high or critical advisory, or a commit containing a secret pattern, **When** CI runs, **Then** the pipeline fails and names the problem.
7. **Given** a researcher, **When** they fetch `https://dakika.codewitheugene.top/.well-known/security.txt` or the same path on the API host, **Then** it has `Contact`, `Expires` less than a year ahead, `Policy`, `Preferred-Languages` and `Canonical` fields, and the Policy URL opens the Responsible Disclosure page.

---

### User Story 5 - Report a problem, and the operator handles it (Priority: P2)

A student who felt unsafe, a tutor who was harassed, or anyone who suspects a scam uses "Report a problem". It is linked from the footer, from the live session screen, from the session summary, from receipts and from the tutor card. They choose a category, describe what happened, and the session or tutor reference is filled in for them when they came from one. They get a reference number and a promise of when they will hear back. The operator is alerted at once for urgent categories, sees the report in the ops console (012), records what was done, and the reporter can see the status.

**Why this priority**: Real people meet on the pilot. A channel to raise concerns, including concerns about minors, has to exist before the first session even if the tooling behind it is simple.

**Independent Test**: Submit a safeguarding report from a session summary while signed in, and an anonymous fraud report from the footer while signed out. Both get `rpt_` references, the operator receives an urgent alert for the first, both appear in the operator queue, and status changes made by the operator show on the signed in reporter's "My reports" view.

**Acceptance Scenarios**:

1. **Given** a signed in student on a session summary, **When** they choose "Report a problem", **Then** the form opens with the session reference attached and visible, and the reported person's display name shown but not editable.
2. **Given** a reporter selects "A child may be at risk" or "Someone is in danger now", **When** the form shows, **Then** it first tells them to contact local emergency services if anyone is in immediate danger, lists Kenya's police (999 or 112) and Childline Kenya (116), and still lets them submit.
3. **Given** a valid submission, **When** it is saved, **Then** the reporter sees a reference like `rpt_...`, the expected first response time for the category, and the safeguarding or support contact.
4. **Given** an urgent category, **When** the report is saved, **Then** the operator alert fires within one minute through 012's alerting and 010's operator email, without including the free text in the email subject.
5. **Given** a signed out visitor, **When** they submit, **Then** the report is accepted with an optional contact email, and the rate limit applies per network address.
6. **Given** a reporter submits a sixth report within an hour, **When** it arrives, **Then** it is refused with a plain message and a `rate_limited` error, except that urgent categories are always accepted and flagged as a burst.
7. **Given** an operator in the console, **When** they move a report through triage to an outcome and add a note, **Then** each change is written to the audit log (012) and the reporter's view shows the new status without exposing internal notes.
8. **Given** a report about a person, **When** that person exports their data, **Then** the export never reveals who reported them.

---

### User Story 6 - Manage my consents and see my agreements (Priority: P2)

A signed in user opens `/account/privacy`. They see which policy versions they agreed to and when, their optional consents (product update emails, user research) with on or off switches, and links to download their data and delete their account (004). Turning a consent off takes effect immediately. Every marketing email has a one click unsubscribe that does the same without signing in.

**Why this priority**: Section 32 of the Act lets a person withdraw consent at any time, and the General Regulations require an opt out in every direct marketing message. If the MVP collects optional consents at sign up, withdrawal must ship with it.

**Independent Test**: Sign in as a user who granted marketing consent, turn it off on `/account/privacy`, and confirm that a withdrawal record exists and that the next marketing send skips them. Repeat through the unsubscribe link in a marketing email while signed out.

**Acceptance Scenarios**:

1. **Given** a signed in user, **When** they open `/account/privacy`, **Then** they see each accepted document with version and date, each consent with its current state and the date it last changed, and links to export and delete.
2. **Given** marketing consent is on, **When** the user switches it off, **Then** a withdrawal record is stored, the switch shows "Off" in words, and a status message is announced to assistive technology.
3. **Given** a marketing email, **When** the recipient uses the unsubscribe link, **Then** 010's `/unsubscribe` page (DR-033) withdraws marketing consent through this feature's consent service without sign in, the page confirms it, and the link cannot be used to change anything else.
4. **Given** a waitlist signup who ticked "Tell me when real money is live" (015), **When** they unsubscribe, **Then** the withdrawal is recorded against the waitlist subject through the same service.
5. **Given** research participation consent is withdrawn, **When** it is stored, **Then** the person is removed from future research invitations, and the page explains that anonymised findings already published cannot be recalled. Consents for named quotes and other research uses are kept in 015's research registry, not here (DR-032).

---

### User Story 7 - Accept a materially changed policy (Priority: P3, Later)

When Dakika materially changes a policy (for example the deposit rule or the move to real money), every user is emailed at least `MATERIAL_CHANGE_NOTICE_DAYS` before the effective date with a summary of what changed. After the effective date, on their next visit, they see the change summary and must accept before starting a new session or booking. A live session is never interrupted by this prompt. Minor changes (typos, clarifications) are only listed in the change log.

**Why this priority**: Not needed for the hackathon because v1 is the first version, but required before real money.

**Independent Test**: Publish a new major version of the Terms in a staging environment. A signed in user is asked to accept before starting a session, can still export data and withdraw consent without accepting, and a session already running continues untouched.

**Acceptance Scenarios**:

1. **Given** a new major version is effective and the user has not accepted it, **When** they try to start a session or create a booking, **Then** the app shows the change summary dialog and the API refuses the action with a `permission` error and code `policy_acceptance_required` until they accept.
2. **Given** the user is in a running session, **When** the new version becomes effective, **Then** nothing interrupts the session and the prompt appears only after it ends.
3. **Given** the user declines, **When** they choose "Close my account instead", **Then** they are taken to 004's deletion flow, and withdrawal of funds (simulated on testnet) remains available.
4. **Given** a minor version, **When** it is published, **Then** no prompt is shown and the change log lists it.

---

### User Story 8 - Safeguarding in the room (Priority: P3, Later)

During a live session either person can open "Report or leave" from the session controls. They can report and end the session in one step, and block the other person so that they can never again join the blocker's room, book with them or see their booking page. A parent can create a parent controlled student account, add a child profile with the child's first name and age band, record parental consent and agree to stay present or reachable. Tutors who teach minors accept the tutor code of conduct and, before any real money pilot, provide a Certificate of Good Conduct. Sessions are never recorded by Dakika, and the embedded call has recording disabled.

**Why this priority**: The hackathon pilot is adults only or parent run accounts with written consent, so these flows are later. They are specified now because they shape the data model and the session controls.

**Independent Test**: In a staging session, the student uses "Report and end". The session ends with reason `safety_report`, settled minutes stay final, an unsettled deposit is released, an urgent report exists, and the tutor can no longer open the student's booking or join links with that student.

**Acceptance Scenarios**:

1. **Given** a running session, **When** either person chooses "Report and end", **Then** the session ends at once with reason `safety_report` (007), no further minute is billed, a deposit still held is released under the G3 earlier end rule, and an urgent report linked to the session is created.
2. **Given** a user blocked another user, **When** the blocked user opens the blocker's room or booking page, **Then** they see "This tutor is not available" with no reason, and the API refuses with code `blocked`.
3. **Given** a block exists, **When** either person tries to start a session with the other through a room created by the public API (011), **Then** it is refused the same way.
4. **Given** a parent controlled account, **When** a session starts with a child profile selected, **Then** the tutor sees "Learner is under 18. Parent present or reachable" and the session follows the code of conduct.
5. **Given** a recording request, **When** anyone asks, **Then** the answer is that Dakika does not record sessions. Any future recording needs a policy change, separate parental consent and a defined retention period.

---

### User Story 9 - Exercise data rights with tracked deadlines and enforced retention (Priority: P3, Later)

A user or former user emails the privacy contact to access, correct, restrict, object to processing of, move or delete their data. The operator logs the request with its legal deadline, verifies identity through a sign in code to the account email, completes it within the deadline and records the outcome. A daily job deletes or anonymises data that reached the end of its retention period.

**Why this priority**: In the MVP, self serve export and deletion from 004 plus manual handling by email cover the pilot. Tracked deadlines and automated retention are needed before scale.

**Independent Test**: Log a correction request in the ops console. The request shows a due date 14 days after receipt, raises an alert three days before the due date, and closing it records the outcome in the audit log. Run the retention job on seeded data and confirm only items past their period are removed.

**Acceptance Scenarios**:

1. **Given** an access request, **When** it is logged, **Then** its due date is 7 days after receipt. Correction, restriction, objection and erasure are due in 14 days, portability in 30 days, and a refusal must be sent in writing with reasons within the period the General Regulations set for that right.
2. **Given** an erasure request, **When** it is carried out, **Then** 004's deletion runs, policy acceptances and consent records are kept in pseudonymised form only as long as needed to defend legal claims, and the requester is told what was kept and why.
3. **Given** the retention job runs, **When** an item passes its period in the retention schedule, **Then** it is deleted or anonymised and a count per category is written to the audit log.

---

### User Story 10 - Detect fraud and abuse automatically (Priority: P3, Later)

The system watches for patterns that suggest self dealing (one person acting as both tutor and student to move money or game metrics), treasury abuse (draining simulated top ups), account takeover (sign in from a new device followed by a withdrawal), and, once real on ramps exist, card testing. It raises a system report for the operator, never silently punishes a user, and rate limits the endpoints that attackers use.

**Why this priority**: On testnet the money has no value, so the MVP needs only rate limits and 006's top up limits. Detection matters before real money.

**Independent Test**: In staging, create a tutor and a student from the same device fingerprint and run three short sessions between them. A system report of category `self_dealing_suspected` appears for the operator, and neither account is restricted until the operator decides.

**Acceptance Scenarios**:

1. **Given** a tutor and student linked by the self dealing signals in `research.md`, **When** sessions between them exceed the threshold, **Then** a system report is created once per pair per day.
2. **Given** a user hits 006's daily simulated top up limit repeatedly across several new accounts from one network, **When** the pattern is seen, **Then** a `treasury_abuse_suspected` report is created and the operator is alerted.
3. **Given** a sign in from a new device, **When** a withdrawal is requested within 24 hours, **Then** the user receives a security email (010) and, on mainnet, the withdrawal waits for operator review.

---

### User Story 11 - Pre launch compliance and the mainnet roadmap (Priority: P3, Later)

Before any pilot with real money, the team registers with the Office of the Data Protection Commissioner (ODPC), completes a data protection impact assessment (DPIA), appoints a data protection lead and a safeguarding lead, has a Kenyan advocate review every policy, rehearses the incident response runbook, and agrees the licensing path for real money with a licensed partner.

**Why this priority**: None of it is software and none of it blocks the testnet hackathon, but it blocks real money and minors, and judges ask about it.

**Independent Test**: The compliance checklist in `tasks.md` Phase 13 is complete, with evidence files referenced (registration certificate, DPIA report, advocate sign off note, tabletop exercise notes, partner term sheet).

**Acceptance Scenarios**:

1. **Given** the Q1 2027 pilot plan, **When** it is approved, **Then** ODPC registration is complete because Dakika processes data for purposes in the Third Schedule (education and financial services), which removes the small business exemption.
2. **Given** processing that involves children or innovative technology (regulation 49 of the General Regulations), **When** it is planned, **Then** a DPIA is completed before processing begins.
3. **Given** the move to mainnet, **When** it is planned, **Then** Dakika operates only through a licensed VASP or payment partner in Kenya, does not offer rupiah payments in stablecoins inside Indonesia, and has an advocate's written opinion on CBK and CMA licensing.

---

### Edge Cases

**Policies and acceptance**

- A policy file is changed without bumping its version. The CI version check fails the build because the content hash no longer matches the registry.
- A policy version is published with a future effective date. The current version stays in force, the new one is listed as "Coming into effect on {date}", and acceptance records the version in force at the moment of acceptance.
- Two tabs submit the sign up step at once. The account and its acceptances are created once, the second submission sees the existing account and is treated as success.
- The person closes the browser on the "Before you start" step. No account exists. Their verified email code is single use (004), so they verify again next time.
- A user's acceptance row is missing because of a past bug. On next sign in they see the step again rather than being treated as having agreed.
- Policy pages are requested in Kiswahili or Bahasa Indonesia. Until translated and reviewed, the English text is authoritative and the page says so in the user's language once next-intl strings exist.
- A summary and full text disagree. The full text prevails and the summary says so, and the CI copy check compares the G2 and G3 sentences against the screen strings in `client/messages/en.json` to prevent drift.

**Age and minors**

- Someone ticks "I am 18 or older" but is a minor. The attestation is recorded. If an operator later learns the person is a minor, the account is suspended, sessions stop, the parent is contacted where known, and personal data is deleted unless a safeguarding report requires it to be kept.
- A minor appears on camera in a session booked by an adult student who is not their parent. The tutor may end the session, which follows the G3 earlier end rule, and should file a safeguarding report.
- A student abroad is under 13 in the United States. Not allowed in the pilot. Parent controlled accounts for under 13s in the United States wait for a verifiable parental consent method meeting the COPPA rule (Later).

**Reports and safeguarding**

- A report contains a phone number, a link or abusive language. It is stored as plain text, rendered escaped, never as HTML, and links are not made clickable in the operator view.
- A report names someone who has since deleted their account. The report is kept under the retention schedule with the user reference pseudonymised.
- A report is filed against an operator. It is routed to the data protection lead rather than the operator queue.
- The operator queue is unattended overnight during the pilot. Urgent alerts go to the on call phone through 012's alerting, and the reporter's confirmation states the real response time, never a promise the team cannot meet.
- Spam or bots flood the anonymous form. Rate limits per network address apply, honeypot field rejects naive bots, and urgent categories are still accepted but grouped as a burst for the operator.
- The reporter and the reported person are in a session together while the report is filed. Filing a report never notifies the reported person.

**Consent**

- Marketing consent is withdrawn while a campaign is being sent. Sends check consent at send time, so later messages in the batch skip the person.
- A user switches consent on and off repeatedly. Each change is a new record, the latest one wins, and the rate limit stops automated toggling.
- An unsubscribe link is forwarded or reused. It can only withdraw marketing consent for its subject, never grant anything, and expires after use only in the sense that repeated use is harmless.

**Security**

- A strict nonce policy breaks a third party script (Umami, Sentry, the call provider). Violations report to the CSP report endpoint and the script is loaded through a nonce rather than by widening the policy.
- HSTS is enabled with a long lifetime and the domain later moves. The `max-age` is ramped from 300 seconds to one year only after the hosts are confirmed, and `preload` is never set because the parent zone `codewitheugene.top` is shared.
- A Vercel preview URL tries to call the API with cookies. CORS allows only the origins in `APP_ORIGINS` with credentials, and preview origins are never listed, so previews use their own API or none.
- A browser script calls the public API `/v1`. It gets no CORS headers and is refused, because browsers use the embed (DR-052).
- Cloudflare Tunnel adds client address headers. Rate limits key on `CF-Connecting-IP` only when the request came through the tunnel, and fall back to the socket address otherwise, so the header cannot be spoofed to evade limits.
- The `security.txt` file passes its expiry date. The CI check fails 30 days before `Expires`.

**Money and disclaimers**

- A new money screen is added without the disclaimer. The disclaimer coverage test lists every route in the money screens list and fails when a route lacks it.
- An email template shows an amount without the disclaimer. 010's template test fails.
- A judge screenshots a balance without the label. Labels sit in the same visual block as the amount, so a crop of the amount includes the label at typical sizes.

**Data rights and retention**

- A deletion request arrives while a deposit is held. Deletion waits until the hold resolves (008) and the person is told the date.
- A student deletes their account while holding a testnet balance. The balance is forfeited, and the Privacy Notice, the Testnet Demo Disclaimer and 004's deletion screen warn about it clearly before deletion (DR-036).
- A deletion request arrives for an account with an open safeguarding report. Data needed for the report is kept under the legal claim and safety exception and the person is told.
- On chain data on CKB testnet (channel funding and closing transactions) cannot be erased. The Privacy Notice says so plainly, and payment descriptions never contain names (existing rule).
- Backups hold deleted data. Deletions reach backups when the 14 day backup rotation passes, and the Privacy Notice states this.

## Requirements *(mandatory)*

### Functional Requirements

**Policy documents and pages (US1)**

- **FR-001**: The system MUST publish these documents at these routes. Terms of Service at `/legal/terms`, Privacy Notice at `/legal/privacy`, Cookie Notice at `/legal/cookies`, Acceptable Use Policy at `/legal/acceptable-use`, Deposits and Refunds Policy at `/legal/deposits-and-refunds`, Safeguarding Policy at `/legal/safeguarding`, Testnet Demo Disclaimer at `/legal/testnet-demo`, API Terms at `/legal/api-terms` (DR-034), Responsible Disclosure at `/legal/responsible-disclosure`, and an index at `/legal`.
- **FR-002**: Each document MUST contain every required section listed for it in `contracts/policy-pages.md`, which encodes the minimum content per document from the research note, section 29 of the Act for the Privacy Notice, and section 33 for children.
- **FR-003**: Each document MUST open with a plain language summary of three to eight points written at about a reading age of 12, followed by a statement that the full text prevails if they differ.
- **FR-004**: Each document MUST show its version, effective date, a one line summary of the last change and a link to previous versions.
- **FR-005**: The Deposits and Refunds Policy MUST state guarantee G2 and guarantee G3 using the same sentences as the deposit copy on the booking screen (S7) and the four no-show messages, and MUST define "missed the session", "did not join" and "ended sooner" by reference to `NO_SHOW_GRACE_MINUTES`, `DEPOSIT_MINUTES`, `PRESENCE_TIMEOUT_SECONDS` and `TICK_SECONDS`, never by restating their values with different numbers.
- **FR-006**: Each document whose review status is `draft` MUST show the notice "Draft for review by a Kenyan advocate. This text has not yet been reviewed and may change." above the summary.
- **FR-007**: Each document MUST carry a testnet clause stating that no real money moves, the test money used has no monetary value, top ups and withdrawals are simulated, the service may be reset, and user payment accounts are hosted by Dakika in this build (custodial), with a link to the "What is real in this demo" page (013).
- **FR-008**: Policy pages MUST be readable without client side JavaScript, meet WCAG 2.2 AA, work at 360 px wide, and include a table of contents with in page anchors and a print friendly layout.
- **FR-009**: Every page of the web app MUST link to `/legal`, `/legal/privacy`, `/legal/terms` and `/report` from its footer.
- **FR-010**: Policy text MUST use the glossary vocabulary and MUST NOT use the banned crypto words (channel, node, invoice, wallet, token, hash) anywhere, in summaries or full texts (constitution III, DR-037). Full texts MAY name Fiber Network and CKB testnet in the testnet clause and custody sections, where precision is legally required. There is no blanket exemption for legal pages. A technical word MAY appear only inside 002's `ForEngineers` section component (DR-038), for example a technical note on the API Terms or Responsible Disclosure page, and never in a summary or in the operative terms a person agrees to.
- **FR-011**: Each published version of a document MUST be immutable. A change to text MUST create a new version, and the system MUST be able to show the exact text of any version a user accepted.

**Versioning and acceptance (US2, US7)**

- **FR-012**: Versions MUST be numbered `MAJOR.MINOR`. A major version is a material change that requires acceptance. A minor version is a non material change that requires none.
- **FR-013**: Account creation MUST require an age attestation ("I am 18 or older") and agreement to the Terms of Service, which incorporate the Acceptable Use, Deposits and Refunds, Safeguarding and Testnet Demo documents by reference.
- **FR-014**: The system MUST record one acceptance per incorporated document and one acknowledgement each for the Privacy Notice and Cookie Notice, each holding the user, document, exact version, time, capture method and request id, in the same transaction that creates the account.
- **FR-015**: The system MUST refuse an acceptance whose version is not the version in force, with error type `conflict` and code `policy_version_stale`, and MUST NOT create the account in that case.
- **FR-016**: Optional consents offered at sign up MUST be unticked by default and MUST be separate from agreement to the terms.
- **FR-017**: The sign up agreement step MUST state in one sentence that this is a testnet demo where no real money moves.
- **FR-018**: (Later) When a major version takes effect, the system MUST require the user's acceptance before they start a new session or create a booking, MUST NOT interrupt a running session, and MUST keep data export, deletion, consent withdrawal and simulated withdrawal available without acceptance.
- **FR-019**: (Later) The system MUST email every active user a summary of a material change at least `MATERIAL_CHANGE_NOTICE_DAYS` before it takes effect, except where a change is required by law or to fix a security problem, in which case it MUST say why the notice is shorter.

**Consent records (US2, US6)**

- **FR-020**: The system MUST keep consent records for the purposes `marketing_email` and `research_participation`, and for `parental_consent_minor` recorded by an operator from a parent's written consent during the pilot. Consents for named quotes, screenshots and other research uses are recorded only in 015's research registry, which is their single record (DR-032).
- **FR-021**: Each consent grant or withdrawal MUST be stored as a new record holding subject, purpose, action, wording version, time, capture method and request id. The current state is the most recent record. Records MUST never be updated or deleted except under the retention schedule.
- **FR-022**: Users MUST be able to view and withdraw each consent on `/account/privacy` with the same number of steps it took to give it.
- **FR-023**: Every marketing email MUST include a one click unsubscribe that withdraws `marketing_email` for its subject without sign in, using a signed single purpose link that cannot grant consent or change anything else. This feature MUST provide the link builder and its verification through the consent service, and 010 MUST serve the `/unsubscribe` page and its endpoints (DR-033).
- **FR-024**: Any feature sending marketing email or research invitations MUST check current consent through this feature's service at send time.
- **FR-025**: Consent records MUST support subjects that are users (`usr_` ids) and subjects that are waitlist signups (015, `wls_` ids), MUST be written by 015 only through this feature's consent service (DR-032), and a waitlist subject's consent MUST carry over to the user account created with the same email.
- **FR-026**: Processing needed to provide the service (accounts, sessions, payments, receipts, safety) MUST rely on contract and legitimate interests as stated in the Privacy Notice, not on consent, so withdrawing an optional consent never affects the service.

**Children and minors (US2, US8)**

- **FR-027**: In the hackathon and pilot, the system MUST accept only users who attest they are 18 or older. Learners under 18 MAY take part only through an adult's account where that adult is their parent or guardian, gives the child's first name only (DR-035), has given written consent recorded as `parental_consent_minor`, and is present or reachable during the session. Age bands and child profiles are Later and owned by this feature.
- **FR-028**: The system MUST NOT collect a date of birth in the MVP. The attestation is the only age data held.
- **FR-029**: (Later) The system MUST offer parent controlled accounts with child profiles (first name and age band only), an in product parental consent flow that informs the parent of the risks and safeguards (General Regulations, regulation 13), and an age verification approach chosen in the DPIA.
- **FR-030**: (Later) Users under 13 in the United States MUST NOT be served until a verifiable parental consent method meets the COPPA rule.
- **FR-031**: Marketing and profiling MUST never target a minor (General Regulations, regulation 13). Marketing consent MUST NOT be offered for child profiles.

**Safeguarding (US5, US8)**

- **FR-032**: Dakika MUST NOT record session audio or video, and the embedded call MUST be configured with recording disabled. The Safeguarding Policy and Privacy Notice MUST say so.
- **FR-033**: The live session screen MUST include a "Report a problem" control that opens the report form with the session attached, without ending or pausing the session in the MVP.
- **FR-034**: (Later) The live session screen MUST offer "Report and end", which ends the session with reason `safety_report` through 007, after which settled minutes stay final (G1), no further minute is billed (G2), and a held deposit is released under the G3 earlier end rule.
- **FR-035**: (Later) Users MUST be able to block another user. A block MUST prevent the blocked user from joining the blocker's rooms, booking the blocker, or starting a session with them through any surface including the public API, and MUST be invisible to the blocked user except as "not available".
- **FR-036**: The Safeguarding Policy MUST name the safeguarding lead role and contact, the tutor code of conduct, the response times, the escalation path to the authorities, and that a safety concern overrides payment rules.
- **FR-037**: Session metadata linked to an open safeguarding report MUST be preserved from routine deletion until the report is closed and its retention period ends.

**Abuse reports and operator handling (US5)**

- **FR-038**: The system MUST provide a report form at `/report` usable signed in or signed out, with categories `child_safety`, `immediate_danger`, `harassment`, `inappropriate_content`, `fraud_or_scam`, `impersonation`, `account_compromised`, `payment_problem`, `privacy_concern` and `other`.
- **FR-039**: The form MUST accept optional context references (session, booking, tutor profile, receipt) passed from the page it was opened on, a description of 20 to 5,000 characters, and an optional contact email for signed out reporters. It MUST NOT accept file uploads in the MVP.
- **FR-040**: For `child_safety` and `immediate_danger` the form MUST show emergency guidance (Kenya police 999 or 112, Childline Kenya 116, and "contact your local emergency number if you are outside Kenya") before the description field.
- **FR-041**: On submission the system MUST return a public reference prefixed `rpt_` and the target first response time for the category, set severity `urgent` for `child_safety`, `immediate_danger` and `account_compromised`, and `normal` otherwise.
- **FR-042**: Urgent reports MUST raise an operator alert within one minute through 012's alert service and an operator email through 010, with no report free text in the alert subject or push preview.
- **FR-043**: Reports MUST move through the states `received`, `triaging`, `action_taken`, `no_action`, `escalated_external` and `closed` as defined in `data-model.md`. Each transition and each operator note MUST be written to 012's audit log.
- **FR-044**: Signed in reporters MUST be able to see their reports' categories, references, statuses and the dates of status changes, but never internal notes or the identity of any other reporter.
- **FR-045**: Report submission MUST be rate limited to `REPORT_RATE_LIMIT_PER_HOUR` per account or network address. Urgent categories MUST be accepted beyond the limit and marked as a burst.
- **FR-046**: Operator actions that affect a user (suspend account, end a session, restrict payouts) MUST be performed through 012's operator actions and the owning feature's service, never by this feature writing other features' tables.
- **FR-047**: Report text MUST be stored as plain text and rendered escaped everywhere. Links in reports MUST NOT be clickable in the operator view.
- **FR-048**: The `payment_problem` category MUST route to support handling and its confirmation MUST explain that settled minutes are final and disputes about lesson quality are handled by support under the Deposits and Refunds Policy.

**Abuse and fraud controls (US10, partly MVP)**

- **FR-049**: The MVP MUST apply rate limits to report submission, consent changes and acceptance submission as listed in `contracts/security-headers.md`, in addition to 004's sign in code limits and 006's simulated top up limits.
- **FR-050**: (Later) The system MUST create system reports (`source = system`) for suspected self dealing, treasury abuse and account takeover using the signals in `research.md`, and MUST NOT restrict an account automatically on testnet.
- **FR-051**: (Later) Before real card on ramps exist, card testing defences (per user and per address limits on failed payment attempts, partner side risk scoring) MUST be specified with the partner.
- **FR-052**: The Acceptable Use Policy MUST prohibit self dealing (fake or wash sessions to move money), using Dakika as a remittance or gambling channel, use by sanctioned persons, scraping and API abuse, and attempts to attack the hub or other users' payment accounts.

**Security baseline (US4)**

- **FR-053**: Every web app and API response MUST carry the headers in `contracts/security-headers.md`, including a Content Security Policy, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`.
- **FR-054**: Pages that render user generated text or are signed in MUST enforce a nonce based script policy with `'strict-dynamic'`. Static public pages MUST enforce every non script directive, MUST limit scripts to the site's own origin and the analytics origin, and MUST NOT render user generated text.
- **FR-055**: Every route MUST send `frame-ancestors 'none'` and `X-Frame-Options: DENY`, except the embed route `/embed/[sln_id]` (011, DR-051), which MUST send `frame-ancestors` with only the exact origins on the allow list of the API key that created the session link and MUST NOT send `X-Frame-Options`.
- **FR-056**: The session cookie MUST be `__Secure-dakika_session` with `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` and `Domain=dakika.codewitheugene.top`, set by the API (DR-006). The embed MUST use only the separate partitioned embed cookie designed by 004 and 011. No authentication data may be stored in `localStorage` or `sessionStorage`.
- **FR-057**: The app API MUST reject state changing requests whose `Origin` is not exactly one of the origins in `APP_ORIGINS`, MUST allow credentials in CORS only for those origins, and the public API `/v1` MUST send no CORS headers (DR-052).
- **FR-058**: CI MUST fail on a dependency with a high or critical advisory in production dependencies and on any detected secret, and dependency update alerts MUST be enabled for `client/` and `server/`.
- **FR-059**: The web app and API hosts MUST serve `/.well-known/security.txt` conforming to RFC 9116, and the Responsible Disclosure page MUST give scope, out of scope items, how to report, response times, and a good faith safe harbour.
- **FR-060**: Logs MUST redact cookies, authorization headers, sign in codes, consent tokens and report free text.

**Data subject rights and retention (US6, US9)**

- **FR-061**: The Privacy Notice MUST state each right under section 26 of the Act, how to exercise it, and the response times from the General Regulations. Access within 7 days, rectification, restriction, objection and erasure within 14 days, portability within 30 days, and restriction of direct marketing by a third party within 7 days.
- **FR-062**: The data export provided by 004 MUST include this feature's data about the user (acceptances, consents, reports they filed with statuses) and MUST exclude reports filed about them and any reporter identity.
- **FR-063**: When 004 deletes an account, this feature MUST pseudonymise acceptances and consent records (keep them without email or name for the legal claims period) and keep reports under the retention schedule with the user reference pseudonymised.
- **FR-064**: (Later) Rights requests received outside the product MUST be logged with a due date derived from the right exercised, verified through a sign in code to the account email, and alerted three days before the due date.
- **FR-065**: The retention schedule in `data-model.md` MUST name retention constants from `docs/specs/constants.md` (for example `RECORD_RETENTION_YEARS` for payment records, DR-036) instead of restating numbers, MUST be published in the Privacy Notice and MUST be applied by a retention job (Later). In the MVP it MUST be applied manually before 28 February 2027, when testnet pilot data is purged except anonymised aggregates.

**Incident response, compliance and disclaimers (US3, US11)**

- **FR-066**: The incident response runbook in `contracts/incident-response.md` MUST be linked from the operations runbook and MUST include notifying the Data Commissioner within 72 hours of becoming aware of a notifiable personal data breach (section 43 of the Act) and informing affected users without undue delay.
- **FR-067**: Every money screen listed in `contracts/ui-flows.md` MUST show the testnet disclaimer with links to `/legal/testnet-demo` and the "What is real in this demo" page, and every email or download that shows an amount MUST include the disclaimer line.
- **FR-068**: Before any processing of real money or any minor's data in product, the team MUST complete ODPC registration, a DPIA, advocate review of all policies, appointment of data protection and safeguarding leads, and a tabletop exercise of the incident runbook.
- **FR-069**: Marketing, docs and the submission MUST NOT claim ODPC registration, licences or advocate review until they exist (constitution principle III).

**API Terms and account deletion (DR-034, DR-036)**

- **FR-070**: The system MUST publish API Terms (`api-terms`) as a versioned policy like the others, with acceptance kind `accept`, required only when an account turns on developer access, never at sign up.
- **FR-071**: This feature MUST provide a service call that 004 uses inside the transaction that turns on developer access, recording an acceptance of the API Terms version in force with capture method `developer_access`, and refusing a stale version with `policy_version_stale`, so no account has developer access without an acceptance.
- **FR-072**: The Privacy Notice and the Testnet Demo Disclaimer MUST state that payment records are kept for `RECORD_RETENTION_YEARS` (pending advocate review) and that a student's testnet balance is forfeited when the account is deleted, and the deletion warning text this feature supplies to 004 MUST say the same.
- **FR-073**: Every contact address a policy shows (`privacy@`, `safeguarding@`, `security@`, `support@`) MUST receive mail through Cloudflare Email Routing to the team inbox before any page shows it (DR-053).

### Key Entities *(include if feature involves data)*

- **PolicyDocument**: One immutable published version of one policy. Slug, version, effective date, material flag, review status, acceptance gate (sign up, developer access or none), content hash, change summary. Owned by 014.
- **PolicyAcceptance**: A record that a user accepted or acknowledged a specific policy version, with the age attestation on the Terms acceptance, capture method and time. Owned by 014.
- **ConsentRecord**: An append only event granting or withdrawing one purpose for one subject (user or waitlist signup, both referenced by their prefixed text ids), with wording version and capture method. Owned by 014. Research use consents live in 015's registry (DR-032).
- **AbuseReport**: A report of a safety, conduct, fraud or privacy concern, from a user, a visitor, the system or an operator, with category, severity, context references, status history and operator notes. Owned by 014.
- **UserBlock**: (Later) One user blocking another. Owned by 014 (listed in the data ownership table).
- **PrivacyRequest**: (Later) A data subject rights request received outside the product, with the right exercised, received time, due date and outcome. Owned by 014 (listed in the data ownership table).

## 014 constants

Constants this feature owns, as registered in `docs/specs/constants.md` (DR-014) and mirrored by `server/src/config.ts`. Referenced by name everywhere else. This feature also reads `RECORD_RETENTION_YEARS` (009), `LATE_CANCEL_WINDOW_HOURS`, `NO_SHOW_GRACE_MINUTES`, `DEPOSIT_MINUTES`, `BOOKING_MAX_LEAD_HOURS` (008), `PRESENCE_TIMEOUT_SECONDS`, `ABANDON_AFTER_MINUTES`, `TICK_SECONDS` (007) and `DEMO_NO_SHOW_GRACE_MINUTES` (013).

| Name | Value | Meaning |
|---|---|---|
| `REPORT_RATE_LIMIT_PER_HOUR` | 5 | Non urgent reports per account or network address per hour |
| `REPORT_URGENT_FIRST_RESPONSE_HOURS` | 24 | Longest time to first human action on an urgent report. Target is one hour during pilot session hours |
| `REPORT_NORMAL_FIRST_RESPONSE_HOURS` | 72 | Longest time to first response on a normal report |
| `MATERIAL_CHANGE_NOTICE_DAYS` | 14 | Notice before a material policy change takes effect |
| `CONSENT_CHANGE_RATE_LIMIT_PER_HOUR` | 30 | Consent changes per account per hour |
| `SECURITY_TXT_RENEW_DAYS` | 30 | CI fails when `security.txt` expires within this many days |
| `HSTS_MAX_AGE_SECONDS` | 31536000 | Final HSTS lifetime after the 300 second ramp |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All eight policy documents and the Responsible Disclosure page are live on the hosted deployment before the first pilot session on 13 December 2026, each containing 100 percent of its required sections from `contracts/policy-pages.md`.
- **SC-002**: 100 percent of accounts created on the hosted deployment have an age attestation and one acceptance per incorporated document at the version in force at creation, verified by a database query on the day of submission.
- **SC-003**: A first time user completes the "Before you start" step in under 30 seconds, keeping the tutor's onboarding target of under 2 minutes in reach.
- **SC-004**: 100 percent of routes in the money screens list show the testnet disclaimer, verified by the automated coverage check on the hosted stack.
- **SC-005**: An external header scan of both hosts reports every header in `contracts/security-headers.md` present, with zero missing items, and a Mozilla Observatory style grade of A or better on the web app.
- **SC-006**: Zero high or critical dependency advisories and zero detected secrets on the commit tagged for submission.
- **SC-007**: 100 percent of urgent reports filed during the pilot alert an operator within one minute and receive a first human action within `REPORT_URGENT_FIRST_RESPONSE_HOURS`.
- **SC-008**: Reporters can file a report in under 2 minutes on a phone, measured in a pilot usability check with at least three people.
- **SC-009**: A consent withdrawal takes effect for every send that starts after it, verified by a test that withdraws mid batch.
- **SC-010**: The G2 and G3 sentences on the Deposits and Refunds Policy match the screen strings word for word, verified by an automated comparison in CI.
- **SC-011**: (Later) 100 percent of logged rights requests are completed within their statutory deadline.
- **SC-012**: (Later) ODPC registration, the DPIA and advocate review are complete before the first real money or minors pilot.

## Assumptions

- **Operator identity.** Until a company is registered, the Terms name the operator as "Dakika, a project of CodeWithEugene, Nairobi, Kenya" with the contact addresses below, and say plainly that a registered entity will replace this before real money. The advocate decides the final wording.
- **Contacts.** The policies use `privacy@dakika.codewitheugene.top`, `safeguarding@dakika.codewitheugene.top`, `security@dakika.codewitheugene.top` and `support@dakika.codewitheugene.top`. Resend sends only from `noreply@dakika.codewitheugene.top`, so these inbound addresses are routed with Cloudflare Email Routing to the team inbox (DR-053, destination inbox pending as PD-04), and no page goes live with an address that bounces.
- **Lawful bases.** Running accounts, sessions, payments, receipts and deposits relies on performance of a contract. Security, fraud prevention, safety and service improvement rely on legitimate interests. Marketing email and research rely on consent. The "data processing" consent in the brief is therefore implemented as a recorded acknowledgement of the Privacy Notice, not a withdrawable consent, because the service cannot run without that processing. The advocate confirms this choice.
- **Incorporation by reference.** One required agreement checkbox covering the Terms and the documents they incorporate keeps sign up under 30 seconds while still recording each document version separately.
- **Adults only pilot.** The hackathon pilot follows the research note's recommendation. Adults only, or a parent run account with written consent captured outside the product and recorded by an operator.
- **No recording.** Dakika does not record sessions in any scope of this spec. If spike D4 picks a call provider, recording is disabled in its configuration.
- **Policy storage.** Policy texts live in the repository as versioned content files, so every change is reviewed in a pull request and the git history doubles as the change log. The database holds the version registry needed to record acceptances.
- **Analytics.** Umami runs self hosted and cookieless at `stats.dakika.codewitheugene.top` (015, DR-041), is never loaded on `/ops`, and the only cookie is the strictly necessary session cookie, so no cookie banner is needed. A banner becomes mandatory before any non essential cookie is added.
- **Hosting.** The web app is at `https://dakika.codewitheugene.top` on Vercel and the API at `https://api.dakika.codewitheugene.top` through Cloudflare Tunnel, per the Domains and hosting table in `docs/specs/README.md`. Processors named in the Privacy Notice are Vercel, Cloudflare, the VPS provider, Resend, Sentry, Umami and Better Stack, with transfers outside Kenya justified under section 48 of the Act as necessary to perform the contract and covered by the processors' safeguards.
- **Regulatory timelines.** Response times for rights requests come from the General Regulations (regulations 7 to 12 and 18) as read on 4 December 2026. The 72 hour breach notification comes from section 43 of the Act. The advocate confirms both.
- **Localisation rule.** Regulation 26 of the General Regulations requires processing in Kenya for early childhood and basic education under the Basic Education Act 2013. Private one to one tutoring is assumed to fall outside it, and this is an explicit question for the advocate before any minors pilot.
- **Retention for receipts.** On testnet nothing has monetary value, so session and receipt data is kept through judging and purged with the testnet data. For mainnet, payment records are kept for `RECORD_RETENTION_YEARS` in line with Kenyan tax record keeping, subject to the advocate's confirmation (DR-036, PD-06).
- **Dependencies.** 001 provides CI, config, error envelope, logging redaction and the header middleware hook. 004 provides sign in, account creation, developer access, export and deletion, and calls this feature's acceptance service at sign up and when developer access is turned on. 007 places the report control in the session screen and adds the `safety_report` end reason (Later). 010 sends operator emails and disclaimer lines and serves the `/unsubscribe` page using this feature's consent service (DR-033). 011 provides the per key embed allow list and the partitioned embed cookie with 004. 012 renders the report queue, alerts and audit log. 013 owns the "What is real in this demo" page and seeds demo acceptances. 015 calls the consent service for waitlist and marketing consent and keeps research use consents in its own registry (DR-032).
- **Out of scope everywhere.** Identity documents, phone verification, automated content moderation, ML based fraud scoring, recording sessions, and legal advice. The spec lists them so nobody builds them by accident.
