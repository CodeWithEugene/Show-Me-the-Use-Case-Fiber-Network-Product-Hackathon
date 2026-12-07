# Data model: Demo mode and judge experience

Entities owned by 013 per the Data ownership table in `docs/specs/README.md` (DemoAccount marker, DemoReset). Column conventions follow 001.

## DemoAccount (`demo_accounts`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| user_id | text | PK, prefix `usr` | The account owned by 004. Not a foreign key across modules, checked through 004's service at provisioning |
| role | enum `demo_role` | `tutor`, `student` | Must equal the account's role in 004 |
| pair_number | integer | not null, 1 to 20 | Unique together with `role` |
| seed_profile | jsonb | not null | For tutors `{ display_name, subject, bio, slug }`. For students `{ display_name }`. Reapplied nightly |
| last_assigned_at | timestamptz | nullable | Updated on one tap sign in, used for pair assignment |
| created_at | timestamptz | not null default now() | |
| updated_at | timestamptz | not null default now() | |

Indexes. Unique `(role, pair_number)`.

Rules.

* Rows are inserted only by `pnpm demo:provision`. No route writes this table except `last_assigned_at` through one tap sign in.
* Deleting a row is a manual operation and does not delete the account.
* Email addresses are not stored here. They follow `<role><pair_number>@<DEMO_EMAIL_DOMAIN>` and live in 004.

## DemoReset (`demo_resets`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `drs` | |
| kind | enum `demo_run_kind` | `nightly_reset`, `liquidity_check`, `manual_reset`, `manual_refill` | |
| triggered_by | text | nullable, prefix `usr` | Operator for manual runs, null for scheduled |
| status | enum `demo_run_status` | `running`, `succeeded`, `partial`, `failed` | |
| started_at | timestamptz | not null | |
| finished_at | timestamptz | nullable | Set when status leaves `running` |
| results | jsonb | not null default `[]` | Array of `AccountResult` below |
| created_at | timestamptz | not null default now() | |

`AccountResult`.

| Field | Type | Notes |
|---|---|---|
| user_id | string | Demo account |
| role | `tutor` or `student` | |
| outcome | `refilled`, `ok_no_action`, `skipped_busy`, `failed` | |
| amount | decimal string or null | Shannons moved |
| currency | `CKB` | |
| payment_hash | string or null | Reference of the refill payment |
| error_code | string or null | Envelope code from 006 |
| attempts | integer | |
| at | instant | |

Indexes. `(kind, started_at desc)`. Partial unique index on `(kind)` where `status = 'running'` and `kind in ('nightly_reset','manual_reset')`, so only one reset runs at a time.

State transitions.

```
running --every account ok_no_action or refilled--> succeeded
running --some failed or skipped_busy after retries--> partial
running --run aborted (demo mode off, unhandled error)--> failed
```

Retention. Kept for the life of the judging deployment (about 24 runs a day, small).

## Fields this feature relies on in other features' entities

| Owner | Entity and field | Purpose |
|---|---|---|
| 007 | `Session.tick_seconds` and `Session.demo_speed` (both exist in 007's data model, frozen at creation) | Freeze demo speed, label sessions |
| 008 | `Booking.grace_minutes` integer and `Booking.is_demo` boolean (both exist in 008's data model, frozen at creation, DR-029) | Freeze demo grace |
| 007 | Index on `Tick.payment_hash` (exists as unique) | Payment check lookup |
