# Events: Money layer

## Domain events (master table in `docs/specs/README.md`)

Emitted once per occurrence through 001's internal event bus, consumed by 010 (notifications), 012 (audit and alerts), 015 (analytics) and exposed as webhooks by 011. Envelope fields (`id` with `evt_` prefix, `type`, `created_at`) are added by the bus. Payloads carry ids and amounts only, never names, phone numbers, pubkeys or invoices.

### `tutor.ready`

When a tutor's readiness first becomes `ready` after activation, and again after recovering from `delayed` or `action_needed`. Not emitted for `low_capacity` to `ready` transitions.

```json
{ "type": "tutor.ready", "data": { "user_id": "usr_...", "tutor_id": "tut_...", "payment_account_id": "pac_...", "inbound_capacity": "300000000000", "currency": "CKB", "first_time": true } }
```

### `topup.completed`

When a top up channel is `ChannelReady`.

```json
{ "type": "topup.completed", "data": { "user_id": "usr_...", "wallet_event_id": "wev_...", "amount": "200000000000", "currency": "CKB", "mock": true, "available_after": "200000000000" } }
```

### `withdrawal.completed`

When a withdrawal payment to the hub succeeds (mocked M-Pesa on testnet).

```json
{ "type": "withdrawal.completed", "data": { "user_id": "usr_...", "wallet_event_id": "wev_...", "amount": "480000000000", "currency": "CKB", "mock": true, "payment_reference": "0x9a1b..." } }
```

Idempotency. Each event's `id` is derived from the source row and transition (`tutor.ready` from `pac_id` plus `readiness_since`, the others from `wev_id`), so a retried job never emits twice.

## Internal signals (not webhooks)

Published on 001's bus as internal events under `money.*` (DR-044), never delivered as webhooks. Consumers are 007 (`money.readiness_changed`), 010 (student notices) and 012 if it adds rules for them. 012's alert rules currently read the 006 read models instead (`treasuryBalance`, `paymentAccounts`), so the alert signals below are kept for audit and future rules.

| Signal | When | Data |
|---|---|---|
| `money.readiness_changed` | A tutor's readiness changes, or a student's `can_pay` flips or reachability changes (FR-059) | `user_id`, `role`, `state` (tutor readiness or `can_pay` / `cannot_pay`), `accepting` (tutor), `can_pay` (student), `available` (student, decimal string), `since` |
| `money.tutor_action_needed` | Readiness enters `action_needed` | `user_id`, `payment_account_id`, `reason` |
| `money.tutor_low_capacity` | Readiness enters `low_capacity` | `user_id`, `inbound_remaining` |
| `money.channel_closed_unexpectedly` | Sync sees `Closed` or `ShuttingDown` not started by us | `payment_account_id`, `purpose`, `channel_id` |
| `money.channel_stale` | Sync sees `Stale` | `payment_account_id`, `channel_id` |
| `money.version_mismatch` | A node reports a version other than `FIBER_VERSION` | `payment_account_id` or `hub`, `version` |
| `money.treasury_low` | Treasury below `TREASURY_LOW_CKB` (edge triggered) | `balance` |
| `money.treasury_daily_limit` | `TREASURY_DAILY_LIMIT_CKB` reached | `spent_today` |
| `money.hub_onchain_low` | Hub on chain balance below the next tutor channel | `balance`, `needed` |
| `money.node_pool_low` | Pooled nodes below `NODE_POOL_MIN_SPARE` | `pooled` |
| `money.topup_failed` | A top up ends `failed` | `user_id`, `wallet_event_id`, `code` |
| `money.withdrawal_failed` | A withdrawal ends `failed` | `user_id`, `wallet_event_id`, `code` |
| `money.mismatch` | Mirrored and node balances disagree beyond one sync (FR-051) | `payment_account_id`, `mirrored`, `node` |
| `money.student_funds_returning` | A student's channel closed unexpectedly with a balance | `user_id`, `amount` |

## Audit entries (through 012)

| Action | Recorded data |
|---|---|
| `gateway.<rpc method>` (for example `gateway.send_payment`, `gateway.new_invoice`, `gateway.open_channel`, `gateway.settle_invoice`, `gateway.cancel_invoice`, the names in 012's audit catalogue) | node role, `pac_` id, related id (`ses_`, `bkg_`, `wev_`), `outcome`, `details.duration_ms` |
| `gateway.guard_refused` | guard code, related id |
| `money.account_assigned` | `pac_` id, `usr_` id, version |
| `money.activation_step` | `pac_` id, step, attempt, outcome |
| `money.channel_opened`, `money.channel_abandoned`, `money.channel_closed` | channel id, purpose, funding amount |
| `money.treasury_transfer` | purpose, amount, `tx_hash`, status |
| `money.topup`, `money.withdrawal`, `money.refill`, `money.demo_refill` | `wev_` id, amount, status |
| `money.operator_action` | operator id, action (`retry_activation`, `abandon_channel`), target |

Never recorded. Preimages, invoice strings, keys, passwords, full phone numbers.

## Analytics events (through 015)

| Event | Properties |
|---|---|
| `wallet_topup_started` | `amount_band` (`min`, `mid`, `max`) |
| `wallet_topup_completed` | `seconds_to_ready` |
| `wallet_topup_failed` | `code` |
| `wallet_withdrawal_completed` | `seconds_to_done` |
| `tutor_activation_completed` | `seconds_to_ready`, `attempt` |
