# Data model: Money layer

Entities owned by 006 per `docs/specs/README.md` (PaymentAccount, Channel, TreasuryTransfer, WalletEvent, BalanceSnapshot). Other features use them only through `MoneyService` and `FiberGateway`. Amounts are `bigint` shannons (`numeric(39,0)` where a Fiber `u128` could exceed `bigint`, otherwise `bigint` with Drizzle `{ mode: "bigint" }`). Times are UTC `timestamptz`.

Identifiers follow DR-001. Entities with a public id (`pac_`, `wev_`) use the prefixed id stored as `text` as the primary key. Internal rows that are never exposed (`channels`, `treasury_transfers`, `balance_snapshots`) use a `bigint` identity key. No table uses `uuid`.

## PaymentAccount (table `payment_accounts`)

Public id prefix `pac_`. One per user, plus one row for the hub.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | Primary key, `pac_` plus 22 random URL safe characters (001 `newId('pac')`) | |
| `user_id` | text | Unique where not null, references 004 `users.id` | Null for the hub and for pooled nodes |
| `role` | enum `hub`, `tutor`, `student` | Not null once assigned | Drives the gateway allow list |
| `provider` | enum `docker`, `keyway`, `forge` | Not null | From `NODE_PROVIDER` at creation (001 configuration values) |
| `node_ref` | text | Unique, not null | Container name (`fnn-u-<n>`) or KeyWay id |
| `rpc_url` | text | Not null for `hosted` | `http://fnn-u-<n>:8227` on `dakika-net`. Never returned by any API |
| `pubkey` | text | Unique, 66 hex characters | From `node_info.pubkey` |
| `p2p_address` | text | | Multiaddr on `dakika-net` used by the hub to connect |
| `funding_address` | text | | CKB testnet address derived from `default_funding_lock_script` |
| `fnn_version` | text | Must equal `FIBER_VERSION` to be `ready` | Last reported |
| `status` | enum `pooled`, `provisioning`, `ready`, `error`, `closing`, `closed` | Not null | See state machine |
| `status_reason` | text | Null or one of `version_mismatch`, `node_unreachable`, `pool_empty`, `stale_channel`, `operator` | Plain code for ops |
| `readiness` | enum `not_started`, `provisioning`, `activating`, `ready`, `low_capacity`, `delayed`, `action_needed` | Tutor rows only, default `not_started` | 006/FR-012 |
| `readiness_since` | timestamptz | | Time entering the current readiness |
| `activation_step` | enum `reserve`, `channel`, `route_check`, `done` | Tutor rows only | Resume point for the activation job |
| `activation_attempt` | smallint | 0 to 2 | 2 means the one retry was used |
| `activation_requested_at`, `activated_at` | timestamptz | | |
| `is_demo` | boolean | Default false | Copied from 013's marker (`isDemoUser`) at assignment. Demo tutors get `DEMO_TUTOR_INBOUND_CKB`. Gates `hub_refill` payments (FR-060), always re-checked with 013 before sending |
| `assigned_at`, `created_at`, `updated_at` | timestamptz | | |

Indexes. Unique on `user_id` where not null, unique on `pubkey`, unique on `node_ref`, partial index on `status = 'pooled'` for claiming, index on `(role, readiness)` for ops.

Secrets. No key material is stored in this table. Hosted node keys live in the node data directory (`/srv/dakika/fiber/users/<node_ref>/ckb/key`, mode 600) protected by the per node `FIBER_SECRET_KEY_PASSWORD` in a root only file on the host (research R-002).

### PaymentAccount status

```text
(script registers node) ─► pooled
pooled ─(claim on account.created)─► provisioning ─(version ok, hub peer connected)─► ready
provisioning ─(version mismatch | unreachable for 5 minutes)─► error
ready ─(unreachable 3 consecutive syncs)─► error ─(reachable and version ok)─► ready
ready ─(closePaymentAccount)─► closing ─(all channels Closed)─► closed
(no pooled node at claim) ─► account stays provisioning with status_reason pool_empty, retried each minute
```

`closed` nodes are retired and never returned to the pool.

### Tutor readiness

```text
not_started ─(activateTutor)─► provisioning ─(account ready)─► activating
activating ─(route check ok)─► ready
activating ─(timeout)─► delayed ─(reopen ok)─► ready
delayed ─(second timeout)─► action_needed ─(operator retry)─► activating
ready ─(inbound < TUTOR_INBOUND_LOW_MINUTES × rate)─► low_capacity ─(refill ready)─► ready
ready | low_capacity ─(inbound < DEPOSIT_MINUTES × rate | tutor channel closed)─► delayed
any ─(version mismatch | stale channel)─► action_needed
```

`accepting sessions and bookings` is true only in `ready` and `low_capacity`.

## Channel (table `channels`)

Internal, no public prefix. One row per Fiber channel the hub is part of.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | bigint | Primary key, generated always as identity | Internal, never exposed |
| `account_id` | text | References `payment_accounts.id`, not null | The non hub party, or the hub for public channels |
| `purpose` | enum `tutor_inbound`, `student_funding`, `hub_public` | Not null | |
| `counterparty_pubkey` | text | Not null | Hub pubkey for user channels, public node pubkey for `hub_public` |
| `temporary_channel_id` | text | Unique where not null | From `open_channel` |
| `channel_id` | text | Unique where not null | Final Fiber channel id once known |
| `funder` | enum `hub`, `user` | Not null | Hub funds tutor and public channels, students fund their own |
| `funding_amount` | numeric(39,0) | At least `MIN_CHANNEL_CKB` in shannons | |
| `currency` | enum `CKB`, `RUSD` | Default `CKB` | |
| `is_public` | boolean | Not null | |
| `fee_ppm` | integer | `HUB_FEE_PPM` for `tutor_inbound` | Hub side forwarding fee |
| `state` | text | One of Fiber's `ChannelState` names | Stored verbatim |
| `local_balance` | numeric(39,0) | | From `account_id`'s perspective |
| `remote_balance` | numeric(39,0) | | Hub side for user channels |
| `offered_tlc_balance` | numeric(39,0) | | Held outgoing (deposits, in flight ticks) |
| `received_tlc_balance` | numeric(39,0) | | Held incoming |
| `attempt` | smallint | 1 or 2 | Second attempt after an abandoned first |
| `wallet_event_id` | text | References `wallet_events.id` | Set for top up channels |
| `failure_detail` | text | | From Fiber when an open failed |
| `opened_at`, `ready_at`, `closed_at`, `abandoned_at`, `last_synced_at` | timestamptz | | |

Indexes. Unique on `channel_id`, unique on `temporary_channel_id`, index on `(account_id, state)`, index on `(purpose, state)`.

### Channel lifecycle

```text
requested ─(open_channel ok)─► NegotiatingFunding ─► ... ─► AwaitingChannelReady ─► ChannelReady
any opening state ─(TUTOR_ACTIVATION_TIMEOUT_MINUTES)─► abandoned (abandon_channel), attempt 2 opened
ChannelReady ─(unexpected)─► ShuttingDown | Closed ─► readiness and balances recomputed
any ─► Stale ─► blocked, operator alert
```

## TreasuryTransfer (table `treasury_transfers`)

Internal. Testnet only.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | bigint | Primary key, generated always as identity | Internal, never exposed |
| `purpose` | enum `hub_funding`, `tutor_reserve`, `student_topup` | Not null | |
| `to_account_id` | text | References `payment_accounts.id` | |
| `to_address` | text | Not null | Funding address at the time |
| `amount` | bigint | Greater than 0, at most `TOPUP_MAX_CKB` plus reserve and buffer for top ups | Shannons |
| `fee` | bigint | | On chain fee paid |
| `idempotency_key` | text | Unique, not null | For example `topup:<wev_id>` or `reserve:<pac_id>:<attempt>` |
| `tx_hash` | text | Unique where not null | Stored before sending |
| `status` | enum `queued`, `building`, `submitted`, `committed`, `failed` | Not null | |
| `error` | text | | Plain reason |
| `created_at`, `submitted_at`, `committed_at` | timestamptz | | |

Indexes. Unique on `idempotency_key`, unique on `tx_hash`, index on `(status, created_at)`, index on `created_at` for daily limit sums.

### Transfer lifecycle

```text
queued ─► building ─(signed, tx_hash stored)─► submitted ─(committed on chain)─► committed
building ─(insufficient funds | limit)─► failed
submitted ─(rejected or not found after resubmission check)─► failed
```

On restart, `submitted` rows are looked up by `tx_hash` before anything else happens.

## WalletEvent (table `wallet_events`)

Public id prefix `wev_` (requested addition to the identifier table).

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | Primary key, `wev_` plus 22 random URL safe characters (001 `newId('wev')`) | |
| `user_id` | text | References 004 `users.id`, not null | |
| `account_id` | text | References `payment_accounts.id`, not null | |
| `kind` | enum `topup`, `withdrawal`, `refill`, `demo_refill` | Not null | `refill` (tutor to hub) and `demo_refill` (hub to a demo account, FR-060) are visible to operators only |
| `amount` | bigint | Greater than 0 | Shannons |
| `currency` | enum `CKB`, `RUSD` | Default `CKB` | |
| `status` | enum `pending`, `done`, `failed` | Not null | |
| `stage` | enum `sending`, `confirming`, `opening`, `paying`, `done`, `failed` | Not null | Top up uses the first three, withdrawal and refill use `paying` |
| `mock` | boolean | Not null, true on testnet | |
| `rate_snapshot` | jsonb | `{ "usd_per_ckb": "0.01", "kes_per_usd": "129" }` | For faithful history display |
| `phone_masked` | text | Withdrawals only, for example `+254 7•• ••• 123` | Full number never stored |
| `treasury_transfer_id` | bigint | References `treasury_transfers.id`, top ups only | |
| `payment_hash` | text | Withdrawals and refills | Payment reference |
| `failure_code` | text | | Plain code |
| `idempotency_key` | text | Unique per user where not null | From the `Idempotency-Key` header |
| `created_at`, `completed_at` | timestamptz | | |

Indexes. `(user_id, created_at desc)` for history, unique `(user_id, idempotency_key)`, partial unique index on `(user_id) where kind = 'topup' and status = 'pending'` (one top up in progress per student, FR-027), index on `(user_id, kind, created_at)` for the daily count.

### Top up lifecycle

```text
pending/sending ─(treasury committed)─► pending/confirming ─(open_channel sent)─► pending/opening ─(ChannelReady)─► done/done
any pending ─(retries exhausted | timeout)─► failed/failed
```

`confirming` covers waiting for the on chain commit. `opening` covers channel negotiation and confirmation.

### Withdrawal and refill lifecycle

```text
pending/paying ─(payment Success)─► done/done
pending/paying ─(payment Failed after retries)─► failed/failed
```

## BalanceSnapshot (table `balance_snapshots`)

Internal. Written by the sync job only when a value changes, and by money operations after they finish.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | bigserial | Primary key | |
| `account_id` | text | References `payment_accounts.id` | |
| `spendable` | numeric(39,0) | | Student available or tutor withdrawable |
| `held` | numeric(39,0) | | Sum of offered TLC balances |
| `inbound_remaining` | numeric(39,0) | | Tutor rows, hub side capacity |
| `ready_channels` | smallint | | |
| `source` | enum `sync`, `operation`, `on_demand` | | |
| `cause_ref` | text | | Related `wev_`, `ses_` or `bkg_` when known |
| `taken_at` | timestamptz | | |

Indexes. `(account_id, taken_at desc)`. Retention 90 days, then one per account per day.

## Relationships

```text
User (004) 1 ── 1 PaymentAccount 1 ── * Channel
PaymentAccount 1 ── * WalletEvent ── 0..1 TreasuryTransfer
PaymentAccount 1 ── * BalanceSnapshot
Tick (007), Deposit (008) ── reference PaymentAccount pubkeys and payment hashes, owned by their features
```

## Validation rules from requirements

| Rule | Source |
|---|---|
| Node version equals `FIBER_VERSION` before `ready` | FR-003 |
| Channel funding at least `MIN_CHANNEL_CKB` | FR-017 |
| Top up amount between `MIN_CHANNEL_CKB` and `TOPUP_MAX_CKB`, at most `TOPUP_MAX_PER_DAY` per student per UTC day | FR-023, FR-025 |
| Treasury daily outflow at most `TREASURY_DAILY_LIMIT_CKB` | FR-023 |
| Withdrawal greater than 0 and at most withdrawable | FR-034 |
| Phone matches `^(?:\+254|0)(7|1)\d{8}$` after removing spaces | FR-035 |
| `hub_refill` payee account has `is_demo` true and 013 confirms the user is a demo account | FR-060 |
| One pending top up per student | FR-027 |
| `fee_ppm = HUB_FEE_PPM` on `tutor_inbound` | FR-009 |
