# Contract: Webhooks

Dakika sends events to HTTPS endpoints that a developer registers, signed under the [Standard Webhooks specification](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md).

## Delivery request

```http
POST /your/webhook/path HTTP/1.1
Host: hooks.example-school.com
content-type: application/json
user-agent: Dakika-Webhooks/1
webhook-id: evt_8KpQ2mZr4Tn6Vb0Xc1Ld3S
webhook-timestamp: 1765983645
webhook-signature: v1,K5oZfzN95Z9UVu1EsfQmfVNQhnkZ2pj9o9NDN/H/pI4=
```

| Header | Value |
|---|---|
| `webhook-id` | The event id (`evt_`). The same for every attempt of the same event to the same endpoint. Use it to deduplicate |
| `webhook-timestamp` | Unix seconds when this attempt was signed. Fresh on every attempt |
| `webhook-signature` | Space separated list of `v1,<base64 HMAC SHA-256>`. One entry normally, two during a secret rotation (later) |

Signed content is `${webhook-id}.${webhook-timestamp}.${raw body}`, HMAC SHA-256 with the base64 decoded part of the secret after `whsec_`. Signing uses the `standardwebhooks` 1.4.1 library on the server.

## Secrets

`whsec_` plus base64 of 24 random bytes. Shown once when the endpoint is created. Stored sealed (001/FR-012). Never logged.

## Verifying (published in the webhooks guide)

```ts
import { Webhook } from "standardwebhooks";

const wh = new Webhook(process.env.DAKIKA_WEBHOOK_SECRET!); // whsec_...
// rawBody must be the exact bytes received, before any JSON parsing
const event = wh.verify(rawBody, {
  "webhook-id": req.headers["webhook-id"],
  "webhook-timestamp": req.headers["webhook-timestamp"],
  "webhook-signature": req.headers["webhook-signature"],
});
```

The library rejects timestamps more than `WEBHOOK_SIGNATURE_TOLERANCE_SECONDS` (5 minutes) from the receiver's clock. Official libraries exist for many languages at standardwebhooks.com, so no custom code is needed.

Consumer rules in the guide. Verify before parsing. Respond 2xx within `WEBHOOK_TIMEOUT_SECONDS` and do slow work afterwards. Deduplicate on `webhook-id`. Do not assume order, use `data.object.minute` and `timestamp`. Treat unknown event types and unknown fields as normal, because both can be added without a new version.

## Body envelope

```json
{
  "id": "evt_8KpQ2mZr4Tn6Vb0Xc1Ld3S",
  "object": "event",
  "type": "session.minute_paid",
  "timestamp": "2026-12-17T14:20:45.120Z",
  "api_version": "2026-12-18",
  "livemode": false,
  "data": { "object": { } }
}
```

`timestamp` is when the underlying fact happened (the domain event's occurrence time), not the attempt time.

## Catalogue

Source of truth is `server/src/developers/webhooks/catalog.ts`, which maps master map domain events to public types and builds payloads. Who receives an event. Every enabled endpoint of every developer enabled account that is the tutor or the student of the underlying session or booking. Demo accounts never have endpoints (DR-045, 013's `demo_webhooks_disabled`). The subscriber delivers only the types in this table and drops every other event type before any delivery row is written (DR-044).

| Type | From (owner) | `data.object` | Hackathon |
|---|---|---|---|
| `session.started` | `session.started` (007) | `session` | MVP |
| `session.minute_paid` | `session.minute_paid` (007), only after the minute is confirmed paid on the tutor's side | `session_minute` | MVP |
| `session.ended` | `session.ended` (007) | `session` with `end_reason` | MVP |
| `endpoint.test` | Dashboard "Send test event" | `endpoint_test` | MVP |
| `session.paused` | `session.paused` (007) | `session` with `pause_reason` (`cap_reached`, `presence_lost`, `low_balance`, `payment_failed`, `service_interrupted`, `preflight_failed`) | Later |
| `session.resumed` | `session.resumed` (007) | `session` | Later |
| `booking.created` | `booking.created` (008) | `booking` | Later |
| `booking.cancelled` | `booking.cancelled` (008) | `booking` | Later |
| `deposit.held` | `deposit.held` (008) | `booking` with `deposit.status = held` | Later |
| `deposit.settled` | `deposit.settled` (008) | `booking` with `deposit.status = settled` | Later |
| `deposit.released` | `deposit.released` (008) | `booking` with `deposit.status = released` | Later |
| `receipt.ready` | `receipt.ready` (009) | `receipt` with `final = true` | Later |
| `tutor.ready` | `tutor.ready` (006) | `tutor` with `can_receive = true` | Later |
| `withdrawal.completed` | `withdrawal.completed` (006) | `withdrawal` `{ id, amount, currency, simulated: true, completed_at }` | Later |

Not exposed. Internal events are never delivered (DR-044). These are `account.*` (including `account.created`), `report.created` (014), `money.*` alert signals (006), `endpoint.test` outside a dashboard test send, and 011's own internal events `api_key.created`, `webhook_endpoint.created` and `developer.first_api_call`. Also not exposed, `topup.completed` (student money movement, simulated, later if asked) and `reconciliation.issue` (internal operations).

### `session.minute_paid` example

```json
{
  "id": "evt_8KpQ2mZr4Tn6Vb0Xc1Ld3S",
  "object": "event",
  "type": "session.minute_paid",
  "timestamp": "2026-12-17T14:20:45.120Z",
  "api_version": "2026-12-18",
  "livemode": false,
  "data": {
    "object": {
      "object": "session_minute",
      "session": "ses_2Rk8Vb1Lm4Qz7Xc0Nd5Tp9",
      "tutor": "tut_7Hs3Kq9Wm2Zx5Cv8Bn1Lp4",
      "session_link": "sln_6Hq2Pr8Ys1Kd4Mv7Tz0Wb3",
      "client_reference_id": "lesson_8812",
      "metadata": { "course": "B2 English" },
      "minute": 12,
      "amount": "2500000000",
      "fee": "62500000",
      "currency": "CKB",
      "payment_reference": "0x3f9a…c21e",
      "paid_at": "2026-12-17T14:20:45.120Z",
      "totals": { "minutes_paid": 2, "total_paid": "5000000000", "total_fees": "125000000" },
      "demo_speed": false
    }
  }
}
```

`minute` counts all minutes of the session including deposit minutes, so in a booked session the first per minute payment is minute 11 (`DEPOSIT_MINUTES`). `totals.minutes_paid` counts per minute payments only, matching 007's `minutes_paid`. `payment_reference` is the full value as shown on the receipt (shortened here).

### `session.started` and `session.ended`

`data.object` is the `Session` object from `openapi-v1.yaml` at the time of the event. `session.ended` carries `end_reason` and final totals. A receipt may become final a moment later, signalled by `receipt.ready` (later), so consumers that need the final receipt call `GET /v1/sessions/{id}/receipt`.

### `endpoint.test`

```json
{ "id": "evt_...", "object": "event", "type": "endpoint.test", "timestamp": "...", "api_version": "2026-12-18", "livemode": false,
  "data": { "object": { "object": "endpoint_test", "endpoint": "whe_...", "message": "Test event from the Dakika dashboard" } } }
```

`endpoint.test` is published to 001's bus by 011 as an internal type (listed as internal in the master map, DR-044) so it gets an `evt_` id like any other event, and is delivered only to the chosen endpoint.

## Retries

| Attempt | Sent after the previous failure |
|---|---|
| 1 | At once |
| 2 | 5 seconds |
| 3 | 5 minutes |
| 4 | 30 minutes |
| 5 | 2 hours |
| 6 | 5 hours |
| 7 | 10 hours |
| 8 | 10 hours |

These are `WEBHOOK_RETRY_DELAYS`. Success is any 2xx within `WEBHOOK_TIMEOUT_SECONDS`. Failure is any other status, a redirect, a timeout, a connection or TLS error, or a refused address. After attempt 8 the delivery is `failed`. Later (US6), `410 Gone` disables the endpoint at once, and an endpoint with no success for `WEBHOOK_DISABLE_AFTER_DAYS` while deliveries keep failing is disabled, and an internal event tells 010 to email the account (DR-030).

## Target address rules

At save time and before every attempt. Scheme `https`. Port any. No user info in the URL. Host resolves only to public unicast addresses (not loopback, private, link local, carrier grade NAT, multicast, documentation, unique local IPv6 or IPv4 mapped private ranges). The check runs inside the connection's DNS lookup so the address used is the address checked. Redirects are never followed.

## Delivery log

Per endpoint, newest first, kept `WEBHOOK_LOG_RETENTION_DAYS`. Each delivery shows event type, event id, created time, state and its attempts (number, time, response status or error, duration in milliseconds, first `WEBHOOK_LOG_BODY_BYTES` bytes of the response body). Request headers and secrets are never stored.

## Ordering and duplicates

At least once. Order is not guaranteed, retries can overtake. The same event can arrive more than once with the same `webhook-id`, for example when a 2xx response is lost.
