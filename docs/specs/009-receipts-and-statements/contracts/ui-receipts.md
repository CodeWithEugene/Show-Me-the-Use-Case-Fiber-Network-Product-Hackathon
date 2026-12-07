# UI contract for Receipts and statements

Routes from the client route map in `docs/specs/README.md`. Copy goes into `client/messages/en.json` (next-intl, DR-055) under `receipt.*`, `history.*`, `verify.*` and `earnings.*`. No crypto vocabulary except "CKB" in small print. Amounts formatted only by `client/lib/money.ts`, which uses 006's formatter (DR-010), with the "Demo rate" label on testnet. Times with `Intl.DateTimeFormat` in the viewer's zone.

## Routes

| Route | Screen | Auth | Rendering |
|---|---|---|---|
| `/receipts/[ses_id]` | S12 Receipt | Participant | Server component for header and totals, client component for lines, live updates while in progress (refetch every 5 seconds) |
| `/sessions` | S13 History | Tutor or student | Client, TanStack Query, filters in search params |
| `/tutor/earnings` | Earnings (F30), statements later | Tutor | Client, Recharts |
| `/receipts/shared/[token]` | Shared receipt (later) | Public, noindex | Server component. Route to be added to the route map |

S11 Session summary (007) links to `/receipts/[ses_id]`. 008's booking detail links "Verify this payment" to the same verify dialog component.

## S12 Receipt, structure

1. `<h1>` "Receipt" with the date and the other person ("Lesson with Brian, Wednesday 9 December").
2. State banner. In progress, finalising, or final with the check status.
3. Summary list (`<dl>`). Started, ended, duration, rate, minutes paid, and the three totals. Tutors see "You received" first. Students see "You paid" first.
4. "Payment details" table (collapsed by default on mobile with a native `<details>`, expanded in print). Columns Minute, Time, Amount, Fee, Payment reference, Check. Row header is the minute.
5. Uncounted lines (failed attempts, released deposit) in a separate "Not charged" group below the table.
6. Actions. "Download CSV", "Save as PDF". Disabled until final, with the reason as visible text.
7. Small print. CKB totals, the demo rate and its label, the receipt reference.

## S12 copy

| Key | Text |
|---|---|
| `receipt.title` | Receipt |
| `receipt.subtitle` | Lesson with {name}, {date} |
| `receipt.inProgress` | Lesson in progress. New minutes appear here as they are paid. |
| `receipt.finalising` | Finishing your receipt. This takes a few seconds. |
| `receipt.final` | Final receipt |
| `receipt.check.matched` | Checked against payment records at {time} |
| `receipt.check.unchecked` | Not checked yet. We check every few minutes. |
| `receipt.check.underReview` | Under review. Our team is checking one or more lines. |
| `receipt.youReceived` | You received |
| `receipt.youPaid` | You paid |
| `receipt.tutorReceived` | {tutor} received |
| `receipt.fee` | Dakika's fee |
| `receipt.totalPaid` | Total paid |
| `receipt.minutesPaid` | {n} minutes paid |
| `receipt.noMinutes` | No minutes were paid. |
| `receipt.details` | Payment details |
| `receipt.col.minute` | Minute |
| `receipt.col.time` | Time |
| `receipt.col.amount` | Amount |
| `receipt.col.fee` | Fee |
| `receipt.col.reference` | Payment reference |
| `receipt.col.check` | Check |
| `receipt.line.minute` | Minute {n} |
| `receipt.line.combined` | Minutes 1 to {n}, paid together |
| `receipt.line.depositPaid` | Deposit, paid for minutes 1 to 10 |
| `receipt.line.depositHeld` | Deposit, held for minutes 1 to 10 |
| `receipt.line.depositReleased` | Deposit, released back to {student} |
| `receipt.line.fee` | Dakika's fee |
| `receipt.line.paid` | Paid |
| `receipt.notCharged` | Not charged |
| `receipt.line.retry` | Minute {n}, attempt {k}, not completed, not charged |
| `receipt.rounding` | Amounts are rounded. Exact amounts are in CKB. |
| `receipt.showAll` | Show all {n} minutes |
| `receipt.download.csv` | Download CSV |
| `receipt.download.pdf` | Save as PDF |
| `receipt.download.notReady` | Downloads are ready when the receipt is final. |
| `receipt.smallPrint` | Exact amounts in CKB. {rateLabel} {rate}. Receipt {id}. |
| `receipt.demoSpeed` | Demo speed. Each minute was billed after 15 seconds. |

Each line's check shows an icon and a word. "Checked" (`badge-check`), "Not checked yet" (`clock`), "Under review" (`search`). Never colour alone.

## Verify dialog

Opened from "Verify" on a line. Native modal `<dialog>`, `aria-labelledby` the title, close button, one polite announcement of the verdict.

| Key | Text |
|---|---|
| `verify.action` | Verify this payment |
| `verify.title` | Verify this payment |
| `verify.checking` | Checking both payment accounts |
| `verify.confirmed` | Confirmed. {tutor}'s payment account received {amount}, and {student}'s payment account sent it with a fee of {fee}. |
| `verify.confirmedDepositHeld` | Confirmed. The deposit of {amount} is held. It has not gone to {tutor} yet. |
| `verify.confirmedDepositReturned` | Confirmed. The deposit of {amount} was returned to {student}. |
| `verify.notMatching` | These records do not match yet. Our team has been told and will look into it. |
| `verify.unavailable` | We could not reach {name}'s payment account just now. The last check at {time} matched. |
| `verify.unavailableNever` | We could not reach {name}'s payment account just now. Please try again in a minute. |
| `verify.checkedAt` | Checked at {time} |
| `verify.reference` | Payment reference |
| `verify.copy` | Copy |
| `verify.copied` | Copied |
| `verify.tooMany` | Please wait a minute before checking again. |
| `verify.explain` | Every minute is a separate payment between the two payment accounts. This reference identifies it in both. |

## S13 History, structure and copy

`<search><form method="get">` with From date, To date, Person (`<select>`), Outcome (`<select>`), Type (radio, All, Booked, Walk in), and "Apply" and "Clear" buttons. List of entries as a `<ul>` of links.

| Key | Text |
|---|---|
| `history.title` | Sessions |
| `history.filters` | Filter sessions |
| `history.apply` | Apply |
| `history.clear` | Clear filters |
| `history.inProgress` | In progress |
| `history.entry.tutor` | You received {amount} |
| `history.entry.student` | You paid {amount} |
| `history.entry.minutes` | {n} minutes |
| `history.outcome.completed` | Completed |
| `history.outcome.endedEarly` | Ended before 10 minutes |
| `history.outcome.abandoned` | Ended after a long pause |
| `history.outcome.studentNoShowTutor` | Student did not attend, deposit received |
| `history.outcome.studentNoShowStudent` | You missed this session, deposit went to {tutor} |
| `history.outcome.tutorNoShow` | Tutor did not attend, deposit returned |
| `history.outcome.missed` | Lesson did not happen, deposit returned |
| `history.outcome.cancelled` | Cancelled |
| `history.outcome.lateCancelToTutor` | Cancelled late, deposit to tutor |
| `history.depositReturned` | Deposit returned, nothing paid |
| `history.emptyTutor` | No sessions yet. Share your room link to get your first paid session. |
| `history.emptyStudent` | No sessions yet. Open your tutor's link to start or book a lesson. |
| `history.emptyFiltered` | No sessions match these filters. |
| `history.loadMore` | Show more |

## Earnings (`/tutor/earnings`)

| Key | Text |
|---|---|
| `earnings.title` | Earnings |
| `earnings.thisWeek` | This week |
| `earnings.thisMonth` | This month |
| `earnings.minutes` | {n} minutes taught |
| `earnings.sessions` | {n} sessions |
| `earnings.depositIncome` | {amount} from missed or late cancelled lessons |
| `earnings.chartTitle` | Last 12 weeks |
| `earnings.showTable` | Show as a table |
| `earnings.empty` | Your earnings will appear here after your first paid session. |
| `earnings.statements` | Monthly statements (coming soon) |

Later (US7). `statement.title` "Earnings statement, {month}", `statement.draft` "Draft, this month is not over yet.", `statement.final` "Final statement {id}", `statement.laterIssue` "One or more lessons in this statement are under review. This statement has not been changed."

Later (US8). `share.create` "Share a read only link", `share.expires` "Works until {date}", `share.revoke` "Stop sharing", `share.inactive` "This link is no longer active."

## Accessibility

* Receipt lines are a real table. Under 600 px container width, rows stack with labels (Modern Web Guidance `responsive-table`).
* During a running session, one polite live region announces "Minute {n} paid" at most once a minute.
* The earnings chart has an equivalent table. Every state uses words and icons. 44 px targets, 360 px layout, 200 percent zoom.
