# Contract: Domain events consumed

010 registers the subscriber `notifications` on 001's event bus (001/FR-042) for the event types below. Delivery is at least once with a stable `evt_` id. Payloads hold ids, amounts, states and reasons only (001/FR-043), so 010 reads names, emails, time zones and display currency through the owners' services when it fans out. Notifications are driven only by these events (DR-030). Field paths follow the owners' event contracts (`008/contracts/events.md`, `009/contracts/events.md`, `004/contracts/events.md`). Booking times are named `start_at` (DR-022).

## Fan out rules

| Event (owner) | Payload fields 010 needs | In app | Email | Category | Scope |
|---|---|---|---|---|---|
| `booking.created` (008) | `booking.id`, `booking.tutor_id`, `booking.student_id`, `booking.start_at`, `booking.end_at`, `booking.duration_minutes`, `booking.deposit.amount`, `booking.deposit.currency`, `booking.is_demo` | `booking_confirmed` to both | `booking_confirmed` to both, with the calendar file | `money_outcomes` | MVP |
| `booking.created` (008), reminders | `booking.id`, `booking.start_at` | Schedules `email-reminder` jobs at each offset in `BOOKING_REMINDER_OFFSETS_MINUTES` (60, 10) that is at least `BOOKING_REMINDER_MIN_LEAD_MINUTES` away | `booking_reminder` to both when the job runs | `reminders` | Later |
| `booking.cancelled` (008) | `booking.id`, `booking.cancelled_by` (`tutor`, `student` or `operator`), `booking.reason`, `booking.tutor_id`, `booking.student_id` | `booking_cancelled` to the party who did not cancel (both when `operator`). Cancels pending reminders | None (the deposit event carries the email) | Not applicable | MVP |
| `deposit.settled` (008) | `deposit.id`, `deposit.booking_id`, `deposit.reason`, `deposit.amount`, `deposit.fee`, `deposit.currency`, `deposit.tutor_id`, `deposit.student_id` | `deposit_outcome` to both, unless `reason` is `minute_10`. Cancels pending reminders | `deposit_outcome` to both per the reason table | `money_outcomes` | MVP |
| `deposit.released` (008) | `deposit.id`, `deposit.booking_id`, `deposit.reason`, `deposit.amount`, `deposit.currency`, `deposit.tutor_id`, `deposit.student_id` | `deposit_outcome` to both, unless `reason` is `ended_early`. Cancels pending reminders | `deposit_outcome` to both per the reason table | `money_outcomes` | MVP |
| `receipt.ready` (009) | `receipt.session_id`, `receipt.tutor_id`, `receipt.student_id` | `session_summary` to both | `session_summary` to both, figures read from 009's receipt summary | `receipts` | MVP |
| `account.deletion_scheduled` (004, internal) | `user_id`, `scheduled_for` | None | `account_deletion` (scheduled version) | `security` | MVP (DR-031) |
| `account.deletion_cancelled` (004, internal) | `user_id` | None | `account_deletion` (cancelled version) | `security` | MVP (DR-031) |
| `account.created` (004) | `user_id`, `role` | `welcome` | `welcome_tutor` or `welcome_student` | `account` | Later |
| `tutor.ready` (006) | `user_id` | `tutor_ready` | `tutor_ready` | `account` | Later |
| `topup.completed` (006) | `user_id`, `amount`, `currency`, `balance` | `money_added` | `money_added` | `receipts` | Later |
| `withdrawal.completed` (006) | `user_id`, `amount`, `currency`, `phone_last3` | `withdrawal_sent` | `withdrawal_sent` | `receipts` | Later |

## Deposit reason table (DR-022)

| `reason` | Event | In app | Email |
|---|---|---|---|
| `minute_10` | settled | None | None, the session summary covers it |
| `student_no_show` | settled | Both | Both |
| `cancelled_late` | settled or released (tutor's policy) | Both | Both |
| `tutor_no_show` | released | Both | Both |
| `neither_present` | released | Both | Both |
| `not_started` | released | Both | Both |
| `cancelled_in_time` | released | Both | Both |
| `tutor_cancelled` | released | Both | Both |
| `ended_early` | released | None | None, the session summary covers it |
| `hold_lost`, `safety_release` | released | Both, neutral copy "Your deposit was returned" | None. Operators are alerted by 008 and 012 |
| Any other value | either | Both, neutral copy "There is an update about your deposit. See the booking." | None, and a warning log |

Copy for each reason is in [email-templates.md](email-templates.md). Every email amount is formatted in the recipient's display currency (DR-010).

## Ignored on purpose

`session.started`, `session.minute_paid`, `session.paused`, `session.resumed`, `session.ended`, `deposit.held`, `reconciliation.issue`, `account.deleted` (the address is already erased), `account.suspended` (operators handle it in 012), `report.created`, `endpoint.test` and `money.*` signals. The subscriber does not register for them. A test asserts the registered list equals the fan out table above.

## Processing

1. The subscriber enqueues `notify-event` with `singletonKey` equal to the event id and returns.
2. The worker validates the payload against 001's schema for that type and version. Unknown versions are logged and acknowledged.
3. For each recipient and channel in the rule, it inserts a Notification and, when email applies, an EmailMessage with status `queued`, inside one transaction with `on conflict do nothing`.
4. For each EmailMessage actually inserted, it runs the send guards (disabled, demo account or `DEMO_EMAIL_DOMAIN`, reserved domain, suppression, preference, recipient cap, quota). A guard that refuses sets `suppressed` with the reason. Otherwise it enqueues `email-send` with the message id.
5. A redelivered event finds every row present and does nothing (SC-003).
6. Reminder jobs are keyed `{bkg_id}:{offset}` with `singletonKey`, so a redelivered `booking.created` schedules nothing new. Cancelling events delete pending jobs for the booking. The job itself re-reads the booking through 008's service and marks its rows `skipped` unless the booking is still confirmed with the same `start_at`.

## Payload notes for owners

* `booking.cancelled` carries `cancelled_by` (DR-022).
* `withdrawal.completed` carries `phone_last3` rather than the full number, and `topup.completed` carries the new `balance` (requested of 006).
* 008 lists the extra reasons `hold_settled_unexpectedly` and `operator_release`, which are outside DR-022. 010 treats them as unknown reasons (the neutral update item, no email) until `docs/specs/decisions.md` adds them.
