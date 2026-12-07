# Contract: Audit service

Used by every feature. Lives in `server/src/ops/audit.ts`.

## Record

```ts
export type AuditActor =
  | { type: 'user'; id: Id<'usr'> }
  | { type: 'operator'; id: Id<'usr'> }
  | { type: 'api_key'; id: Id<'key'> }
  | { type: 'system' }

export interface AuditEntryInput {
  actor: AuditActor
  action: string            // ^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$, max 80
  subject: { type: AuditSubjectType; id?: string }
  outcome: 'success' | 'failure'
  details?: Record<string, unknown> // redacted, max 8 KiB serialised
  requestId?: string
  occurredAt?: Date         // defaults to the injected clock
}

export async function record(tx: Tx, entry: AuditEntryInput): Promise<Id<'aud'>>
```

* Must be called with the caller's open transaction. If the transaction rolls back, the entry is gone.
* Validates the action pattern and subject type, applies 001's redaction list to `details` (recursively, by key name), truncates string values over 500 characters, rejects details over 8 KiB with `internal` (caller bug).
* Throws if the insert fails, which fails the caller's transaction (no change without its record).

## Action naming

`<area>.<verb>` in lower snake case. Reserved areas and examples.

| Area | Examples | Recorded by |
|---|---|---|
| Domain events | `session.started`, `deposit.settled` (exact event type) | `audit` subscriber |
| `auth` | `auth.signin_succeeded`, `auth.signin_locked`, `auth.signout_all` | 004 |
| `account` | `account.disabled`, `account.enabled` | 004 |
| `session` (non event transitions) | `session.preflight_failed`, `session.cap_raised` | 007 |
| `tick` | `tick.invoiced`, `tick.paying`, `tick.failed` | 007 |
| `gateway` | `gateway.open_channel`, `gateway.new_invoice`, `gateway.send_payment`, `gateway.settle_invoice`, `gateway.cancel_invoice` with `outcome` and `details.duration_ms` | 006 |
| `operator` | `operator.session_pause`, `operator.account_disable`, ... one per action kind | 012 |
| `demo` | `demo.reset_started`, `demo.reset_completed`, `demo.tutor_refilled`, `demo.signin` | 013 |
| `ops` | `ops.alert_opened`, `ops.alert_resolved` | 012 |

Read only and polling Fiber calls (`node_info`, `get_payment`, `get_invoice`, `list_channels`, `parse_invoice`) are not audited. They are in the structured log.

## Event subscriber

`subscribe('audit', '*', handler)` on 001's bus. For each event it records `{ actor: { type: 'system' }, action: event.type, subject: { type: <from catalogue>, id: event.data[subject field] }, outcome: 'success', details: event.data, requestId: event.correlation_id, occurredAt: event.occurred_at }` and sets `event_id`. The unique index on `event_id` plus 001's delivery record make it idempotent.

## Read

```ts
export async function listAudit(q: {
  subjectId?: string; actorId?: string; actionPrefix?: string; from?: Date; to?: Date
  limit: number; startingAfter?: Id<'aud'>
}): Promise<Page<AuditLogEntry>>
```

Served to operators through `GET /ops/audit`. Never exposed to non operators.

## Immutability guarantee

The migration that creates `audit_log_entries` also creates the triggers `audit_log_entries_no_change` and `audit_log_entries_no_truncate`. A database test asserts that `UPDATE`, `DELETE` and `TRUNCATE` all fail as the application role.
