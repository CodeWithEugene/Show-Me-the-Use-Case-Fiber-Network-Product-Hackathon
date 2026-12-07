# Identity and accounts data model

Entities owned by 004 per the Data ownership table in `docs/specs/README.md`. Other features read them only through the service in [contracts/service-interface.md](contracts/service-interface.md). Times are `timestamptz` in UTC. Every primary and foreign key is a prefixed `text` id from 001's `newId` (DR-001). No `uuid` columns. `usr_` is registered in `docs/specs/README.md`. `sic_`, `aus_`, `adr_` and `dxr_` are requested for registration under DR-004.

## users (User)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `usr_` prefix | Public identifier |
| email | text | not null, unique, lowercase and trimmed, at most 254 characters | Replaced with `deleted+<id>@invalid` on deletion |
| email_verified_at | timestamptz | not null | Set at signup and on email change |
| role | enum `user_role` (`tutor`, `student`, `operator`) | not null | Not writable by any API (FR-016) |
| display_name | text | not null, 1 to 60 characters after trim, no control characters | Unicode allowed |
| display_currency | enum `display_currency` (`USD`, `KES`) | not null | Default `KES` for tutors and `USD` for students (FR-029, DR-010). Formatting is 006's formatter through 001's shared module |
| time_zone | text | not null, valid IANA zone (checked with `Intl.supportedValuesOf("timeZone")`) | Default browser zone or `Africa/Nairobi` |
| language | text | not null, one of the locales enabled by 001, default `en` | `sw` and `id` when translations exist |
| pays_for_minor | boolean | not null, default false | Only meaningful for `student` |
| learner_name | text | null, the child's first name only, 1 to 40 characters after trim, a single word of letters with optional internal hyphens or apostrophes (no spaces, so no surname, and no digits), must be null when `pays_for_minor` is false | Check constraint. DR-035, no surname, age or birth date is stored |
| developer_enabled_at | timestamptz | null | Developer capability (FR-035). Set only in the transaction that records 014's `api_terms` acceptance (DR-034) |
| internal | boolean | not null, default false | Team accounts, excluded from 015 metrics |
| status | enum `user_status` (`active`, `suspended`, `deletion_scheduled`, `deleted`) | not null, default `active` | See state machine |
| suspended_reason | text | null, at most 200 characters | Written by 012 support actions |
| last_signed_in_at | timestamptz | null | |
| created_at | timestamptz | not null, default now | |
| updated_at | timestamptz | not null | |
| deleted_at | timestamptz | null | |

Indexes. Unique on `email`. Index on `(role, status)` for 012 user lists. Check constraints `pays_for_minor OR learner_name IS NULL` and `role = 'student' OR NOT pays_for_minor`.

### User status state machine

```
active --operator suspends--> suspended
suspended --operator unsuspends--> active
active --deletion confirmed--> deletion_scheduled
deletion_scheduled --user keeps account--> active
deletion_scheduled --grace ends, job completes--> deleted
```

`deleted` is terminal. Sign in is allowed only from `active` and `deletion_scheduled` (the latter only to offer "Keep my account").

## sign_in_codes (SignInCode)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `sic_` prefix | Internal only, passed to 010 as `sourceId` |
| purpose | enum `code_purpose` (`sign_in`, `email_change`, `deletion_confirm`) | not null | Bound into the HMAC |
| email | text | not null, normalised | Target address (the new address for `email_change`) |
| user_id | text | null, references `users.id` | Null for `sign_in` to unknown emails |
| code_hmac | bytea | not null, 32 bytes | `HMAC-SHA256(SESSION_SECRET, purpose:email:code)` |
| expires_at | timestamptz | not null | `created_at + SIGNIN_CODE_TTL_MINUTES` |
| consumed_at | timestamptz | null | Set on success or invalidation |
| consumed_reason | enum (`used`, `superseded`, `locked_out`) | null | |
| created_at | timestamptz | not null | |

Indexes. `(email, purpose) WHERE consumed_at IS NULL` for verification. Rows older than one day are deleted by a daily cleanup job.

## sign_in_throttles (part of the SignInCode aggregate)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| email | text | primary key, normalised | |
| request_times | timestamptz[] | not null, at most `SIGNIN_CODE_MAX_REQUESTS` entries kept | Sliding window for FR-006 and FR-007 |
| failed_attempts | int | not null, default 0, at least 0 | Reset on success or when the lockout ends |
| locked_until | timestamptz | null | FR-008 |
| updated_at | timestamptz | not null | |

Locked with `SELECT ... FOR UPDATE` in each start and verify transaction. Rows untouched for a day are deleted by the cleanup job.

## auth_sessions (AuthSession)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `aus_` prefix | Internal only, never sent to clients |
| token_hash | bytea | not null, unique, 32 bytes | `SHA-256` of the cookie token |
| user_id | text | not null, references `users.id` | |
| shared_device | boolean | not null | |
| context | enum `auth_context` (`app`, `embed`) | not null, default `app` | `embed` sessions use the `__Host-dakika_embed` partitioned cookie (FR-054) |
| session_link_id | text | null, required when `context = embed`, references 011 `sln_` | Embed session is valid only for this link |
| device_label | text | null, at most 60 characters | For example "Chrome on Android", derived from the user agent, no version numbers |
| created_at | timestamptz | not null | |
| last_seen_at | timestamptz | not null | Touched at most once a minute |
| idle_expires_at | timestamptz | not null | `last_seen_at + AUTH_SESSION_IDLE_DAYS` or the shared or operator limit |
| expires_at | timestamptz | not null | Absolute limit per FR-021 |
| revoked_at | timestamptz | null | |
| revoke_reason | enum `revoke_reason` (`sign_out`, `sign_out_everywhere`, `email_changed`, `role_changed`, `suspended`, `deletion_scheduled`, `deleted`) | null | |

Valid when `revoked_at IS NULL AND now() < idle_expires_at AND now() < expires_at`. An `embed` session is also valid only while its session link is open, and its `expires_at` is the link's expiry. Indexes on `token_hash` (unique) and `(user_id) WHERE revoked_at IS NULL`. Expired rows older than 30 days are deleted by the cleanup job.

### Session lifecycle

```
(none) --sign in--> valid
valid --request within limits--> valid (last_seen_at, idle_expires_at moved)
valid --idle or absolute limit passes--> expired
valid --sign out, sign out everywhere, email change, role change, suspension, deletion--> revoked
```

## account_deletion_requests (AccountDeletionRequest)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `adr_` prefix | |
| user_id | text | not null, references `users.id` | Kept after deletion as a pseudonymous record |
| status | enum `deletion_status` (`scheduled`, `cancelled`, `processing`, `completed`) | not null | |
| requested_at | timestamptz | not null | |
| scheduled_for | timestamptz | not null | `requested_at + ACCOUNT_DELETION_GRACE_DAYS` |
| cancelled_at | timestamptz | null | |
| completed_at | timestamptz | null | |
| attempts | int | not null, default 0 | Job retries |
| last_error | text | null | Plain reason, no personal data |
| erased_steps | text[] | not null, default empty | Owner names already erased, so retries skip them |

Unique partial index on `(user_id) WHERE status IN ('scheduled', 'processing')` so only one deletion is active per user.

```
scheduled --user keeps account--> cancelled
scheduled --scheduled_for reached--> processing
processing --all erase steps done--> completed
processing --step fails--> processing (retry, alert after 5 attempts)
```

Blockers checked before `scheduled` (not stored as a state). Running or paused session (007), booking with deposit `held` (008), withdrawal `pending` (006), tutor balance above zero (006).

## data_export_requests (DataExportRequest)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `dxr_` prefix | |
| user_id | text | not null, references `users.id` | |
| requested_at | timestamptz | not null | |
| status | enum (`completed`, `failed`) | not null | |
| byte_size | int | null, at least 0 | |
| sections | text[] | not null | Owner names included |

Index on `(user_id, requested_at desc)` for the `DATA_EXPORT_MIN_INTERVAL_HOURS` check.

## Relationships

* `users` 1 to many `sign_in_codes`, `auth_sessions`, `account_deletion_requests`, `data_export_requests`.
* `users.id` is referenced by other features' tables (TutorProfile, PaymentAccount, Session, Booking and others). Those references are never cascaded on deletion. Deletion pseudonymises the user row instead of removing it.
* The age attestation, policy acceptances (including `api_terms`) and consents live in 014's tables, keyed by `users.id` as `text` (`subject_id` holds the `usr_` id, DR-001).
* Payment records that keep the pseudonymised `users.id` after deletion are retained for `RECORD_RETENTION_YEARS` (DR-036).
* The demo marker lives in 013's table, keyed by `users.id`.
