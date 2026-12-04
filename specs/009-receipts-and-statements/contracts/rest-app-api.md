# App API contract for Receipts and statements

Base `https://api.dakika.codewitheugene.top/app` (DR-005). Session cookie auth from 004. `X-Request-Id: req_...` on every response. Errors use the shared envelope. Amounts are decimal strings in shannons with `currency`. Times are ISO 8601 UTC. Implemented in `server/src/receipts/routes.ts` with schemas in `server/src/receipts/schemas.ts`.

Every endpoint returns `404 not_found receipt_not_found` to anyone who is not a participant (operators use 012's ops API). No endpoint returns email addresses or payment account identifiers.

## Shared shapes

```ts
Money = { amount: string; currency: "CKB" | "RUSD" }

ReceiptLine = {
  ref: string                         // tick_ or dep_
  kind: "deposit" | "minute" | "early_end_bundle" | "fee"
  minute_from: number
  minute_to: number
  status: "paid" | "held" | "released" | "failed" | "paying"
  counted: boolean
  amount: Money
  fee: Money | null
  payment_reference: string           // payment hash
  paid_at: string | null
  attempt: number
  check: "matched" | "mismatch" | "unreachable" | "unchecked"   // mismatch is shown to users only as "under review"
}

Receipt = {
  id: string                          // ses_ or bkg_
  kind: "session" | "deposit_only"
  state: "in_progress" | "finalising" | "final"
  viewer_role: "tutor" | "student"
  tutor: { id: string; display_name: string }
  student: { id: string; display_name: string }
  type: "booked" | "walk_in"
  booking_id: string | null
  outcome: string                     // 007 end_reason or 008 deposit outcome
  started_at: string | null
  ended_at: string | null
  rate_per_minute: Money
  tick_seconds: number                // 15 shows "Demo speed"
  is_demo: boolean
  lines: ReceiptLine[]                // counted lines first in minute order, then uncounted
  totals: { received: Money; fees: Money; total_paid: Money; minutes: number }
  check: { status: "unchecked" | "matched" | "under_review"; checked_at: string | null }
  network: "testnet" | "mainnet"
  display_rate: { usd_per_ckb: string; kes_per_usd: string; label: "Demo rate" } | null
  finalised_at: string | null
}
```

## GET /app/sessions/{ses_id}/receipt (participant)

200 `Receipt`. Works from session start. `state` is `in_progress` while 007 reports the session running, `finalising` after it ends until the `receipts` row exists, then `final`. Lines over 200 are returned in full (sessions are at most a few hours, so one response is enough).

Cache. `Cache-Control: private, no-store` while not final, `private, max-age=60` when final.

## GET /app/receipts (tutor or student)

History. Sessions and deposit only entries for the viewer.

Query.

| Param | Type | Notes |
|---|---|---|
| `from`, `to` | ISO 8601 instants | Optional, the client converts local dates to instants |
| `with` | `usr_` id | The other participant |
| `outcome` | `completed`, `ended_early`, `abandoned`, `student_no_show`, `tutor_no_show`, `missed`, `cancelled` | Grouped from 007 end reasons and 008 outcomes, mapping in `server/src/receipts/history.ts` |
| `type` | `booked`, `walk_in` | |
| `limit` | 1 to 50 | Default 20 |
| `starting_after` | receipt id | Cursor |

200.

```json
{
  "data": [
    {
      "id": "ses_...",
      "kind": "session",
      "state": "final",
      "occurred_at": "2026-12-09T14:00:00Z",
      "other": { "id": "usr_...", "display_name": "Brian" },
      "type": "booked",
      "outcome": "completed",
      "minutes": 25,
      "amount": { "amount": "62500000000", "currency": "CKB" },
      "check_status": "matched",
      "href": "/receipts/ses_..."
    }
  ],
  "has_more": false,
  "people": [{ "id": "usr_...", "display_name": "Brian" }]
}
```

`amount` is `received` for tutors and `total_paid` for students. `href` is `/bookings/{bkg_id}` for deposit only entries. `people` (first page only) feeds the person filter. In progress sessions from 007 are prepended on the first page with `state: "in_progress"`.

Errors. `400 invalid_request invalid_filter`.

## POST /app/receipts/{id}/verify (participant)

Request. `{ "payment_reference": "0x<64 hex>" }`.

200.

```json
{
  "verdict": "confirmed",
  "payment_reference": "0x...",
  "checked_at": "2026-12-09T14:31:02Z",
  "tutor_side": { "state": "received", "amount": { "amount": "2500000000", "currency": "CKB" } },
  "student_side": { "state": "sent", "fee": { "amount": "62500000", "currency": "CKB" } },
  "last_matched_at": "2026-12-09T14:30:00Z"
}
```

`verdict` is `confirmed`, `not_matching` or `unavailable`. Side `state` is `received`, `held`, `returned`, `not_received`, `sent`, `holding`, `not_sent`, `unknown` (unreachable). Raw node status names are never returned.

Errors. `400 invalid_request invalid_reference`, `404 line_not_found` (reference not on this receipt), `429 rate_limited too_many_checks` (10 per user per minute).

## GET /app/tutor/earnings (tutor)

Query. `weeks` (1 to 52, default 12).

200.

```json
{
  "time_zone": "Africa/Nairobi",
  "this_week": { "received": { "amount": "...", "currency": "CKB" }, "minutes": 120, "sessions": 5, "deposit_income": { "amount": "...", "currency": "CKB" } },
  "this_month": { "received": { "amount": "...", "currency": "CKB" }, "minutes": 410, "sessions": 17, "deposit_income": { "amount": "...", "currency": "CKB" } },
  "weeks": [{ "week_start": "2026-12-07", "received": { "amount": "...", "currency": "CKB" }, "minutes": 120 }]
}
```

`deposit_income` is the received amount from deposit only entries (no-shows and late cancellations). Weeks start Monday in `time_zone`. Errors. `403 permission not_a_tutor`.

## Later endpoints

### US7 statements (tutor)

* `GET /app/tutor/statements` returns `{ data: [{ id, period, status, totals }] }` for months with activity, newest first.
* `GET /app/tutor/statements/{period}` (`YYYY-MM`) returns `{ id, period, time_zone, status, entries, totals, has_later_issue, finalised_at }`. Draft for the current month, computed on read.

### US8 share links (student)

* `POST /app/receipts/{id}/share-links` returns `{ id, url, expires_at }`. The token appears only in this response.
* `GET /app/receipts/{id}/share-links` lists active links without tokens.
* `DELETE /app/receipts/{id}/share-links/{rsl_id}` revokes.
* `GET /app/shared-receipts/{token}` (public, noindex) returns a `Receipt` without `check` details and without the verify action.

## Rate limits

Receipt and history reads 120 per user per minute. Verify 10 per user per minute. Shared receipt reads 30 per IP per minute.
