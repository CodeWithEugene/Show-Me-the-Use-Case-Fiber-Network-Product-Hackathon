# Quickstart for validating receipts and statements

How to prove 009 works, locally on fiber-forge and then on the hosted testnet stack (the acceptance gate). Each scenario lists steps and expected outcomes.

## Prerequisites

* Everything in 008's quickstart prerequisites, plus 007 able to run a session.
* A demo tutor and demo student (demo speed, `DEMO_TICK_SECONDS`).
* An operator account for `/ops/reconciliation` (012).

## Automated checks

```bash
cd server
pnpm test -- receipts            # totals property test, lines, finalise, reconcile rules, permissions
pnpm test:fiber -- reconcile     # a real session on fiber-forge reconciles, then a planted mismatch is found
cd ../client
pnpm test -- receipt-csv money   # CSV quoting, injection guard, totals row, rounding
```

Expected. All pass.

## Scenario 1. Walk in session receipt (testnet)

1. Run a 5 minute demo session from `/r/{slug}` and end it.
2. Open `/receipts/{ses_id}` as the student and as the tutor.

Expected.
* While running, "Lesson in progress" and lines appearing within 5 seconds of each paid minute.
* After the end, "Finishing your receipt" for a few seconds, then "Final receipt".
* 5 minute lines with distinct payment references, times in each viewer's zone.
* Tutor sees "You received" equal to 5 times the rate. Student sees "You paid" equal to that plus the fee total.
* CKB totals in small print with the demo rate label.
* `receipt.ready` in `domain_events` once (`select count(*) ... where type = 'receipt.ready' and data->'receipt'->>'id' = '<ses_id>'` returns 1).

## Scenario 2. Booked session receipts (testnet)

1. Booked session past minute 10 (008 scenario 5). Expected first line "Deposit, paid for minutes 1 to 10" with a fee and reference, then minute 11 onward.
2. Booked session ended at minute 6 (008 scenario 6). Expected "Deposit, released back to {student}" under "Not charged", one line "Minutes 1 to 6, paid together", totals only from that line.

## Scenario 3. Reconciliation matches (testnet)

1. After scenario 1, wait one `RECONCILE_INTERVAL_MINUTES` interval.

Expected. The receipt shows "Checked against payment records at {time}". `/ops/reconciliation` shows the latest run with lines checked and matched and no new issues.

## Scenario 4. Planted mismatches (local)

On a local stack with a finished session.

1. `update ticks set amount = amount + 1 where id = '<tick>'` (test database only). Next run opens `amount_mismatch` (critical), an alert appears, the receipt shows "Under review".
2. Revert the change. Next run closes the issue automatically with `resolved_by = auto`, and the receipt returns to checked.
3. Mark a paid tick as `failed` in the database. Next run opens `paid_not_recorded`.
4. Change the stored session `total_paid`. Next run opens `totals_mismatch`.
5. Stop the tutor node. Next run records `unreachable` checks and no issue. Leave it stopped over an hour (or move `first_unreachable_at` back) and see `unverifiable`.
6. Run the same mismatch through three runs. One issue with `occurrences = 3`, one `reconciliation.issue` event.

## Scenario 5. Verify this payment (testnet)

1. On a paid minute line, tap "Verify this payment".

Expected within 5 seconds. "Confirmed. {tutor}'s payment account received {amount}, and {student}'s payment account sent it with a fee of {fee}." The reference copies to the clipboard. Repeat 11 times in a minute and see "Please wait a minute before checking again."

## Scenario 6. History and filters (testnet)

1. After scenarios 1 and 2 and one 008 no-show, open `/sessions` as the tutor.

Expected. All entries newest first. The no-show reads "Student did not attend, deposit received" and links to `/bookings/{bkg_id}`. Filter by Type Booked and see only booked entries. Reload and the filter stays. Filter by a range with no sessions and see "No sessions match these filters."

## Scenario 7. Downloads

1. On a final receipt, "Download CSV". Open in Google Sheets, LibreOffice Calc and Excel. Expected the right columns, readable names, a total row equal to the sum of the counted rows.
2. Rename the student to `=HYPERLINK("x")` in a test database and download. Expected the cell shows as text.
3. "Save as PDF" on Android Chrome and desktop Chrome. Expected a clean page with every line, totals, reference, generation time and the testnet label.
4. On a running session the buttons are disabled with "Downloads are ready when the receipt is final."

## Scenario 8. Earnings (testnet)

Open `/tutor/earnings` as the demo tutor. Expected "This week" equals the sum of this week's receipts in the tutor's zone, deposit income shows the no-show deposit, the chart has a "Show as a table" toggle with the same numbers.

## Scenario 9. Privacy

As a third user, call `GET /app/sessions/{ses_id}/receipt`, `POST /app/receipts/{id}/verify` and `GET /app/receipts?with=<participant>`. Expected `404` for the first two and no foreign entries in the third. As an operator, open the receipt through `/ops` and see an audit entry.

## Scenario 10. Account deletion

Delete the test student's account (004). Expected the tutor's receipt and history show "Deleted user", amounts and references unchanged.

## Scenario 11. Demo references survive a reset (testnet)

1. Note a payment reference from a demo receipt listed on `/demo-status`.
2. Run a demo reset from `/ops` (013).

Expected. The same receipt opens for the demo participants with the same lines and totals, "Verify this payment" on that reference returns "Confirmed", and `/demo-status` still lists only demo references (DR-048). Stop the reconciliation job for three intervals and expect the `reconciliation_run` heartbeat to go missing in Better Stack.
