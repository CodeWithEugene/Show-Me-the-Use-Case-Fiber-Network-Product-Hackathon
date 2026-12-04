# Quickstart for validating bookings and deposits

How to prove 008 works, first locally on fiber-forge, then on the hosted testnet stack. Each scenario lists the steps and the expected outcome. Scenarios marked "testnet" are the acceptance gate (constitution principle IV).

## Prerequisites

* Local. `npx @truthixify/fiber-forge up trio` running, server `.env` pointing at the three nodes as student, hub and tutor, `pnpm db:migrate` applied, `pnpm dev` running in `server/` and `client/`.
* Hosted testnet. A ready demo tutor and a demo student with at least 1,000 CKB spendable, from `server/scripts/provision-demo.sh`. Demo tutors use `DEMO_NO_SHOW_GRACE_MINUTES` (DR-029), so each resolution scenario takes a few minutes.
* An operator account for `/ops`.
* Note the student's spendable balance before each scenario (`GET /app/me`).

## Automated checks

```bash
cd server
pnpm test -- bookings          # unit tests, rules, state machines, ics, guards
pnpm test:fiber -- deposits    # hold, settle, cancel on fiber-forge (spike D3 as a test)
```

Expected. All pass. The fiber suite shows a hold reaching `Received`, a settle reaching `Paid` and `Success`, and a cancel on `Received` reaching `Cancelled` with the student payment `Failed`.

## Scenario 1. Book and hold (testnet)

1. As the student, open `/b/{demo tutor slug}` on a phone sized window (360 px).
2. Pick 20 minutes and the earliest slot. Read the estimate and the deposit text.
3. Tap "Book and hold deposit".

Expected.
* "Holding your deposit" then "Deposit held. See you at {time}." within 15 seconds.
* `GET /app/bookings/{id}` shows `status: "confirmed"`, `deposit.state: "held"`.
* The student's spendable balance dropped by the deposit plus the expected fee, shown as held.
* On the operator page, the deposit shows invoice `Received` and payment `Inflight`.
* The tutor's `/bookings` lists it. `booking.created` and `deposit.held` appear in `domain_events`.
* `grep -ri preimage` over the API logs for the request returns nothing.

## Scenario 2. Student no-show settles to the tutor (testnet)

1. Book as in scenario 1.
2. At the start time, open the room as the tutor only.
3. Wait for the grace period plus up to one minute.

Expected. Booking `student_no_show`, deposit `settled` with outcome `student_no_show`, the tutor's balance up by the deposit, both see the no-show messages from `contracts/ui-booking.md`, `deposit.settled` emitted, invoice `Paid` and payment `Success` on the operator page.

## Scenario 3. Tutor no-show releases (testnet)

1. Book. At the start time, open the room as the student only. Wait for the grace period.

Expected. Booking `tutor_no_show`, deposit `released`, the student's spendable balance back to the value noted before booking (to the shannon), messages shown, `deposit.released` emitted, invoice `Cancelled` and payment `Failed`.

## Scenario 4. Neither present (testnet)

Book, open nothing, wait. Expected `missed`, outcome `neither_present`, deposit released, balance restored.

## Scenario 5. Booked session past minute 10 (testnet)

1. Book. Both open the room at the start time. The student starts the session.
2. Watch "Covered by deposit" count to 10 (demo speed).

Expected. Settlement at the end of the tenth billed minute, booking `completed` with `minute_10`, minute 11 paid as a normal minute only after settlement, receipt (009) shows the deposit line as paid for minutes 1 to 10.

## Scenario 6. Booked session ends early (testnet)

Repeat scenario 5 and end at minute 6. Expected. Deposit released with `ended_early`, one payment for 6 minutes from 007, booking `completed`, the student paid exactly 6 minutes plus fee.

## Scenario 7. Room link attaches to the open booking

1. Book. Instead of the booking page, the student opens `/r/{slug}` and starts a session.

Expected. The waiting room shows "This session will use your booking for {time}". The session has `booking_id` set, the booking has `session_id` set, and the sweep job does not resolve the deposit separately.

## Scenario 8. Cancellation

1. Book a slot more than `LATE_CANCEL_WINDOW_HOURS` ahead (pilot account, not demo) and cancel as the student. Expected "your deposit comes back to you", deposit released.
2. Book a slot inside the window and cancel. Expected "your deposit goes to {tutor}", deposit settled with `cancelled_late`.
3. Set the tutor's policy to `refund`, book inside the window, cancel. Expected release.
4. Book and cancel as the tutor. Expected release with `tutor_cancelled`.
5. Open the cancel dialog, wait until the late window passes, confirm. Expected `409 cancel_outcome_changed` and the dialog shows the new outcome.

## Scenario 9. Failures

1. Book with a balance below the deposit plus fee. Expected `insufficient_balance` before any node call, with "Add money".
2. Stop the tutor node (`docker stop` on the demo tutor), then book. Expected `tutor_unreachable`, nothing held.
3. Locally, block the student payment (disconnect the student from the hub), book. Expected after `DEPOSIT_CONFIRM_TIMEOUT_SECONDS` the booking is `failed`, the invoice `Cancelled`, and "Nothing was taken from your balance."
4. Two browsers submit the same slot at once. Expected one `confirmed`, one `slot_taken`.
5. Double submit in one browser. Expected one booking.

## Scenario 10. Crash safety and stuck holds (local)

1. Book and wait until the deposit is `held`. Stop the tutor node. Let the resolution time pass with only the tutor present in the room earlier.
2. Expected. Deposit `settling`, attempts increase each minute, booking already shows `student_no_show`, an alert after three runs.
3. Start the tutor node. Expected `settled` on the next run, never `releasing`.
4. Kill the API process between decision and completion (set a breakpoint or `kill -9` during step 1). Expected the sweep completes the decided outcome after restart.
5. Set a deposit's `resolution_at` 31 minutes in the past with the node stopped. Expected one `hold_unresolved` alert on `/ops`.
6. After a `not_started` release or a safety release, expected one `deposit_needs_review` alert on `/ops`. Stop the sweep for 10 minutes and expect the `deposits_sweep` heartbeat to go missing in Better Stack.
7. On `/ops`, re-run resolution for an overdue booking. Expected the same outcome the rules give, never a choice, and an audit entry. For a booking that is not overdue, expected `deposit_not_overdue`.

## Scenario 11. Calendar and time zones

1. Set the browser zone to `Europe/London` and book a demo slot with a Nairobi tutor.
2. Expected. Slots in London time, the hint "That is {time} for {tutor} (East Africa Time)", the downloaded `.ics` imports into a calendar at the right absolute time, and the cancelled booking's `.ics` shows cancelled.

## Scenario 12. Privacy

As a third user, request `GET /app/bookings/{id}` and the `.ics`. Expected `404` for both. Inspect every booking response. Expected no `preimage` field anywhere.

## Scenario 13. Demo rules (testnet)

1. Sign in as a demo student and open a pilot tutor's `/b/{slug}`. Expected booking blocked with `demo_student_real_tutor` and nothing held.
2. Open a demo tutor's `/b/{slug}`. Expected the first slot 2 minutes ahead, then every `BOOKING_SLOT_MINUTES`, with the "Demo speed" label.
3. Inspect `domain_events` after scenarios 2 to 8. Expected every `deposit.settled` and `deposit.released` to carry `reason` from the DR-022 list, `amount`, `currency` and `fee`, and no direct notification call from 008 in the logs.
