# Contract: App API for rooms and sessions

Base `https://api.dakika.codewitheugene.top/app` (DR-005). Auth is the session cookie `__Secure-dakika_session` from 004 (`HttpOnly`, `Secure`, `SameSite=Lax`, DR-006), sent with `credentials: "include"`, or 004's partitioned embed cookie inside `/embed/[sln_id]`. State changing requests are checked against `APP_ORIGINS`. Every response carries `X-Request-Id: req_...` (DR-002). Errors use the shared envelope.

```json
{ "error": { "type": "conflict", "code": "tutor_busy", "message": "Amina is in another session right now.", "request_id": "req_..." } }
```

Money fields are decimal strings of shannons. Times are ISO 8601 UTC. Writes accept an optional `Idempotency-Key` header. The same key with the same body within 24 hours returns the first response, with a different body returns `409 conflict / idempotency_mismatch`. Writes are also idempotent by nature as described per endpoint.

Routes are registered in `server/src/sessions/routes.ts` with zod schemas, which also feed the OpenAPI document (001 and 011).

## Shared shapes

### SessionView (role filtered)

```json
{
  "id": "ses_8Kf2...",
  "room_id": "room_3Jd...",
  "booking_id": "bkg_... or null",
  "role": "student",
  "state": "running",
  "pause_reason": null,
  "preflight_failure": null,
  "end_reason": null,
  "version": 42,
  "tutor": { "id": "usr_...", "display_name": "Amina", "present": true },
  "student": { "id": "usr_...", "display_name": "Brian", "present": true },
  "rate_per_minute": "2500000000",
  "tick_seconds": 60,
  "demo_speed": false,
  "demo": false,
  "phone_hint": false,
  "call_mode": "own_call",
  "deposit": { "state": "settled", "minutes": 10, "amount": "25000000000" },
  "running_minutes": 12,
  "minutes_paid": 2,
  "total_paid": "30000000000",
  "next_boundary_at": "2026-12-12T09:14:00Z",
  "in_progress_tick": { "seq": 13, "status": "paying", "attempt": 1 },
  "recent_ticks": [ { "id": "tick_...", "seq": 12, "minutes": 1, "amount": "2500000000", "paid_at": "...", "payment_reference": "0x..." } ],
  "student_only": {
    "cap_amount": "1537500000000",
    "total_spent": "30750000000",
    "total_fees": "750000000",
    "expected_fee": "62500000",
    "minutes_left": 47,
    "minutes_left_limited_by": "cap"
  },
  "started_at": "2026-12-12T09:00:00Z",
  "ended_at": null,
  "finalized_at": null,
  "pause_count": 0
}
```

* `student_only` is present only for the student and operators. The tutor never receives cap, spend, fees or balance (FR-080).
* `recent_ticks` holds the latest 10 paid ticks, newest first. `payment_reference` is the payment hash, shown in small print only.
* `next_boundary_at` lets the client show the current minute's progress without deciding anything. The visual is static per DR-056 (no loop).
* `phone_hint` is true when a `presence_lost` pause followed a phone page hidden report (FR-127, DR-028), else false. It only selects copy and is passed to 002's `LiveCounter` as `phoneHint`.
* A state changing request whose `Origin` is not in `APP_ORIGINS` gets 001's shared `403 permission / origin_not_allowed` before the handler runs. 007 defines no origin code of its own.

### RoomView

```json
{
  "room_id": "room_3Jd...",
  "slug": "amina-maths",
  "canonical_slug": "amina-maths",
  "tutor": { "id": "usr_...", "display_name": "Amina", "subject": "Maths", "rate_per_minute": "2500000000" },
  "tutor_ready": true,
  "tutor_busy": false,
  "call_mode": "own_call",
  "my_open_session_id": "ses_... or null",
  "my_open_booking": { "id": "bkg_...", "start_at": "..." },
  "waiting": [ { "session_id": "ses_...", "student": { "id": "usr_...", "display_name": "Brian" }, "present": true, "waiting_since": "..." } ]
}
```

`waiting` is returned only to the room's tutor. `my_open_*` only to a signed in student. The tutor card comes from 005's `getPublicCard`. When the requested slug is a previous slug, `canonical_slug` is the current one and the client redirects permanently (005/FR-019).

## Endpoints

### GET /app/rooms/{slug}

Public. Works signed out (returns the card and readiness only). Cached for 5 s per slug for signed out callers.

| Status | When |
|---|---|
| 200 | RoomView |
| 404 not_found / room_not_found | Unknown slug |

### PUT /app/rooms/me

Tutor only. Body `{ "call_mode": "own_call" | "embedded" }`. Idempotent by value.

| Status | When |
|---|---|
| 200 | Updated room |
| 400 invalid_request / call_mode_unavailable | `embedded` while no provider is configured |
| 403 permission / not_tutor | Caller is not a tutor |

### POST /app/sessions

Student only. Creates or returns the pair's open session (FR-003, FR-004, FR-010). Rate limited to 10 per minute per user.

Body, one of.

```json
{ "room_slug": "amina-maths" }
{ "room_slug": "amina-maths", "session_link": "sln_..." }
{ "booking_id": "bkg_..." }
```

With `session_link` (the room page forwards `?link=`, the embed page its `sln_id`), the link is redeemed through 011 in the same transaction (FR-126) and the default cap uses the link's `suggestedCapMinutes` when set.

| Status | When |
|---|---|
| 201 | New SessionView, state `created` |
| 200 | Existing non ended session for this pair |
| 400 invalid_request / self_session | Tutor and student are the same account |
| 403 permission / not_student | Caller is not a student |
| 403 permission / not_booking_student | `booking_id` belongs to another student |
| 403 permission / demo_student_real_tutor | A demo student and a tutor who is not a demo account (013 `demoPolicy`, DR-029) |
| 409 conflict / session_link_in_use, session_link_expired, session_link_completed, session_link_cancelled, session_link_wrong_tutor | From 011's `redeemSessionLink` |
| 404 not_found / session_link_not_found | From 011 |
| 404 not_found / room_not_found or booking_not_found | |
| 409 conflict / student_busy | Student has a live session with another tutor |
| 409 conflict / booking_not_attachable | Booking cancelled or resolved (008) |
| 429 rate_limited / too_many_requests | |

### GET /app/sessions/{ses_id}

Participants and operators. Returns SessionView for the caller's role.

| Status | When |
|---|---|
| 200 | SessionView |
| 403 permission / not_participant | |
| 404 not_found / session_not_found | |

### POST /app/sessions/{ses_id}/start

Student only. Body `{ "cap_amount": "1537500000000" }`. Starts preflight asynchronously (FR-013). The result arrives over the WebSocket and in `GET`. Repeating while in `preflight` returns 202 again. Rate limited to 6 per minute per user.

| Status | When |
|---|---|
| 202 | SessionView with state `preflight` |
| 200 | Session already `running` (no change) |
| 400 invalid_request / cap_too_low | Below the FR-027 minimum. `message` includes the minimum in display terms from the client copy, server returns `details.min_cap_amount` |
| 403 permission / not_student | |
| 409 conflict / tutor_not_present or student_not_present | |
| 409 conflict / tutor_busy | Tutor has another live session |
| 409 conflict / tutor_not_ready or student_not_ready | Payment account not ready (006) |
| 409 conflict / invalid_state | Session is `paused` or `ended` |

Preflight failure codes (in `preflight_failure`, WebSocket `state`, and copy keys) are `tutor_not_present`, `student_not_present`, `tutor_not_ready`, `student_not_ready`, `tutor_unreachable`, `student_unreachable`, `student_balance_low`, `tutor_cannot_receive`, `route_not_found`, `deposit_not_held`, `cap_too_low`, `timeout`.

### POST /app/sessions/{ses_id}/cap

Student only. Body `{ "cap_amount": "..." }`. Raises the cap (FR-028). If paused with `cap_reached`, triggers preflight.

| Status | When |
|---|---|
| 200 | SessionView |
| 400 invalid_request / cap_not_raised | Not greater than the current cap |
| 400 invalid_request / cap_too_low | Does not cover spend plus the next minute |
| 403 permission / not_student | |
| 409 conflict / invalid_state | `ended` |

### POST /app/sessions/{ses_id}/resume

Either participant. Body empty. Allowed for `paused` with `payment_failed`, `preflight_failed` or `operator` (FR-091). Repeating while in `preflight` returns 202.

| Status | When |
|---|---|
| 202 | SessionView with state `preflight` |
| 409 conflict / not_resumable | Other pause reasons resolve automatically |
| 409 conflict / tutor_not_present or student_not_present | |
| 409 conflict / invalid_state | Not paused |

### POST /app/sessions/{ses_id}/cap-decline

Student only. Ends a session paused with `cap_reached` with reason `cap_declined` (FR-020). Idempotent.

| Status | When |
|---|---|
| 200 | SessionView, state `ended` |
| 409 conflict / invalid_state | Not paused at the cap |

### POST /app/sessions/{ses_id}/end

Either participant. Body empty, or `{ "reason": "safety_report" }` when called by 014's Report and end (Later). Idempotent (FR-024). The response is immediate. `finalized_at` stays null until any last payment resolves.

| Status | When |
|---|---|
| 200 | SessionView, state `ended`, with the end reason of whoever ended first |
| 403 permission / not_participant | |

### GET /app/sessions/{ses_id}/call

Participants only, `call_mode = embedded`, state not `ended`. Returns `{ "url": "https://<provider>/...", "token": "...", "expires_at": "..." }`. The token is minted per participant and never logged. `Cache-Control: no-store`.

| Status | When |
|---|---|
| 200 | Join details |
| 409 conflict / call_not_embedded | Room is in own call mode |
| 503 internal / call_unavailable | Provider error. Client shows "Use your own call instead" |

## Ops surface (consumed by 012)

012 calls `service.ts` directly through the `sessions.*` functions in `contracts/service-interfaces.md`. `POST /ops/sessions/{ses_id}/pause` calls `pauseByOperator(ses_id, { actionId, reason })`. An operator end calls `endSession(id, { operator, note })`.

## Not owned here

* `GET /app/sessions` (history) and `GET /app/sessions/{ses_id}/receipt` belong to 009, reading 007's service.
* Public API v1 equivalents (`/v1/sessions...`) belong to 011, wrapping the same service.
