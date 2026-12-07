# Research: Money layer

Decisions recorded as Decision, Rationale, Alternatives considered. Fiber facts are checked against the v0.10.1 RPC reference and `docs/5. solution/04-fiber-integration-design.md`, `docs/1. all-hackathon-info/04-fiber-network-technical-brief.md` and `docs/_research/notes/B-fiber-technical.md`.

## R-001 Node provider and spike D1

- **Decision**: Define a `NodeProvider` interface (`claim(userId, role)`, `rpcEndpoint(account)`, `retire(account)`) and treat the Dakika hosted fnn option (option B) as the default adapter. Build the KeyWay adapter (option A) only if spike D1 on day 2 selects it, using the D1 criteria in `docs/7. build-steps/04-spikes-and-decisions.md` (ten server driven payments in a row without a human per payment).
- **Rationale**: Option B is fully under our control and matches the gateway design. The gateway contract (`docs/5. solution/03-system-architecture.md`) is the same for both, so the rest of the system does not care.
- **Alternatives considered**: Building both adapters fully (waste once D1 decides). Browser nodes with fiber-js (rejected in docs, COOP and COEP conflict with embedded calls and tabs sleep). fnn 0.11 hosted LSP (release candidate, rejected by the constitution).

## R-002 How Dakika hosted nodes are created (option B)

- **Decision**: An operator script on the VPS, `server/scripts/node-pool.sh`, creates user node containers ahead of time on the private `dakika-net` Docker network, each with its own random CKB key file (`ckb/key`, mode 600) and a random per node `FIBER_SECRET_KEY_PASSWORD` kept in a root only file beside the data directory. The script then runs `register-pool-node.ts`, which calls `node_info`, checks the version, and inserts a `payment_accounts` row with status `pooled`. The API assigns a node to a new user with `SELECT ... FOR UPDATE SKIP LOCKED LIMIT 1` on pooled rows. A pg-boss job raises an alert when spare pooled nodes fall below `NODE_POOL_MIN_SPARE`.
- **Rationale**: The API never needs the Docker socket (which is root equivalent) and never sees node keys. Assignment takes milliseconds, meeting the 60 second target (FR-006) and the 2 minute onboarding target. The pilot needs about 15 nodes, which an operator can create in advance.
- **Alternatives considered**: API creates containers through the Docker socket (root exposure). A Docker socket proxy limited to container endpoints (still lets the API launch arbitrary images, extra container). Storing encrypted keys in Postgres so the API can rebuild nodes (more secrets in more places, not needed while node data directories are backed up per the runbook).

## R-003 Key custody on testnet and the non custodial roadmap

- **Decision**: On testnet, Dakika custodies user node keys (option B) and says so on every wallet screen and in the real versus mocked table. Keys live only in node data volumes, protected by fnn with the per node password. The roadmap order is KeyWay signing (option A if mature), then the official fnn hosted LSP with `fiber-lsp-sdk` keeping channel signing keys on the device once stable, then browser nodes where cross origin isolation allows. `NodeProvider` and `FiberGateway` stay the same, and a non custodial provider returns payment requests that the device signs.
- **Rationale**: `docs/5. solution/06-security-trust-and-compliance.md` commits to stating custody openly and to the non custodial goal.
- **Alternatives considered**: Hiding custody behind "secure hosting" wording (dishonest, against principle III).

## R-004 Hub configuration and channels

- **Decision**: The hub runs as `dakika-hub` (`nervos/fiber:v0.10.1`, restart unless stopped, no published ports, it dials out to the public nodes, RPC on `dakika-net` only, per 001's topology and DR-040). `server/scripts/hub-connect-public.sh` connects to bottle and bracer by the TCP addresses in the technical brief and opens public channels of 1,000 CKB each (liquidity budget). Hub auto accept is configured so student channels (opened by students) are accepted without the hub contributing funds beyond what spike D1 shows is required for its reserve. Hub channels toward tutors are opened by the hub with `public: true` and `tlc_fee_proportional_millionths` set to `HUB_FEE_PPM` (hex `0x61a8`). Existing channels are corrected with `update_channel` if the fee is wrong.
- **Rationale**: Fiber charges the forwarding fee on the outbound channel, so the fee belongs on hub to tutor channels (RPC reference, `open_channel`). Public tutor channels are announced so routing from the student needs no hop hints.
- **Alternatives considered**: Private tutor channels with hop hints (more moving parts on every tick). One way channels toward tutors (private only, and tutors must pay back to the hub for withdrawals, which a one way channel forbids).

## R-005 Tutor on chain reserve

- **Decision**: Before the hub opens a channel toward a tutor, the treasury sends `TUTOR_ONCHAIN_RESERVE_CKB` to the tutor node's funding address, derived with CCC from `node_info.default_funding_lock_script`. Activation waits for the transaction to commit before opening the channel. Spike D1 confirms the exact need and the constant is adjusted in the constants table if it changes.
- **Rationale**: Each side of a v0.10 channel keeps a reserve of about 100 CKB, and the tutor contributes no funding (`docs/5. solution/04-fiber-integration-design.md` section B).
- **Alternatives considered**: Having tutors fund their own reserve (impossible without on ramps, and crypto vocabulary in onboarding).

## R-006 Readiness model and thresholds

- **Decision**: Readiness is computed, not stored freely. Stored fields are `readiness`, `readiness_since` and activation attempt counters, updated by the activation job and the sync job through one function `computeReadiness(account, channels, ratePerMinute)`. Rules. No activation requested gives `not_started`. Account not ready gives `provisioning`. Activation steps in progress give `activating`. Remaining inbound below `DEPOSIT_MINUTES` times the rate, or a retry after timeout, gives `delayed`. Remaining inbound below `TUTOR_INBOUND_LOW_MINUTES` times the rate gives `low_capacity`. Failed retry, version mismatch or stale channel gives `action_needed`. Otherwise `ready`.
- **Rationale**: One function keeps 005's copy, 007's preflight and 008's bookability consistent. With `TUTOR_INBOUND_CKB` of 3,000 CKB and the maximum testnet rate of 50 CKB a minute, a 30 minute threshold leaves room for one more full session while the refill channel confirms.
- **Alternatives considered**: A readiness boolean (cannot express "ready but refilling" or "operator needed"). A threshold in CKB (unfair to tutors with very different rates).

## R-007 Inbound liquidity refills

- **Decision**: Two refill paths. (1) Background refill. On `low_capacity`, the liquidity job opens one more hub channel of `TUTOR_INBOUND_CKB` toward the tutor, with at most one refill in flight per tutor and a check that the hub's on chain balance covers it. (2) Pay back refill. Withdrawals and 013's nightly demo refill call `refillTutorLiquidity`, which pays the tutor's balance to a hub invoice, moving capacity back to the hub's side of the existing channel.
- **Rationale**: Matches the liquidity budget and the "mock withdrawal refills hub liquidity" decision of 4 December. The background refill keeps tutors receiving even if they never withdraw.
- **Alternatives considered**: Circular rebalancing with `allow_self_payment` (needs spare outbound elsewhere on the hub, and the hub's other channels are student channels it does not fund). Splicing (not available in 0.10.1).

## R-008 Channel failure handling

- **Decision**: The sync job reads `list_channels` (with `only_pending: true` for opening channels and `include_closed: true` once a minute) on the hub and each user node. Opening states past `TUTOR_ACTIVATION_TIMEOUT_MINUTES` are abandoned with `abandon_channel` (allowed for channels not in Ready or Closed) and reopened once. Unexpected `Closed` triggers recomputation, reactivation for tutors and a notice for students. `Stale` raises an alert and blocks use. `failure_detail` is stored when present.
- **Rationale**: Issues 1560 and 1785 show channels stuck in opening states, issue 1791 shows force closes on short drops (B-fiber-technical section 8). The risk register (R3, R17) says open a fresh channel and abandon the stuck one.
- **Alternatives considered**: Waiting indefinitely (locks the tutor out), force closing stuck channels (impossible before they are ready, and costly after).

## R-009 Treasury transfers with CCC

- **Decision**: Use `@ckb-ccc/core` 1.24.0 with a private key signer from `TREASURY_PRIVATE_KEY` on the testnet client (`CKB_RPC_URL`). All transfers go through one pg-boss queue with concurrency 1. Each transfer row is written with an idempotency key before building. After signing, the transaction hash is stored before sending. On restart, rows in `submitted` are checked by hash (`getTransaction`) before any resend. A transfer is `committed` only when the transaction is committed on chain. Limits (`TOPUP_MAX_CKB`, `TOPUP_MAX_PER_DAY`, `TREASURY_DAILY_LIMIT_CKB`) are checked in the same transaction that inserts the row.
- **Rationale**: Serialising avoids two transactions spending the same live cells. Hash first recording prevents double sends after crashes. CCC amounts are `bigint` shannons, matching our money rule.
- **Alternatives considered**: Lumos (legacy). Parallel transfers with cell locking (complex, unnecessary at pilot volume).

## R-010 Mock top up channel sizing

- **Decision**: Treasury sends `amount + CHANNEL_RESERVE_CKB + ONCHAIN_CHANGE_BUFFER_CKB`, then the student opens a channel to the hub funded with `amount + CHANNEL_RESERVE_CKB` and `public: false`. Each top up opens a new channel (F06 acceptance criterion 5). Spendable equals `amount` once ready.
- **Rationale**: Section C of the Fiber design. Opening a new channel per top up avoids splicing, which 0.10.1 lacks.
- **Alternatives considered**: Closing and reopening a bigger channel (funds locked during close, slow). Keysend from the hub to the student (the student would need inbound capacity, and money truth would then rely on the hub's balance rather than the student's own funded channel).

## R-011 Balance computation and freshness

- **Decision**: Student available is the sum of `local_balance` over the student's `ChannelReady` channels with the hub. Held is the sum of `offered_tlc_balance` on the same channels (open deposits and in flight ticks). Tutor withdrawable is the sum of `local_balance` over `ChannelReady` channels from the hub. Inbound remaining is the sum of `remote_balance` on those channels. `GET /app/wallet` calls `list_channels` on the user node through the gateway, caching per account for 5 seconds, and falls back to the latest mirrored values with their timestamp if the node is unreachable. Spike D1 confirms whether `local_balance` already excludes the channel reserve.
- **Rationale**: Money truth lives in nodes (constitution I). The `Channel` type in the v0.10.1 RPC reference exposes exactly these four balance fields.
- **Alternatives considered**: Computing balances from database ticks (not money truth). Reading only the mirror (stale by up to a minute).

## R-012 Display conversion

- **Decision**: The formatter in `server/src/shared/money-display.ts` (006 content in 001's shared slot, DR-010) converts with exact rational arithmetic on `bigint`, and `client/lib/money.ts` only fetches rates and calls it. Rates are served by `GET /app/money/rates` as decimal strings (`usd_per_ckb` from `DEMO_USD_PER_CKB`, `kes_per_usd` from `DEMO_KES_PER_USD`), parsed into scaled integers. `toDisplay(shannons, currency)` computes `shannons × usd_per_ckb ÷ 10^8` (times `kes_per_usd` for KES) in integer minor units with round half up to 2 decimals, then formats with `Intl.NumberFormat` (`en-US` for USD, `en-KE` for KES). `fromDisplay(amount, currency)` reverses it and rounds half up to whole shannons. The server converts limits that are defined in USD (testnet rate bounds) to shannons once at startup in `config.ts`, which is limit derivation, not display. Wallet events store the rates in force (`rate_snapshot`) so history re-displays as it was.
- **Rationale**: Constitution II (v1.1.0) says display conversion happens only in the money formatter owned by 006, used by the client and by server rendered documents through 001's shared module. Integer arithmetic avoids float drift (non functional requirement on money correctness).
- **Alternatives considered**: Server side formatting (violates the rule). Floating point with `toFixed` (rounding errors).

## R-013 Gateway guards and idempotency

- **Decision**: `payInvoice` runs, in order, allow list check, `parse_invoice` on the payer node, payee pubkey equality, amount equality, currency equals `FIBER_CURRENCY`, invoice not expired, `amount + expectedFee ≤ remainingCap` when a cap is given (expected fee from the latest dry run, or `amount × STUDENT_MAX_FEE_RATE ÷ 1000` if none), then `get_payment` on the payer for the invoice's payment hash (return it if `Created`, `Inflight` or `Success`), then the caller's `precondition()` immediately before `send_payment`. Tick uniqueness by `(session_id, seq)` stays in 007's table. The gateway adds the payment hash check as a second line of defence.
- **Rationale**: Guards from section "Guards" of the Fiber design, with the precondition evaluated at the last moment so a pause between scheduling and sending is respected (G2).
- **Alternatives considered**: A gateway side payments table (duplicates 007 and 008 records). Checking the session state inside the gateway (couples the gateway to the session engine).

## R-014 Send queue and HTTP 429

- **Decision**: An in process mutex per payer account serialises `send_payment` calls. HTTP 429 triggers exponential backoff (250 ms doubling, up to 4 seconds, jitter) and counts toward the caller's retry budget. Polling of `get_payment` and `get_invoice` is not serialised but limited to one in flight per hash.
- **Rationale**: Issue 1742 (429 under concurrent payment load) and the failure matrix rule "never send ticks for the same node concurrently". The API runs as a single process on one VPS, so an in process lock is enough.
- **Alternatives considered**: Postgres advisory locks (needed only with several API processes, which is not the plan).

## R-015 Hold invoice cancel fallback (spike D3)

- **Decision**: `cancelHold` calls `cancel_invoice` and expects `Cancelled` for both `Open` and `Received` invoices, per the v0.10.1 source finding. The published v0.10.1 RPC reference says only `Open` invoices can be cancelled, so the fallback below is treated as likely until spike D3 proves otherwise. If D3 shows `Received` cannot be cancelled, `cancelHold` returns `cancel_unsupported` and 008 uses the fallback documented in A5 (settle, then pay a refund from the tutor's account to the student), which this feature supports through `createInvoice` on the student account and `payInvoice` from the tutor account with kind `transfer`.
- **Rationale**: Keeps G3 achievable either way and keeps the decision in 008, which owns deposits.
- **Alternatives considered**: Letting holds expire after 16 hours (locks funds, unacceptable for a no-show path).

## R-016 Front end patterns (Modern Web Guidance)

Guides retrieved on 2026-12-04 with `npx -y modern-web-guidance@latest retrieve <id>`.

- **Decision**: `forms` and `validate-input-after-interaction` for the amount and phone fields (`inputmode="decimal"` for amounts, `type="tel"` with `autocomplete="tel"` and `inputmode="tel"` for the phone, errors only after interaction, focus to the first invalid field, submit disabled only after a valid submit). `progress` for top up stages (native `<progress>` with value for the three stages and a text label in a `role="status"` element). `copy-button` for copying payment references. Preset amounts are radio buttons (2 to 5 options) styled as chips, per the selection control matrix in the `forms` guide.
- **Rationale**: Constitution principle V and the mid range Android target.
- **Alternatives considered**: A custom stepper component (more code, worse semantics).

## R-017 RUSD stretch (spike D5)

- **Decision**: Add a `currency` column (`CKB` or `RUSD`) to channels and money events. When `RUSD_ENABLED`, `open_channel` passes `funding_udt_type_script` with the RUSD script from the Fiber design, invoices and payments pass `udt_type_script`, and reserves use 181 CKB per side. The money module treats RUSD amounts as USD at 1:1 (no demo label for USD) and still labels KES as demo. RUSD channels are opened only for demo tutors and demo students, never by converting CKB channels.
- **Rationale**: F28 is a Could, and must not touch the CKB path.
- **Alternatives considered**: Converting everything to RUSD (public nodes give zero RUSD inbound and the faucet was failing on 4 December).

## R-018 Production rails (Later)

- **Decision**: Top up and withdrawal are each behind an interface (`TopUpRail`, `WithdrawalRail`) with one testnet implementation each. Production implementations call a licensed on ramp partner delivering stablecoin to the student's account, and a licensed VASP partner converting and paying M-Pesa (for example Kotani Pay or Yellow Card, to be approached). The treasury module is not loaded when `DAKIKA_ENV=mainnet`.
- **Rationale**: Compliance path in `docs/5. solution/06-security-trust-and-compliance.md`. Dakika stays a technology provider.
- **Alternatives considered**: Dakika holding fiat (needs a licence, rejected).

## R-019 Audit and log redaction

- **Decision**: Every gateway call writes an audit entry through 012 with method, node role, account id, related id, outcome code and duration. pino `redact` paths cover `params[*].payment_preimage`, `*.preimage`, `*.invoice`, `*.invoice_address`, `TREASURY_PRIVATE_KEY`, `FIBER_SECRET_KEY_PASSWORD` and `authorization`. Invoice strings are never logged because they can be paid by anyone who sees them.
- **Rationale**: Non functional requirement "every gateway call logged" and constitution VI.
- **Alternatives considered**: Logging full requests in debug mode (too easy to leave on).

## R-020 Readiness change signal for 007

- **Decision**: Publish `money.readiness_changed` as an internal event on 001's bus whenever tutor readiness changes or a student's ability to pay changes, written in the same transaction as the state change. 007 subscribes and raises `balance_restored` or fails preflight plainly.
- **Rationale**: 007's automatic resume (007/FR-017, 007/FR-109) must not depend on polling every few seconds, and DR-044 already classes `money.*` as internal signals that are never webhooks.
- **Alternatives considered**: 007 polling `getPayerStatus` every heartbeat (wasteful, adds load on nodes that already rate limit).

## R-021 Hub refill payments for demo accounts only (DR-046)

- **Decision**: Add payment kind `hub_refill`, allowed only on the hub, only one hop over an existing channel, only to a payee whose `payment_accounts.is_demo` is true and whom 013's `isDemoUser` confirms immediately before sending. `demoRefillStudent` and `demoReturnTutorBalance` are the only callers. Each refill is a `demo_refill` wallet event visible to operators.
- **Rationale**: 013 must keep demo balances alive through February without on chain transactions, while pilot accounts must never receive money from the hub (it would break G4 accounting and reconciliation).
- **Alternatives considered**: Treasury top ups for every refill (on chain cost and minutes of delay per refill). A separate refill node (more liquidity to manage).

## R-022 Building on 001's Fiber transport

- **Decision**: Use 001's `rpcCall`, `ALLOWED_METHODS`, `toHex` and `fromHex`, and `checkNode` and `isUsable` instead of 006 copies. 006 adds only the per role allow list, guards, queues, error mapping and business flows. `abandon_channel` and `shutdown_channel` are requested for 001's global list.
- **Rationale**: One owner per concern (DR-014 spirit). Duplicated hex or version code would drift.
- **Alternatives considered**: Keeping a 006 `rpc-client.ts` (two transports with different logging and redaction).

## R-023 Per node serialisation

- **Decision**: One in process queue per node for state changing calls, plus the existing per payer `send_payment` lock, with 429 backoff on any call.
- **Rationale**: 007 asked for per node single flight (fiber issue 1742). Ticks, preflight invoices and deposit invoices can hit the same tutor node at once.
- **Alternatives considered**: Serialising every call including reads (slows polling for no benefit).
