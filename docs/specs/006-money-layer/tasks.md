---

description: "Task list for the money layer (006)"
---

# Tasks: Money layer

**Input**: Design documents from `/specs/006-money-layer/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required by constitution principle IV for money logic, guards, state machines and treasury safety. Each such task is written before its implementation and must fail first. Fiber integration tests run on fiber-forge (`pnpm test:fiber`).

**Organization**: Grouped by user story. US1, US2, US3 and US4 are all P1. Their phases follow the hackathon day plan (activation day 2 to 3, gateway day 3, top up day 5, balances day 7) rather than story number.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 to US10 from spec.md

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create `server/src/fiber/` and `server/src/wallet/` with the files listed in plan.md, and make `server/src/fiber/index.ts` export only the gateway, provider and types
- [ ] T002 [P] Add the 006 constants from `docs/specs/constants.md` (`TUTOR_ACTIVATION_TIMEOUT_MINUTES`, `TOPUP_MAX_PER_DAY`, `TOPUP_MAX_CKB`, `TREASURY_LOW_CKB`, `TREASURY_DAILY_LIMIT_CKB`, `TUTOR_INBOUND_LOW_MINUTES`, `CHANNEL_RESERVE_CKB`, `ONCHAIN_CHANGE_BUFFER_CKB`, `NODE_POOL_MIN_SPARE`, `DEMO_KES_PER_USD`, `DEMO_USD_PER_CKB`, `TUTOR_INBOUND_CKB`, `TUTOR_ONCHAIN_RESERVE_CKB`, `HUB_FEE_PPM`, `MIN_CHANNEL_CKB`, `STUDENT_MAX_FEE_RATE`), read `TICK_PAYMENT_TIMEOUT_SECONDS` (007) and `DEMO_TUTOR_INBOUND_CKB` (013), use 001's `DAKIKA_ENV` and `FIBER_CURRENCY`, and add `RUSD_ENABLED` (requested for the registry) to `server/src/config.ts` and `server/.env.example`, validated at startup, with shannon values derived once (coordinate with 001)
- [ ] T003 [P] Add the `dakika-hub` service and the external `dakika-net` network to `server/infra/docker-compose.yml`, with no published ports per 001's topology and DR-040 (coordinate with 001)
- [ ] T004 [P] Write the user node config template (RPC on `0.0.0.0:8227` inside `dakika-net` only, auto accept settings, testnet chain) in `server/infra/fiber/user-node-config.yml`
- [ ] T005 [P] Add an ESLint `no-restricted-imports` rule that forbids importing 001's `server/src/fiber/rpc.ts` outside `server/src/fiber/` in `server/eslint.config.js` (file owned by 001)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Tables, the RPC client, hex conversion, error mapping, the node provider and the display money module. Every story needs these.

- [ ] T006 Define `payment_accounts`, `channels`, `treasury_transfers`, `wallet_events` and `balance_snapshots` with every field, enum, index and partial unique index in data-model.md in `server/src/db/schema/money.ts`
- [ ] T007 Generate the migration (including the one pending top up per student partial unique index) in `server/src/db/migrations/`
- [ ] T008 [P] Add the Fiber design worked examples (`0x9502f900`, `0x5d21dba00`) and `u128` bounds to 001's hex tests in `server/test/unit/fiber/hex.test.ts` (coordinate with 001, which owns `hex.ts`)
- [ ] T009 [P] Use 001's `toHex` and `fromHex` from `server/src/fiber/hex.ts` everywhere in the gateway, with no 006 copy, and confirm T008 passes
- [ ] T010 [P] Write zod schemas for the responses of every method 006 uses from the v0.10.1 RPC reference and register the node URL resolver (`setNodeUrlResolver`) for 001's `rpcCall`, with HTTP 429 surfaced as `rate_limited`, in `server/src/fiber/rpc-schemas.ts` and `server/src/fiber/node-provider/index.ts`
- [ ] T011 [P] Unit tests for Fiber error mapping (each row of the gateway.md error table) in `server/test/unit/fiber/errors.test.ts`, then implement `GatewayError` and `mapFiberError` in `server/src/fiber/errors.ts`
- [ ] T012 [P] Unit tests for the allow list by role (each row of the gateway.md allow list, including target pubkey checks for `connect_peer` and `open_channel`) in `server/test/unit/fiber/allow-list.test.ts`, then implement `server/src/fiber/allow-list.ts`
- [ ] T013 [P] Unit tests for the per payer send queue and the per node queue for state changing calls (serial sends, serial `new_invoice` on one node, 429 backoff with 250 ms doubling to 4 seconds on any call, independent payers and nodes in parallel) in `server/test/unit/fiber/send-queue.test.ts`, then implement `server/src/fiber/send-queue.ts` (FR-046)
- [ ] T014 Define the `NodeProvider` interface and selection by `NODE_PROVIDER` in `server/src/fiber/node-provider/index.ts`
- [ ] T015 Implement the hosted pool adapter (`claim` with `FOR UPDATE SKIP LOCKED`, `rpcEndpoint`, `retire`) in `server/src/fiber/node-provider/hosted-pool.ts`
- [ ] T016 [P] Write `server/scripts/node-pool.sh` (create N containers from `nervos/fiber:v0.10.1` on `dakika-net`, random key file mode 600, random per node password in a root only file, restart unless stopped) and `server/scripts/register-pool-node.ts` (`node_info`, version check against `FIBER_VERSION`, funding address via CCC, insert `pooled` row)
- [ ] T017 Implement `nodeInfo` and call 001's `checkNode` for the hub and every non closed account at startup and at assignment, refusing payments when `isUsable` is false and emitting `money.version_mismatch`, in `server/src/fiber/gateway.ts` and `server/src/wallet/accounts.ts` (FR-003)
- [ ] T018 [P] Configure pino redaction paths from research R-019 and an audit wrapper that records every gateway call through 012's `record(tx, entry)` with action `gateway.<rpc method>`, `outcome` and `details.duration_ms` in `server/src/fiber/gateway.ts` (FR-048)
- [ ] T019 [P] Unit and property tests for `toDisplay`, `fromDisplay` (half up and down), `formatMoney`, `defaultDisplayCurrency` (tutor KES, student USD, anonymous by time zone), rounding half up to 2 decimals, KES via USD, summing in shannons before converting, and RUSD at 1:1 in `server/test/unit/shared/money-display.test.ts` (FR-033, FR-063)
- [ ] T020 [P] Implement the formatter in `server/src/shared/money-display.ts` (001's slot, DR-010) so T019 passes, the thin wrapper `client/lib/money.ts` that fetches `GET /app/money/rates` and calls it, and `GET /app/money/rates` in `server/src/wallet/rates.ts` and `server/src/wallet/routes.ts`
- [ ] T021 [P] Implement the in memory `MoneyService` test double with `setReadiness`, `setBalance` and `emitReadinessChanged`, injected through the service factory in tests (no environment flag), in `server/src/wallet/fake.ts` (unblocks 005, 007, 008, 009, 013)
- [ ] T022 Run spike D1 (option B and option A per `docs/7. build-steps/04-spikes-and-decisions.md`, including the reserve check for `TUTOR_ONCHAIN_RESERVE_CKB` and whether `local_balance` excludes the reserve) and record the result in that file. If KeyWay wins, do T082 below

- [ ] T082 (only if D1 selects KeyWay) Implement the KeyWay adapter behind the same interface in `server/src/fiber/node-provider/keyway.ts`, and raise the 004 sign in question in the pull request

**Checkpoint**: Tables migrated, RPC reachable through a guarded client, a pooled node can be claimed, display conversion exact.

---

## Phase 3: User Story 1 - A tutor's payment account becomes ready to get paid (Priority: P1) 🎯 MVP

**Goal**: Accounts on sign up and tutor activation with readiness (FR-001 to FR-012, FR-017, FR-018, FR-052 `tutor.ready`).

**Independent Test**: quickstart.md Scenarios 1 to 4.

### Tests for User Story 1

- [ ] T023 [P] [US1] Unit tests for `computeReadiness` covering every transition in data-model.md Tutor readiness, using `TUTOR_INBOUND_LOW_MINUTES` and `DEPOSIT_MINUTES` thresholds at the minimum and maximum testnet rates, in `server/test/unit/wallet/readiness.test.ts`
- [ ] T024 [P] [US1] Unit tests for the activation state machine (resume from each `activation_step`, idempotent second call, timeout to `delayed`, second timeout to `action_needed`, version mismatch) with a fake gateway in `server/test/unit/wallet/activation.test.ts`
- [ ] T025 [P] [US1] Fiber integration test for full activation on fiber-forge (reserve transfer mocked locally, channel with fee `0x61a8`, dry run, one `tutor.ready`) in `server/test/integration/fiber/activation.test.ts`

### Implementation for User Story 1

- [ ] T026 [US1] Implement `ensurePaymentAccount` on `account.created` (claim, version check, hub `connect_peer`, status `ready`, `pool_empty` handling and retry each minute) in `server/src/wallet/accounts.ts`
- [ ] T027 [US1] Implement channel helpers `connectPeer`, `openChannel` (enforcing `MIN_CHANNEL_CKB` and allow list targets), `listChannels`, `abandonChannel`, `updateChannelFee` in `server/src/fiber/channels.ts`
- [ ] T028 [US1] Implement `computeReadiness` in `server/src/wallet/readiness.ts` so T023 passes
- [ ] T029 [US1] Implement `activateTutor` as a pg-boss job with steps `reserve`, `channel`, `route_check`, `done` (reserve transfer through T047 when available, a direct treasury call before then), `TUTOR_INBOUND_CKB` or `DEMO_TUTOR_INBOUND_CKB` for demo tutors, `HUB_FEE_PPM`, route check retries on `route_not_found`, timeout handling and one abandon and reopen, in `server/src/wallet/activation.ts` so T024 passes
- [ ] T030 [US1] Implement `getReadiness` and `GET /app/payment-account` in `server/src/wallet/service.ts` and `server/src/wallet/routes.ts`
- [ ] T031 [US1] Emit `tutor.ready` with an idempotent event id and the internal signal `money.tutor_action_needed` in `server/src/wallet/events.ts`
- [ ] T032 [US1] Write `server/scripts/hub-connect-public.sh` (connect bottle and bracer, open 1,000 CKB public channels, poll until `ChannelReady`) and verify the hub fee on tutor channels with `update_channel` when wrong
- [ ] T033 [US1] Run spike D2 (hub routing fee with `max_fee_rate` `STUDENT_MAX_FEE_RATE`) and record the result in `docs/7. build-steps/04-spikes-and-decisions.md`. If it fails, notify 007 to switch to the fee invoice fallback (FR-009)

**Checkpoint**: "Signing up as a tutor automatically produces a ready tutor node with inbound" (day 3 done criterion).

---

## Phase 4: User Story 3 - Every payment is guarded (Priority: P1)

**Goal**: The full `FiberGateway` for 007 and 008 (FR-040 to FR-047).

**Independent Test**: quickstart.md Scenario 6 and the guard test matrix.

### Tests for User Story 3

- [ ] T034 [P] [US3] Unit tests for every row of the guard test matrix in `contracts/gateway.md` with a fake RPC client asserting that `send_payment` is never called on refusal, in `server/test/unit/fiber/guards.test.ts`
- [ ] T035 [P] [US3] Fiber integration test for a tick through the hub (invoice, dry run fee, pay, `Success` and `Paid`, fee equals `HUB_FEE_PPM` of the amount, duplicate call returns `reused`) in `server/test/integration/fiber/tick.test.ts`
- [ ] T036 [P] [US3] Fiber integration test for hold invoices (create with caller hash and `HOLD_FINAL_EXPIRY_MS`, pay kind `deposit` without timeout and with `TLC_EXPIRY_LIMIT_MS`, `Received` and `Inflight`, settle to `Paid`, a second one cancelled while `Received` to `Cancelled` with balance restored) in `server/test/integration/fiber/hold.test.ts`

### Implementation for User Story 3

- [ ] T037 [US3] Implement the guard pipeline in the order of `contracts/gateway.md` in `server/src/fiber/guards.ts` so T034 passes
- [ ] T038 [US3] Implement `createInvoice`, `createHoldInvoice` (always `sha256` and `HOLD_FINAL_EXPIRY_MS`), `dryRun`, `payInvoice` with per kind options and the send queue, `paymentStatus`, `invoiceStatus`, `settleHold`, `cancelHold` (returning `cancel_unsupported` when refused) in `server/src/fiber/gateway.ts` so T035 and T036 pass
- [ ] T039 [US3] Implement `getAccountForUser` and `getPayerStatus` on `MoneyService` for 007 and 008 in `server/src/wallet/service.ts`
- [ ] T040 [US3] Run spike D3 (cancel while `Received`) with T036 on testnet and record it in `docs/7. build-steps/04-spikes-and-decisions.md`. If it fails, tell 008 to use the refund fallback in research R-015

**Checkpoint**: 007 can build ticks and 008 can build deposits on the real gateway.

---

## Phase 5: User Story 2 - A student adds money (Priority: P1)

**Goal**: Treasury and mock top up with stages, limits and idempotency (FR-021 to FR-028).

**Independent Test**: quickstart.md Scenarios 5 and 11.

### Tests for User Story 2

- [ ] T041 [P] [US2] Unit tests for treasury limits (`TOPUP_MAX_CKB`, `TOPUP_MAX_PER_DAY` in UTC days, `TREASURY_DAILY_LIMIT_CKB`), idempotency keys, and restart recovery of `submitted` transfers by `tx_hash` without resend, in `server/test/unit/wallet/treasury.test.ts`
- [ ] T042 [P] [US2] Unit tests for the top up state machine (stages, one pending per student, failure keeps delivered funds for reuse, idempotent POST) in `server/test/unit/wallet/topup.test.ts`
- [ ] T043 [P] [US2] Fiber integration test for a top up on fiber-forge (on chain funding step stubbed by the forge faucet, private channel to the hub, `available` equals amount, `topup.completed` once) in `server/test/integration/fiber/topup.test.ts`

### Implementation for User Story 2

- [ ] T044 [US2] Implement the treasury with `@ckb-ccc/core` (signer from `TREASURY_PRIVATE_KEY`, concurrency 1 queue, hash stored before send, commit wait, restart recovery, low balance and daily limit signals, never loaded when `DAKIKA_ENV=mainnet`) in `server/src/wallet/treasury.ts` so T041 passes
- [ ] T045 [US2] Implement the top up flow (`amount + CHANNEL_RESERVE_CKB + ONCHAIN_CHANGE_BUFFER_CKB` transfer, student `open_channel` to the hub with `amount + CHANNEL_RESERVE_CKB` and `public: false`, stage updates, timeout using `TUTOR_ACTIVATION_TIMEOUT_MINUTES`, `topup.completed`, `money.topup_failed`) in `server/src/wallet/topup.ts` so T042 passes
- [ ] T046 [US2] Implement `POST /app/wallet/topups` (Idempotency-Key required, role student, rate limit 10 a minute) and `GET /app/wallet/topups/{wev_id}` in `server/src/wallet/routes.ts`
- [ ] T047 [US2] Switch activation's reserve step to the treasury queue (`purpose: tutor_reserve`) in `server/src/wallet/activation.ts`
- [ ] T048 [P] [US2] Build `AmountField` (display currency input with `inputmode="decimal"`, converting through `client/lib/money.ts`, bounds help text) in `client/components/money/amount-field.tsx`
- [ ] T049 [P] [US2] Build `ProgressStages` (native `<progress max="3">`, text stage in `role="status"`) in `client/components/money/progress-stages.tsx`
- [ ] T050 [US2] Build `/wallet/add` (testnet banner, preset radio chips, custom amount, limit line, confirm with idempotency key created on mount, progress view surviving reload, `return_to` support, error copy) in `client/app/wallet/add/page.tsx` and `client/lib/api/wallet.ts`

**Checkpoint**: Day 5 done criterion. A student can fund a real testnet channel and a full session can run.

---

## Phase 6: User Story 4 - See my balance in my currency (Priority: P1)

**Goal**: Live balances with freshness and fallback, and the wallet home (FR-030 to FR-033, FR-049).

**Independent Test**: quickstart.md Scenario 7.

- [ ] T051 [P] [US4] Unit tests for balance computation (available, held, withdrawable, inbound remaining from channel fields, only `ChannelReady` counted, 5 second cache, fallback to the mirror with `live: false`) in `server/test/unit/wallet/balances.test.ts`
- [ ] T052 [US4] Implement `getBalance` in `server/src/wallet/balances.ts` so T051 passes, and `GET /app/wallet` in `server/src/wallet/routes.ts`
- [ ] T053 [US4] Implement the channel sync job (every minute, hub and every account, `only_pending` and `include_closed` reads, update `channels`, write `balance_snapshots` on change) in `server/src/wallet/sync.ts` and register it in `server/src/wallet/jobs.ts`
- [ ] T054 [P] [US4] Build `BalanceCard` with demo rate label and stale notice in `client/components/money/balance-card.tsx`
- [ ] T055 [US4] Build `/wallet` (role aware heading and actions, balance card, history placeholder) in `client/app/wallet/page.tsx`

---

## Phase 7: User Story 5 - A tutor withdraws to M-Pesa (Priority: P2)

**Goal**: Mock withdrawal that refills hub liquidity (FR-016, FR-034 to FR-036).

**Independent Test**: quickstart.md Scenario 8.

- [ ] T056 [P] [US5] Unit tests for phone validation and masking (`+2547`, `+2541`, `07`, `01`, spaces, rejects landlines and short numbers) and amount rules (`all`, above available, zero) in `server/test/unit/wallet/withdraw.test.ts`
- [ ] T057 [P] [US5] Fiber integration test for a withdrawal (hub invoice, tutor pays kind `transfer` with payee the hub, balances move as expected, `withdrawal.completed` once) in `server/test/integration/fiber/withdraw.test.ts`
- [ ] T058 [US5] Implement `refillTutorLiquidity` and the withdrawal flow in `server/src/wallet/liquidity.ts` and `server/src/wallet/withdraw.ts` so T056 and T057 pass
- [ ] T059 [US5] Implement `POST /app/wallet/withdrawals` and `GET /app/wallet/withdrawals/{wev_id}` in `server/src/wallet/routes.ts`
- [ ] T060 [US5] Build `/wallet/withdraw` (testnet banner, available, amount with Withdraw all, phone field with `type="tel"`, success with masked phone and "(simulated)", failure copy) in `client/app/wallet/withdraw/page.tsx`

---

## Phase 8: User Story 6 - The hub and liquidity stay healthy (Priority: P2)

**Goal**: Low capacity refills, channel failure handling, treasury and pool alerts, operator read models (FR-014, FR-015, FR-018 to FR-020, FR-024, FR-051).

**Independent Test**: quickstart.md Scenarios 9 and 10, and Scenario 11 steps 2 and 3.

- [ ] T061 [P] [US6] Unit tests for low capacity detection and refill rules (one refill in flight per tutor, hub on chain check, `delayed` below deposit coverage) in `server/test/unit/wallet/liquidity.test.ts`
- [ ] T062 [US6] Implement background refill channels in `server/src/wallet/liquidity.ts` triggered from the sync job, so T061 passes
- [ ] T063 [US6] Handle unexpected `Closed`, `ShuttingDown` and `Stale` in `server/src/wallet/sync.ts` (recompute, reactivate tutors, student notice signal, block stale)
- [ ] T064 [US6] Implement the mismatch signal (mirrored versus node balance beyond one sync without an explaining operation) in `server/src/wallet/sync.ts`
- [ ] T065 [US6] Implement the pool low check and the hub on chain low check as pg-boss schedules in `server/src/wallet/jobs.ts`
- [ ] T066 [US6] Implement `hubStatus`, `paymentAccounts`, `tutorLiquidity`, `treasuryBalance`, `retryActivation` and `abandonStuckChannel` for 012 in the shapes of 012's `contracts/owner-read-services.md` in `server/src/wallet/service.ts` (FR-062)

---

## Phase 9: User Story 7 - See my money history (Priority: P3)

**Goal**: Paginated history of top ups and withdrawals (FR-038, FR-039).

**Independent Test**: quickstart.md Scenario 8 step 1 and Scenario 5 history.

- [ ] T067 [US7] Implement `GET /app/wallet/events` with cursor pagination and refills hidden from users in `server/src/wallet/routes.ts`
- [ ] T068 [US7] Build `WalletHistory` (status words and icons, amounts with `rate_snapshot`, copyable payment reference, Show more) in `client/components/money/wallet-history.tsx` and mount it in `client/app/wallet/page.tsx`

---

## Phase 10: User Story 9 - Know who holds my money (Priority: P3)

**Goal**: Custody and testnet labels on every wallet screen (FR-056, FR-057).

**Independent Test**: Open each wallet route and check the banner, custody note and link.

- [ ] T069 [US9] Build `CustodyNote` and mount it with the shared testnet banner on `/wallet`, `/wallet/add` and `/wallet/withdraw` in `client/components/money/custody-note.tsx`
- [ ] T070 [US9] Add rows for custodial hosting, mock top up, mock withdrawal and demo rate to the real versus mocked content used by `/demo-status` (coordinate with 013, which owns the page)

---

## Phase 11: User Story 8 - Pay in a stable dollar (Priority: P4, Stretch)

**Goal**: RUSD channels, invoices and payments behind `RUSD_ENABLED` (FR-053). Only if spike D5 on day 7 says RUSD is in hand.

- [ ] T071 [US8] Record spike D5 in `docs/7. build-steps/04-spikes-and-decisions.md`. Stop here if RUSD is not available
- [ ] T072 [US8] Pass `funding_udt_type_script` and `udt_type_script` with the RUSD script, use the 181 CKB reserve, and carry `currency` `RUSD` in `server/src/fiber/channels.ts`, `server/src/fiber/gateway.ts` and `server/src/wallet/topup.ts`
- [ ] T073 [US8] Fiber integration test for an RUSD tick in `server/test/integration/fiber/rusd.test.ts`

---

## Phase 12: User Story 10 - Real money rails and self custody (Priority: P5, Later)

- [ ] T074 [US10] (Later) Introduce `TopUpRail` and `WithdrawalRail` interfaces with the testnet implementations moved behind them in `server/src/wallet/rails.ts`
- [ ] T075 [US10] (Later) Partner on ramp and VASP off ramp implementations, and a non custodial `NodeProvider` (KeyWay signing or fnn hosted LSP with `fiber-lsp-sdk`) in `server/src/fiber/node-provider/`

---

## Phase 13: Polish & Cross-Cutting Concerns

- [ ] T076 Implement `closePaymentAccount` (refuse with `balance_not_empty` or `open_obligations`, cooperative `shutdown_channel`, retire the node) for 004 in `server/src/wallet/accounts.ts` (FR-054)
- [ ] T077 [P] Playwright test for add money and withdraw at 360 px including keyboard only and announced stages in `client/tests/e2e/wallet.spec.ts`
- [ ] T078 [P] Copy review of all `wallet.*` strings in `client/messages/en.json` against the banned word list, including the DR-037 banner text
- [ ] T079 [P] Log and response scan for preimages, invoices, keys and full phone numbers (quickstart Scenario 12) and fix any leak
- [ ] T080 External port scan of the VPS and record the result in the pull request
- [ ] T081 Run every quickstart.md scenario on the hosted testnet stack and record timings for SC-001 and SC-002

---

## Phase 14: Alignment additions (appended 4 December 2026 after the consistency review)

Appended with new ids so existing ids stay stable. Each lands in the phase named in brackets.

- [ ] T083 [US3] Implement `cancelInvoice(payee, paymentHash)` (`get_invoice`, then `cancel_invoice` only when `Open`, idempotent on `Cancelled`, `Expired` and `Paid`) with a unit test in `server/src/fiber/gateway.ts` and `server/test/unit/fiber/guards.test.ts` (FR-041, FR-045, Phase 4)
- [ ] T084 [US3] Add guard steps 5a (invoice expiry) and 5b (`hub_refill` payee is a demo account, re-checked with 013 `isDemoUser`) and their matrix rows to `server/src/fiber/guards.ts` and `server/test/unit/fiber/guards.test.ts` (FR-042, FR-060, Phase 4)
- [ ] T085 [US1] Emit `money.readiness_changed` in the transaction of every tutor readiness change and every student `can_pay` or reachability change, with a unit test, in `server/src/wallet/events.ts`, `server/src/wallet/readiness.ts` and `server/test/unit/wallet/readiness.test.ts` (FR-059, Phase 3)
- [ ] T086 [US3] Implement `canReceive(tutorUserId, amount)` from the mirrored inbound capacity with a live read fallback, and `ready` on `getAccountForUser`, in `server/src/wallet/service.ts` (FR-013, Phase 4)
- [ ] T087 [US2] Call 013 `assertNotDemo(usrId, 'mock_topup')` before creating a top up and map it to `403 permission / demo_topup_disabled` in `server/src/wallet/routes.ts` (FR-025, Phase 5)
- [ ] T088 [US6] Implement the 013 demo services (`ensureTutorReady`, `ensureStudentFunded`, `spendableBalance`, `demoReturnTutorBalance`, `demoRefillStudent` with kind `hub_refill`, `dryRunRoute`, `invoiceStatusForTutor`) recording `demo_refill` wallet events in `server/src/wallet/demo.ts` (FR-060, FR-061, Phase 8)
- [ ] T089 [P] [US6] Fiber integration test that `demoRefillStudent` pays a demo student over the existing channel and is refused for a pilot student before any `send_payment` in `server/test/integration/fiber/demo-refill.test.ts` (FR-060, Phase 8)
- [ ] T090 [US4] Read the display currency from 004's User in `GET /app/wallet` callers and default it with `defaultDisplayCurrency` in `client/lib/money.ts` (FR-063, Phase 6)
- [ ] T091 Request `abandon_channel` and `shutdown_channel` in 001's `ALLOWED_METHODS` in `server/src/fiber/allowlist.ts` with a pull request that names FR-011 and FR-054 (coordinate with 001, Phase 2)

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup needs 001's scaffold and the VPS from `docs/7. build-steps/01-environment-setup.md`.
- Foundational blocks everything. T022 (spike D1) gates T015 versus T082.
- US1 needs Foundational and 004's `account.created`. 005 publish calls `activateTutor`.
- US3 needs US1 (an activated tutor and the hub) for its integration tests. Unit tests can start with Foundational.
- US2 needs US1's accounts and the treasury. US1's reserve step switches to the treasury queue in T047.
- US4 needs US2 or US1 for real balances. The money module (T020) is already in Foundational.
- US5 needs US3 (transfers) and US4 (withdrawable balance).
- US6 needs US4's sync job.
- US7 needs US2 and US5 events.
- US9 is independent after Foundational.
- US8 depends on spike D5 and US3.

### Story dependency graph

```text
Setup ─► Foundational (D1) ─► US1 (D2) ─► US3 (D3) ─► US2 ─► US4 ─┬─► US5 ─► US7
                                                                  └─► US6
Foundational ─► US9
US3 ─► US8 (only if D5)
US10 Later
```

### Requirement traceability

| Requirements | Tasks |
|---|---|
| FR-001, FR-002, FR-006, FR-007 | T014, T015, T016, T022, T082, T026 |
| FR-003 | T016, T017 |
| FR-004, FR-005 | T003, T004, T016, T079, T080 |
| FR-008, FR-009 | T032, T033, T027 |
| FR-010, FR-011, FR-012 | T023, T024, T025, T028, T029, T030, T031 |
| FR-013 | T039 |
| FR-014, FR-015 | T061, T062 |
| FR-016 | T058 |
| FR-017 | T027 |
| FR-018, FR-019, FR-020 | T029, T063 |
| FR-021, FR-022, FR-023, FR-024 | T041, T044, T065 |
| FR-025 to FR-028 | T042, T043, T045, T046, T048, T049, T050 |
| FR-029, FR-037, FR-055 | T074, T075 |
| FR-030 to FR-032 | T051, T052, T054, T055 |
| FR-033 | T019, T020 |
| FR-034 to FR-036 | T056 to T060 |
| FR-038, FR-039 | T067, T068 |
| FR-040 to FR-047 | T008 to T013, T034 to T038 |
| FR-048 | T018, T079 |
| FR-049, FR-050, FR-051 | T053, T064, T066 |
| FR-052 | T031, T045, T058 |
| FR-053 | T071 to T073 |
| FR-054 | T076 |
| FR-056, FR-057, FR-058 | T069, T070, T077, T078 |
| FR-059 | T085, T021 |
| FR-060 | T084, T088, T089 |
| FR-061 | T088, T089 |
| FR-062 | T066 |
| FR-063 | T019, T020, T090 |
| FR-041, FR-045 (`cancelInvoice`) | T083 |
| FR-013 (`canReceive`) | T086 |
| FR-025 (demo refusal) | T087 |
| FR-011, FR-054 (allow list request) | T091 |

### Parallel Opportunities

- Setup T002 to T005.
- Foundational T008 to T013 (separate files), T016, T018, T019 to T021.
- US3 tests T034 to T036 together. US2 tests T041 to T043 together, and client components T048, T049 alongside server work.
- US5, US6 and US7 can run in parallel once US4 lands.

## Parallel Example: Foundational

```bash
Task: "Unit and property tests for toHex and fromHex in server/test/unit/fiber/hex.test.ts"
Task: "Unit tests for Fiber error mapping in server/test/unit/fiber/errors.test.ts"
Task: "Unit tests for the allow list by role in server/test/unit/fiber/allow-list.test.ts"
Task: "Unit tests for the per payer send queue in server/test/unit/fiber/send-queue.test.ts"
Task: "Unit and property tests for toDisplay and fromDisplay in client/lib/money.test.ts"
```

## Implementation Strategy

Aligned with `docs/7. build-steps/03-day-by-day-plan.md`.

1. Day 1. T003, T004, T032 (hub on fnn 0.10.1, funded, connected to bottle and bracer). Treasury funded by hand.
2. Day 2. T001, T002, T006, T007, T010, T014 to T016, T022 (spike D1, one real payment student to hub to tutor).
3. Day 3. T008, T009, T011 to T013, T017, T018, T023 to T031, T033 (spike D2), T034, T037, T038, T039. Done when signing up as a tutor yields a ready tutor with inbound.
4. Day 4. T035 with 007's first real session.
5. Day 5. T041 to T050 (mock top up opening a real student channel).
6. Day 6. T036, T040 (spike D3) with 008's deposits.
7. Day 7. T019, T020 (if not already done for 005 on day 3), T051 to T060, T067 to T070, T071 (D5 decision).
8. Day 8. T061 to T066 and the failure scenarios.
9. Day 9 to 11. T076 to T080, US8 only if D5 said yes.
10. Day 14. T081 on the hosted stack before the freeze.

MVP slice for the demo is US1, US3, US2, US4 and US5. US6 monitoring keeps the demo alive through January and must land before the pilot on day 10.

## Notes

- Never redeploy Fiber containers casually (runbook). Stop, back up the data directory, change, start, verify.
- Files owned by other features (`server/src/config.ts`, `server/infra/docker-compose.yml`, `server/eslint.config.js`, `server/src/fiber/rpc.ts`, `server/src/fiber/allowlist.ts`, `server/src/fiber/hex.ts`, `client/messages/en.json`, `/demo-status`) are edited in coordination with their owners.
- Each task id goes in the pull request that completes it.
