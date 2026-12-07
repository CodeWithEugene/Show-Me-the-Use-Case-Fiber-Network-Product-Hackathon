# Contracts: Developer platform

Interfaces that feature 011 exposes. Hosts come from "Domains and hosting" in `docs/specs/README.md`.

| File | Interface | Audience |
|---|---|---|
| [openapi-v1.yaml](openapi-v1.yaml) | OpenAPI 3.1 outline of every `/v1` operation, schemas, errors and webhook bodies | Developers, server route schemas |
| [api-keys.md](api-keys.md) | Key format, scopes, lifecycle, permission matrix | Developers, server |
| [webhooks.md](webhooks.md) | Event catalogue, payloads, signing headers, retries, verification | Developers, server |
| [embed.md](embed.md) | Iframe URL and parameters, browser messages, frame policy, cookies | Developers, client |
| [app-api.md](app-api.md) | `/app/developers/*` used by the dashboards, public embed policy endpoint | Client |
| [services.md](services.md) | Server service interface used by 004, 007, 012, 013 | Other features |
| [ui-routes.md](ui-routes.md) | Portal and embed routes, screens, states and copy | Client, design |

## Rules shared by every `/v1` operation

| Rule | Detail |
|---|---|
| Base URL | `https://api.dakika.codewitheugene.top/v1` |
| Auth | `Authorization: Bearer dk_test_<43 letters and digits>` |
| Version | Optional `Dakika-Version: 2026-12-18` (`API_VERSION_CURRENT`). Echoed on every response |
| Request id | `X-Request-Id: req_...` on every response (001/FR-014), and `request_id` in every error |
| Content | `application/json; charset=utf-8` both ways. Bodies over `API_MAX_BODY_KB` are refused |
| Idempotency | `Idempotency-Key` required on every `POST`, 1 to 255 printable ASCII characters, kept `IDEMPOTENCY_TTL_HOURS` per account. Replays carry `Idempotent-Replayed: true` |
| Pagination | `limit` 1 to 100 (default 20), `starting_after`. Response `{ object: "list", data, has_more, url }`, newest first |
| Rate limit | `API_RATE_LIMIT_PER_MINUTE` per key. Headers `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, and `Retry-After` on 429 |
| Objects | `id`, `object`, `livemode: false`. Amounts are decimal strings of shannons with `currency`. Times UTC ISO 8601 with `Z` |
| Privacy | No email addresses anywhere. People appear as `usr_` id and display name |
| Browsers | No cross origin headers. Preflight answers 403 `browser_requests_not_allowed` |
| Unknown input | Unknown query or body fields answer 400 `parameter_unknown` |

## Error codes

Envelope `{ "error": { type, code, message, request_id, param?, doc_url? } }`. `doc_url` is `https://dakika.codewitheugene.top/developers/docs/errors#<code>`.

| HTTP | type | code | When |
|---|---|---|---|
| 400 | invalid_request | `parameter_missing` | A required field is missing (`param` set) |
| 400 | invalid_request | `parameter_invalid` | A field fails validation (`param` set) |
| 400 | invalid_request | `parameter_unknown` | A field is not part of the operation (`param` set) |
| 400 | invalid_request | `body_too_large` | Body over `API_MAX_BODY_KB` |
| 400 | invalid_request | `invalid_json` | Body is not JSON |
| 400 | invalid_request | `invalid_cursor` | `starting_after` is not an object the account can see |
| 400 | invalid_request | `invalid_version` | Unknown `Dakika-Version` |
| 400 | invalid_request | `idempotency_key_required` | `POST` without `Idempotency-Key` |
| 400 | invalid_request | `idempotency_key_invalid` | Key empty, too long or not printable ASCII |
| 400 | invalid_request | `idempotency_key_reused` | Same key, different method, path or body |
| 400 | invalid_request | `metadata_too_large` | More than 20 pairs or a key or value over its limit (`param` set) |
| 401 | authentication | `api_key_missing` | No `Authorization` header |
| 401 | authentication | `api_key_malformed` | Wrong scheme or a value that is not a key shape |
| 401 | authentication | `api_key_invalid` | No such active key (also used for unknown keys, so existence is not revealed) |
| 401 | authentication | `api_key_revoked` | Key revoked |
| 401 | authentication | `api_key_expired` | Key past `expires_at` (after roll, later) |
| 401 | authentication | `live_mode_unavailable` | A `dk_live_` key is presented |
| 401 | authentication | `api_key_in_query` | Key sent in the query string or body |
| 403 | permission | `insufficient_scope` | Read key on a write operation |
| 403 | permission | `developer_access_off` | The owning account no longer has the developer capability |
| 403 | permission | `account_suspended` | The owning account is suspended (004, on an operator request from 012) or scheduled for deletion (004) |
| 403 | permission | `not_a_tutor` | Tutor only operation on an account without a tutor profile |
| 403 | permission | `not_the_tutor` | Later, ending a session the account joined as a student |
| 403 | permission | `ip_not_allowed` | Later, IP allowlist |
| 403 | permission | `browser_requests_not_allowed` | Cross origin preflight to `/v1` (DR-052) |
| 403 | permission | `demo_webhooks_disabled` | Later, creating a webhook endpoint from a shared demo account (013, DR-045). The dashboard route returns the same code |
| 404 | not_found | `route_not_found` | Unknown path (001/FR-018) |
| 404 | not_found | `resource_not_found` | Id unknown or not visible to the account |
| 409 | conflict | `tutor_not_ready` | The tutor's payment account cannot receive yet |
| 409 | conflict | `idempotency_request_in_progress` | Same key still running |
| 409 | conflict | `session_link_in_use`, `session_link_completed`, `session_link_expired` | Later, cancel on a link that is not open |
| 429 | rate_limited | `rate_limited` | Per key limit reached |
| 429 | rate_limited | `too_many_auth_failures` | Per address failed authentication limit reached |
| 500 | internal | `internal` | Unexpected failure, generic message |
| 503 | fiber_unavailable | `balance_unavailable` | Balance source unreachable during a payment network outage |

Codes are stable. New codes may be added without a new version. Messages may change and must not be parsed.
