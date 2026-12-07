# Feature Specification: Receipts and statements

**Feature Branch**: `009-receipts-and-statements`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Receipts per session (deposit line, one line per paid minute with payment reference, fees, totals that sum exactly), session history for both roles with filters, receipt downloads (CSV, PDF), tutor earnings views and monthly earnings statements (useful for tax and lenders), reconciliation job comparing every line to node records (get_invoice on tutor node, get_payment on student node) with issues surfaced to 012, receipt.ready event, verification UX (\"verify this payment\" showing the reference and status), retention rules, privacy of receipts (only participants), shareable receipt link for parents (later)."

**Sources**: `docs/5. solution/02-user-journeys.md` (J5, J6), `docs/5. solution/03-system-architecture.md` (source of truth rule), `docs/5. solution/05-data-model-and-api.md` (ticks, sessions), `docs/5. solution/06-security-trust-and-compliance.md` (T5, privacy, tax), `docs/5. solution/07-business-model-and-metrics.md`, `docs/6. features/02-must-feature-specs.md` (F07, F13), `docs/6. features/01-feature-list-and-priorities.md` (F23, F24, F30), `docs/6. features/03-screens-and-copy.md` (S11 to S13), `docs/6. features/04-non-functional-requirements.md`, `docs/6. features/05-post-hackathon-features.md` (earnings statements).

## User Scenarios & Testing *(mandatory)*

Receipts are where Dakika's promises become checkable. Every minute a student paid, and every minute a tutor received, appears as one line with its own payment reference, and the totals add up to the last unit. Money truth lives in the payment accounts, so Dakika checks every line against them and tells its operators the moment anything disagrees.

Hackathon scope follows the feature index in `docs/specs/README.md` (009 is MVP). US1 and US2 are Musts (F13). US3, US4 and US5 are Shoulds (F23, F24 and the verification promise in J6). US6 is a Could (F30). US7 and US8 are later.

### User Story 1 - See a receipt for every session (Priority: P1)

After (and during) a session, the tutor and the student can open its receipt. It shows the date, the other person, the duration, the minutes paid, the deposit line for booked sessions, one line per paid minute with the time, the amount, Dakika's fee and the payment reference, and totals for what the tutor received, the fee, and what the student paid in all. The totals always equal the sum of the lines.

**Why this priority**: F13 is a Must and serves G1 and G2. Judges will open a receipt to see that every minute is a real payment.

**Independent Test**: Run a 5 minute demo session. Open `/receipts/{ses_id}` as each participant. Five minute lines appear with distinct payment references, the totals equal the sums, and the tutor's "You received" equals five times the rate.

**Acceptance Scenarios**:

1. **Given** an ended walk in session with 7 paid minutes, **When** a participant opens its receipt, **Then** they see 7 minute lines in order, each with its time in their zone, the amount, the fee and the payment reference, and totals where "Tutor received" is the sum of the amounts, "Dakika's fee" is the sum of the fees, and "Total paid" is their sum.
2. **Given** a booked session that passed minute 10, **When** a participant opens the receipt, **Then** the first line is the deposit, labelled "Deposit, paid for minutes 1 to 10" with its amount, fee and payment reference, followed by minute lines from minute 11.
3. **Given** a booked session that ended at minute 6, **When** a participant opens the receipt, **Then** it shows the deposit as "Deposit, released back to {student}" with no charge, and one line "Minutes 1 to 6, paid together" with its payment reference, and the totals count only the paid line.
4. **Given** a session still running, **When** a participant opens its receipt, **Then** it shows "Lesson in progress", the lines paid so far, and updates as new minutes are paid.
5. **Given** a session ended a moment ago with a minute still being confirmed, **When** a participant opens the receipt, **Then** it shows "Finishing your receipt" until every line is final, then the final receipt.
6. **Given** a minute whose payment failed and was never paid, **When** the receipt is shown, **Then** that minute does not appear as paid and is not counted, and the receipt states "{n} minutes paid".
7. **Given** testnet, **When** amounts are shown, **Then** each shows the display currency with the "Demo rate" label and the exact CKB amount in small print.

---

### User Story 2 - Every receipt line is checked against the payment records (Priority: P1)

Every few minutes, Dakika compares every final receipt line with the records of the tutor's payment account (was it received, for this amount) and the student's payment account (was it sent, with this fee). Any disagreement opens an issue on the operator console. When every line of a receipt has been checked and matches, the receipt shows "Checked against payment records".

**Why this priority**: F13 criterion 4 and the source of truth rule. It is the evidence that the database mirrors the money, and a key point in the submission's safety story.

**Independent Test**: Finish a session, wait one reconciliation interval, see the receipt marked as checked. Then alter one stored line amount in a test database and see an issue appear on the operator console within one interval.

**Acceptance Scenarios**:

1. **Given** a final receipt whose lines all match the payment records, **When** the next reconciliation run completes, **Then** every line is marked matched and the receipt shows "Checked against payment records" with the time.
2. **Given** a line recorded as paid that the tutor's payment account does not show as received, **When** reconciliation runs, **Then** an issue of kind "missing on tutor side" opens with the line, the expected and observed values, and an operator alert is raised.
3. **Given** a minute recorded as not paid that the tutor's payment account shows as received, **When** reconciliation runs, **Then** a critical issue "paid but not recorded" opens, because a student may have been charged for a minute not on their receipt.
4. **Given** a payment account cannot be reached, **When** reconciliation runs, **Then** the affected lines stay unchecked and are retried next run, without opening an issue, unless they stay unchecked for more than an hour.
5. **Given** an open issue whose line later matches (for example a late confirmation), **When** reconciliation runs, **Then** the issue closes automatically with the reason recorded.
6. **Given** a session's stored totals differ from the sum of its lines, **When** reconciliation runs, **Then** a "totals mismatch" issue opens.
7. **Given** a session's receipt becomes final, **When** all its lines are final, **Then** a `receipt.ready` event is emitted exactly once.

---

### User Story 3 - Verify a payment myself (Priority: P2)

On any receipt line or deposit, a participant can tap "Verify this payment". Dakika checks both payment accounts at that moment and shows, in plain words, what each side recorded for that payment reference, plus the reference itself to copy.

**Why this priority**: J6 promises that any line can be verified, and T5 relies on it for disputes. It turns the receipt from a claim into proof.

**Independent Test**: On a paid minute line, tap "Verify this payment" and see "Confirmed" with both sides' status and time within 5 seconds.

**Acceptance Scenarios**:

1. **Given** a paid minute line, **When** a participant taps "Verify this payment", **Then** within 5 seconds they see "Confirmed. {tutor}'s payment account received {amount}, and {student}'s payment account sent it with a fee of {fee}." and the payment reference with a copy button.
2. **Given** a payment account is unreachable, **When** the participant verifies, **Then** they see "We could not reach {name}'s payment account just now. The last check at {time} matched." and a retry action.
3. **Given** a mismatch, **When** the participant verifies, **Then** they see "These records do not match yet. Our team has been told and will look into it." and the operator issue is linked to the check.
4. **Given** someone repeatedly verifies, **When** they exceed the verification limit, **Then** they are asked to wait a minute.

---

### User Story 4 - Session history for both roles (Priority: P2)

Tutors and students have a history page listing every session and every booking outcome that moved money or ended without a lesson, newest first. Each entry shows date, other person, minutes, amount and outcome, links to its receipt (or to the booking for deposit only outcomes), and can be filtered by date range, person, outcome and booked or walk in.

**Why this priority**: F23 is a Should. Third on the cut list, after embedded calls and downloads. Keep at least the last session if cut.

**Independent Test**: After three sessions and one no-show, open `/sessions` as the tutor. Four entries appear. Filter by the no-show outcome and see one.

**Acceptance Scenarios**:

1. **Given** a tutor with sessions and a student no-show, **When** they open `/sessions`, **Then** they see all of them newest first, with "You received {amount}" per entry, and the no-show labelled "Student did not attend, deposit received".
2. **Given** a student, **When** they open `/sessions`, **Then** each entry shows "You paid {amount}" including fees, and released deposits show "Deposit returned, nothing paid".
3. **Given** filters for a date range in the viewer's zone, a person, an outcome and a type, **When** applied, **Then** only matching entries appear, the filters are kept in the address so the view can be bookmarked, and an empty result says "No sessions match these filters."
4. **Given** a new account, **When** it opens `/sessions`, **Then** it sees "No sessions yet" with the next step for its role.
5. **Given** a long history, **When** the person scrolls, **Then** more entries load in pages without losing filters.

---

### User Story 5 - Download a receipt as CSV or PDF (Priority: P2)

From any receipt, a participant can download a CSV with every line and the totals, or save a clean one page PDF.

**Why this priority**: F24 is a Should and second on the cut list. Tutors need records they can keep and share with an accountant.

**Independent Test**: Download the CSV of a 7 minute session and open it in a spreadsheet. 7 rows plus a total row, amounts exact, totals equal sums. Save as PDF and see a readable page with every line.

**Acceptance Scenarios**:

1. **Given** a final receipt, **When** the participant taps "Download CSV", **Then** a file downloads with one row per line, exact amounts in both the smallest unit and CKB, display amounts with the rate used, the payment reference, and a final total row equal to the sum of the lines.
2. **Given** a final receipt, **When** the participant taps "Save as PDF", **Then** the device's save as PDF option opens with a print layout that shows every line expanded, the parties, the totals, the receipt reference, the generation time and the testnet label.
3. **Given** a person's display name starts with a character that spreadsheets treat as a formula, **When** the CSV is opened, **Then** it shows as text and nothing is executed.
4. **Given** a receipt that is not final, **When** the participant looks for downloads, **Then** they are disabled with "Downloads are ready when the receipt is final."

---

### User Story 6 - Tutor earnings view (Priority: P3)

A tutor opens `/tutor/earnings` and sees what they earned this week and this month, a simple chart of the last 12 weeks, minutes taught, number of sessions, deposits received from no-shows and late cancellations, and links into history.

**Why this priority**: F30 is a Could. It makes the "paid while you teach" promise visible over time.

**Independent Test**: With sessions across two weeks, the weekly totals match the sum of the receipts in each week in the tutor's time zone.

**Acceptance Scenarios**:

1. **Given** a tutor with sessions, **When** they open `/tutor/earnings`, **Then** "This week" and "This month" totals equal the sum of their final receipts in those periods in their own time zone, with minutes and session counts.
2. **Given** the chart, **When** viewed with a screen reader or without colour, **Then** the same numbers are available as a table.
3. **Given** no sessions yet, **When** opened, **Then** "Your earnings will appear here after your first paid session." with the share link action.

---

### User Story 7 - Monthly earnings statement (Priority: P4, later)

A tutor gets a monthly earnings statement listing every session and deposit they were paid for in that calendar month in their time zone, with totals, that they can download as CSV and PDF for tax returns and to show a lender. The current month shows as a draft and becomes final a day after the month ends.

**Why this priority**: Listed in Phase 1 of the post hackathon roadmap. Kenya's tutors file their own income tax and lenders ask for proof of income (doc 06, compliance path).

**Independent Test**: In January, open the December statement. Every December receipt appears once, totals equal the receipts, and it is marked final.

**Acceptance Scenarios**:

1. **Given** a tutor with December receipts, **When** they open the December statement after it is final, **Then** it lists each session and deposit only outcome with date, student, minutes and amount received, and totals for amount received, minutes and sessions.
2. **Given** the current month, **When** the tutor opens it, **Then** it is labelled "Draft, this month is not over yet".
3. **Given** a final statement, **When** a receipt it contains is later found to have a reconciliation issue, **Then** the statement shows a notice and the operator is told, and the statement is not silently changed.
4. **Given** a final statement, **When** the tutor downloads it, **Then** the CSV and PDF match the screen exactly and carry the statement reference.

---

### User Story 8 - Shareable receipt link for a parent (Priority: P5, later)

A student (often a parent paying for a child, or a child whose parent pays) creates a private link to a receipt that someone without an account can open, read only, for a limited time, and can revoke it.

**Why this priority**: Useful for families and sponsors, not needed for the hackathon.

**Independent Test**: Create a link, open it in a private window, see the receipt without email addresses, revoke, and see "This link is no longer active."

**Acceptance Scenarios**:

1. **Given** a final receipt, **When** the student creates a share link, **Then** they get a link that opens a read only receipt without sign in, showing display names but no email addresses, for 30 days.
2. **Given** a revoked or expired link, **When** opened, **Then** it shows "This link is no longer active." and nothing else.
3. **Given** a shared page, **When** a search engine reaches it, **Then** it is not indexed.

---

### Edge Cases

**Lines and totals**

- A session with zero paid minutes (ended before minute 1, walk in). The receipt exists, says "No minutes were paid", and totals are zero.
- A booked session that ended before minute 1. The deposit line shows released, there is no paid line, totals are zero.
- A minute retried after failure gets a new payment reference. Only the paid attempt appears as a line, and the replaced references appear in a collapsed "Not charged" note, never as charges. Reconciliation also confirms each replaced reference was never received.
- A minute line's fee is zero (for example if the fee design falls back to a separate fee payment, assumption A6). The fee column shows zero and any separate fee payments appear as their own lines labelled "Dakika's fee", with their references, and are included in totals.
- Rounding. Display amounts are converted from the exact totals and never by adding rounded line amounts. The exact CKB totals always equal the sum of the exact line amounts. Where displayed line amounts do not add up to the displayed total because of rounding, a note says so.
- The session's rate is very small and the per minute fee rounds to zero cents in the display currency. The fee per line shows in CKB, and the fee total shows in the display currency.
- A deposit settled at minute 10 but the session then ended at minute 10 exactly. The deposit line covers minutes 1 to 10 and there are no minute lines.
- A session paused and resumed several times. Lines show the actual payment times, gaps are visible, and nothing is billed for paused time.

**Finalisation and reconciliation**

- A session ends while a minute is still being confirmed. The receipt waits for the final state of that minute and of the deposit before it is final.
- The deposit's release is still completing when the session ends. The receipt waits for it.
- A session never ends cleanly (server crash). 007's recovery ends it, and the receipt finalises after that.
- Reconciliation runs while a line is being written. Only lines final for at least one minute are checked.
- A payment account returns HTTP 429. Reconciliation backs off and never calls one payment account concurrently.
- A node was rebuilt and lost its history. Lines show "missing on node" issues in bulk, and the operator console groups them by payment account.
- An issue is resolved by an operator with a note. The receipt's check status returns to matched only when the data matches, otherwise it stays flagged with the operator's note.
- Reconciliation itself is down. The operator console shows the time of the last completed run, and operators are alerted when it is older than three intervals.

**History and downloads**

- A person deleted their account (004). Their name shows as "Deleted user" on the other participant's receipts and history. Amounts, times and references stay.
- Filters with a date range across a daylight saving change in the viewer's zone. The range is converted to absolute instants once, so no entry is lost or duplicated.
- A very long session (for example 180 minutes). The receipt shows the first lines and a "Show all {n} minutes" control, while the CSV and PDF include all lines.
- Downloads on iOS Safari. The CSV downloads as a file and "Save as PDF" uses the share sheet's print option.
- Non ASCII names (for example Kiswahili or accented names) appear correctly in CSV opened in a spreadsheet.

**Privacy and permissions**

- A non participant requests a receipt, a verification or a download. They get "not found" and learn nothing.
- An operator opens a receipt through the console (012). Allowed, and audited.
- A developer key (011) reads receipts through the public API. Out of scope here, 011 decides scopes using this feature's service.
- A shared link (later) is forwarded widely. It is read only, shows no email addresses, expires, and can be revoked.

**Clients**

- Slow networks. The receipt renders server side with totals first, and long line lists load progressively.
- Screen readers. The lines are a real table with headers, the check status has text, and live updates during a session are announced at most once a minute.
- 360 px wide. The line table switches to a stacked layout with labels for each value.

## Requirements *(mandatory)*

### Functional Requirements

**Receipt content**

- **FR-001**: The system MUST provide a receipt for every session at `/receipts/{ses_id}`, from the moment the session starts, to its two participants, served by `GET /app/sessions/{ses_id}/receipt` (DR-005).
- **FR-002**: A receipt MUST show the date, the other participant, the session's start and end times, duration, the rate, minutes paid, the deposit line if the session was booked, every paid line, and totals.
- **FR-003**: Each minute line MUST show the minute number (or range for a combined payment), the time it was paid in the viewer's zone, the amount, the fee and the payment reference.
- **FR-004**: The deposit line MUST show the deposit amount and its state in words (held, paid for minutes 1 to 10, released back), its fee once settled and its payment reference.
- **FR-005**: A combined payment for completed minutes after an early end MUST appear as one line covering its minute range with one payment reference.
- **FR-006**: Only paid lines and a settled deposit MUST count in totals. Failed attempts, released deposits and unpaid minutes MUST NOT count.
- **FR-007**: Totals MUST be "Tutor received" (sum of counted amounts), "Dakika's fee" (sum of counted fees) and "Total paid" (their sum), and each MUST equal the exact sum of the counted lines in the smallest unit.
- **FR-008**: Minutes paid MUST equal the minutes covered by a settled deposit plus the minutes covered by paid lines.
- **FR-009**: Display currency amounts MUST be converted from exact amounts by 006's money formatter (through 001's shared module, used by `client/lib/money.ts`, DR-010), with totals converted from exact totals, the "Demo rate" label on testnet, and the CKB amount available on every amount.
- **FR-010**: While a session runs, the receipt MUST show it as in progress and show new paid lines within 5 seconds.
- **FR-011**: A receipt MUST become final only when its session has ended, no line is still being paid, and the deposit (if any) is settled or released. It MUST then record final totals.
- **FR-012**: The system MUST emit `receipt.ready` exactly once per session receipt, when it becomes final, through the shared domain event mechanism. Deposit only entries emit nothing, because 008's deposit events already describe them.
- **FR-013**: The system MUST compare a final receipt's totals with the session totals kept by 007 and treat any difference as a reconciliation issue.
- **FR-014**: Booking outcomes with no session (008's `deposit.settled` or `deposit.released` with reason `student_no_show`, `cancelled_late`, `tutor_no_show`, `neither_present`, `not_started`, `cancelled_in_time`, `tutor_cancelled`, `hold_lost` or `safety_release`, per DR-022) MUST be recorded as deposit only entries for history and statements, linking to the booking page (008) as their receipt. Deposit terminal states are `settled` and `released` only (DR-021).

**Reconciliation**

- **FR-015**: A reconciliation job MUST run every `RECONCILE_INTERVAL_MINUTES` and check every final line that has not been matched yet, every line with an open issue, and every line whose last check could not reach a payment account.
- **FR-016**: For a paid minute line, reconciliation MUST confirm that the tutor's payment account shows the payment as received for the line's amount, and the student's payment account shows it as sent successfully with the line's fee.
- **FR-017**: For a minute recorded as not paid, reconciliation MUST confirm that the tutor's payment account does not show it as received.
- **FR-018**: For a deposit, reconciliation MUST confirm the state on both payment accounts matches the deposit's recorded state (held, settled with its fee, released, or never held).
- **FR-019**: Reconciliation MUST check that each fee is consistent with Dakika's fee rate `HUB_FEE_PPM` and flag a warning when it is not.
- **FR-020**: Every mismatch MUST open a reconciliation issue with its kind, severity, the line, the expected and observed values and the first and last time seen, and MUST be visible to 012 through `reconciliation.openIssues()`, which 012's `reconciliation_issue` alert rule reads. One open issue MUST exist at most per line and kind.
- **FR-021**: An issue MUST close automatically when a later check matches, recording why, and MAY be acknowledged or resolved by an operator with a note, audited.
- **FR-022**: A payment account that cannot be reached MUST NOT open an issue, unless a line stays unchecked for more than an hour, which opens an "unverifiable" warning.
- **FR-023**: Reconciliation MUST never make more than one call at a time to the same payment account, MUST back off on rate limiting, and MUST limit the lines checked per run so a run finishes within one interval.
- **FR-024**: Each run MUST be recorded with start and end times, counts of lines checked, matched, unreachable, issues opened and closed, and its outcome, and the operator console MUST be able to show the latest run and trigger a run for one session.
- **FR-025**: The system MUST record every run and, after each completed run, ping 012's `reconciliation_run` heartbeat (through `server/src/ops/heartbeat.ts`), so operators are alerted when no run has completed for three intervals.
- **FR-026**: A receipt MUST show its check status in words, "Checked against payment records at {time}", "Not checked yet" or "Under review", without showing issue details to users.

**Verification**

- **FR-027**: A participant MUST be able to verify any paid line or deposit on demand, and see in plain words what each payment account recorded, the time of the check and the payment reference with a copy action.
- **FR-028**: On-demand verification MUST be limited per user per minute and MUST record its result as a reconciliation check.

**History**

- **FR-029**: The system MUST provide `/sessions` for tutors and students, served by `GET /app/receipts`, listing sessions and deposit only entries newest first with date, other person, minutes, amount from the viewer's side, outcome and check status.
- **FR-030**: History MUST support filters by date range (in the viewer's zone), other person, outcome and type (booked or walk in), kept in the page address, with cursor pagination.
- **FR-031**: History MUST show in progress sessions at the top, labelled as such.

**Downloads**

- **FR-032**: A participant MUST be able to download a final receipt as CSV with one row per line, a total row, exact amounts in shannons and CKB, the display amount and the rate used, the network label and payment references.
- **FR-033**: CSV cells MUST be protected against spreadsheet formula execution and MUST be readable with non ASCII names in common spreadsheet apps.
- **FR-034**: A participant MUST be able to save a final receipt as PDF from a print layout that shows every line, the parties, totals, the receipt reference, the generation time and the testnet label.

**Earnings and statements**

- **FR-035**: Tutors MUST have `/tutor/earnings` with this week's and this month's amounts received, minutes and sessions, deposit income from no-shows and late cancellations, and a 12 week chart with an equivalent table, all computed in the tutor's time zone from final receipts and deposit only entries.
- **FR-036**: (Later, US7) The system MUST produce a monthly statement per tutor per calendar month in the tutor's time zone, listing every final receipt and deposit only entry with money received, with totals that equal the sum of the entries.
- **FR-037**: (Later, US7) A statement MUST be a draft during its month and become final one day after the month ends, after which its content MUST NOT change. Later reconciliation issues on its entries MUST be shown as a notice.
- **FR-038**: (Later, US7) Statements MUST be downloadable as CSV and PDF with the statement reference (`stm_`).

**Privacy, retention and sharing**

- **FR-039**: Only the two participants of a session or booking, and operators through 012 with an audit entry, MAY read its receipt, verification, history entry or downloads. Everyone else MUST receive "not found".
- **FR-040**: Receipts, deposit only entries and statements MUST be retained for `RECORD_RETENTION_YEARS` after the session (DR-036, pending advocate review). Reconciliation runs MUST be retained for 90 days and resolved issues for one year.
- **FR-041**: When a participant's account is deleted (004), their receipts MUST keep amounts, times and payment references for the other participant and for retention, with the deleted person's name replaced by "Deleted user" and no email retained.
- **FR-042**: Receipts, downloads and verification results MUST show display names only, never email addresses, payment account identifiers or crypto vocabulary beyond "CKB" in small print.
- **FR-043**: (Later, US8) A student MUST be able to create, list and revoke read only share links for a final receipt, each expiring after 30 days, opening without sign in, hidden from search engines, and showing no email addresses.
- **FR-044**: Demo resets and refills (013) MUST NOT delete or change demo receipts, deposit only entries or reconciliation checks, and 009 MUST offer no delete path other than the `RECORD_RETENTION_YEARS` retention job, so every payment reference that 013 lists on `/demo-status` and 016 lists in the submission keeps an openable, verifiable receipt through judging (DR-048). Receipts from pilot accounts are never exposed to 013's public listing.

### Key Entities *(include if feature involves data)*

- **Receipt**: The finalisation record of one session or one booking outcome without a session. Its kind, participants, final totals (received, fees, total paid, minutes), check status and finalisation time. Its lines are read from 007's ticks and 008's deposit, never copied.
- **Reconciliation check**: The latest result of comparing one line with the payment records. Line reference, payment reference, result (matched, mismatch, unreachable), observed statuses and time.
- **Reconciliation run**: One execution of the job with its counts and outcome.
- **Reconciliation issue**: One disagreement between a line and the payment records, with kind, severity, expected and observed values, status and resolution.
- **Statement (later)**: One tutor's month. Period, time zone, status (draft, final), totals and a frozen list of entries once final.
- **Receipt share link (later)**: A revocable, expiring read only link to one receipt.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100 percent of final receipts, the totals equal the sum of the counted lines exactly, verified by an automated property test and by reconciliation in production.
- **SC-002**: 100 percent of final lines are checked against both payment accounts within 15 minutes of finalisation while the accounts are reachable.
- **SC-003**: A planted mismatch (amount, status or missing line) is detected and shown on the operator console within one reconciliation interval in 100 percent of test runs.
- **SC-004**: A receipt is final and `receipt.ready` is emitted within 30 seconds of a session ending in 95 percent of sessions.
- **SC-005**: "Verify this payment" answers within 5 seconds in 95 percent of checks.
- **SC-006**: A participant finds a past session's receipt from `/sessions` in under 20 seconds.
- **SC-007**: CSV downloads open correctly (right columns, readable names, exact totals) in Google Sheets, LibreOffice Calc and Excel.
- **SC-008**: Zero receipt, verification or download responses served to non participants, verified by permission tests on every endpoint.
- **SC-009**: Every receipt and history screen passes WCAG 2.2 AA checks and works at 360 px wide.

## Assumptions

- **Constants.** `RECONCILE_INTERVAL_MINUTES` and `RECORD_RETENTION_YEARS` are owned by 009 and referenced by name from [`docs/specs/constants.md`](../constants.md) (DR-014). The retention period is 5 years, pending confirmation by a Kenyan advocate (DR-036, PD-06).
- **Line data comes from 007 and 008.** Ticks (including the early end bundle and the replaced payment references of retried minutes) are read through 007's `getTicks`, and the deposit line through 008's `getDepositLine`. This feature never writes those records.
- **The combined early end payment** is recorded by 007 as one tick of kind `early_end_bundle` with a `minutes` count, covering minutes 1 to n, as 007's data model defines.
- **Session totals** (`total_paid`, `total_fees`, `total_spent`, `minutes_paid`, `deposit_minutes`) are kept by 007 and compared, never recomputed by 007 from receipts.
- **PDF** uses the browser's own save as PDF from a print layout, with no PDF generation on the server. A server generated PDF is a later option if pilot tutors find printing hard on their phones.
- **CSV for receipts** is built in the browser from the receipt data, so display conversion stays in the client money module. Statement CSV (later) is built the same way.
- **History scope.** A deposit only entry is shown for every resolved booking without a session, including those where nothing was paid, so history explains every booking.
- **Statements** are later (Phase 1), as the post hackathon features list says. The earnings view (US6) is the hackathon slice.
- **Withdrawals** are not part of statements. They belong to 006's history.
- **Operators** see issue details in 012. Users only see the check status.
- **Retention on testnet.** Testnet records follow the same rule so the product behaves the same on mainnet. Retention is stated in 014's privacy notice.
- **The fee check** assumes the hub fee design from spike D2. If D2 falls back to a separate fee invoice, fee lines are added to receipts as described in Edge Cases and FR-019 checks the fee lines instead.
