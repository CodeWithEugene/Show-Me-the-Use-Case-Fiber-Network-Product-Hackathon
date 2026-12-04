# Domain events for Bookings and deposits

Published with 001's `publish(tx, event)` in the same transaction as the state change (R16). The deposit outcome travels in the field `reason`, always one of the DR-022 reasons. Booking times are named `start_at` in every payload (DR-022). Consumed by 010 (messages, reminders), 011 (webhooks), 012 (audit and alerts), 013 (demo status) and 015 (analytics). Event ids use `evt_`. Payloads contain ids, amounts and times only, never names, emails or secrets. Amounts are decimal strings in shannons.

## Envelope

```json
{
  "id": "evt_...",
  "type": "deposit.settled",
  "occurred_at": "2026-12-09T14:10:31Z",
  "livemode": false,
  "data": { }
}
```

## booking.created

When the deposit is held and the booking becomes `confirmed`. Never emitted for `requested` or `failed` bookings.

```json
{ "booking": { "id": "bkg_...", "tutor_id": "usr_...", "student_id": "usr_...", "start_at": "...", "end_at": "...", "duration_minutes": 45, "rate_per_minute": "2500000000", "currency": "CKB", "late_cancel_policy": "deposit_to_tutor", "resolution_at": "...", "is_demo": false, "deposit": { "amount": "25000000000", "currency": "CKB" } } }
```

## deposit.held

Same transaction as `booking.created`.

```json
{ "deposit": { "id": "dep_...", "booking_id": "bkg_...", "amount": "25000000000", "currency": "CKB", "payment_reference": "0x...", "held_at": "..." } }
```

## booking.cancelled

When a participant or operator cancels. The deposit event follows when the node confirms.

```json
{ "booking": { "id": "bkg_...", "cancelled_by": "student", "cancelled_at": "...", "start_at": "...", "reason": "cancelled_late", "tutor_id": "usr_...", "student_id": "usr_..." } }
```

## deposit.settled

When the node confirms settlement (`Paid` and `Success`).

```json
{ "deposit": { "id": "dep_...", "booking_id": "bkg_...", "session_id": "ses_... or null", "amount": "25000000000", "fee": "625000000", "currency": "CKB", "payment_reference": "0x...", "reason": "minute_10", "tutor_id": "usr_...", "student_id": "usr_...", "completed_at": "..." } }
```

`reason` is one of `minute_10`, `student_no_show`, `cancelled_late`. `fee` is the routing fee the student paid (DR-012).

## deposit.released

When the node confirms release (`Cancelled` and `Failed`).

```json
{ "deposit": { "id": "dep_...", "booking_id": "bkg_...", "session_id": "ses_... or null", "amount": "25000000000", "fee": "0", "currency": "CKB", "payment_reference": "0x...", "reason": "tutor_no_show", "tutor_id": "usr_...", "student_id": "usr_...", "completed_at": "..." } }
```

`reason` is one of `ended_early`, `tutor_no_show`, `neither_present`, `not_started`, `cancelled_in_time`, `cancelled_late`, `tutor_cancelled`, `safety_release`, `hold_lost`. `fee` is always `"0"` because a released deposit costs the student nothing.

## Not emitted

* No event for `failed` bookings (`hold_not_confirmed`). 015 counts them from its own funnel events and 012 sees them in the audit log.
* No event for the `releasing` to `settled` anomaly in `data-model.md`. It sets `needs_review`, so 012's `deposit_needs_review` rule alerts operators.
* No `booking.completed`. `deposit.settled` with `minute_10` or `deposit.released` with `ended_early` marks it, and `session.ended` comes from 007.

## Messages 010 sends from these events

| Event and reason | To tutor | To student |
|---|---|---|
| `booking.created` | New booking with {student} at {time} | Booking confirmed with {tutor} at {time}, with the calendar file |
| `deposit.settled` `student_no_show` | {student} missed the session. You received the {amount} deposit. | You missed your session with {tutor}. Your deposit went to {tutor}. |
| `deposit.released` `tutor_no_show` | You missed a booked session with {student}. Their deposit was returned. | {tutor} did not join. Your deposit has been released back to you. |
| `deposit.released` `neither_present` | Neither of you joined, so the deposit was released back to {student}. | You and {tutor} both missed the session. Your deposit was released back to you. |
| `deposit.released` `not_started` | The lesson did not start, so {student}'s deposit was released. | The lesson did not start, so your deposit was released back to you. |
| `booking.cancelled` `cancelled_in_time` | {student} cancelled the lesson at {time}. | Booking cancelled. Your deposit was released back to you. |
| `booking.cancelled` `cancelled_late`, deposit settled | {student} cancelled late. You received the {amount} deposit. | You cancelled less than {window} hours before the lesson, so your deposit went to {tutor}, as their policy says. |
| `booking.cancelled` `cancelled_late`, deposit released | {student} cancelled late. Your policy returns their deposit. | Booking cancelled. Your deposit was released back to you. |
| `booking.cancelled` `tutor_cancelled` | You cancelled the lesson. {student}'s deposit was released. | {tutor} cancelled the lesson. Your deposit was released back to you. |
| `deposit.released` `safety_release` | The lesson with {student} did not go ahead in time, so their deposit was released. | We released your deposit back to you because the lesson did not go ahead in time. |
| Reminder at each of 010's `BOOKING_REMINDER_OFFSETS_MINUTES` (scheduled through 010's service, no event) | Your lesson with {student} starts at {time}. Open your room. | Your lesson with {tutor} starts at {time}. Join here. |
