# Contract: Provider delivery events (Later)

`POST https://api.dakika.codewitheugene.top/hooks/email`. Called by Resend only. Listed in the API surface table of `docs/specs/README.md` as provider callbacks under `/hooks/*`. Responses carry `X-Request-Id` (DR-002).

## Authentication

Resend signs with Svix, which follows Standard Webhooks. The handler maps `svix-id`, `svix-timestamp` and `svix-signature` to `webhook-id`, `webhook-timestamp` and `webhook-signature` and verifies the raw body with `standardwebhooks` 1.4.1 and `EMAIL_PROVIDER_WEBHOOK_SECRET`. Timestamps more than 5 minutes from now are rejected.

| Response | When |
|---|---|
| 204 | Verified and applied, or verified and ignored (unknown message, unhandled type, backwards status) |
| 400 | Body is not JSON or misses `type` and `data.email_id` |
| 401 | Missing or invalid signature, or stale timestamp. Nothing is changed and the attempt is logged without the body |

## Handled types

| `type` | Effect on EmailMessage (matched by `provider_message_id` = `data.email_id`) | Side effect |
|---|---|---|
| `email.sent` | `sent`, `sent_at` | None |
| `email.delivery_delayed` | `delivery_delayed` | None |
| `email.delivered` | `delivered`, `delivered_at` | None |
| `email.bounced` | `bounced`, `bounce_type` from `data.bounce.type` (`Permanent` maps to hard) | Hard bounce inserts EmailSuppression `hard_bounce` |
| `email.complained` | `complained` | Inserts EmailSuppression `complaint` |
| `email.failed` | `failed`, `last_error` from the provider reason | None |

Other types (`email.opened`, `email.clicked`) cannot occur because tracking is off, and are ignored if they do. Status changes follow the forward only order in [data-model.md](../data-model.md), so duplicates and reordering are harmless and no event dedupe table is needed.

## Rate and size

Body limit 64 KB. The route is excluded from the per user limiter and has its own limit of 50 requests per second.
