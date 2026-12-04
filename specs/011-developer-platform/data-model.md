# Data model: Developer platform

Entities owned by 011 (master map data ownership row "ApiKey, WebhookEndpoint, WebhookDelivery, IdempotencyRecord, EmbedConfig", plus `SessionLink`, now in the master map). Tables live in `server/src/db/schema/developers.ts`. Only `server/src/developers` writes them (001/FR-031). Other features read through `server/src/developers/service.ts`.

Conventions from 001. Identifier columns are `text` with a check on the prefix and 22 base62 characters. Money is `bigint` shannons. Times are `timestamptz` in UTC. Every table has `created_at` and `updated_at`. Domain events are 001's `domain_events` (`evt_`), not owned here.

## ApiKey (`api_keys`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, `key_` prefix | Public record id |
| user_id | text | FK users.id (004), not null | Owning account |
| name | text | 1 to 60 chars, not null | Shown in dashboards |
| mode | enum `test`, `live` | not null, default `test`, only `test` accepted in the hackathon | `live` reserved (US9) |
| scope | enum `read`, `write` | not null | `write` includes `read` |
| secret_hash | text | 64 hex chars, unique, not null | SHA-256 of the full secret |
| last4 | text | 4 chars, not null | Last four characters of the secret |
| state | enum `active`, `revoked`, `expired` | not null, default `active` | |
| created_by | text | FK users.id, not null | Same as `user_id` until teams exist |
| last_used_at | timestamptz | null | Written at most once per `API_KEY_LAST_USED_RESOLUTION_SECONDS` per key |
| expires_at | timestamptz | null | Set by roll (later) |
| revoked_at | timestamptz | null | |
| rolled_to_key_id | text | FK api_keys.id, null | Later, the key that replaced this one |
| ip_allowlist | cidr[] | null | Later (FR-010) |
| request_count | bigint | default 0 | Usage counter, incremented in batches with `last_used_at` |

Indexes. Unique `secret_hash`. `(user_id, state)`. Partial index on `expires_at` where `state = 'active'`.

Validation. Active keys per `user_id` at most `API_KEYS_MAX_PER_ACCOUNT`, checked in the create transaction with a row lock on the user's keys. The secret is never stored, logged or returned after creation.

State transitions.

```
active --revoke--> revoked
active --expires_at passes (after roll, later)--> expired
active --owner deleted or suspended (004, 012)--> revoked
```

`revoked` and `expired` are final. Authentication treats an `active` key with `expires_at` in the past as expired even before the sweep job updates the row.

## EmbedConfig (`embed_configs`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| api_key_id | text | PK, FK api_keys.id | One per key, created with the key |
| allowed_origins | text[] | 0 to `EMBED_ORIGINS_MAX_PER_KEY` items, not null, default empty | Each an exact serialised origin `https://host[:port]`, lowercased host, no path, no trailing slash, `https` only. Distinct values |
| default_theme | enum `light`, `dark`, `auto` | default `auto` | Used when the URL has no `theme` |

Kept when the key is revoked, so open and in use links created by that key still resolve their allowlist (spec assumption). Removing an origin takes effect on the next embed page load.

## SessionLink (`session_links`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, `sln_` prefix (DR-004) | Also the embed path segment |
| user_id | text | FK users.id, not null | Owning account |
| tutor_id | text | FK tutor_profiles (005), not null | The account's tutor profile |
| room_id | text | FK rooms (007), not null | The tutor's room |
| api_key_id | text | FK api_keys.id, not null | Creating key, selects the EmbedConfig |
| client_reference_id | text | 1 to 200 chars, null | Developer's own reference |
| metadata | jsonb | object of at most 20 string to string pairs, keys 1 to 40 chars, values up to 500 chars, not null, default `{}` | Echoed on sessions and webhooks |
| suggested_cap_minutes | integer | 1 to 600, null | Prefills the student's cap in minutes. The student can change it |
| rate_per_minute_at_creation | bigint | > 0, not null | Informational only, never used for billing |
| currency | text | `CKB` on testnet, not null | |
| state | enum `open`, `in_use`, `completed`, `expired`, `cancelled` | not null, default `open` | |
| expires_at | timestamptz | not null, creation plus 5 to `SESSION_LINK_MAX_TTL_MINUTES` minutes (`expires_in_minutes` in the API) | Default `SESSION_LINK_DEFAULT_TTL_MINUTES` |
| student_id | text | FK users.id, null | Bound at redemption |
| session_id | text | FK sessions (007), unique, null | Bound at redemption |
| redeemed_at, completed_at, cancelled_at | timestamptz | null | |

Indexes. `(user_id, created_at desc, id desc)` for listing. Partial index on `expires_at` where `state = 'open'` for the expiry job. Unique `session_id`.

State transitions.

```
open --student starts or joins through 007 (redeem)--> in_use
open --expires_at passes (job developers.session_links_expire, and checked at redeem)--> expired
open --cancel (later, FR-040) or owner deleted--> cancelled
in_use --session.ended for session_id--> completed
```

Rules. Redeem runs inside 007's join transaction and locks the link row. It succeeds when the link is `open` and not past `expires_at`, or when it is `in_use` and `student_id` equals the joining student (rejoin). Anything else is refused with `session_link_in_use`, `session_link_expired`, `session_link_completed` or `session_link_cancelled`. Expiry never affects an `in_use` link. `completed`, `expired` and `cancelled` are final.

## IdempotencyRecord (`idempotency_records`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| user_id | text | PK part, FK users.id | Scope is the account, so rolling keys does not break retries |
| idempotency_key | text | PK part, 1 to 255 printable ASCII chars | |
| fingerprint | text | 64 hex chars, not null | SHA-256 of method, path and canonical JSON body |
| state | enum `in_progress`, `completed` | not null | |
| response_status | integer | null until completed | Only statuses below 500 are stored |
| response_body | jsonb | null until completed | The exact body returned |
| api_key_id | text | FK api_keys.id | For support |
| expires_at | timestamptz | not null, creation plus `IDEMPOTENCY_TTL_HOURS` | |

Indexes. PK `(user_id, idempotency_key)`. Index on `expires_at` for the hourly prune job `developers.idempotency_prune`.

Transitions. Insert as `in_progress` with `ON CONFLICT DO NOTHING`. On a response below 500 update to `completed` with status and body in the same transaction as the write it describes. On 500 or above, or a crash, delete the row (crash recovery deletes `in_progress` rows older than 60 seconds).

## WebhookEndpoint (`webhook_endpoints`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, `whe_` prefix | |
| user_id | text | FK users.id, not null | |
| url | text | `https` only, at most 2048 chars, host is a public DNS name, no credentials, no fragment | Checked again at each delivery |
| description | text | 0 to 200 chars | |
| secret_sealed | bytea | not null | `whsec_` secret sealed by 001's `sealSecret` with key version |
| secret_previous_sealed | bytea | null | Later, during rotation |
| secret_previous_expires_at | timestamptz | null | Later |
| state | enum `enabled`, `disabled` | not null, default `enabled` | |
| disabled_reason | enum `by_user`, `gone`, `failing`, `account_closed` | null | `gone` and `failing` later |
| enabled_events | text[] | not null, default `{*}` | Later filtering. The hackathon always uses `*` for the exposed types |
| last_success_at, first_failure_at | timestamptz | null | Later auto disable |

Indexes. `(user_id, state)`. At most `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT` rows per user, deleted rows excluded (hard delete, deliveries cascade).

Transitions.

```
enabled --disable by user--> disabled (by_user)
disabled (by_user) --enable--> enabled
enabled --410 or sustained failure (later)--> disabled (gone | failing)
any --owner deleted or suspended--> disabled (account_closed)
any --delete--> row removed, pending deliveries cancelled
```

## WebhookDelivery (`webhook_deliveries`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, `whd_` prefix (DR-004) | |
| endpoint_id | text | FK webhook_endpoints.id on delete cascade, not null | |
| event_id | text | `evt_`, not null | 001 domain event id, also the `webhook-id` header |
| event_type | text | catalogue type, not null | |
| payload | jsonb | not null | Snapshot of the body built at fan out, so retries send identical bytes |
| state | enum `pending`, `succeeded`, `failed`, `cancelled` | not null | |
| attempt_count | integer | 0 to 8 | |
| next_attempt_at | timestamptz | null when final | |
| attempts | jsonb | array of at most 8 `{ n, at, status, duration_ms, error, body_excerpt }` | `body_excerpt` at most `WEBHOOK_LOG_BODY_BYTES`, no request headers stored |
| succeeded_at | timestamptz | null | |

Indexes. Unique `(endpoint_id, event_id)`, which makes fan out idempotent when the bus redelivers. `(endpoint_id, created_at desc, id desc)` for the log. Index on `created_at` for the prune job `developers.webhook_prune` (`WEBHOOK_LOG_RETENTION_DAYS`).

Transitions.

```
pending --2xx within WEBHOOK_TIMEOUT_SECONDS--> succeeded
pending --failure, attempts left--> pending (next_attempt_at from WEBHOOK_RETRY_DELAYS)
pending --failure on attempt 8--> failed
pending --endpoint disabled or deleted--> cancelled
failed | succeeded --resend (later)--> pending (attempt_count continues, same event_id)
```

## Relationships

```
users (004) 1──* api_keys 1──1 embed_configs
users 1──* session_links *──1 api_keys
session_links 0..1──1 sessions (007), linked by session_links.session_id and sessions.session_link_id (requested on 007)
users 1──* webhook_endpoints 1──* webhook_deliveries *──1 domain_events (001)
users 1──* idempotency_records
```

## Reads from other features (not owned)

| Read | Owner and service |
|---|---|
| User, roles, developer capability, deletion and suspension | 004 |
| Tutor profile (slug, subject, rate, currency) | 005 |
| Balance, tutor readiness | 006 |
| Room, Session, Tick totals, `session_link_id` on Session | 007 |
| Booking, Deposit | 008 |
| Receipt | 009 |
| Domain events by id, type and time | 001 bus read service |
