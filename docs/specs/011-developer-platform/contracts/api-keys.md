# Contract: API keys and scopes

## Format

| Part | Value |
|---|---|
| Secret (test) | `dk_test_` followed by 43 characters from `0-9A-Za-z` (32 random bytes, base62) |
| Secret (live, later) | `dk_live_` followed by the same shape. Rejected with `live_mode_unavailable` until live mode exists |
| Scanner pattern | `\bdk_(test|live)_[0-9A-Za-z]{43}\b` |
| Record id | `key_` followed by 22 base62 characters (001/FR-019) |
| Shown after creation | `dk_test_…` plus `last4`, for example `dk_test_…Q7mZ` |
| Stored | SHA-256 hex of the full secret (unique), `last4`. Never the secret |

Docs and examples never print a full key shaped string, so the repository secret scan (001) and partner scanners never see a false positive. Examples use `dk_test_...` or the `$DAKIKA_KEY` environment variable.

## Scopes

| Scope | Allows |
|---|---|
| `read` | Every `GET` on `/v1` |
| `write` | Everything `read` allows, plus every `POST` and `DELETE` on `/v1` |

### Permission matrix

| Operation | Scope | Account kind | Notes |
|---|---|---|---|
| `GET /v1/account` | read | any | |
| `GET /v1/tutor` | read | tutor | `not_a_tutor` otherwise (404) |
| `GET /v1/balance` | read | any | Student sees spendable balance, tutor sees withdrawable balance |
| `GET /v1/rooms`, `/v1/rooms/{id}` | read | tutor | Empty list for students |
| `POST /v1/session_links` | write | tutor | `tutor_not_ready` when the payment account cannot receive |
| `GET /v1/session_links`, `/{id}` | read | tutor | |
| `POST /v1/session_links/{id}/cancel` (later) | write | tutor | |
| `GET /v1/sessions`, `/{id}`, `/{id}/receipt` | read | any participant | Tutor sees sessions as tutor, student as student. `cap_amount` only for the student |
| `POST /v1/sessions/{id}/end` (later) | write | tutor of that session | |
| `GET /v1/bookings`, `/{id}` | read | any participant | |
| `POST /v1/booking_links` (later) | write | tutor | |
| `/v1/events` (later) | read | any | |
| `/v1/webhook_endpoints` (later) | read or write | any | |

## Authentication algorithm

1. Reject any `api_key`, `key` or `secret` query parameter or body field shaped like a key with `api_key_in_query`.
2. Read `Authorization`. Missing gives `api_key_missing`. Scheme other than `Bearer` or a value not matching the pattern gives `api_key_malformed`. A `dk_live_` prefix gives `live_mode_unavailable`.
3. Compute SHA-256 of the secret, look up `api_keys.secret_hash`, and confirm with `timingSafeEqual`. No row gives `api_key_invalid` and counts toward `API_AUTH_FAILURE_LIMIT_PER_MINUTE` for the client address.
4. `revoked` gives `api_key_revoked`. `active` with `expires_at` in the past or `expired` gives `api_key_expired`.
5. Load the owner through 004. No developer capability gives `developer_access_off`. Suspended or scheduled for deletion gives `account_suspended`.
6. Later, check `ip_allowlist`.
7. Check the operation's scope. Too low gives `insufficient_scope`.
8. Attach `{ userId, keyId, scope }` to the request, log `key_id` (never the secret), and update `last_used_at` and `request_count` at most once per `API_KEY_LAST_USED_RESOLUTION_SECONDS` per key.

## Lifecycle

| Action | Where | Effect |
|---|---|---|
| Turn on developer access | `/developers/keys` gate, 004 `POST /app/account/developer` | Records `api_terms` acceptance (014, DR-034). Required before any key or endpoint |
| Create | Dashboard (`POST /app/developers/keys`) | Returns the secret once. Creates an empty EmbedConfig. Audit and internal event `api_key.created`. Later, 010 sends a "key created" notice from that event (DR-030) |
| Revoke | Dashboard | `state` becomes `revoked` at once. Idempotent. Audit `api_key.revoked`. EmbedConfig is kept |
| Roll (later) | Dashboard | New key with same name suffix "(rolled)", scope and allowlist. Old key `expires_at` = now, +1 h, +24 h or +7 d |
| IP allowlist (later) | Dashboard | Up to 10 CIDR ranges |
| Owner deleted or suspended | 004 calls `developers.closeAccount(userId)`, including when an operator disables the account from 012 | All keys revoked, endpoints disabled with `account_closed`, open links cancelled |
| Demo account reset | 013's nightly reset calls `developers.closeAccount(userId)` for each demo account | Keys revoked and links cancelled so the next day starts clean. Demo accounts never have endpoints (DR-045) |
| Operator revoke | 012 calls `developers.revokeKey(keyId, actor)` | Same as revoke, actor is the operator |

## Leak response (published in the security guide)

1. Revoke the key at `/developers/keys` immediately. Requests that start after the revoke is confirmed fail.
2. Create a new key and deploy it.
3. Review sessions and session links created since the leak in `GET /v1/session_links`.
4. Remove the secret from the repository history and rotate anything stored beside it.

Keys can never move money. The worst a leaked test key can do is read the account's data and create session links, which still need a student to sign in and approve a cap.
