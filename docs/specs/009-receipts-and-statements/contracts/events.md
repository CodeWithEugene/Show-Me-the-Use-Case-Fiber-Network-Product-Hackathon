# Domain events for Receipts and statements

Emitted through 001's event bus (`publish`) in the same transaction as the state change. Envelope as in `docs/specs/README.md` (`id` with `evt_`, `type`, `created_at`, `livemode`, `data`). Ids and amounts only, no names or emails.

## receipt.ready

When a receipt becomes final (research R4). Exactly once per receipt.

```json
{
  "receipt": {
    "id": "ses_...",
    "session_id": "ses_...",
    "booking_id": "bkg_... or null",
    "tutor_id": "usr_...",
    "student_id": "usr_...",
    "outcome": "ended_by_student",
    "minutes": 25,
    "received": "62500000000",
    "fees": "1562500000",
    "total_paid": "64062500000",
    "currency": "CKB",
    "line_count": 16,
    "finalised_at": "2026-12-09T14:26:12Z",
    "url": "https://dakika.codewitheugene.top/receipts/ses_..."
  }
}
```

Consumers. 010 sends "Your receipt is ready" (in app, email by preference). 011 delivers the webhook. 015 counts paid minutes. 013 shows it on the demo status page for demo accounts only, never pilot references (DR-048).

Emitted for session receipts only. Deposit only entries emit nothing, because 008's deposit events already carry their outcome.

## reconciliation.issue

When a new issue opens (never on repeat observations).

```json
{
  "issue": {
    "id": "rci_...",
    "kind": "missing_on_tutor",
    "severity": "critical",
    "receipt_id": "ses_...",
    "line_ref": "tick_...",
    "payment_reference": "0x...",
    "expected": { "tutor_status": "Paid", "amount": "2500000000" },
    "observed": { "tutor_status": "not_found" },
    "first_seen_at": "..."
  }
}
```

Consumers. 012 (console, and its `reconciliation_issue` alert rule reads open issues), 011 (only if a developer subscribes, internal kinds only, no node detail beyond the statuses shown).

## Not emitted

* `receipt.updated`. A final receipt only changes its check status, which is not an event.
* `statement.ready` (later). 010 can poll statements monthly. Add the event only if a notification is wanted.

## Messages 010 sends

| Trigger | To | Text |
|---|---|---|
| `receipt.ready` | Both | Your receipt for the lesson with {name} on {date} is ready. {minutes} minutes, {amount}. |
