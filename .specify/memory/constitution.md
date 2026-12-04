# Dakika Constitution

The non negotiable principles every Dakika specification, plan, task and line of code must satisfy. They come from the product research and design in `docs/` (folders 1 to 8) and apply to `client/`, `server/` and every feature under `specs/`.

## Core Principles

### I. The Four Guarantees Are Invariants

Every feature MUST preserve the product's four guarantees, and any change that could weaken one MUST say how it is protected.

* G1. A tutor can never be owed more than one minute. Each billed minute is a settled Fiber payment before it is shown as paid. Two bounded exceptions are allowed and must be disclosed. While the current minute's payment is being retried, the exposure is that one minute. During the first 10 minutes of a booked session, the held deposit covers the tutor instead of per minute payments.
* G2. A student only pays for minutes actually received. Minutes are billed at their end, partial final minutes are free, and payments pause within one tick of a disconnect.
* G3. No-shows are handled fairly. Deposits are hold invoices, settled at minute 10 with both present or on a student no-show, released on a tutor no-show or an earlier end.
* G4. Tutors keep 100 percent of their rate, paid during the lesson. Students pay Dakika's 2.5 percent fee on top as the hub's routing fee.

Money truth lives in Fiber nodes. The database mirrors node records for display and history and is reconciled against them.

### II. Fiber Correctness Over Cleverness

* All Fiber nodes MUST run fnn 0.10.1 and refuse to start otherwise. Release candidates MUST NOT be used.
* Only the server's Fiber gateway (`server/src/fiber`) MAY call Fiber RPC, through an allow list of operations.
* Node RPC ports MUST never be reachable from the internet.
* Every payment MUST pass guards for payee, amount, currency, cap and session state, and a minute MUST never be paid twice.
* Ticks MUST use one invoice per billed minute (not keysend). Deposit hold invoices MUST be paid without a short timeout and with an explicit expiry limit.
* Amounts MUST be integer shannons in code. Hex conversion happens only in the gateway. Display conversion happens only in the money formatter owned by 006, used by `client/lib/money.ts` and by server rendered documents (emails, printable receipts) through 001's shared module.

### III. Honest By Default

* Every simulated capability (fiat top up, M-Pesa withdrawal, demo exchange rate, custodial hosting on testnet) MUST be labelled on screen and in the real versus mocked table.
* User facing screens and emails MUST NOT use crypto vocabulary (channel, node, invoice, wallet, token, hash). The glossary in `docs/5. solution/00-glossary.md` is the single vocabulary. The operator console and sections explicitly labelled "For engineers" are exempt.
* Marketing, docs and the submission MUST NOT claim traction, partners, licences or features that do not exist.

### IV. Smallest Complete Change, Tested Where It Matters

* Build the smallest thing that fully meets the acceptance criteria. No speculative abstractions, options or "for later" code.
* Money logic, the session state machine, guards, deposit resolution, authentication and webhook signing MUST have automated tests. Trivial UI needs none.
* A feature is done only when its acceptance criteria pass on the hosted testnet deployment.

### V. Accessible, Mobile First, Fast

* Every screen MUST meet WCAG 2.2 AA, work at 360 px wide, and keep touch targets at least 44 px.
* State (paid, retrying, paused, ended) MUST be conveyed in words and icons, never colour alone.
* Native platform features (dialog, popover, form validation, view transitions) are preferred over libraries where they are supported. Front end work checks Modern Web Guidance first.
* Public pages target Largest Contentful Paint under 2.5 seconds on a mid range Android phone over 4G.

### VI. Secure And Private By Design

* Secrets (node keys, treasury key, deposit preimages, API keys, webhook secrets, session secrets) MUST be encrypted or hashed at rest, never logged, never sent to browsers, never committed.
* Personal data is limited to what a feature needs. Kenya's Data Protection Act 2019 is the baseline.
* Public APIs MUST authenticate with scoped keys, rate limit, use idempotency keys for writes and sign webhooks.

### VII. Documentation Is The Contract

* Specs under `specs/` and docs under `docs/` define the product. Code that diverges MUST update the matching spec or doc in the same change.
* Every feature carries spec, plan and tasks, and is checked with an analyze pass before implementation and a converge pass before the freeze.

## Technology And Product Constraints

* Repository layout is two code folders, `client/` (everything in the browser, including the marketing site, product app, developer portal and operator console) and `server/` (API, session engine, gateway, jobs, database, Fiber infrastructure and scripts).
* Network is Fiber testnet on CKB testnet for the hackathon. Mainnet is roadmap only.
* The hackathon deadline is 23:59 UTC on Friday 18 December 2026. Feature freeze is 12:00 Nairobi on Thursday 17 December. Full freeze starts at submission with the tag `v1.0.0-hackathon`, and later work continues in a separate repository and deployment.
* The hosted product MUST stay live through February 2027 for judging.
* Licence is MIT, copyright CodeWithEugene. No AI or tool attribution appears in commits, pull requests or product copy.
* Prose written for people (docs, copy, commit messages) avoids dashes, colons and semicolons as punctuation.

## Development Workflow And Quality Gates

1. Specify, plan and tasks exist for a feature before its implementation starts. Cross feature dependencies are declared in `specs/README.md`.
2. Pull requests are small, reviewed by one teammate (or, for a solo entry, by a named outside reviewer or a recorded self review against the task's acceptance criteria), and link the task ids they complete.
3. Gates before merge. Type check and lint pass, tests pass, no crypto words in new copy, the real versus mocked table is current.
4. Gates before the feature freeze on 17 December. A converge pass over every feature, the smoke test on the hosted stack, the judge guide works on a fresh browser profile.
5. Decisions that change behaviour are recorded in `docs/7. build-steps/04-spikes-and-decisions.md`.

## Governance

This constitution supersedes conflicting guidance in any other document. Amendments are made by pull request that states the change, the reason and the affected specs, and bumps the version (major for removed or redefined principles, minor for new principles or sections, patch for clarifications). Every plan's Constitution Check section MUST evaluate these principles and justify any exception in its complexity table. Cross feature conflicts are resolved in `specs/decisions.md`, which binds every feature folder.

**Version**: 1.1.1 | **Ratified**: 2026-12-04 | **Last Amended**: 2026-12-04
