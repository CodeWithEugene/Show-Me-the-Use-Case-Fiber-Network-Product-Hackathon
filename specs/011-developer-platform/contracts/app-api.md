# Contract: App API for the developer dashboards

Base `https://api.dakika.codewitheugene.top/app`. Auth is 004's session cookie, with 001's origin check for `https://dakika.codewitheugene.top`. A state changing request from another origin gets 001's shared 403 `origin_not_allowed`, never a code of this feature. Errors use the shared envelope. Every route below except the embed policy requires 004's `requireDeveloper()` (403 `developer_required`). Developer access itself is turned on through 004's `POST /app/account/developer`.

Secrets appear only in the two creation responses marked "once". Responses carry `Cache-Control: no-store`.

## Keys

| Method and path | Body | Response | Errors |
|---|---|---|---|
| `GET /developers/keys` | | `{ data: ApiKeyView[] }` newest first, revoked keys included for 30 days | |
| `POST /developers/keys` | `{ name, scope: "read" \| "write" }` | 201 `{ key: ApiKeyView, secret: "dk_test_..." }` (once) | 400 `parameter_invalid`, 409 `key_limit_reached` |
| `POST /developers/keys/{key_id}/revoke` | | 200 `ApiKeyView` (idempotent) | 404 |
| `POST /developers/keys/{key_id}/roll` (later) | `{ expire_old_in: "now" \| "1h" \| "24h" \| "7d" }` | 201 `{ key, secret }` (once) | 409 `key_not_active` |
| `PUT /developers/keys/{key_id}/ip_allowlist` (later) | `{ ranges: string[] }` | 200 `ApiKeyView` | 400 |

`ApiKeyView` is `{ id, name, scope, mode, last4, state, created_at, last_used_at, expires_at, revoked_at, request_count }`.

## Embed settings

| Method and path | Body | Response | Errors |
|---|---|---|---|
| `GET /developers/embed` | | `{ data: [{ key: { id, name, last4, state }, allowed_origins, default_theme }] }` | |
| `PUT /developers/keys/{key_id}/embed` | `{ allowed_origins: string[], default_theme }` | 200 the item | 400 `origin_invalid` (with `param` as `allowed_origins[i]`), 400 `origin_limit_reached` |
| `GET /embed/{sln_id}/policy` | none, public, no cookie needed | 200 `{ state, allowed_origins, default_theme, tutor_ready }` | 404 when unknown (the proxy then sends `frame-ancestors 'none'`) |

The policy endpoint returns nothing personal and is rate limited per address like other public routes. `allowed_origins` is empty when the link is `cancelled`.

## Webhook endpoints

| Method and path | Body | Response | Errors |
|---|---|---|---|
| `GET /developers/webhooks` | | `{ data: WebhookEndpoint[] }` with `last_delivery: { state, at, status } \| null` | |
| `POST /developers/webhooks` | `{ url, description? }` | 201 `{ endpoint, secret: "whsec_..." }` (once) | 400 `url_not_https`, `url_not_public`, `url_invalid`, 403 `demo_webhooks_disabled` (013, DR-045), 409 `endpoint_limit_reached` |
| `PATCH /developers/webhooks/{whe_id}` | `{ url?, description?, state? }` | 200 endpoint | 400 as above |
| `DELETE /developers/webhooks/{whe_id}` | | 200 `{ id, deleted: true }` | 404 |
| `POST /developers/webhooks/{whe_id}/test` | | 202 `{ event: "evt_...", delivery: "whd_..." }` | 409 `endpoint_disabled` |
| `GET /developers/webhooks/{whe_id}/deliveries?limit&starting_after&state` | | `{ object: "list", data: Delivery[], has_more }` | 400 `invalid_cursor` |
| `POST /developers/webhooks/{whe_id}/deliveries/{whd_id}/resend` (later) | | 202 delivery | 409 `delivery_pending` |
| `POST /developers/webhooks/{whe_id}/rotate_secret` (later) | | 201 `{ secret }` (once) | |

`WebhookEndpoint` matches `openapi-v1.yaml`. `Delivery` is `{ id, event_id, event_type, state, attempt_count, next_attempt_at, created_at, attempts: [{ n, at, status, duration_ms, error, body_excerpt }] }`.

## Usage summary

| Method and path | Response |
|---|---|
| `GET /developers/overview` | `{ developer_enabled_at, keys_active, last_api_call_at, session_links_open, endpoints_enabled, deliveries_failed_24h }` for the portal landing card when signed in |
