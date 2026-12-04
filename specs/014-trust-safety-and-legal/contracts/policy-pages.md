# Contract: Policy documents and legal pages

**Owner**: 014 | **Surfaces**: `/legal`, `/legal/[slug]`, `/legal/[slug]/versions`, `/legal/[slug]/v/[version]` on `https://dakika.codewitheugene.top`

Every document below is a **v1 draft for review by a Kenyan advocate**. This contract fixes the structure and the minimum content. The wording itself is written in `client/content/legal/*.mdx` during implementation and changed only through versioned pull requests.

## Routes

| Route | Renders | Rendering | Auth |
|---|---|---|---|
| `/legal` | Index of all documents with title, one line description, version, effective date, draft status | Static | Public |
| `/legal/terms` | Terms of Service | Static | Public |
| `/legal/privacy` | Privacy Notice | Static | Public |
| `/legal/cookies` | Cookie Notice | Static | Public |
| `/legal/acceptable-use` | Acceptable Use Policy | Static | Public |
| `/legal/deposits-and-refunds` | Deposits and Refunds Policy | Static | Public |
| `/legal/safeguarding` | Safeguarding Policy, including the tutor code of conduct | Static | Public |
| `/legal/testnet-demo` | Testnet Demo Disclaimer | Static | Public |
| `/legal/api-terms` | API Terms for developers (DR-034) | Static | Public |
| `/legal/responsible-disclosure` | Responsible Disclosure | Static | Public |
| `/legal/[slug]/versions` | List of all versions with effective dates and change summaries | Static | Public |
| `/legal/[slug]/v/[version]` | Full text of an archived version, with a banner "This is an earlier version. The current version is {link}" | Static | Public |

Unknown slugs or versions return the standard 404 page. Each route sets `<link rel="canonical">` to its own URL and is indexable, except archived versions, which send `noindex`.

## Frontmatter schema (`client/content/legal/<slug>.mdx`)

```yaml
slug: deposits-and-refunds          # one of the policy_slug values in data-model.md
title: Deposits and Refunds Policy
version: "1.0"                      # MAJOR.MINOR, see research R2
effective_at: 2026-12-11T00:00:00Z  # UTC
material: true                      # true exactly when MINOR is 0
review_status: draft                # draft | advocate_reviewed
summary:                            # 3 to 8 items, plain language, no crypto words
  - You only pay for minutes you actually get.
change_summary: First published draft.
```

The zod schema in `client/content/legal/schema.ts` rejects any other shape at build time. `server/scripts/check-policy-registry.ts` fails CI when the body hash differs from `server/src/legal/policy-registry.ts` for the same version.

## Page anatomy (every document)

1. Draft notice when `review_status = draft`. Text "Draft for review by a Kenyan advocate. This text has not yet been reviewed and may change." Rendered as a `role="note"` block with an icon and text.
2. Testnet notice. "Testnet demo. No real money moves." with links to `/legal/testnet-demo` and `/demo-status`.
3. `h1` title, then "Version {version}, effective {date in the reader's locale}" and "Last change. {change_summary}" with a link to `/legal/[slug]/versions`.
4. "The short version" as an `h2` with the summary list, followed by "If this summary and the full text differ, the full text applies."
5. Table of contents (`nav` with `aria-label="On this page"`) linking to each `h2`.
6. Full text, `h2` per required section below, `h3` for subsections. Defined terms in bold on first use.
7. Footer block. "Questions about this document? Email {contact}." and "English is the authoritative version."

Layout rules. Readable without JavaScript. Line length at most about 75 characters. Works at 360 px. Print stylesheet hides navigation and shows URLs of links. Headings are a strict outline. Contrast meets WCAG 2.2 AA.

## Contacts used across documents

| Role | Address |
|---|---|
| Privacy and data protection lead | `privacy@dakika.codewitheugene.top` |
| Safeguarding lead | `safeguarding@dakika.codewitheugene.top` |
| Security | `security@dakika.codewitheugene.top` |
| Support and complaints | `support@dakika.codewitheugene.top` |

These addresses are routed with Cloudflare Email Routing to the team inbox (DR-053) and must receive a test message before any document that shows them goes live. Transactional mail is sent from `noreply@dakika.codewitheugene.top` and documents say replies to it are not read.

## Required sections per document

A document passes review only when every row for it is covered. Constants are named, never restated with other numbers.

### Terms of Service (`terms`, acceptance kind `accept`)

| # | Section | Must say |
|---|---|---|
| T1 | Who we are | Operator "Dakika, a project of CodeWithEugene, Nairobi, Kenya", that no company is registered yet and a registered entity will replace this before real money, contact addresses |
| T2 | What Dakika is and is not | A per minute payment meter and platform for live sessions. Not the tutor's employer, not a marketplace, not a wallet, not a remittance service. Tutors are independent and responsible for their teaching, conduct and taxes |
| T3 | Eligibility | 18 or older. Learners under 18 only through a parent or guardian's account under the Safeguarding Policy. No sanctioned persons. One person per account |
| T4 | Your account | Email sign in, keeping access to the email secure, accurate details, how to close the account |
| T5 | How payment works | Rate set by the tutor and fixed once a session starts. Each minute billed at its end and paid during the session. Each paid minute is final (G1). The student pays the rate plus Dakika's 2.5 percent fee on top and the tutor keeps 100 percent of the rate (G4). The cap is the most a session can spend including deposit and fee, and the session pauses when it is reached |
| T6 | Bookings and deposits | Incorporates the Deposits and Refunds Policy and summarises G2 and G3 in the same words |
| T7 | Testnet demo clause | No real money moves. The test money used has no monetary value and cannot be exchanged for money. Top ups and withdrawals are simulated. Amounts in USD and KES use a fixed demo exchange rate. The service may be reset and data deleted, including at the testnet purge. Incorporates the Testnet Demo Disclaimer |
| T8 | Custody in this build | Dakika hosts each user's payment account and holds its keys on testnet, which is custodial. The roadmap moves keys to the user's device |
| T9 | Acceptable use and safeguarding | Incorporates the Acceptable Use Policy and the Safeguarding Policy |
| T10 | Content and conduct in sessions | Users own what they say and share. Dakika does not record sessions. The call may run in the room or in the pair's own tool |
| T11 | Suspension and termination | When Dakika may suspend or close an account (breach of these terms, safety, fraud, legal requirement), notice where safe to give it, what happens to balances (test money on testnet, forfeited when the account is deleted, DR-036) |
| T12 | Availability and changes to the service | Testnet service is provided as is during the demo and judging period, may be interrupted, and may end after February 2027 |
| T13 | Liability | Limited to the extent the Consumer Protection Act 2012 and other Kenyan law allow. Nothing limits liability that cannot lawfully be limited |
| T14 | Complaints and disputes | Contact support first, response within `REPORT_NORMAL_FIRST_RESPONSE_HOURS`, escalation route, data complaints to the ODPC |
| T15 | Changes to these terms | Major versions need acceptance and are announced `MATERIAL_CHANGE_NOTICE_DAYS` ahead, except for legal or security reasons. Minor versions are listed in the change log |
| T16 | Governing law | Laws of Kenya, courts of Kenya, without removing consumer rights a user has where they live |
| T17 | Documents that form the agreement | List of incorporated documents with links, and that the API Terms also apply to accounts with developer access |

### Privacy Notice (`privacy`, acceptance kind `acknowledge`)

Built on section 29 of the Act (duty to notify) and section 26 (rights).

| # | Section | Must say |
|---|---|---|
| P1 | Who is responsible | Controller identity as in T1, the data protection lead contact, and that ODPC registration is pending (never claim it before it exists) |
| P2 | What we collect | Email, display name, role, tutor subject and rate, display currency, session and booking times, presence timing, minutes and amounts, payment references, policy acceptances, consent choices, reports, optional simulated withdrawal phone number, IP address and device data in security logs, cookieless analytics events. No ID documents, no date of birth, no recordings |
| P3 | Why and on what basis | Per purpose table. Contract for accounts, sessions, payments, receipts and deposits. Legitimate interests for security, fraud prevention, safety and service improvement. Consent for marketing email and research participation, with consent for named quotes and other research uses recorded in the research registry (015). Legal obligation where law requires |
| P4 | Is giving it required | Which items are required to use the service and what happens if not given. Optional items and their effect |
| P5 | Who we share it with | Processors named (Vercel for web hosting, Cloudflare for networking and DNS, the VPS provider for the API and database, Resend for email, Sentry for error tracking, Umami for cookieless analytics, Better Stack for uptime). The other person in a session sees display name and session details. Future licensed payment partner. Authorities when law requires |
| P6 | Payments and the network | Payments run over Fiber Network on testnet. Payment descriptions contain only ids. Dakika's hub sees amounts and timing of all sessions. Some records exist on a public test blockchain and cannot be erased, and contain no names |
| P7 | Transfers outside Kenya | Hosting and processors are outside Kenya, and students are abroad. Basis under section 48 (necessary to perform the contract, and processor safeguards) |
| P8 | How we protect it | Plain words. Encryption in transit, keys encrypted at rest, limited team access, security headers, no passwords stored, testing |
| P9 | How long we keep it | The retention schedule from `data-model.md` in plain language, including that payment records are kept for `RECORD_RETENTION_YEARS` (pending advocate review) and that a student's test balance is lost when the account is deleted (DR-036) |
| P10 | Your rights | Be informed, access, object, correct, delete, restrict, portability, withdraw consent, not be subject to solely automated decisions with significant effect. How to use each (self serve export and deletion in `/account/privacy`, email for the rest). Response times from the General Regulations (7, 14 and 30 days as applicable). Free of charge |
| P11 | Children | The service is for adults in this phase. Under 18s only through a parent or guardian's account with consent, and only the child's first name is collected (section 33, regulation 13, DR-035). No marketing or profiling of children. A parent may exercise a child's rights (section 27) |
| P12 | Cookies and analytics | One strictly necessary session cookie (plus the strictly necessary embed cookie inside an embedded room), cookieless self hosted analytics at `stats.dakika.codewitheugene.top`, link to the Cookie Notice |
| P13 | Breaches | Notification to the Data Commissioner within 72 hours and to affected users without undue delay (section 43) |
| P14 | Complaints | Contact the data protection lead first, then the right to complain to the Office of the Data Protection Commissioner with its website |
| P15 | Changes | How changes are announced, link to versions |

### Cookie Notice (`cookies`, acceptance kind `acknowledge`)

| # | Section | Must say |
|---|---|---|
| C1 | Summary | Dakika uses only strictly necessary cookies and no advertising or tracking cookies, so there is no cookie banner |
| C2 | Cookie table | Name `__Secure-dakika_session`, first party for `dakika.codewitheugene.top` and its API host (DR-006), purpose keeping you signed in, lifetime as set by 004, strictly necessary. The embed session cookie (name from 004 and 011), set only inside an embedded room, partitioned to the site that embeds it, purpose keeping a student signed in inside that room, strictly necessary. Any future additions listed here before they ship |
| C3 | Other storage | Any `localStorage` items and their purpose (for example a dismissed tip or the analytics opt out switch), never personal data or sign in data |
| C4 | Analytics | Umami runs on Dakika's own server at `stats.dakika.codewitheugene.top` (DR-041), without cookies or persistent identifiers, is never loaded in the operator console, and does not record emails or room links in events |
| C5 | Embedded content | The embedded call provider (spike D4) may set its own strictly necessary cookies inside the call, named once chosen. The embeddable room uses only the partitioned embed session cookie in C2 |
| C6 | Your choices | Browser settings, and that blocking the session cookie stops sign in |
| C7 | Changes | A consent banner will be added before any non essential cookie |

### Acceptable Use Policy (`acceptable-use`, acceptance kind `accept`)

| # | Section | Must say |
|---|---|---|
| A1 | Purpose | Applies to everyone, including developers using the API and embed |
| A2 | Not allowed, people | Harassment, hate, threats, sexual content, grooming, contact with minors outside the Safeguarding Policy rules, impersonation, sharing someone's personal data without permission |
| A3 | Not allowed, money | Fake or wash sessions to move money or inflate metrics (self dealing), using Dakika as a remittance, gambling or investment channel, money laundering, use by sanctioned persons, abusing simulated top ups |
| A4 | Not allowed, systems | Attacking the hub, nodes or other users' payment accounts, scraping, bypassing rate limits, abusing the API or webhooks, reverse engineering to attack the service, testing vulnerabilities outside the Responsible Disclosure scope |
| A5 | Not allowed, illegal content | Anything illegal in Kenya or where the user is |
| A6 | What we do | Warn, end a session, suspend or close accounts, report to authorities, with proportionality and a chance to respond where safe |
| A7 | How to report | Link to `/report` and the safeguarding contact |

### Deposits and Refunds Policy (`deposits-and-refunds`, acceptance kind `accept`)

The G2 and G3 sentences below are binding copy. CI compares them with the `legal.*` strings in `client/messages/en.json` and the S7 and no-show copy in `docs/6. features/03-screens-and-copy.md` (SC-010).

| # | Section | Must say |
|---|---|---|
| D1 | The short version | Includes "You only pay for the minutes you get. If the call drops, the meter stops." |
| D2 | Paying by the minute (G2) | Minutes are billed only while both people are in the session. Each minute is billed at its end, so a partial final minute is never charged. If either person disconnects, payments pause once they have been missing for `PRESENCE_TIMEOUT_SECONDS`, within one minute, and nobody is charged while paused. A session paused for `ABANDON_AFTER_MINUTES` ends. Each paid minute is final (G1) |
| D3 | The deposit (G3) | The S7 sentence verbatim. "We hold a 10 minute deposit of {amount}. If you both stay 10 minutes, it pays for those minutes. If the lesson ends sooner, it comes back and you only pay for the minutes you had. It only goes to {tutor} without a lesson if you miss the session, and comes straight back to you if {tutor} does not join." The deposit equals `DEPOSIT_MINUTES` at the tutor's rate |
| D4 | Definitions | "Missed the session" means the tutor was present and the student did not join within `NO_SHOW_GRACE_MINUTES` of the booked start. "Did not join" means the tutor did not join within `NO_SHOW_GRACE_MINUTES` of the booked start. "Ended sooner" means the session ended for any reason before `DEPOSIT_MINUTES` billed minutes. If neither person joins, the deposit comes back to the student. Demo mode uses `DEMO_NO_SHOW_GRACE_MINUTES` and says so on screen |
| D5 | Outcomes table | Both stay 10 minutes, deposit pays for those minutes. Ends sooner, deposit returned and completed minutes billed. Student missed, deposit to tutor. Tutor did not join, deposit returned. Neither joined, deposit returned. Each with the matching no-show message from `client/messages/en.json` |
| D6 | Cancellations | Cancelling in good time returns the deposit and nothing moves. Late cancellation follows the tutor's policy shown before booking, by default the deposit goes to the tutor. The threshold is `LATE_CANCEL_WINDOW_HOURS` before the booked start (DR-013), shown on the booking page |
| D7 | Booking window | Bookings start within `BOOKING_MAX_LEAD_HOURS`, because the deposit can only be held for a limited time |
| D8 | Refunds and disputes | Settled minutes are final and cannot be charged back. Problems with a minute's billing (for example billed while disconnected) are checked against the receipt and presence records. Lesson quality disputes go to support, any goodwill credit is at Dakika's discretion. How to raise a dispute, response within `REPORT_NORMAL_FIRST_RESPONSE_HOURS` |
| D9 | Safety overrides payment | A session can be ended for a safety concern at any time. An unsettled deposit is then returned under the "ended sooner" rule |
| D10 | Testnet | Nothing here has monetary value in the demo. Deposits and minutes are real Fiber Network testnet payments of test money |

### Safeguarding Policy (`safeguarding`, acceptance kind `accept`)

| # | Section | Must say |
|---|---|---|
| S1 | Commitment | Safety of learners, especially children, comes before payment rules |
| S2 | Who is responsible | The safeguarding lead role, its contact, and that the lead is named on the page once appointed (pending before the pilot) |
| S3 | Who can use Dakika | Adults only in this phase. A learner under 18 only through a parent or guardian's account, with the parent's written consent, and the parent present or reachable during every session |
| S4 | Tutor code of conduct | No exchange of private contact details with a minor, no sessions with a minor outside Dakika, lessons in appropriate settings and dress, cameras as agreed with the parent, no gifts or money outside Dakika, report concerns. Tutors teaching minors provide a Certificate of Good Conduct from the DCI before any real money pilot |
| S5 | Recording | Dakika does not record sessions. Any future recording needs a policy change, separate parental consent and a stated retention period |
| S6 | Session information we keep | Session times, presence timing and minutes, with retention from the schedule, kept longer only for an open concern |
| S7 | How to raise a concern | `/report`, the "Report a problem" control in the session, or email. In an emergency call 999 or 112 in Kenya, Childline Kenya on 116, or the local emergency number elsewhere |
| S8 | What happens next | First response within `REPORT_URGENT_FIRST_RESPONSE_HOURS` for child safety concerns. Steps the lead may take (end sessions, suspend accounts, contact the parent, refer to the police or the Directorate of Children's Services). Confidentiality and when it cannot be kept |
| S9 | Blocking | How to stop someone contacting you (Later feature, described as coming) |
| S10 | Review | Policy reviewed at least yearly and before minors are accepted in product |

### Testnet Demo Disclaimer (`testnet-demo`, acceptance kind `accept`)

| # | Section | Must say |
|---|---|---|
| X1 | The banner text | "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value." (DR-037, word for word) |
| X2 | What is real | Per minute payments, deposits, receipts and payment references are real payments on Fiber testnet through Dakika's hub, on fnn 0.10.1 |
| X3 | What is simulated | Adding money by card, bank or M-Pesa, withdrawing to M-Pesa, USD and KES amounts at a fixed demo exchange rate, any phone number entered for a withdrawal |
| X4 | Value | The test money has no monetary value, cannot be bought, sold or redeemed, and nobody should send real money to Dakika |
| X5 | Custody | Dakika hosts payment accounts and holds their keys in this build |
| X6 | Reset and end | Data and balances may be reset. A student's test balance is lost when the account is deleted (DR-036). The demo runs at least through February 2027, and testnet data is purged afterwards |
| X7 | Licences | Dakika holds no payment, virtual asset or money transfer licence. Real money will move only through licensed partners |
| X8 | Where to learn more | Link to `/demo-status` |

### API Terms (`api-terms`, acceptance kind `accept`, accepted when developer access is turned on, DR-034)

| # | Section | Must say |
|---|---|---|
| AT1 | Who these terms are for | Accounts with developer access using the public API, webhooks or the embeddable room. They add to the Terms of Service and the Acceptable Use Policy |
| AT2 | Test keys and testnet | Test keys move test money only. Nothing has monetary value. Live keys do not exist in this build |
| AT3 | Keeping keys and signing secrets safe | Keep keys server side, never in a browser or app bundle (the public API refuses browser calls, DR-052), rotate on suspicion, tell `security@` about a leak |
| AT4 | Limits | Rate and size limits named in 011's constants (`API_RATE_LIMIT_PER_MINUTE`, `API_MAX_BODY_KB`), and that limits may change with notice |
| AT5 | Webhooks | Verify signatures, respond quickly, deliveries may repeat or arrive out of order, endpoints that keep failing may be paused |
| AT6 | Embedding | Only origins on the key's allow list may frame a room (DR-051). The host page must not hide the testnet banner or the student's controls, and must not try to set payment details |
| AT7 | Your users' data | The developer is responsible for telling its own users how their data is shared with Dakika, and must not send Dakika more personal data than a session needs |
| AT8 | Suspension | Dakika may revoke keys or pause access for abuse, security risk or breach of these terms, with notice where safe |
| AT9 | Changes | Major versions need acceptance before further use of developer access, announced `MATERIAL_CHANGE_NOTICE_DAYS` ahead except for legal or security reasons |

### Responsible Disclosure (`responsible-disclosure`, acceptance kind `none`)

| # | Section | Must say |
|---|---|---|
| R1 | How to report | Email `security@dakika.codewitheugene.top` with steps to reproduce. Link to `/.well-known/security.txt` |
| R2 | In scope | `dakika.codewitheugene.top`, `api.dakika.codewitheugene.top`, the embed, the public API with your own test keys |
| R3 | Out of scope | Other users' accounts and payment accounts, denial of service, social engineering, physical attacks, third party services (Vercel, Cloudflare, Resend), findings that need a compromised device, missing headers without a demonstrated impact beyond those in the security headers contract |
| R4 | Rules | Use your own test accounts and demo accounts, stop and report on access to anyone else's data, do not keep data, give us reasonable time to fix |
| R5 | Safe harbour | No legal action for good faith research within these rules |
| R6 | Response | Acknowledgement within 3 days, status updates until fixed, credit on request. No bug bounty |
