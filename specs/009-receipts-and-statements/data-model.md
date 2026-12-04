# Data model for receipts and statements

009 owns `Receipt` (a view plus its finalisation record), `ReconciliationRun`, `ReconciliationIssue`, `Statement`, and two supporting tables, `ReconciliationCheck` and `ReceiptShareLink` (later). Lines are read from 007 (ticks) and 008 (deposits) through their services and never copied. Amounts are `bigint` shannons, serialised as decimal strings. Times are `timestamptz` UTC.

Schema lives in `server/src/db/schema/receipts.ts` (Drizzle) with the migration in `server/src/db/migrations/`.

## Receipt line (read model, not stored)

Assembled by `server/src/receipts/lines.ts` from 007's `getTicks(sessionId)` and 008's `getDepositLine`.

| Field | Type | Notes |
|---|---|---|
| `ref` | text | `tick_...` or `dep_...` |
| `kind` | `deposit`, `minute`, `early_end_bundle`, `fee` | `fee` only if spike D2 falls back |
| `minute_from`, `minute_to` | integer | Same value for a single minute. 1 to 10 for a settled deposit |
| `status` | `paid`, `held`, `released`, `failed`, `paying` | `failed` attempts are listed, not counted |
| `counted` | boolean | Per research R2 |
| `amount`, `fee` | bigint | Fee null until known |
| `payment_hash` | text | The payment reference |
| `paid_at` | timestamptz, nullable | |
| `attempt` | integer | For retried minutes |
| `check` | `matched`, `mismatch`, `unreachable`, `unchecked` | Latest `ReconciliationCheck.result` |

## Receipt (`receipts`)

One row per session, or per booking that ended without a session, written once when final.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK | The source id, `ses_...` or `bkg_...` |
| `kind` | enum `receipt_kind` (`session`, `deposit_only`) | not null | |
| `session_id` | text, nullable | unique | Set for `session` |
| `booking_id` | text, nullable | unique | Set for `deposit_only`, and for booked sessions |
| `tutor_id`, `student_id` | text | not null, FK `users.id` | Ids only, names resolved at read time |
| `type` | enum `receipt_type` (`booked`, `walk_in`) | not null | |
| `outcome` | text | not null | Session `end_reason` from 007, or the deposit `outcome` from 008 (a DR-022 reason) |
| `occurred_at` | timestamptz | not null | Session start, or booking start for deposit only |
| `ended_at` | timestamptz, nullable | | |
| `rate_per_minute` | bigint | not null, `>= 0` | Frozen session or booking rate |
| `currency` | text | not null | `CKB` or `RUSD` |
| `minutes` | integer | not null, `>= 0` | Per R2 |
| `received` | bigint | not null, `>= 0` | Sum of counted amounts |
| `fees` | bigint | not null, `>= 0` | Sum of counted fees |
| `total_paid` | bigint | not null, `= received + fees` (check constraint) | |
| `line_count` | integer | not null | Counted lines |
| `check_status` | enum `check_status` (`unchecked`, `matched`, `under_review`) | not null, default `unchecked` | `under_review` while any open issue exists on its lines |
| `checked_at` | timestamptz, nullable | | Last time all lines matched |
| `is_demo` | boolean | not null | From the session or booking (tutor decides, DR-029). Demo receipts are never deleted by 013 resets (DR-048) |
| `finalised_at` | timestamptz | not null | |

**Indexes**. `(tutor_id, occurred_at desc, id)`, `(student_id, occurred_at desc, id)`, `(check_status) WHERE check_status <> 'matched'`.

**Retention**. Kept `RECORD_RETENTION_YEARS` (DR-036). Only `receipts-retention` deletes rows, never a demo reset (FR-044).

**State**. Not stored until final. Read side status is `in_progress` (session running, from 007), `finalising` (ended, no row yet), `final` (row exists). A row is immutable except `check_status` and `checked_at`.

## ReconciliationCheck (`reconciliation_checks`)

The latest check of each line. One row per line.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `line_ref` | text | PK | `tick_...` or `dep_...` |
| `receipt_id` | text | not null | `ses_...` or `bkg_...` (may precede the receipt row for in progress sessions) |
| `payment_hash` | text | not null | |
| `result` | enum `check_result` (`matched`, `mismatch`, `unreachable`) | not null | |
| `tutor_status` | text, nullable | `Open`, `Received`, `Paid`, `Cancelled`, `Expired`, `not_found` | From `get_invoice` |
| `tutor_amount` | bigint, nullable | | From the invoice |
| `student_status` | text, nullable | `Created`, `Inflight`, `Success`, `Failed`, `not_found` | From `get_payment` |
| `student_fee` | bigint, nullable | | From `get_payment` |
| `trigger` | enum `check_trigger` (`schedule`, `user`, `operator`) | not null | |
| `first_unreachable_at` | timestamptz, nullable | | Cleared on a reachable check. Drives `unverifiable` after one hour |
| `checked_at` | timestamptz | not null | |

**Indexes**. `(result, checked_at)` for the run's selection.

## ReconciliationRun (`reconciliation_runs`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK | `rrn_` prefix (DR-004) |
| `trigger` | enum `run_trigger` (`schedule`, `operator`) | not null | |
| `scope_session_id` | text, nullable | | Operator run for one session |
| `status` | enum `run_status` (`running`, `completed`, `failed`) | not null | |
| `started_at`, `finished_at` | timestamptz | | |
| `lines_checked`, `lines_matched`, `lines_unreachable`, `issues_opened`, `issues_closed` | integer | not null, default 0 | |
| `error` | text, nullable | | |

Retained 90 days.

## ReconciliationIssue (`reconciliation_issues`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK | `rci_` prefix (DR-004) |
| `kind` | enum `issue_kind` | not null | `missing_on_tutor`, `missing_on_student`, `status_mismatch`, `amount_mismatch`, `fee_mismatch`, `fee_unexpected`, `paid_not_recorded`, `totals_mismatch`, `unverifiable`, `finalise_timeout` |
| `severity` | enum `issue_severity` (`critical`, `warning`) | not null | Per research R5 |
| `receipt_id` | text | not null | |
| `line_ref` | text, nullable | | Null for `totals_mismatch` and `finalise_timeout` |
| `payment_hash` | text, nullable | | |
| `expected` | jsonb | not null | Amounts as strings |
| `observed` | jsonb | not null | |
| `status` | enum `issue_status` (`open`, `acknowledged`, `resolved`) | not null, default `open` | |
| `occurrences` | integer | not null, default 1 | |
| `first_seen_at`, `last_seen_at` | timestamptz | not null | |
| `opened_by_run_id` | text, nullable | FK `reconciliation_runs.id` | |
| `resolved_at` | timestamptz, nullable | | |
| `resolved_by` | enum (`auto`, `operator`), nullable | | |
| `resolution_note` | text, nullable | | Required when `resolved_by = 'operator'` |
| `operator_id` | text, nullable | | |

**Indexes**. Unique partial `(coalesce(line_ref, receipt_id), kind) WHERE status IN ('open','acknowledged')`. `(status, severity, last_seen_at desc)` for the console.

**State machine**

```
open --later check matches--> resolved (auto)
open --operator acknowledges--> acknowledged (alert silenced)
open | acknowledged --operator resolves with note--> resolved (operator)
acknowledged --later check matches--> resolved (auto)
```

A resolved issue is never reopened. A new mismatch on the same line and kind opens a new issue. Resolved issues are retained one year.

## Statement (`statements`, later, US7)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, `stm_` | |
| `tutor_id` | text | not null | |
| `period` | text | not null, `YYYY-MM` | Calendar month in `time_zone` |
| `time_zone` | text | not null, IANA | Tutor's zone when the month began |
| `period_start`, `period_end` | timestamptz | not null | Half open range in UTC |
| `status` | enum `statement_status` (`draft`, `final`) | not null | |
| `entries` | jsonb, nullable | Required when final | Frozen receipt ids, dates, student ids, minutes, received |
| `totals` | jsonb, nullable | Required when final | `received`, `minutes`, `sessions`, `deposit_income` as strings |
| `has_later_issue` | boolean | not null, default false | Set if an entry later gets an issue |
| `finalised_at` | timestamptz, nullable | | |
| `created_at` | timestamptz | not null | |

**Constraints**. Unique `(tutor_id, period)`. A final statement's `entries` and `totals` are never updated (enforced in the service and by a test).

**State machine**. `draft --one day after period_end--> final`. Drafts are computed on read and stored only to reserve the id.

## ReceiptShareLink (`receipt_share_links`, later, US8)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK | `rsl_` prefix (DR-004) |
| `receipt_id` | text | not null, FK `receipts.id` | Final receipts only |
| `created_by` | text | not null | The student |
| `token_hash` | text | not null, unique | SHA-256 of the token |
| `expires_at` | timestamptz | not null | Created plus 30 days |
| `revoked_at` | timestamptz, nullable | | |
| `last_opened_at` | timestamptz, nullable | | |
| `open_count` | integer | not null, default 0 | |

## Relationships

```
sessions (007) 1 ── 0..1 receipts (kind session)
bookings (008) 1 ── 0..1 receipts (kind deposit_only, only when no session)
ticks (007), deposits (008) 1 ── 0..1 reconciliation_checks (line_ref)
receipts 1 ──< reconciliation_issues
reconciliation_runs 1 ──< reconciliation_issues (opened_by_run_id)
users (004) 1 ──< statements (tutor)
receipts 1 ──< receipt_share_links
```

## Validation rules

* `received`, `fees`, `total_paid` and `minutes` are computed only by `server/src/receipts/totals.ts`.
* History filters. `from < to`, both ISO 8601 instants, range at most 400 days. `with` is a `usr_` id. `outcome` and `type` from their enums. `limit` 1 to 50.
* `payment_reference` in a verify request matches `^0x[0-9a-f]{64}$` and must belong to the receipt.
