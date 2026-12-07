# Data model: Platform foundations

This feature owns only the infrastructure records below. Every other entity belongs to the feature named in the Data ownership table of `docs/specs/README.md`. Column conventions defined here apply to every feature.

## Column conventions (all features)

| Kind | Postgres type | Drizzle | Rule |
|---|---|---|---|
| Public id (primary key) | `text` | `text('id').primaryKey()` | Check constraint `id ~ '^<prefix>_[0-9A-Za-z]{22}$'`. Generated with `newId(prefix)` |
| Foreign key to a public id | `text` | `text(...)` with `references` only inside the owning module, otherwise a plain column read through the owner's service | Same pattern check as the target |
| Money | `bigint` | `bigint(..., { mode: 'bigint' })` | Shannons. `CHECK (col >= 0)` unless a feature documents a signed value |
| Currency | `text` | enum `currency` (`CKB`, `RUSD`) | Paired with every money column group |
| Instant | `timestamptz` | `timestamp(..., { withTimezone: true, precision: 3 })` | UTC. Default `now()` only for `created_at` |
| Duration | `integer` | `integer` | Unit in the name (`_seconds`, `_minutes`, `_ms`) |
| Enum | Postgres enum | `pgEnum` | Lower snake case values |
| Secret at rest | `text` | `text` | Sealed with `sealSecret` (format `v1.<nonce>.<ciphertext>`). Column name ends with `_sealed` |
| Free JSON | `jsonb` | `jsonb` | Never holds secrets or email addresses |

Every table has `created_at timestamptz not null default now()`. Mutable tables also have `updated_at`.

## DomainEvent (`domain_events`)

A business fact published by an owning feature.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `evt` | Same id exposed by 011 as the webhook event id |
| type | text | not null, must be in the catalogue | For example `session.minute_paid` |
| version | integer | not null, default 1, `> 0` | Payload schema version for the type |
| occurred_at | timestamptz | not null | Time of the fact, from the publisher's clock |
| data | jsonb | not null | Validated against the catalogue schema for `(type, version)` before insert. Ids, amounts as decimal strings, states, reasons only |
| subject_id | text | not null | Primary id the event is about (`ses_`, `bkg_`, `usr_` and so on), for lookups |
| correlation_id | text | nullable, prefix `req` | Request id that caused it, null for job initiated facts |
| livemode | boolean | not null, default false | False on testnet, true only on mainnet |
| created_at | timestamptz | not null default now() | Insert time |

Indexes. `(type, occurred_at desc)`, `(subject_id, occurred_at)`, `(created_at)` for pruning.

Lifecycle. Insert only. Rows older than 90 days are deleted by `events.prune`. Never updated.

## EventDelivery (`event_deliveries`)

Proof that a named subscriber processed an event.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| event_id | text | PK part, references `domain_events.id` on delete cascade | |
| subscriber | text | PK part, pattern `^[a-z][a-z0-9_]{1,40}$` | Registered subscriber name (`audit`, `notifications`, `analytics`, `webhooks`, ...) |
| delivered_at | timestamptz | not null default now() | Written in the subscriber's own transaction |

Primary key `(event_id, subscriber)`. Failed attempts are tracked by pg-boss job state, not here. A row exists only after successful processing, which makes processing idempotent (`INSERT ... ON CONFLICT DO NOTHING RETURNING` decides whether to run the handler body).

State of one (event, subscriber) pair.

```
queued (pg-boss job created in the publisher's transaction)
  --handler commits--> delivered (event_deliveries row exists)
  --handler throws--> retry (backoff 5s, 30s, 2m, 10m, 1h)
  --retries exhausted--> failed (pg-boss state failed, Sentry event, visible to 012)
failed --operator retries (012)--> queued
```

## Jobs (`pgboss.*`)

Managed by pg-boss in schema `pgboss`. Not modelled by Drizzle and not written by features directly. Queue names follow `<feature>.<job>` for jobs and `events.<subscriber>` for event deliveries. The job status read service in `server/src/jobs/registry.ts` exposes, per registered job, the last completed time, last failure time and message, and counts of queued and failed jobs.

## Migration journal (`drizzle.__drizzle_migrations`)

Managed by Drizzle's migrator. Read at start to refuse running with pending migrations.

## Leader lock

Not a table. A session level Postgres advisory lock on `hashtext('dakika.leader')` held by the leader process on a dedicated connection. Migrations use a separate lock on `hashtext('dakika.migrate')`.

## Node usability registry (in memory)

| Field | Type | Notes |
|---|---|---|
| node_ref | string | Hub, or the provider reference of a user node (006) |
| version | string or null | Last `node_info.version` |
| pubkey | string or null | Last `node_info.pubkey` |
| usable | boolean | True only when reachable and `version === FIBER_VERSION` |
| reason | `ok`, `version_mismatch`, `unreachable` | |
| checked_at | instant | |

Rebuilt on start and refreshed by each health probe (012 persists probe results as HealthCheck). Not stored by this feature.

## Deploy record (file `/srv/dakika/deploys.log`)

One JSON object per line, appended by `deploy.sh` and `rollback.sh`.

| Field | Type | Notes |
|---|---|---|
| at | ISO 8601 UTC string | |
| action | `deploy` or `rollback` | |
| commit | 40 character SHA | |
| previous_commit | SHA or null | |
| operator | string | Unix user who ran it |
| migrations_applied | array of migration tags | |
| smoke | `passed` or `failed` | |
| outage_fix_reason | string or null | Required when the `FROZEN` marker exists |

## Backup files

| Path | Format | Retention |
|---|---|---|
| `/srv/dakika/backups/db/dakika-<YYYYMMDDTHHMMSSZ>.dump` | `pg_dump -Fc` | 14 days on the server, plus the provider's off server backups |
| `/srv/dakika/backups/fiber/<container>-<YYYYMMDDTHHMMSSZ>/` | Copy of the stopped node's data directory | Kept until manually removed. Never restored over a node with newer payments |
