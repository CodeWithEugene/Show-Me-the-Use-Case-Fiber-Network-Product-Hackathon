# Research for receipts and statements

Phase 0 decisions for 009. Each records Decision, Rationale and Alternatives considered. Fiber facts are checked against the fnn v0.10.1 RPC reference (`get_invoice`, `get_payment`, `list_payments`, the `CkbInvoiceStatus` and `PaymentStatus` enums) and `docs/5. solution/03-system-architecture.md` (source of truth rule).

## R1. Receipts are a view plus a small finalisation record

**Decision**. Lines are never copied. A receipt is read live from 007's ticks and 008's deposit through their services. 009 stores one `receipts` row per session (or per booking with no session) only when it becomes final, holding the participants, kind, outcome, final totals, minutes, the period fields used by history and earnings, and the check status. Its primary key is the source id (`ses_...` or `bkg_...`), so no new id prefix is needed.

**Rationale**. `docs/specs/README.md` lists "Receipt (view)", derived from ticks and deposits, so 009 must not duplicate line data that 007 and 008 own. A finalisation row is still needed to emit `receipt.ready` exactly once (unique key and conditional insert), to freeze totals for comparison with 007's session totals, and to give history, earnings and statements one fast table to query.

**Alternatives considered**. A pure SQL view over 007 and 008 tables (crosses ownership, no place to record "ready" or check status). Copying every line into a 009 table (two sources of truth for the same money).

## R2. Which lines count and how totals are computed

**Decision**. All money arithmetic is on `bigint` shannons in `server/src/receipts/totals.ts`.

| Line | Counted when | Amount | Fee | Minutes |
|---|---|---|---|---|
| Deposit | `settled` | deposit amount | `fee` from 008 | `DEPOSIT_MINUTES` if outcome `minute_10`, otherwise 0 |
| Minute | tick `paid` | tick amount | tick fee | 1 |
| Combined minutes after early end | tick `paid`, covering minutes 1 to n | n times the tick amount | its fee | n |
| Separate fee payment (only if spike D2 falls back) | `paid` | 0 | its amount | 0 |

`received = sum(amount)`, `fees = sum(fee)`, `total_paid = received + fees`, `minutes = sum(minutes)`. Replaced payment references of retried minutes (007's `superseded_payment_hashes`), released deposits and unpaid minutes are listed (for transparency) but never counted. A property test generates random line sets and asserts the totals equal the sums and that totals never include uncounted lines.

**Rationale**. F13 criterion 3 ("Totals match the sum of lines exactly") and the non functional requirement that receipt totals equal confirmed ticks.

**Alternatives considered**. Reading 007's `total_paid` and `total_fees` directly as the receipt totals (then a bug in 007 would be invisible). They are compared instead (R6).

## R3. Display conversion and rounding

**Decision**. The server sends exact amounts as decimal strings in shannons. `client/lib/money.ts` converts to the display currency with `DEMO_USD_PER_CKB` and the KES rate, using `bigint` arithmetic and banker's rounding to two decimals at the last step. Totals are converted from exact totals, never by adding rounded lines. Per line fees are shown in CKB (exact) because a 2.5 percent fee on a small minute rate is a fraction of a cent, and the fee total is shown in the display currency. If the sum of displayed line amounts differs from the displayed total, the receipt shows "Amounts are rounded. Exact amounts are in CKB." CKB figures are formatted from shannons by string arithmetic (8 decimal places), never with floating point.

**Rationale**. F07 and F08 (fees shown per hour because per minute rounds to nothing). Keeps "totals sum exactly" true in the unit that is money truth and honest in the display unit.

**Alternatives considered**. Largest remainder allocation so displayed lines always add up (hides the true per line value and costs more code). Showing only CKB (crypto vocabulary in the main view, against the word list).

## R4. Finalisation and `receipt.ready`

**Decision**. A pg-boss job `receipt-finalise` is queued on `session.ended` (from 007) and on `deposit.settled` or `deposit.released` for bookings without a session (from 008), with `singletonKey` set to the source id. 007's `session.ended` payload lists `unresolved_tick_ids`, and the job waits until that list is empty on a fresh read. It checks that the session is ended, no tick is `invoiced` or `paying`, and the deposit (if any) is `settled`, `released` or `failed`. If not, it retries after 10 seconds, up to 30 times, then alerts 012. When ready it inserts the `receipts` row with `ON CONFLICT DO NOTHING` and, only if a row was inserted and the receipt is a session receipt, publishes `receipt.ready` with 001's `publish(tx, event)` in the same transaction. Deposit only rows emit nothing, since 008's deposit events already carry their outcome and 001's catalogue keys `receipt.ready` on `session_id`. The reconciliation run also finalises any ended session it finds without a receipt row, as a backstop.

**Rationale**. Exactly once emission from a unique key plus a conditional insert, no distributed locks. Thirty retries of 10 seconds covers the tick retry schedule (`TICK_RETRY_DELAYS_SECONDS`) and the deposit release poll.

**Alternatives considered**. Finalising inside 007's end session call (couples features, and the deposit may still be completing). A periodic scan only (slower than SC-004 allows).

## R5. Reconciliation checks against node records

**Decision**. For each line, 009 calls 006's read only reconciliation hooks, `verifyInvoice(tutorUserId, hash)` (the gateway's `get_invoice` on the tutor node, returning status and amount) and `verifyPayment(studentUserId, hash)` (`get_payment` on the student node, returning status, amount and fee), and compares. Each replaced reference in a tick's `superseded_payment_hashes` is checked like a tick recorded as failed.

| Recorded | Tutor `get_invoice.status` and amount | Student `get_payment.status` and `fee` | Otherwise issue kind (severity) |
|---|---|---|---|
| Tick `paid` | `Paid`, `invoice.amount` equals tick amount | `Success`, `fee` equals tick fee | `missing_on_tutor` (critical), `missing_on_student` (critical), `status_mismatch` (critical), `amount_mismatch` (critical), `fee_mismatch` (warning) |
| Tick `failed` | not `Paid` (`Open`, `Expired`, `Cancelled`) or not found | `Failed` or not found | `paid_not_recorded` (critical) when the invoice is `Paid` |
| Deposit `held` | `Received` | `Inflight` | `status_mismatch` (critical) |
| Deposit `settled` | `Paid`, amount equals deposit | `Success`, fee equals deposit fee | as for a paid tick |
| Deposit `released` | `Cancelled` | `Failed` | `status_mismatch` (critical) |
| Deposit `failed` | not `Received` or `Paid` | not `Inflight` or `Success` | `status_mismatch` (critical) |

Session level. `receipts.received`, `fees`, `total_paid` and `minutes` must equal 007's `total_paid`, `total_fees`, `total_spent` and `minutes_paid + deposit_minutes`, otherwise `totals_mismatch` (critical). Fee rate check. For each counted fee, expected is the amount times `HUB_FEE_PPM` divided by 1,000,000, and a difference of more than 1 shannon opens `fee_unexpected` (warning), which catches a broken spike D2 configuration.

Errors. Node unreachable, timeouts and HTTP 429 produce `unreachable` checks, not issues. A line unchecked for more than an hour opens `unverifiable` (warning).

**Rationale**. `get_invoice` returns `status` and the invoice (with its amount) on the payee side, and `get_payment` returns `status` and `fee` on the payer side, so both sides of every line can be confirmed by payment hash. The `paid_not_recorded` case protects G2 (a student charged for a minute not on their receipt) and is the most important check. The docs and F13 mention only the tutor side, and the student side is added because the fee and the student's charge are only visible there.

**Alternatives considered**. `list_payments` on the student node with pagination (fetches everything, useful for a later "unknown payments" sweep, noted as a future check). Checking only the tutor side (misses fee and student charge errors).

## R6. Scheduling, batching and rate limits

**Decision**. pg-boss cron `reconciliation-run` every `RECONCILE_INTERVAL_MINUTES` with `singletonKey`. Each run selects up to 500 lines, in this order. Lines with open issues, lines whose last check was `unreachable`, final lines never checked (final for at least 1 minute), oldest first. Calls are grouped by node and made sequentially per node, with up to 4 nodes in parallel, through the gateway, which already backs off on 429. A run stops starting new lines after 4 minutes so it ends inside the interval. Each run writes a `reconciliation_runs` row. A Better Stack heartbeat (the `reconciliation_run` key in 012's `BETTERSTACK_HEARTBEAT_URLS`, with a grace of three intervals) is pinged through 012's `server/src/ops/heartbeat.ts` on completion, so a dead job alerts even when the API is down.

**Rationale**. The H tech stack note recommends pg-boss for reconciliation. Doc 04's failure matrix says never to call one node concurrently. At pilot scale (a few hundred lines a day) one run checks everything new.

**Alternatives considered**. Checking each line once right after it is paid inside 007 (adds latency to ticks and duplicates 007's own confirmation). A nightly batch (too slow for F13's operator view).

## R7. Issue lifecycle

**Decision**. `reconciliation_issues` has a unique partial index on `(line_ref, kind) WHERE status = 'open'`. A mismatch upserts the open issue (updating `last_seen_at`, `observed` and `occurrences`). Alerts are pulled. 012's `reconciliation_issue` rule reads open issues, so 009 never pushes alerts. A later match closes it with `resolved_by = 'auto'`. Operators can acknowledge (stays open, alert silenced) or resolve with a note (closed, `resolved_by = 'operator'`), each audited through 012. `reconciliation.issue` is emitted when an issue opens, never on repeats.

**Rationale**. One row per real problem, no alert storms when the same mismatch is seen every five minutes.

**Alternatives considered**. Insert an issue per observation (noise). Only alerts without stored issues (no history for the console).

## R8. Verify this payment

**Decision**. `POST /app/receipts/{id}/verify` with `{ "payment_reference": "0x..." }` runs the R5 check for that one line immediately, stores it as a check with `trigger = 'user'`, updates or opens issues the same way, and returns a plain language verdict (`confirmed`, `not_matching`, `unavailable`) with each side's observed state and the check time. Limited to 10 requests per user per minute with `@fastify/rate-limit`. The client shows the reference shortened to its first 10 and last 6 characters, with a copy button for the full value.

**Rationale**. J6 says the tutor can verify any line against their node. Reusing the reconciliation check keeps one comparison implementation.

**Alternatives considered**. Showing raw node fields (crypto vocabulary). Linking to an explorer (Fiber payments are off chain and private, so nothing public exists to link to).

## R9. CSV built in the browser

**Decision**. `client/lib/receipt-csv.ts` builds the CSV from the receipt JSON the page already has and downloads it with a `Blob` and an `<a download>` link. RFC 4180 quoting, CRLF line ends, a UTF-8 byte order mark so Excel reads non ASCII names, and any cell starting with `=`, `+`, `-`, `@`, tab or carriage return prefixed with a single quote (OWASP CSV injection guidance). Columns are listed in `contracts/downloads.md`.

**Rationale**. Keeps display conversion in `client/lib/money.ts` (the only place shannons become display money), no server endpoint, no dependency.

**Alternatives considered**. A server CSV endpoint (would need a second money formatter on the server). A CSV library (a dependency for 30 lines).

## R10. PDF from a print layout

**Decision**. The receipt and statement pages have an `@media print` stylesheet that hides navigation, expands every line, repeats the table header on each printed page (`thead { display: table-header-group }`), and adds a header block with the receipt reference, parties, generation time and the testnet label. "Save as PDF" calls `window.print()`. The page's `<title>` is set to `Dakika receipt {date} {ses_id}` so the suggested file name is meaningful.

**Rationale**. Zero dependencies and works on Android Chrome and desktop browsers. iOS Safari reaches it from the share sheet. F24 is second on the cut list, so the cheapest complete option fits.

**Alternatives considered**. Server side PDF with a library such as pdf-lib or a headless browser (a new dependency and a rendering service for a Should feature). Client side PDF libraries (large bundles on a page that must be fast on 4G).

## R11. History query and filters

**Decision**. `GET /app/receipts` lists the viewer's `receipts` rows (sessions and deposit only entries), with in progress sessions from 007 prepended on the first page. Filters `from` and `to` (UTC instants computed by the client from the viewer's local dates), `with` (the other user's id), `outcome` and `type` (`booked`, `walk_in`). Ordered by `occurred_at` descending with a cursor on `(occurred_at, id)`. Indexes on `(tutor_id, occurred_at desc)` and `(student_id, occurred_at desc)`. The client keeps filters in the URL search params and renders the form inside a `<search>` element with `method="get"`, as the forms guide recommends for filters.

**Rationale**. One indexed table for history, earnings and statements. Filters in the URL are bookmarkable and survive reloads.

**Alternatives considered**. Querying 007's sessions directly (crosses ownership and misses deposit only entries).

## R12. Earnings and statements in the tutor's zone

**Decision**. Earnings and statements group `receipts` by the tutor's IANA zone. Week starts Monday (Kenyan convention). Period boundaries are computed once as UTC instants with `Temporal.ZonedDateTime` (the same helper as 008), then queried with a half open range on `occurred_at`. Earnings use `SUM` over `receipts` in SQL. A statement (later) becomes final by a daily pg-boss job one day after its month ends in the tutor's zone, freezing its entries and totals as JSON in `statements.entries` and `statements.totals`, so later changes elsewhere never alter a final statement. The chart uses Recharts with a visible data table toggle for screen readers.

**Rationale**. Tax and lenders care about calendar months in local time. Freezing protects the integrity of a document already given to someone.

**Alternatives considered**. UTC months (a session on the evening of 31 December in Nairobi would land in January). Recomputing statements on each view (a final statement could change silently).

## R13. Retention and deletion

**Decision**. A weekly pg-boss job `receipts-retention` deletes `reconciliation_runs` older than 90 days and resolved `reconciliation_issues` older than one year. Receipts and statements older than `RECORD_RETENTION_YEARS` are deleted together with a request to 007 and 008 to delete their ticks and deposits of the same age (each owner deletes its own rows). On account deletion, 004 replaces the user's display name with "Deleted user" and removes email. Receipts store user ids only, so names resolve to "Deleted user" automatically.

Demo resets (013) never delete receipts or the ticks and deposits behind them, so references listed on `/demo-status` and in the submission stay verifiable (DR-048).

**Rationale**. Kenya's Tax Procedures Act 2015 requires business records for five years (`RECORD_RETENTION_YEARS`, DR-036, pending advocate review). Data Protection Act 2019 requires keeping no more than needed. The job does nothing in the hackathon window but makes the rule real.

**Alternatives considered**. Keeping everything forever (against data minimisation). Deleting receipts on account deletion (the other participant loses their financial record).

## R14. Client patterns (Modern Web Guidance)

Guides retrieved on 4 December 2026 with `npx -y modern-web-guidance@latest retrieve <id>`.

| Guide | Applied as |
|---|---|
| `responsive-table` | Receipt lines as a real `<table>` with `<thead>`, `<th scope="col">` and row headers for the minute, a container query that switches to a stacked layout under 600 px with labels injected from CSS variables, sticky header on long lists |
| `forms` | History filters in `<search><form method="get">` with labelled controls and an explicit "Apply" button, no auto submit on change |
| `copy-button` | Copy payment reference with the async clipboard API and a visible "Copied" state |
| `dialog` | "Verify this payment" result in a native modal `<dialog>` with `aria-labelledby` and a close button |
| `accessibility` (live regions) | One polite live region announces new paid minutes at most once a minute during a running session, and the verify result once |

## R15. Shareable links (later)

**Decision**. 32 random bytes, base64url in the link, SHA-256 stored, `expires_at` 30 days, `revoked_at`, `last_opened_at`. Route `/receipts/shared/[token]` with `X-Robots-Tag: noindex` and `<meta name="robots" content="noindex">`, no email addresses, no verify action, rate limited per IP.

**Rationale**. Same pattern as API keys in the pinned stack (hash stored, constant time compare).

**Alternatives considered**. Signed URLs with no table (cannot be revoked).
