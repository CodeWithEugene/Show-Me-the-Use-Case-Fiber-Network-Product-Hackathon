# Data model: Operator console and observability

Entities owned by 012, per the Data ownership table in `docs/specs/README.md`. Column conventions follow 001's data model. All other data is read through owners' services listed in `contracts/owner-read-services.md`.

## AuditLogEntry (`audit_log_entries`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `aud` | |
| occurred_at | timestamptz | not null | From the caller's clock |
| actor_type | enum `audit_actor_type` | `user`, `operator`, `system`, `api_key` | |
| actor_id | text | nullable, prefix `usr` or `key` | Null for `system` |
| action | text | not null, pattern `^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$`, max 80 | For example `session.paused`, `gateway.send_payment`, `operator.session_pause`, `demo.reset_completed` |
| subject_type | text | not null, max 40 | `user`, `session`, `tick`, `booking`, `deposit`, `payment_account`, `channel`, `alert`, `operator_action`, `demo_reset`, `system` |
| subject_id | text | nullable, max 64 | Public id or a node reference |
| outcome | enum `audit_outcome` | `success`, `failure` | |
| details | jsonb | not null default `{}`, at most 8 KiB serialised | Redacted with 001's list before insert. Never emails, codes, preimages, keys, tokens or passwords |
| event_id | text | nullable, prefix `evt`, unique when not null | Set by the audit subscriber, makes event auditing idempotent |
| request_id | text | nullable, prefix `req` | |
| created_at | timestamptz | not null default now() | |

Indexes. `(subject_type, subject_id, occurred_at desc)`, `(actor_id, occurred_at desc)`, `(action text_pattern_ops, occurred_at desc)`, `(occurred_at desc)`, unique `(event_id)` where not null.

Immutability. Trigger `audit_log_entries_no_change` (BEFORE UPDATE OR DELETE, FOR EACH ROW) raises `audit log is append only`. Trigger `audit_log_entries_no_truncate` (BEFORE TRUNCATE, FOR EACH STATEMENT) raises the same. Removing them requires a reviewed migration.

Retention. No deletion during the hackathon and judging. Minimum one year.

## OperatorAction (`operator_actions`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `opa` | |
| operator_id | text | not null, prefix `usr` | Must have role operator at request time |
| action | enum `operator_action_kind` | `session_pause`, `session_end`, `signin_code_resend`, `account_disable`, `account_enable`, `demo_tutor_refill`, `demo_reset_run`, `deposit_resolution_rerun`, `reconciliation_issue_review`, `alert_acknowledge`, `event_delivery_retry`, `api_key_revoke`, `webhook_endpoint_disable` | |
| subject_id | text | not null, max 64 | `ses_`, `usr_`, `bkg_`, `alt_`, `evt_`, `key_`, `whe_` or a 009 issue id |
| reason | text | not null, length 10 to 500 after trimming | Shown in the audit log and to colleagues |
| idempotency_key | text | not null, 8 to 64 characters | |
| status | enum `operator_action_status` | `requested`, `succeeded`, `failed` | |
| result | jsonb | nullable | Owner's response summary, redacted |
| error_code | text | nullable | Error envelope code when failed |
| created_at | timestamptz | not null default now() | |
| completed_at | timestamptz | nullable | Set when status leaves `requested` |

Indexes. Unique `(operator_id, idempotency_key)`. `(subject_id, created_at desc)`. `(created_at desc)`.

State transitions.

```
requested --owner call succeeds--> succeeded
requested --owner call fails or guard refuses--> failed
```

No other transitions. A repeat request with the same key returns the existing row.

## Alert (`alerts`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `alt` | |
| rule | enum `alert_rule` | values in `contracts/alerts.md` | |
| subject_key | text | not null, max 120 | For example `hub`, `node:<ref>`, `deposit:<bkg id>`, `job:<name>`, `global` |
| severity | enum `alert_severity` | `critical`, `warning` | |
| state | enum `alert_state` | `open`, `acknowledged`, `resolved` | |
| summary | text | not null, max 200 | Plain text without personal data |
| details | jsonb | not null default `{}` | Redacted |
| first_seen_at | timestamptz | not null | |
| last_seen_at | timestamptz | not null | Updated each evaluation while the condition holds |
| clear_streak | integer | not null default 0, `>= 0` | Consecutive clear evaluations |
| acknowledged_at | timestamptz | nullable | |
| acknowledged_by | text | nullable, prefix `usr` | |
| resolved_at | timestamptz | nullable | |
| last_notified_at | timestamptz | nullable | |
| notify_count | integer | not null default 0 | |
| notify_failures | jsonb | not null default `[]` | Last channel errors, kept to 5 |

Indexes. Unique `(rule, subject_key)` where `state in ('open','acknowledged')`. `(state, severity, last_seen_at desc)`. `(resolved_at)`.

State transitions.

```
(none) --condition seen--> open
open --operator acknowledges--> acknowledged
open | acknowledged --clear for 2 evaluations--> resolved
resolved --same rule and subject within 60 minutes--> open (same row, resolved_at cleared, acknowledged_* cleared)
resolved --after 60 minutes--> a new row is created on the next occurrence
```

## HealthCheck (`health_checks`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `hck` | |
| probe_id | text | not null, 22 characters | Groups all rows of one probe run |
| component | enum `health_component` | `database`, `hub`, `user_node`, `jobs`, `treasury`, `payments`, `sessions`, `deposits` | |
| component_ref | text | nullable, max 64 | Node reference for `user_node` |
| status | enum `health_status` | `ok`, `degraded`, `down` | |
| details | jsonb | not null | Component figures used by `/health` and the console. No personal data |
| duration_ms | integer | not null, `>= 0` | |
| checked_at | timestamptz | not null | |

Indexes. `(component, component_ref, checked_at desc)`, `(probe_id)`, `(checked_at)`.

Retention. `ops.prune_health_checks` deletes rows older than 14 days, daily at 03:00 UTC.

## Derived views (not stored)

| View | Source | Used by |
|---|---|---|
| Health document | Latest `health_checks` per component | `GET /health` |
| Metric snapshot (operational only, DR-042) | Owner read services, domain events | `/ops/metrics`, `operationalMetrics` for 015 and 013 |
| Public stats | 007 `sessions.tickStats` all time | `GET /app/public/stats` (60 second memo) |
| Overdue holds and review flags | 008 `unresolved()` | Overview, alert rules `hold_unresolved` and `deposit_needs_review` |
| Tutor liquidity | 006 `money.tutorLiquidity()` | Nodes page, 013 refill decisions |
