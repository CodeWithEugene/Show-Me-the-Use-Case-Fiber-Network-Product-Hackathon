# Contract: Session domain events

Emitted by 007 through 001's transactional outbox in the same transaction as the change (research R23). Consumed by 009 (receipts), 010 (notifications), 011 (webhooks), 012 (audit and metrics) and 015 (analytics). Names match the master event list in `docs/specs/README.md`.

Envelope (owned by 001, shown for completeness).

```json
{ "id": "evt_...", "type": "session.minute_paid", "created_at": "2026-12-12T09:13:01.412Z", "livemode": false, "data": { } }
```

Rules for every event.

* Ids only, never names, emails or call credentials (FR-113).
* Money as decimal strings of shannons with `currency` (`CKB` on testnet).
* `data.session.version` lets consumers ignore stale deliveries.
* Each event is emitted at most once per cause. Consumers must still be idempotent on `evt_` id (011 delivers at least once).

## Common `session` object

```json
{
  "id": "ses_...",
  "room_id": "room_...",
  "booking_id": "bkg_... or null",
  "tutor_id": "usr_...",
  "student_id": "usr_...",
  "state": "running",
  "rate_per_minute": "2500000000",
  "tick_seconds": 60,
  "demo_speed": false,
  "demo": false,
  "session_link_id": "sln_... or null",
  "currency": "CKB",
  "version": 12,
  "risk_flags": []
}
```

## session.started

When. First `preflight -> running` (data-model transition 2).

```json
{ "session": { }, "started_at": "...", "cap_amount": "1537500000000", "expected_fee": "62500000", "deposit": { "state": "held", "amount": "25000000000" } }
```

`cap_amount` is included because 011 webhooks go to the developer who integrated the student's side. 010 must not show it to the tutor.

## session.minute_paid

When. A tick reaches `paid` (FR-048, FR-111), including a tick that a watcher found paid after a pause, and the early end bundle. Never for the deposit (008 emits `deposit.settled`).

```json
{
  "session": { },
  "tick": { "id": "tick_...", "seq": 13, "kind": "minute", "minutes": 1, "amount": "2500000000", "fee": "62500000", "payment_hash": "0x...", "due_at": "...", "payment_started_at": "...", "paid_at": "...", "attempts": 1, "latency_ms": 2310 },
  "totals": { "minutes_paid": 3, "deposit_minutes": 10, "total_paid": "32500000000", "total_fees": "812500000", "total_spent": "33312500000" }
}
```

## session.paused

When. Any transition into `paused` from `running` or `preflight` (transitions 5, 8 to 12). Not for a failed first preflight.

```json
{ "session": { }, "reason": "presence_lost", "who": "student", "paused_at": "...", "tick_seq": null, "error_code": null }
```

* `reason` is one of `presence_lost`, `cap_reached`, `low_balance`, `payment_failed`, `preflight_failed`, `service_interrupted`, `operator`.
* `who` is `tutor`, `student` or null, the absent side for `presence_lost` and the unreachable side for `payment_failed` when known.
* `tick_seq` and `error_code` are set for `payment_failed` and `low_balance`.

## session.resumed

When. `preflight -> running` after a pause (transition 3).

```json
{ "session": { }, "resumed_at": "...", "paused_for_seconds": 42, "previous_reason": "presence_lost" }
```

## session.ended

When. Once per session, at finalization, after any last payment and the deposit outcome are known (FR-112).

```json
{
  "session": { },
  "reason": "ended_by_student",
  "ended_at": "...",
  "finalized_at": "...",
  "started": true,
  "duration_seconds": 1834,
  "pause_count": 1,
  "deposit": { "state": "settled", "minutes": 10 },
  "totals": { "minutes_paid": 20, "deposit_minutes": 10, "total_paid": "75000000000", "total_fees": "1875000000", "total_spent": "76875000000" },
  "unresolved_tick_ids": []
}
```

`reason` is one of `ended_by_student`, `ended_by_tutor`, `abandoned`, `cap_declined`, `not_started`, `ended_by_operator`, `safety_report` (Later), `error`.

`unresolved_tick_ids` lists any tick still being watched (stuck in progress) or a failed early end bundle, so 009 can mark the receipt as pending and 012 can alert.

## Consumers (expected, owned by the consumer)

| Event | 009 | 010 | 011 | 012 | 015 |
|---|---|---|---|---|---|
| session.started | open receipt | | webhook | audit, live list | funnel |
| session.minute_paid | receipt line | | webhook | latency metric | minutes |
| session.paused | | notify the absent side only if paused over 1 minute (010 decides) | webhook | pause metrics | |
| session.resumed | | | webhook | | |
| session.ended | finalize receipt, emit `receipt.ready` | summary email | webhook | audit | session complete, excludes risk flagged |
