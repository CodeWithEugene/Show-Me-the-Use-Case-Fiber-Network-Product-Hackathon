# Contract: Demo API

Base `https://api.dakika.codewitheugene.top/app/demo`. Errors use 001's envelope. Money as decimal strings with `currency`. Times as UTC instants. When `DEMO_MODE_ENABLED` is false every route except `GET /snapshot` returns `not_found` with code `demo_disabled`.

## `GET /app/demo/accounts`

Public. Rate limit 60 per minute per address. `Cache-Control: no-store`.

```json
{
  "pairs": [
    {
      "pair": 1,
      "tutor": { "id": "usr_...", "display_name": "Amina (demo tutor)", "email": "tutor1@demo.dakika.codewitheugene.top", "subject": "Mathematics", "room_url": "https://dakika.codewitheugene.top/r/demo-amina", "booking_url": "https://dakika.codewitheugene.top/b/demo-amina", "rate": { "amount": "2500000000", "currency": "CKB" } },
      "student": { "id": "usr_...", "display_name": "Brian (demo student)", "email": "student1@demo.dakika.codewitheugene.top" },
      "available": true,
      "busy_since": null,
      "suggested": true
    }
  ],
  "signin_code": "246810",
  "tick_seconds": 15,
  "no_show_grace_minutes": 2,
  "earliest_booking_lead_minutes": 2
}
```

Demo emails and the fixed code are public by design. No other account appears.

## `POST /app/demo/signin`

Public. Rate limit 10 per minute per address. Body `{ "pair": 1, "role": "tutor" | "student" }`. Sets 004's session cookie for that demo account, updates `last_assigned_at`, audits `demo.signin`.

| Response | When |
|---|---|
| 200 `{ "user": { "id", "role", "display_name" }, "redirect": "/tutor" \| "/r/<slug>" }` | Success. Tutors go to the tutor home, students to the pair's room |
| 404 `demo_disabled` | Demo mode off |
| 400 `parameter_invalid` | Unknown pair or role |
| 403 `origin_not_allowed` | `Origin` not in `APP_ORIGINS`, answered by 001's origin check before the handler (DR-006) |
| 429 `rate_limited` | Limit exceeded |

The client confirms with the switch dialog before calling this when `/app/me` shows an existing session.

## `GET /app/demo/snapshot`

Public, works even when demo mode is off. Rate limit 60 per minute per address. `Cache-Control: public, max-age=60`. Memoised 60 seconds.

```json
{
  "computed_at": "2026-12-20T10:00:00.000Z",
  "network": "testnet",
  "fiber": { "expected_version": "0.10.1", "hub_version": "0.10.1", "hub_pubkey": "03ab...", "channels_ready": 9 },
  "last_7d": {
    "pilot": { "paid_session_minutes": 162, "tick_success_rate": 0.988, "payment_latency_seconds_p50": 2.4, "sessions": 14 },
    "demo": { "paid_session_minutes": 640, "tick_success_rate": 0.996, "payment_latency_seconds_p50": 2.1, "sessions": 51 }
  },
  "all_time": { "pilot_paid_session_minutes": 230, "activated_tutors": 4 }
}
```

Sources per DR-042. `tick_success_rate`, `payment_latency_seconds_p50` and `sessions` come from 012's `operationalMetrics` export, and `fiber` from 012's health document. `pilot.paid_session_minutes`, `all_time.pilot_paid_session_minutes` and `activated_tutors` come from 015's `productMetrics` with the pilot cohort. Because 015 excludes demo accounts, `demo.paid_session_minutes` is the raw demo paid minute count 012 reads from 007's `tickStats`, labelled as a raw count. 013 computes none of these itself. No ids, names or references.

## `GET /app/demo/payments?limit=10`

Public. Rate limit 60 per minute per address. `limit` 1 to 20.

```json
{
  "object": "list",
  "data": [
    { "payment_reference": "0x5f...", "amount": "2500000000", "fee": "62500000", "currency": "CKB", "minute": 3, "paid_at": "2026-12-20T09:58:12.300Z", "source": "demo" }
  ],
  "has_more": false
}
```

Entries are the most recent paid ticks whose tutor is a demo account. Pilot references never appear (DR-048). Every listed reference keeps its receipt through resets (009/FR-044).

## `GET /app/demo/payments/{payment_reference}`

Public. Rate limit 20 per minute per address. Cached 30 seconds per reference.

| Response | When |
|---|---|
| 200 `{ "payment_reference", "status": "paid" \| "pending" \| "cancelled" \| "expired", "amount", "currency", "checked_at", "checked_with": "tutor_payment_account" }` | Demo account reference. Status from the tutor node's `get_invoice` at check time (`Paid` to `paid`, `Open` or `Received` to `pending`, `Cancelled`, `Expired`) |
| 400 `payment_reference_invalid` | Not `^0x[0-9a-f]{64}$` |
| 404 `payment_reference_not_in_demo` | Not a demo account reference (pilot references included). No node is contacted |
| 503 `fiber_unavailable` | Tutor node or hub unusable |
| 429 `rate_limited` | |

## Error codes registered by 013

| code | type | Message |
|---|---|---|
| `demo_disabled` | not_found | The demo is not available right now. |
| `demo_student_real_tutor` | permission | Demo accounts can only book or pay demo tutors. |
| `demo_account_locked` | permission | Demo accounts are shared and reset every night, so this cannot be changed. |
| `demo_topup_disabled` | permission | Demo money is topped up automatically. |
| `demo_webhooks_disabled` | permission | Webhooks are not available on shared demo accounts. |
| `payment_reference_invalid` | invalid_request | That payment reference is not valid. |
| `payment_reference_not_in_demo` | not_found | Not found in the demo. |
| `demo_pair_busy` | conflict | This demo tutor is in a session. Try another pair. |
