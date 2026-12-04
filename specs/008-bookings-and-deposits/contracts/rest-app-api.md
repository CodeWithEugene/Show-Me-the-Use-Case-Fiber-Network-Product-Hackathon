# App API contract for Bookings and deposits

Base `https://api.dakika.codewitheugene.top/app` (DR-005). Auth is the session cookie from 004 unless marked public. Every response carries `X-Request-Id: req_...`. Errors use the shared envelope.

```json
{ "error": { "type": "conflict", "code": "slot_taken", "message": "That time was just booked. Please pick another.", "request_id": "req_..." } }
```

Amounts are decimal strings in shannons with `currency`. Times are ISO 8601 UTC. Implemented in `server/src/bookings/routes.ts` with fastify-type-provider-zod, schemas in `server/src/bookings/schemas.ts`, and published in the OpenAPI document.

## Shared shapes

```ts
Money = { amount: string; currency: "CKB" | "RUSD" }

DepositView = {
  id: string                 // dep_
  amount: Money
  expected_fee: Money        // route fee the student pays only if settled
  fee: Money | null          // actual fee once settled
  state: "holding" | "held" | "updating" | "paid_to_tutor" | "used_for_lesson" | "returned" | "not_held"
  outcome: DepositOutcome | null
  payment_reference: string  // the payment hash, shown as "payment reference"
  held_at: string | null
  completed_at: string | null
}
// state maps the internal status for display. pending -> holding. held -> held.
// settling or releasing -> updating. settled with minute_10 -> used_for_lesson.
// other settled -> paid_to_tutor. released -> returned. failed -> not_held.

BookingView = {
  id: string                 // bkg_
  role: "tutor" | "student"  // the viewer's role in this booking
  tutor: { id: string; display_name: string; slug: string; time_zone: string }
  student: { id: string; display_name: string; time_zone: string }
  start_at: string
  end_at: string
  duration_minutes: 20 | 30 | 45 | 60 | 90
  rate_per_minute: Money
  estimate: { lesson: Money; fee: Money; total: Money }   // for duration_minutes
  late_cancel_policy: "deposit_to_tutor" | "refund"
  late_cancel_at: string
  resolution_at: string
  status: "requested" | "confirmed" | "completed" | "student_no_show" | "tutor_no_show" | "missed" | "cancelled" | "failed"
  outcome: DepositOutcome | null
  cancelled_by: "student" | "tutor" | null
  session_id: string | null
  room_url: string
  is_demo: boolean
  deposit: DepositView
  actions: { can_cancel: boolean; cancel_outcome_now: "returned" | "paid_to_tutor" | null; calendar_url: string }
}
```

The preimage and `preimage_enc` never appear in any shape. A schema test asserts it.

## GET /app/booking-pages/{slug} (public)

Everything the booking page needs, in one call.

Query. `duration_minutes` (optional, default 45).

200.

```json
{
  "tutor": { "id": "usr_...", "display_name": "Amina", "subject": "Mathematics", "slug": "amina", "time_zone": "Africa/Nairobi", "ready": true },
  "rate_per_minute": { "amount": "2500000000", "currency": "CKB" },
  "deposit": { "minutes": 10, "amount": { "amount": "25000000000", "currency": "CKB" }, "expected_fee": { "amount": "625000000", "currency": "CKB" } },
  "late_cancel_policy": "deposit_to_tutor",
  "late_cancel_window_hours": 2,
  "durations": [20, 30, 45, 60, 90],
  "estimate": { "lesson": { "amount": "112500000000", "currency": "CKB" }, "fee": { "amount": "2812500000", "currency": "CKB" }, "total": { "amount": "115312500000", "currency": "CKB" } },
  "slot_interval_minutes": 15,
  "slots": ["2026-12-09T14:00:00Z", "2026-12-09T14:15:00Z"],
  "window_ends_at": "2026-12-10T01:45:00Z",
  "is_demo": false,
  "viewer": { "signed_in": true, "role": "student", "can_book": true, "blocked_reason": null, "spendable": { "amount": "200000000000", "currency": "CKB" } }
}
```

`expected_fee` and `estimate.fee` here are computed from `HUB_FEE_PPM`. The dry run at booking time gives the real fee. `viewer` is present only when signed in. `blocked_reason` is one of `tutor_not_ready`, `bookings_paused`, `own_profile`, `insufficient_balance`, `too_many_open_bookings`, `not_a_student`, `demo_student_real_tutor`. `slot_interval_minutes` is `BOOKING_SLOT_MINUTES`, `durations` is `BOOKING_DURATIONS_MINUTES`, and for a demo tutor (`is_demo` true) the first slot is 2 minutes after server now (DR-025).

Errors. `404 not_found tutor_not_found`.

Cache. `Cache-Control: private, max-age=0`. Slots change as bookings land.

## POST /app/bookings (student)

Creates a booking and starts holding the deposit.

Request.

```json
{ "tutor_slug": "amina", "start_at": "2026-12-09T14:00:00Z", "duration_minutes": 45, "expected_deposit": "25000000000" }
```

`expected_deposit` is the amount the student saw. If the server's computed deposit differs (the tutor changed their rate), the request fails with `409 deposit_changed` and the new amounts, and the client asks the student to confirm again.

Responses.

* `202` with `BookingView` in `status: "requested"`, `deposit.state: "holding"`. The client polls `GET /app/bookings/{id}` once a second until the status leaves `requested`.
* `200` with the existing `BookingView` when the same student, tutor and start time already has a requested or confirmed booking (R11).

Errors.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | `invalid_start_at` | Not on the interval, in the past, before the earliest slot or after the window |
| 400 | invalid_request | `invalid_duration` | Not one of the durations |
| 403 | permission | `not_a_student` | Caller is not a student |
| 403 | permission | `own_profile` | Booking yourself |
| 403 | permission | `demo_student_real_tutor` | A demo student booking a non demo tutor (DR-029, 013's `demoPolicy`) |
| 404 | not_found | `tutor_not_found` | Unknown slug |
| 409 | conflict | `slot_taken` | Overlap constraint (R10) or outside availability |
| 409 | conflict | `deposit_changed` | Rate changed since the page loaded. Body includes the new `deposit` and `estimate` |
| 409 | conflict | `too_many_open_bookings` | `OPEN_BOOKINGS_MAX_PER_STUDENT` reached |
| 409 | conflict | `tutor_not_ready` | Tutor payment account not ready |
| 402 | payment_failed | `insufficient_balance` | Spendable below deposit plus expected fee. Body includes `needed` |
| 503 | fiber_unavailable | `tutor_unreachable` or `student_unreachable` | Node call failed before any payment was sent |
| 429 | rate_limited | `too_many_requests` | More than 10 booking attempts per student per 10 minutes |

Once the response is `202`, later failures are reported on the booking (`status: "failed"`, `deposit.state: "not_held"`, `outcome: "hold_not_confirmed"`), never as an HTTP error.

## GET /app/bookings (tutor or student)

Query. `scope` (`upcoming` default, or `past`), `limit` (1 to 50, default 20), `starting_after` (`bkg_` cursor).

200. `{ "data": BookingView[], "has_more": boolean }`. Upcoming is `status IN (requested, confirmed)` ordered by `start_at` ascending. Past is everything else ordered by `start_at` descending. `failed` bookings appear in past for the student only.

## GET /app/bookings/{bkg_id} (participant)

200 `BookingView`. `404 not_found booking_not_found` for anyone who is not a participant or an operator.

## POST /app/bookings/{bkg_id}/cancel (participant)

Request. `{ "expected_outcome": "returned" | "paid_to_tutor" }` as shown in the confirmation dialog.

* `200` with the updated `BookingView` (`status: "cancelled"`, `deposit.state: "updating"` until the node confirms).
* If the outcome evaluated now differs from `expected_outcome` (the late window passed while the dialog was open), `409 conflict cancel_outcome_changed` with the new outcome, and nothing is cancelled.

Errors. `409 session_started` (a session is linked), `409 already_resolved`, `409 booking_failed`, `404 booking_not_found`. Repeating a successful cancel returns `200` with the same booking.

## GET /app/bookings/{bkg_id}/calendar.ics (participant)

`200 text/calendar; charset=utf-8` with `Content-Disposition: attachment; filename="dakika-lesson-2026-12-09.ics"`. Body per R13, for example.

```
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Dakika//Bookings//EN
METHOD:PUBLISH
BEGIN:VEVENT
UID:bkg_7Hq2@dakika.codewitheugene.top
DTSTAMP:20261209T110000Z
DTSTART:20261209T140000Z
DTEND:20261209T144500Z
SEQUENCE:0
STATUS:CONFIRMED
SUMMARY:Lesson with Amina on Dakika
DESCRIPTION:Join at https://dakika.codewitheugene.top/r/amina\nYour 10 minute deposit is held and pays for your first 10 minutes.
URL:https://dakika.codewitheugene.top/r/amina
END:VEVENT
END:VCALENDAR
```

Cancelled bookings return `SEQUENCE:1` and `STATUS:CANCELLED`. `404` for non participants.

## Later endpoints (US7, US8)

* `POST /app/bookings/{bkg_id}/reschedule-proposals` with `{ "start_at": "..." }`, `POST /app/bookings/{bkg_id}/reschedule-proposals/{id}/accept`, `.../decline`.
* `POST /app/bookings` with a `start_at` beyond `BOOKING_MAX_LEAD_HOURS` returns `202` with `deposit.state: "scheduled"` and `deposit.hold_at`.

## Rate limits

`@fastify/rate-limit` per user. Booking creation 10 per 10 minutes. Cancel 10 per minute. Booking page 60 per minute per IP.
