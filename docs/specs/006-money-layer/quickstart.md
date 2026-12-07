# Quickstart validation: Money layer

How to prove the money layer works, first on a local fiber-forge network, then on the hosted testnet stack. Contracts in [contracts/](contracts/), fields in [data-model.md](data-model.md), Fiber details in `docs/5. solution/04-fiber-integration-design.md`.

## Prerequisites

- Docker with the Compose plugin, Node 26, pnpm 12.
- Local network. `npx @truthixify/fiber-forge up trio` gives three fnn nodes. Register one as the hub (`FIBER_HUB_RPC_URL`) and two as pooled user nodes with `pnpm tsx scripts/register-pool-node.ts <rpc_url>`.
- Hosted. The VPS from `docs/7. build-steps/01-environment-setup.md` with the hub funded and `server/scripts/hub-connect-public.sh` run, the treasury funded from the faucet, and at least 4 pooled user nodes from `server/scripts/node-pool.sh 4`.
- `server/.env` from `.env.example` with the constants in `docs/specs/constants.md` (DR-014).

## Automated checks

```bash
cd server
pnpm test -- fiber wallet         # hex, guards, errors, send queue, allow list, readiness, liquidity, treasury, phone
pnpm test:fiber                   # activation, top up, tick, hold settle and cancel, withdrawal on fiber-forge
cd ../client
pnpm test -- money                # money module exactness and rounding
pnpm test:e2e -- wallet           # add money and withdraw screens at 360 px
```

Expected. All pass. The guard matrix in `contracts/gateway.md` is covered one test per row.

## Scenario 1. Version pinning (FR-003)

1. Register a pooled node running any image other than `nervos/fiber:v0.10.1`. Expected. Registration refuses it with `version_mismatch`.
2. Restart the API with the hub on the wrong version (local only). Expected. Startup logs refuse the hub, `/health` reports unhealthy, signal `money.version_mismatch`.

## Scenario 2. Payment account on sign up (US1, FR-001, FR-006)

1. Sign up a new tutor through 004. Expected. Within 60 seconds `GET /app/payment-account` shows `status: ready` and `readiness.state: not_started`.
2. Check the database. Expected. The `payment_accounts` row has `user_id`, `pubkey`, `funding_address`, `fnn_version = 0.10.1`, and no key material.
3. Empty the pool and sign up another user. Expected. The account stays `provisioning`, signal `money.node_pool_low`, and it completes within a minute of adding a node.

## Scenario 3. Tutor activation (US1, FR-010, SC-001)

1. Publish the tutor's profile (005). Expected. Readiness `provisioning` or `activating` immediately.
2. Watch the hub with `list_channels`. Expected. A treasury transfer of `TUTOR_ONCHAIN_RESERVE_CKB` commits, then a channel of `TUTOR_INBOUND_CKB` toward the tutor with `tlc_fee_proportional_millionths` `0x61a8`, `is_public` true.
3. Expected. Readiness `ready` within 5 minutes, one `tutor.ready` event, audit entries for each activation step.
4. Call `activateTutor` again. Expected. No new transfer, no new channel, no new event.

## Scenario 4. Stuck channel recovery (FR-011, FR-018)

Local only. Set `TUTOR_ACTIVATION_TIMEOUT_MINUTES=1` and stop the tutor node during the channel open.

1. Expected after 1 minute. Readiness `delayed`, the pending channel abandoned, a second open attempted.
2. Keep the node stopped. Expected after another minute. Readiness `action_needed`, signal `money.tutor_action_needed`.
3. Start the node and call `retryActivation` as an operator. Expected. Readiness reaches `ready`.

## Scenario 5. Mock top up (US2, FR-025 to FR-028, SC-002)

1. As a student, open `/wallet/add` at 360 px. Expected. Testnet banner, presets, limit line, demo rate label.
2. Add $20 (2,000 CKB at the demo rate). Expected. Stages Sending, Confirming, Almost ready, then Done. On the hub, a private channel from the student with funding of 2,000 CKB plus `CHANNEL_RESERVE_CKB`.
3. Expected. `GET /app/wallet` `available` is `200000000000` and one `topup.completed`.
4. Reload during the Confirming stage. Expected. The progress view resumes at the same stage.
5. Send the same `POST` twice with the same `Idempotency-Key`. Expected. One `wev_` id, one treasury transfer.
6. Make two more top ups, then a fourth. Expected. The fourth is refused with `topup_daily_limit`.
7. Hosted only. Time from confirm to Done for the run log (target under 3 minutes).

## Scenario 6. Gateway guards and payments (US3)

On fiber-forge with an activated tutor and a funded student.

1. Create a tick invoice on the tutor (25 CKB). Call `payInvoice` with a wrong `expectedPayeePubkey`. Expected. `payee_mismatch`, no payment on the student node (`list_payments` unchanged).
2. Repeat for amount, currency, cap and a precondition that throws. Expected. The documented codes.
3. Pay correctly. Expected. `Success` on the student, `Paid` on the tutor, `fee` equal to 2.5 percent of the amount (spike D2), the tutor's balance up by exactly 25 CKB.
4. Call `payInvoice` again with the same invoice. Expected. `reused: true`, no second payment.
5. Hold invoice. Generate a preimage, `createHoldInvoice` for 250 CKB, `payInvoice` kind `deposit`. Expected. Tutor `Received`, student `Inflight`, student `held` shows 250 CKB.
6. `settleHold`. Expected. `Paid` and `Success`.
7. Repeat 5, then `cancelHold`. Expected (spike D3). `Cancelled`, student `available` back up by 250 CKB, `held` zero.

## Scenario 7. Balances and display (US4, FR-030 to FR-033, SC-004)

1. Compare `GET /app/wallet` with `list_channels` on the student node. Expected. `available` equals the sum of `local_balance` on ready channels and `held` equals the sum of `offered_tlc_balance`.
2. In the client set KES. Expected. Every amount converted with the served rates, rounded half up to 2 decimals, "Demo rate" shown.
3. Stop the student node. Expected. `/wallet` shows the last mirrored figure with "Last updated {time}".
4. Run `pnpm test -- money` property test. Expected. Shannons to hex to shannons and display to shannons round trips are exact within the documented rounding.

## Scenario 8. Mock withdrawal and liquidity refill (US5, FR-034 to FR-036)

1. As the tutor from Scenario 6, open `/wallet/withdraw`. Enter "0712 345 123" and "Withdraw all". Expected. "Sent to M-Pesa (simulated)", masked phone, payment reference in history.
2. On the hub, the channel toward the tutor. Expected. The tutor's `local_balance` dropped by the amount and `remote_balance` (the hub's side) rose by the same.
3. Enter "12345". Expected. `phone_invalid`, nothing moves.
4. Start a session (007) and withdraw during it. Expected. Ticks continue.

## Scenario 9. Low capacity and refill (US6, FR-014, FR-015)

Local only. Set a small `TUTOR_INBOUND_CKB` (for example 600 CKB) for a test tutor at 25 CKB a minute and pay ticks until the remaining inbound is below 30 minutes of rate.

1. Expected. Readiness `low_capacity`, a second hub channel toward the tutor opened, signal `money.tutor_low_capacity`.
2. Expected when ready. Readiness `ready`, inbound remaining increased.
3. Drain below `DEPOSIT_MINUTES` of rate before the refill is ready. Expected. Readiness `delayed`, 005 home shows the "still setting up" copy, 007 refuses new sessions.

## Scenario 10. Channel failures (FR-019, FR-020)

1. Force close a student channel (`shutdown_channel` with `force: true`, local only). Expected. Channel `Closed`, student notice "Some of your money is being returned", signal `money.student_funds_returning`, balance excludes it.
2. Force close a tutor channel. Expected. Readiness `delayed`, automatic reactivation, then `ready`.

## Scenario 11. Treasury safety (FR-021 to FR-024, SC-007)

1. Kill the API right after a treasury transfer is `submitted`. Restart. Expected. The transfer is found by `tx_hash` and moves to `committed` without a resend.
2. Set `TREASURY_DAILY_LIMIT_CKB` to the amount already sent today. Expected. Top ups refused with `treasury_unavailable` and signal `money.treasury_daily_limit`.
3. Drain the local treasury below `TREASURY_LOW_CKB`. Expected. One `money.treasury_low` signal, not repeated each minute.

## Scenario 12. Secrets and copy (FR-048, FR-057, SC-008)

1. Run a full session, a deposit settle and a withdrawal, then search logs and the audit table for `payment_preimage`, `fibt1`, the treasury key and any full phone number. Expected. No matches.
2. Check the API responses for `/app/wallet*` and `/app/payment-account`. Expected. No pubkeys, addresses, invoices or RPC URLs.
3. Run the banned word check on the wallet screens and copy. Expected. No matches.
4. External port scan of the VPS. Expected. Only 22 is open (DR-040). 8227 and 8228 are closed and user nodes have no published ports.

## Scenario 13. Readiness signal and demo refills (FR-059 to FR-061)

1. Subscribe a test consumer to `money.readiness_changed`, then drain a student's balance to zero and top up again. Expected. One signal with `can_pay` false, then one with `can_pay` true after `topup.completed`.
2. Call `demoRefillStudent` for a demo student. Expected. A `hub_refill` payment of the difference succeeds over the existing channel, a `demo_refill` wallet event is recorded, and no treasury transfer happens.
3. Call `demoRefillStudent` for a pilot student. Expected. Refused with `not_demo_account`, no `send_payment` on the hub.
4. Try `POST /app/wallet/topups` as a demo student. Expected. `403 permission / demo_topup_disabled`.
