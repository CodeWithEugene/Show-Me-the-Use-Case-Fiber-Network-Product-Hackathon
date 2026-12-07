# Security, trust and compliance

Judges are protocol engineers and reward a visible safety model. This file is the threat model for the hackathon build and the compliance path for production.

## Trust model, stated plainly

| Party | Trusts | Does not need to trust |
|---|---|---|
| Tutor | That each minute already paid is final | The student to pay later |
| Student | That the meter stops when the session stops, and the cap holds | The tutor to deliver time already paid beyond one minute |
| Both (hackathon build) | Dakika's hosted nodes and keys (option B), or KeyWay's (option A) | Each other |
| Both (roadmap) | Keys on their own device, Dakika only routes | Dakika for custody |

We will say this openly in the submission. On testnet with option B, Dakika holds node keys, which is custodial. The design goal and roadmap is non custodial nodes (KeyWay signing, browser nodes or the fnn 0.11 hosted LSP with keys on device).

## Threats and mitigations

| # | Threat | Mitigation |
|---|---|---|
| T1 | Fiber RPC exposed to the internet, letting anyone move funds | RPC ports bound to localhost or the Docker network only. Only the gateway calls them. The API is published through a Cloudflare Tunnel, and the VPS firewall allows only SSH inbound |
| T2 | A bug or attacker makes the student pay the wrong node or amount | Gateway guards check payee pubkey, amount, currency and cap before every payment |
| T3 | Double payment of the same minute | Unique `(session_id, seq)`, idempotent retries |
| T4 | Meter keeps running after a disconnect | Presence timeout of 15 seconds pauses ticks. Server side, not client side |
| T5 | Student disputes minutes | Receipts with payment references verifiable on both nodes, plus server presence logs |
| T6 | Deposit preimage leaks, letting someone settle early | Preimage generated and encrypted on the API, never sent to browsers, never logged, stored on the tutor node only at the moment of settlement |
| T7 | Hold invoice left unresolved, locking funds for up to 16 hours | Resolution job runs every minute, alerts if any hold is still `Received` past the booked start plus grace plus 30 minutes |
| T8 | Account takeover by email | Short lived codes, rate limits on code requests, session cookies `HttpOnly`, `Secure`, `SameSite=Lax` |
| T9 | Node keys stolen from the server | Keys encrypted at rest with a key from the environment, server access limited to the team, testnet only |
| T10 | Treasury drained by abuse of mock top ups | Per user and per day limits on mock top ups, operator alert on low treasury |
| T11 | Hub becomes a single point of failure | Status monitoring, documented restart and backup procedure, second hub in the roadmap |
| T12 | Force close from network drops during in flight payments (fiber issue 1791) | Nodes run on the VPS with stable networking, never on laptops |
| T13 | Injection or cross site scripting in names and bios | Validate and escape all user text, Content Security Policy on the web app |
| T14 | A minor in a session | Adults only pilot, a parent may pay for a child (first name only), safeguarding policy and in session reporting. Specified in `docs/specs/014-trust-safety-and-legal` |

## Privacy

* We store email, display names and session metadata. No ID documents, no phone numbers except an optional mock M-Pesa number on testnet.
* Payment descriptions contain only ids, never names.
* Fiber payments are onion routed. Only the student node, hub and tutor node see a payment. The hub (Dakika) sees amounts and timing of all sessions, which the privacy notice states.
* Pilot interview notes stay out of the repository. Only anonymised summaries are committed.

## Compliance path (production, not the hackathon)

| Area | Kenya | Indonesia | Approach |
|---|---|---|---|
| Holding and converting stablecoins | VASP Act 2025, regulations July 2026, CBK licenses wallet and payment processors | OJK supervises digital assets, Bank Indonesia bans crypto as a payment instrument | Partner with a licensed provider for on ramp, custody of fiat value and off ramp. Dakika stays a technology provider |
| Paying tutors | Tutors are independent contractors, so the Employment Act rule on wages in Kenyan currency does not apply to the service contract | Same logic for contractors, rupiah payout through a licensed partner | Contractor terms, KES or IDR payout through the partner |
| Tax | Tutors are responsible for their own income tax. Kenya's Significant Economic Presence Tax applies to foreign platforms, not to tutors | | Provide clean income statements, which also help tutors with lenders |
| Consumer protection | Clear refund and no-show policy, receipts | | Policy shown before booking |
| Data protection | Kenya Data Protection Act 2019 | Indonesia Personal Data Protection Law 2022 | Minimal data, consent, deletion on request |

## What the submission will say about safety

1. Dakika's gateway only lets a session pay the agreed tutor, at the agreed rate, up to the student's cap. These are software checks on nodes we host on testnet, and the roadmap moves keys to the user's device.
2. Money truth lives in Fiber nodes. Every receipt line is a payment you can verify.
3. Node RPC is never exposed. One gateway, a short allow list of operations.
4. The hackathon build is custodial on testnet, and the roadmap removes that.
