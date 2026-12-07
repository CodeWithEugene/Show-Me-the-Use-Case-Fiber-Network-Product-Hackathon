# App API contract: Money layer

Base `https://api.dakika.codewitheugene.top/app` (DR-005). Session cookie auth from 004. JSON. Amounts are decimal strings of integer shannons with a `currency`. Times ISO 8601 UTC. Every response carries `X-Request-Id: req_...` (DR-002). Errors use the shared envelope.

```json
{ "error": { "type": "rate_limited", "code": "topup_daily_limit", "message": "You have reached today's limit for the testnet demo. Try again tomorrow.", "request_id": "req_..." } }
```

Operator endpoints under `/ops/*` are owned by 012 and call `MoneyService` ([money-service.md](money-service.md)).

## `GET /app/money/rates`

Public. Cacheable for 60 seconds. Used by `client/lib/money.ts` and server rendered documents to feed the shared display formatter (DR-010). The viewer's display currency is not here. It comes from the User (004), defaulted by `defaultDisplayCurrency` in the formatter.

```json
{
  "network": "testnet",
  "base_currency": "CKB",
  "usd_per_ckb": "0.01",
  "kes_per_usd": "129",
  "label": "Demo rate",
  "learn_more_url": "/demo-status",
  "rusd_enabled": false
}
```

`usd_per_ckb` comes from `DEMO_USD_PER_CKB` and `kes_per_usd` from `DEMO_KES_PER_USD`. In production `label` is null and rates come from the live source chosen then.

## `GET /app/payment-account`

Any signed in user. Readiness for 005 polling and for the wallet header.

```json
{ "id": "pac_...", "role": "tutor", "status": "ready", "readiness": { "state": "activating", "since": "2026-12-07T09:12:40Z", "accepting": false } }
```

`readiness` is null for students. No pubkey, address or node detail is returned.

## `GET /app/wallet`

Any signed in user.

```json
{
  "role": "student",
  "available": "184000000000",
  "held": "25000000000",
  "currency": "CKB",
  "as_of": "2026-12-07T10:00:03Z",
  "live": true,
  "testnet": true,
  "limits": { "topup_min": "50000000000", "topup_max": "200000000000", "topups_left_today": 2 },
  "pending": { "id": "wev_...", "kind": "topup", "stage": "opening" }
}
```

For tutors `held` is `"0"`, `limits` is null, and `available` is the withdrawable balance. `pending` is the in progress top up or withdrawal, or null. When `live` is false the client shows "Last updated {as_of}".

## `GET /app/wallet/events?limit=20&starting_after={wev_id}`

Any signed in user. Own `topup` and `withdrawal` events, newest first.

```json
{
  "data": [
    { "id": "wev_...", "kind": "withdrawal", "amount": "480000000000", "currency": "CKB", "status": "done", "stage": "done", "mock": true, "payment_reference": "0x9a1b...", "phone_masked": "+254 7•• ••• 123", "rate_snapshot": { "usd_per_ckb": "0.01", "kes_per_usd": "129" }, "created_at": "2026-12-07T11:00:00Z", "completed_at": "2026-12-07T11:00:04Z" }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## `POST /app/wallet/topups`

Role student. Header `Idempotency-Key` required (a UUID the client creates when the screen opens). Rate limited to 10 requests a minute per user.

Request.

```json
{ "amount": "200000000000" }
```

| Status | Body or error |
|---|---|
| `202` | `{ "id": "wev_...", "status": "pending", "stage": "sending" }`. The same key returns the same event |
| `400 invalid_request / amount_invalid` | Not an integer string, zero or negative |
| `400 invalid_request / topup_below_minimum` | Below `MIN_CHANNEL_CKB` |
| `400 invalid_request / topup_above_maximum` | Above `TOPUP_MAX_CKB` |
| `409 conflict / topup_in_progress` | Another top up is pending. Body includes its id |
| `409 conflict / account_not_ready` | Payment account still provisioning |
| `429 rate_limited / topup_daily_limit` | `TOPUP_MAX_PER_DAY` reached |
| `503 fiber_unavailable / treasury_unavailable` | Treasury low, daily limit reached or chain unreachable |
| `403 permission / wrong_role` | Tutor or operator |
| `403 permission / demo_topup_disabled` | Demo account, refused by 013's `assertNotDemo(usrId, 'mock_topup')` |
| `404 not_found / not_available` | Production configuration without a top up rail |

## `GET /app/wallet/topups/{wev_id}`

Owner only. Poll every 2 seconds while pending.

```json
{ "id": "wev_...", "status": "pending", "stage": "confirming", "amount": "200000000000", "currency": "CKB", "created_at": "...", "completed_at": null, "failure": null }
```

`failure` is `{ "code": "treasury_failed" | "channel_open_failed" | "timeout", "message": "We could not add money right now. Nothing was charged. Please try again." }` when failed.

## `POST /app/wallet/withdrawals`

Role tutor. Header `Idempotency-Key` required. Rate limited to 5 requests a minute per user.

Request.

```json
{ "amount": "480000000000", "phone": "+254712345123" }
```

`amount` may be the string `"all"`.

| Status | Body or error |
|---|---|
| `202` | `{ "id": "wev_...", "status": "pending", "stage": "paying" }` |
| `400 invalid_request / amount_invalid` | Zero, negative, not an integer |
| `400 invalid_request / amount_above_available` | More than withdrawable |
| `400 invalid_request / phone_invalid` | Not a Kenyan mobile number |
| `409 conflict / withdrawal_in_progress` | Another withdrawal pending |
| `503 fiber_unavailable / hub_unreachable` | Hub or tutor account unreachable |
| `403 permission / wrong_role` | Student or operator |

## `GET /app/wallet/withdrawals/{wev_id}`

Owner only. Same shape as the top up status, with `payment_reference` once done and `failure.code` of `payment_failed` or `timeout`.

## Error code summary

| `type` | `code` |
|---|---|
| `invalid_request` | `amount_invalid`, `topup_below_minimum`, `topup_above_maximum`, `amount_above_available`, `phone_invalid`, `idempotency_key_missing` |
| `conflict` | `topup_in_progress`, `withdrawal_in_progress`, `account_not_ready` |
| `rate_limited` | `topup_daily_limit`, `too_many_requests` |
| `fiber_unavailable` | `treasury_unavailable`, `hub_unreachable` |
| `permission` | `wrong_role`, `demo_topup_disabled` |
| `authentication` | `signed_out` |
| `not_found` | `not_available`, `wallet_event_not_found` |
