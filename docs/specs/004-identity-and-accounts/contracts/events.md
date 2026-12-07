# Domain events contract

Published with 001's `publish(tx, ...)` inside the transaction that makes the change, so an event exists if and only if the change committed. Envelope and delivery rules are in `001/contracts/domain-events.md`.

## account.created (master map event, internal, never a webhook per DR-044)

When a user completes sign up (FR-015).

```json
{
  "id": "evt_...",
  "type": "account.created",
  "version": 1,
  "occurred_at": "2026-12-10T09:00:00.000Z",
  "livemode": false,
  "data": { "user_id": "usr_...", "role": "tutor", "pays_for_minor": false },
  "correlation_id": "req_..."
}
```

No email or name in the payload. Consumers fetch what they need through `getUser`.

| Consumer | Does |
|---|---|
| 006 | Provisions the payment account (F03, F05) |
| 010 | Sends the welcome email if 010 defines one (Later in 010) |
| 012 | Audit entry |
| 015 | Records the `account_created` analytics fact and converts a matching waitlist signup |
| 011 | Nothing. DR-044 makes every `account.*` event internal, so 011 never delivers it as a webhook |

## Other internal events (not webhooks)

These are needed by other features but are not developer facing. They are registered as internal events in `docs/specs/README.md`, and 011 never delivers them as webhooks (DR-044).

| Event | When | Data | Consumers |
|---|---|---|---|
| `account.deletion_scheduled` | Deletion confirmed | `user_id`, `scheduled_for` | 010 (sends the `account_deletion` notice with how to cancel, then stops non essential email, DR-030 and DR-031), 012 (audit) |
| `account.deletion_cancelled` | Person kept the account | `user_id` | 010, 012 |
| `account.deleted` | Deletion job completed | `user_id` | 012 (audit), 015 (metrics exclusion of erased fields) |
| `account.suspended` | Operator suspended | `user_id`, `actor` | 007 (end running sessions as `error` with pause first), 012 |

## Audit entries written through 012

`auth.code_requested` (email domain only, never the full address), `auth.code_failed`, `auth.locked_out`, `auth.signed_in`, `auth.signed_out_everywhere`, `account.email_changed`, `account.role_changed` (actor), `account.developer_enabled`, `account.suspended`, `account.unsuspended`, `account.export_downloaded`, `account.deletion_scheduled`, `account.deletion_cancelled`, `account.deleted`.
