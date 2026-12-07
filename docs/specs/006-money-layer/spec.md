# Feature Specification: Money layer

**Feature Branch**: `006-money-layer`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "The payment backbone: payment accounts (a Fiber node per user via the node provider, options KeyWay vs own hosted fnn decided by spike D1), key custody on testnet (custodial, labelled) and the non-custodial roadmap, hub node and its channels (to public nodes, toward tutors with HUB_FEE_PPM, from students), inbound liquidity provisioning and refills, tutor on-chain reserve funding, treasury wallet and its limits and alerts, student top up (mocked on testnet via treasury transfer then channel open; production via licensed on-ramp partner), balances (spendable channel balance mirrored from nodes), display currency conversion with labelled demo rate, tutor withdrawal (mocked M-Pesa, pays back to a hub invoice to refill liquidity; production via licensed VASP partner), wallet events history, RUSD stretch path, channel failure states (stuck AwaitingChannelReady, version mismatch), the gateway service contract other features call (createInvoice, createHoldInvoice, payInvoice with guards, dryRun, statuses, settleHold, cancelHold), and reconciliation hooks for 009."

## Scope and context

The money layer is the only part of Dakika that touches Fiber Network. It gives every tutor and student a payment account (a Fiber node, fnn 0.10.1, hosted for them on testnet), runs Dakika's hub and its liquidity, funds things from the testnet treasury, moves money in and out (mocked on testnet), reports balances, and exposes the Fiber gateway that 007 (per minute payments) and 008 (deposits) use. Money truth lives in Fiber nodes. The database mirrors node state for display, history and reconciliation (009).

It covers journeys J1 step 4 and 5 (tutor activation), J2 (top up), J7 (withdrawal) and the money parts of J4 and J5, and features F03, F05, F06, F07, F17 and F28 in `docs/6. features/01-feature-list-and-priorities.md`. Exact Fiber calls, constants and the failure matrix are in `docs/5. solution/04-fiber-integration-design.md`, which this spec follows and references by constant name.

Users never see crypto vocabulary. They see "your payment account", "add money", "balance", "withdraw" and "payment reference". Internally the words are node, channel, invoice, hub, treasury.

Feature 006 is **MVP** in `docs/specs/README.md`. Hackathon scope per story is stated in each story.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A tutor's payment account becomes ready to get paid (Priority: P1)

When Amina signs up, a payment account is created for her in the background. When she publishes her room (005), Dakika gives her account the small on chain reserve it needs, the hub opens a channel toward her with inbound capacity and the hub's fee set, waits for it to be confirmed, checks that a payment can actually reach her, and only then reports "Ready to get paid". If anything is slow or stuck, Dakika retries once and then alerts an operator, while Amina is told plainly that setup is still in progress.

**Why this priority**: Guarantee G1 (never owed more than a minute) and G4 (paid during the lesson) need the tutor to be able to receive from the first minute. Journey J1 and F03 are Musts and on the critical path (day 2 and 3).

**Independent Test**: On a local fiber-forge network or testnet, call `activateTutor` for a fresh tutor and confirm the hub to tutor channel reaches `ChannelReady` with fee `HUB_FEE_PPM`, a dry run from the hub succeeds, readiness becomes `ready`, `tutor.ready` is emitted once, and repeating the call changes nothing.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** a new user from 004, **When** `account.created` is received, **Then** a payment account is assigned within 60 seconds, its node reports version 0.10.1, and it is connected to the hub.
2. **Given** a published tutor whose payment account is ready, **When** activation runs, **Then** the treasury sends `TUTOR_ONCHAIN_RESERVE_CKB` on chain to the tutor's account, the hub opens a public channel of `TUTOR_INBOUND_CKB` (the demo size for demo tutors) toward it with `HUB_FEE_PPM`, and readiness moves `provisioning` to `activating` to `ready`.
3. **Given** the channel reached `ChannelReady`, **When** the first route check fails with "Failed to build route", **Then** it is retried with backoff and readiness stays `activating` until a check succeeds.
4. **Given** activation has not finished after `TUTOR_ACTIVATION_TIMEOUT_MINUTES`, **When** the timeout passes, **Then** readiness becomes `delayed`, the stuck channel is abandoned if allowed and a fresh one is opened once, and if that also times out readiness becomes `action_needed` and an operator alert is raised.
5. **Given** a node that reports any version other than 0.10.1, **When** it is checked at assignment or at startup, **Then** it is never used, the account is marked `error` with reason `version_mismatch`, and an operator alert is raised.
6. **Given** activation already succeeded, **When** `activateTutor` is called again, **Then** no second channel is opened and no second `tutor.ready` event is emitted.

---

### User Story 2 - A student adds money (testnet) (Priority: P1)

Brian taps "Add money", picks $20, and sees a clear banner "Testnet demo. No real money moves". Dakika's treasury sends testnet funds to his payment account, his account opens a channel to the hub, and he watches "Adding money" progress until his new balance appears in USD or KES.

**Why this priority**: A student cannot pay for any minute without a funded channel. F05 and F06 are Musts on day 5.

**Independent Test**: As a student with a ready payment account, request a top up of `MIN_CHANNEL_CKB` and confirm a treasury transfer commits, a private channel to the hub reaches `ChannelReady`, the spendable balance equals the top up amount, `topup.completed` is emitted, and a fourth top up in one day is refused.

**Hackathon scope**: MVP (mocked rail). The licensed on ramp is Later (US10).

**Acceptance Scenarios**:

1. **Given** a student on testnet, **When** they open Add money, **Then** they see the testnet banner, preset amounts and a custom amount field, with the minimum shown and the demo rate labelled.
2. **Given** they choose an amount between the minimum (`MIN_CHANNEL_CKB`) and the maximum per top up, **When** they confirm, **Then** progress shows "Sending", "Confirming" and "Almost ready" stages in words, and the balance increases by exactly the chosen amount when the channel is ready.
3. **Given** a top up is already in progress, **When** the student taps confirm again or retries the request, **Then** no second transfer is made and they see the existing progress.
4. **Given** the student already made the daily maximum number of top ups, **When** they try another, **Then** it is refused with "You have reached today's limit for the testnet demo. Try again tomorrow."
5. **Given** a student with an existing funded channel, **When** they top up again, **Then** an additional channel is opened and the balance shows the total spendable across both.
6. **Given** the treasury transfer or the channel open fails, **When** retries are exhausted, **Then** the top up is marked failed, the student sees "We could not add money right now. Nothing was charged. Please try again", and the operator is alerted.

---

### User Story 3 - Every payment is guarded (Priority: P1)

007 and 008 never talk to Fiber themselves. They ask the gateway to create invoices, check routes, pay with guards, hold deposits, and settle or cancel them. The gateway refuses any payment to the wrong person, of the wrong amount or currency, beyond the student's cap, or outside a running session, and never pays the same thing twice.

**Why this priority**: Constitution principle II and guarantees G1 and G2 depend on this boundary. Judges look for it. It is built on day 3 and used by day 4.

**Independent Test**: Against a local three node network, call each gateway operation and confirm the guard test matrix in `contracts/gateway.md` (wrong payee, wrong amount, wrong currency, over cap, failed precondition, disallowed method, duplicate payment) is rejected before any `send_payment`, and that valid ticks, deposits, settles and cancels produce the documented statuses.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** a tick invoice whose payee is not the session's tutor, **When** `payInvoice` is called, **Then** it is refused with `payee_mismatch` and nothing is sent.
2. **Given** a tick whose amount plus expected fee would take total spend over the cap, **When** `payInvoice` is called, **Then** it is refused with `over_cap`.
3. **Given** a payment hash that already has a payment in progress or succeeded on the payer's account, **When** `payInvoice` is called again, **Then** the existing payment is returned and no new one is sent.
4. **Given** a deposit, **When** `createHoldInvoice` and `payInvoice` (kind `deposit`) are used, **Then** the invoice uses the caller's payment hash, `HOLD_FINAL_EXPIRY_MS` and SHA-256, the payment is sent without the short tick timeout and with `TLC_EXPIRY_LIMIT_MS`, and `Inflight` is reported as held, not failed.
5. **Given** a held deposit, **When** `settleHold` is called with the preimage, **Then** the tutor's invoice becomes `Paid`. **When** `cancelHold` is called instead, **Then** it becomes `Cancelled` and the student's spendable balance returns.
6. **Given** a node that answers HTTP 429, **When** payments are requested, **Then** the gateway backs off and never sends two payments from the same account at once.

---

### User Story 4 - See my balance in my currency (Priority: P1)

Brian sees "Available $18.40, Held for bookings $2.50" in his chosen currency, with a "Demo rate" label. Amina sees "$48.00 available to withdraw". The numbers come from their payment accounts, not from a guess.

**Why this priority**: F07 is a Must, and every money screen (rate entry, top up, cap, receipts, withdraw) uses the same conversion.

**Independent Test**: Seed known channel balances on a test network, open `/wallet` for a student and a tutor in USD and KES, and confirm the amounts equal the node balances converted with the configured demo rates, rounded half up to 2 decimals, with the label present.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** a student with two ready channels, **When** they open `/wallet`, **Then** "Available" equals the sum of their spendable balances on both, and "Held for bookings" equals funds held by open deposits.
2. **Given** a tutor, **When** they open `/wallet`, **Then** "Available to withdraw" equals their balance on their channels from the hub.
3. **Given** the display currency is KES, **When** any amount is shown, **Then** it is converted with `DEMO_USD_PER_CKB` and the KES rate, and a "Demo rate" label links to the real versus mocked page.
4. **Given** the user's payment account cannot be reached, **When** they open `/wallet`, **Then** the last known balance is shown with "Last updated {time}" and a note that live figures are temporarily unavailable.
5. **Given** any amount crossing the API, **Then** it is an integer number of shannons sent as a decimal string, and display conversion happens only in the money formatter this feature owns, which `client/lib/money.ts` and server rendered documents share through 001's shared module (DR-010).

---

### User Story 5 - A tutor withdraws to M-Pesa (testnet) (Priority: P2)

Amina taps "Withdraw to M-Pesa", enters an amount and her phone number, and confirms. On testnet she sees a simulated "Sent to M-Pesa" success with the testnet banner. Underneath, her payment account pays the amount back to the hub, which refills the hub's capacity to pay her again.

**Why this priority**: F17 is a Must, and it is how demo tutors stay liquid through judging in January. It comes after money can flow in (day 7).

**Independent Test**: For a tutor with a withdrawable balance, withdraw part of it and confirm a payment from the tutor's account to a hub invoice reaches `Success`, the withdrawable balance drops by the amount, the hub's remaining capacity toward that tutor rises by the same amount, and `withdrawal.completed` is emitted.

**Hackathon scope**: MVP (mocked rail). The licensed off ramp is Later (US10).

**Acceptance Scenarios**:

1. **Given** a tutor with a balance, **When** they open Withdraw, **Then** they see the testnet banner, the available amount, an amount field with "Withdraw all", and a phone number field.
2. **Given** an amount above the available balance or a phone number that is not a valid Kenyan mobile number, **When** they confirm, **Then** the field explains the problem and nothing moves.
3. **Given** valid input, **When** they confirm, **Then** the withdrawal completes with "Sent to M-Pesa (simulated)", appears in wallet history with its payment reference, and only a masked phone number is stored.
4. **Given** the payment to the hub fails, **When** retries are exhausted, **Then** the withdrawal is marked failed, the balance is unchanged and the tutor sees "We could not complete this withdrawal. Your balance has not changed."
5. **Given** a tutor is in a live session, **When** they withdraw, **Then** the session keeps receiving payments normally.

---

### User Story 6 - The hub and liquidity stay healthy (Priority: P2)

Operators (and the operator console in 012) can see the hub's version, peers, channels and capacity, every payment account's state, the treasury balance, and alerts. When a tutor's remaining inbound capacity runs low, Dakika tops it up in the background. When a channel gets stuck or closes unexpectedly, the system recovers or raises an alert with a clear next step.

**Why this priority**: Required to keep the hosted demo working through January (R1, R3, R11, R17 in the risk register). Partly built on day 1 (hub) and day 8 (failure handling).

**Independent Test**: Drain a test tutor's inbound capacity below the low threshold and confirm `low_capacity`, an automatic refill channel and a return to `ready`. Simulate a stuck channel, a force closed channel and a low treasury, and confirm each produces the documented state and alert.

**Hackathon scope**: MVP for monitoring data, low capacity refill, stuck channel recovery and treasury alerts. The console screens are owned by 012.

**Acceptance Scenarios**:

1. **Given** the hub, **When** the hub setup script runs, **Then** the hub connects to the public testnet nodes and opens public channels of at least `MIN_CHANNEL_CKB` to each, and every hub channel toward a tutor carries `HUB_FEE_PPM`.
2. **Given** a tutor whose remaining inbound capacity covers fewer than `TUTOR_INBOUND_LOW_MINUTES` at their rate, **When** the channel sync runs, **Then** readiness becomes `low_capacity`, an additional hub channel of `TUTOR_INBOUND_CKB` is opened toward them, and readiness returns to `ready` when it is ready.
3. **Given** remaining inbound capacity cannot cover `DEPOSIT_MINUTES` at the tutor's rate, **Then** readiness becomes `delayed` (not accepting new sessions or bookings) until a refill is ready.
4. **Given** a channel that closes unexpectedly, **When** the sync sees it `Closed`, **Then** the channel is marked closed, balances and readiness are recomputed, a tutor channel is reopened automatically, and an affected student is told "Some of your money is being returned to your payment account. This can take a few hours."
5. **Given** the treasury balance drops below `TREASURY_LOW_CKB`, **Then** an operator alert is raised once until it recovers.
6. **Given** spare capacity for new payment accounts falls below its minimum, **Then** an operator alert is raised.

---

### User Story 7 - See my money history (Priority: P3)

Brian and Amina can see a list of money events on their account (money added, withdrawals, background refills shown to operators only), each with amount, status, time and payment reference where one exists.

**Why this priority**: Useful for trust and support. Session payments are already on receipts (009), so this list is short.

**Independent Test**: After one top up and one withdrawal, open `/wallet` and confirm both events are listed newest first with correct statuses, amounts and references.

**Hackathon scope**: MVP (simple list on `/wallet`).

**Acceptance Scenarios**:

1. **Given** completed, pending and failed events, **When** a user opens `/wallet`, **Then** they are listed newest first, with status in words and an icon.
2. **Given** more than 20 events, **When** the user taps "Show more", **Then** the next page loads.
3. **Given** a withdrawal, **Then** its payment reference is shown and can be copied.
4. **Given** a top up, **Then** it shows "Testnet demo" in small print and no on chain details.

---

### User Story 8 - Pay in a stable dollar (RUSD stretch) (Priority: P4)

If Dakika obtains testnet RUSD by day 7 (spike D5), channels, invoices and payments can use RUSD instead of CKB, so prices in USD need no demo exchange rate.

**Why this priority**: F28 is a Could. It strengthens the story but must not risk the CKB path.

**Independent Test**: With RUSD available, open an RUSD hub channel toward a test tutor and a student RUSD channel to the hub, pay one tick in RUSD, and confirm amounts, reserves and display are correct.

**Hackathon scope**: Stretch (only if D5 says yes). Otherwise Later.

**Acceptance Scenarios**:

1. **Given** RUSD is enabled, **When** a channel is opened, **Then** it carries the RUSD type script from `docs/5. solution/04-fiber-integration-design.md` and the 181 CKB reserve per side is funded.
2. **Given** RUSD amounts, **When** displayed in USD, **Then** no demo rate label is needed for USD, and KES still shows the demo rate label.
3. **Given** RUSD is not enabled, **Then** every path behaves exactly as CKB only.

---

### User Story 9 - Know who holds my money (Priority: P3)

On the wallet screen and the real versus mocked page, users read plainly that during the testnet demo Dakika hosts their payment account for them, and that the roadmap moves control to their own device.

**Why this priority**: Constitution principle III requires custodial hosting to be labelled. It is cheap and judges will look for it.

**Independent Test**: Open `/wallet`, `/wallet/add` and `/wallet/withdraw` and confirm the custody line and testnet banner are present and link to the real versus mocked page.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** any wallet screen on testnet, **Then** it shows "Testnet demo. Dakika hosts your payment account during the demo" with a link to learn more.
2. **Given** production configuration, **Then** the testnet banner is absent and the custody line reflects the production custody model.

---

### User Story 10 - Real money rails and self custody (Priority: P5)

In production, students add money through a licensed on ramp partner (card, bank or mobile money) that delivers stablecoin to their payment account, tutors withdraw through a licensed VASP partner to M-Pesa, Dakika never holds customer funds, and keys move to the user's device.

**Why this priority**: Roadmap (W01, W02, W03). Specified so the hackathon design does not block it.

**Independent Test**: Not testable in the hackathon. Design check only, that the top up and withdrawal flows and the node provider are behind interfaces a partner and a non custodial provider can implement.

**Hackathon scope**: Later.

**Acceptance Scenarios**:

1. **Given** production configuration, **When** a student adds money, **Then** the on ramp partner's flow is used, the treasury is not involved, and the testnet banner is absent.
2. **Given** production configuration, **When** a tutor withdraws, **Then** the partner converts and pays M-Pesa and Dakika records the partner reference.
3. **Given** a non custodial provider, **Then** Dakika can still create invoices and request payments, but each payment is signed on the user's device.

### Edge Cases

- **Channel stuck in `AwaitingChannelReady` or `NegotiatingFunding`** (known issues 1560 and 1785). Handled by the activation timeout, one abandon and reopen, then operator alert. For student top ups, the same timeout marks the top up failed and the treasury funds stay on the student's account to be reused by the next attempt.
- **"Failed to build route" right after `ChannelReady`**. Retried with backoff, never reported as a failure until the retry budget is spent.
- **Version mismatch**. Any node not on 0.10.1 is refused at assignment and at server startup, and the hub refusing makes `/health` report unhealthy.
- **Force close from a network drop during an in flight payment** (issue 1791). Funds return on chain after the commitment delay. The channel is marked closed, users see plain words, tutors get a new channel automatically, students are offered a new top up once funds return.
- **Channel `Stale` after a restore**. Never used for payments. Operator alert with "do not restore stale data over a node that has made newer payments".
- **Treasury contention**. Two top ups at once could build transactions from the same on chain cells. Treasury transfers are processed one at a time.
- **Treasury transfer submitted but the server crashed before recording success**. The stored transaction hash is checked before any resend, so funds are never sent twice.
- **Treasury empty or daily limit reached**. Top ups and activations wait with "We are refilling the demo. Try again in a little while", and the operator is alerted.
- **Node pool empty**. New accounts stay `provisioning`, users see the normal "Getting your payments ready" copy, and the operator is alerted to add nodes.
- **Hub down**. All payments fail fast with `fiber_unavailable`, sessions pause with plain words (007), `/health` reports the hub down.
- **User node down** during a tick. The gateway reports `node_unreachable` and 007 pauses with "We could not reach {name}'s payment account".
- **HTTP 429 from a node**. Backoff, and payments from the same account are strictly one at a time.
- **Deposit `Inflight` for hours**. Normal for held deposits and never treated as stuck. Ticks stuck `Inflight` past their timeout are treated as failed for the screen and reconciled later.
- **`cancelHold` on a `Received` invoice refused** (assumption A5 fails in spike D3). The fallback is to settle and pay a refund from the tutor's account back to the student, which needs the tutor's outbound balance and is documented in research.
- **Preimage handling**. The gateway never stores a preimage on a tutor node until `settleHold` is called, and never logs it.
- **Rounding**. Display conversion rounds half up to 2 decimals. Totals are summed in shannons first and converted once, so displayed totals never drift from the sum of lines by more than one display unit.
- **Demo exchange rate changed by an operator**. Balances re-display with the new rate. Stored amounts never change.
- **Large top up or withdrawal requests**. Amounts above limits are refused with the limit shown. Negative, zero, fractional or non numeric amounts are refused.
- **Withdraw everything during a session**. Allowed, because withdrawing does not reduce the tutor's ability to receive.
- **Account deletion with money on it** (004). Deletion asks the user to withdraw first (tutor) or explains that testnet funds return to the demo treasury (student), then closes channels cooperatively.
- **Concurrency**. Two browser tabs starting the same top up or withdrawal produce one operation thanks to idempotency keys and a one at a time rule per account.
- **Slow networks and mobile**. Progress screens survive reloads and resume from server state. All screens work at 360 px.
- **Accessibility**. Progress stages and outcomes are announced, never shown by colour alone.

## Requirements *(mandatory)*

### Functional Requirements

**Payment accounts**

- **FR-001**: System MUST give every new tutor and student a payment account (one Fiber node, fnn 0.10.1) when 004 emits `account.created`, without any action from the user.
- **FR-002**: Payment accounts MUST be created by a node provider selected by configuration from the two options in spike D1 (CKB KeyWay hosted node, or Dakika hosted fnn per user). Both options MUST present the same gateway behaviour to the rest of the system.
- **FR-003**: System MUST check `node_info.version` equals `FIBER_VERSION` on every node before first use and on every server start, through 001's version check (`checkNode`, `isUsable` in `server/src/fiber/version.ts`), and MUST refuse to use any node that does not match.
- **FR-004**: On testnet, keys for Dakika hosted payment accounts MUST be held by Dakika, protected at rest, never logged, never sent to a browser, and never readable by the API process in plain form beyond what the node itself needs. This custody MUST be labelled to users (FR-056).
- **FR-005**: User nodes MUST have no internet reachable RPC or peer ports, and MUST peer only with the hub.
- **FR-006**: Assigning a payment account MUST be idempotent per user, MUST complete within 60 seconds when capacity exists, and MUST leave the account `provisioning` (not failed) while waiting for capacity.
- **FR-007**: Each payment account MUST have a status of `provisioning`, `ready`, `error`, `closing` or `closed`, with a plain reason for `error`.

**Hub and tutor activation**

- **FR-008**: The hub MUST be one always on fnn 0.10.1 node with no published ports (it dials out to the public testnet nodes, and the VPS allows only SSH inbound per DR-040), connected to the public testnet nodes with public channels of at least `MIN_CHANNEL_CKB` each.
- **FR-009**: Every hub channel toward a tutor MUST set the forwarding fee to `HUB_FEE_PPM`. If spike D2 shows the routing fee approach fails, System MUST switch to the documented fallback (a separate hub fee invoice every 10 minutes paid, owned by 007) without changing this feature's other behaviour.
- **FR-010**: System MUST provide `activateTutor(userId)`, which (1) funds the tutor's account with `TUTOR_ONCHAIN_RESERVE_CKB` from the treasury, (2) has the hub open a public channel of `TUTOR_INBOUND_CKB` (the demo size for demo tutors) toward it with `HUB_FEE_PPM`, (3) waits for `ChannelReady`, (4) confirms a route from the hub with a dry run, (5) marks the tutor ready and emits `tutor.ready`. It MUST be idempotent and safe to call again at any point.
- **FR-011**: If activation is not complete after `TUTOR_ACTIVATION_TIMEOUT_MINUTES`, System MUST abandon the pending channel where Fiber allows it, open one fresh channel, and if that also times out mark the tutor `action_needed` and raise an operator alert.
- **FR-012**: System MUST expose tutor readiness as exactly one of `not_started` (no activation requested), `provisioning` (payment account being assigned), `activating` (reserve, channel or route check in progress), `ready` (can receive and has enough inbound capacity), `low_capacity` (can receive, refill in progress), `delayed` (temporarily cannot accept new sessions or bookings, retry or refill in progress), `action_needed` (an operator must act), with the time it entered that state.
- **FR-013**: System MUST expose whether a student's account can pay (account ready and spendable balance above zero) and the spendable amount, for 007 preflight and 008 deposit checks, and whether a tutor's account can receive a given amount now (`canReceive`), for 007 preflight.

**Liquidity**

- **FR-014**: System MUST compute each tutor's remaining inbound capacity (the hub's side of ready channels toward the tutor) and set `low_capacity` when it covers fewer than `TUTOR_INBOUND_LOW_MINUTES` at the tutor's current rate, and `delayed` when it cannot cover `DEPOSIT_MINUTES` at that rate.
- **FR-015**: On `low_capacity`, System MUST open one additional hub channel of `TUTOR_INBOUND_CKB` toward the tutor (never more than one refill in flight per tutor) and return the tutor to `ready` when it is ready. If the hub lacks on chain funds, it MUST alert the operator instead.
- **FR-016**: System MUST provide `refillTutorLiquidity(userId, amount)` that pays an amount from the tutor's account to a hub invoice, used by withdrawals (FR-034) and, through `demoReturnTutorBalance` (FR-061), by 013's refill of demo tutors.
- **FR-017**: System MUST never open a channel funded below `MIN_CHANNEL_CKB`.

**Channel failure states**

- **FR-018**: A channel stuck in any opening state (`NegotiatingFunding`, `CollaboratingFundingTx`, `SigningCommitment`, `AwaitingTxSignatures`, `AwaitingChannelReady`) beyond `TUTOR_ACTIVATION_TIMEOUT_MINUTES` MUST be treated as failed and handled by FR-011 (tutors) or FR-028 (students).
- **FR-019**: A channel seen `Closed` or `ShuttingDown` unexpectedly MUST be marked closed, MUST trigger readiness and balance recomputation, MUST trigger automatic reactivation for tutors, and MUST inform an affected student in plain words.
- **FR-020**: A channel in `Stale` state MUST never be used for payments and MUST raise an operator alert.

**Treasury**

- **FR-021**: On testnet, a treasury wallet controlled by the server MUST fund the hub, tutor reserves and mock top ups. It MUST NOT exist in production configuration.
- **FR-022**: Treasury transfers MUST be processed one at a time, recorded before submission with an idempotency key, confirmed by waiting for the transaction to commit, and never resent without first checking the stored transaction.
- **FR-023**: Treasury outflow MUST respect `TOPUP_MAX_CKB` per top up, `TOPUP_MAX_PER_DAY` per student, and `TREASURY_DAILY_LIMIT_CKB` in total per UTC day, refusing beyond them with a plain message.
- **FR-024**: System MUST raise an operator alert when the treasury balance falls below `TREASURY_LOW_CKB`, when the daily limit is reached, and when the hub's on chain balance cannot fund the next tutor channel.

**Top up**

- **FR-025**: Students MUST be able to add money by choosing a preset amount or a custom amount between `MIN_CHANNEL_CKB` and `TOPUP_MAX_CKB`, shown in their display currency. Demo accounts MUST be refused through 013's `assertNotDemo(usrId, 'mock_topup')` with code `demo_topup_disabled`, because 013 keeps them funded.
- **FR-026**: A testnet top up MUST send the amount plus the channel reserve and change buffer from the treasury to the student's account, have the student's account open a private channel to the hub funded with the amount plus reserve, and complete when the channel is `ChannelReady`, emitting `topup.completed`.
- **FR-027**: A top up MUST show progress stages (`sending`, `confirming`, `opening`, then `done` or `failed`) that survive page reloads, MUST be idempotent per request, and MUST allow only one top up in progress per student.
- **FR-028**: A failed top up MUST leave the student's balance unchanged, show a plain message saying nothing was charged, keep any treasury funds already delivered on the student's account for reuse by the next attempt, and alert the operator.
- **FR-029**: In production, top up MUST use a licensed on ramp partner and MUST NOT use the treasury (Later).

**Balances and display**

- **FR-030**: A student's available balance MUST equal the sum of their spendable balances on ready channels to the hub as reported by their node, and "held" MUST equal funds locked by open deposits. They MUST be shown separately.
- **FR-031**: A tutor's withdrawable balance MUST equal the sum of their balances on ready channels from the hub as reported by their node.
- **FR-032**: Balances shown to users MUST be read from the node and be at most 5 seconds old, or, when the node is unreachable, MUST show the last mirrored value with its time and a plain notice.
- **FR-033**: All amounts in APIs MUST be integer shannons serialised as decimal strings with a `currency` field. Display conversion and formatting MUST happen only in the money formatter owned by this feature (`toDisplay`, `fromDisplay`, `formatMoney` in `server/src/shared/money-display.ts`, the slot 001 exports through `@dakika/server/shared`), used by `client/lib/money.ts` as a thin wrapper and by server rendered documents such as 010 emails and 009 printable receipts (DR-010, constitution II). It uses `DEMO_USD_PER_CKB` and `DEMO_KES_PER_USD` served by `GET /app/money/rates`, rounds half up to 2 decimals, and the caller always shows a "Demo rate" label on testnet.

**Withdrawal**

- **FR-034**: Tutors MUST be able to withdraw any amount greater than zero and at most their withdrawable balance to a Kenyan mobile number. On testnet the amount MUST be paid from the tutor's account to a hub invoice, the withdrawal recorded as a mocked event, and `withdrawal.completed` emitted.
- **FR-035**: Phone numbers MUST be validated as Kenyan mobile numbers (`+2547` or `+2541` followed by 8 digits, also accepted as `07` or `01` followed by 8 digits) and stored only in masked form.
- **FR-036**: A failed withdrawal MUST leave the balance unchanged and show a plain message.
- **FR-037**: In production, withdrawal MUST use a licensed VASP partner that converts and pays M-Pesa, and Dakika MUST NOT hold customer funds (Later).

**Money history**

- **FR-038**: System MUST record a money event for every top up, withdrawal and liquidity refill with kind, amount, currency, status, stage, mock flag, payment reference or transaction reference, the demo rate in force, and timestamps.
- **FR-039**: Users MUST see their own top ups and withdrawals, newest first, paginated 20 at a time. Refill events are visible only to operators.

**Fiber gateway**

- **FR-040**: Only the gateway MAY call Fiber RPC, through 001's transport (`rpcCall` in `server/src/fiber/rpc.ts`) and its global `ALLOWED_METHODS`, and only methods on this feature's narrower allow list keyed by node role (hub, tutor, student). Any other call MUST be rejected with `method_not_allowed` and logged.
- **FR-041**: The gateway MUST offer `nodeInfo`, `createInvoice`, `createHoldInvoice`, `dryRun`, `payInvoice`, `paymentStatus`, `invoiceStatus`, `settleHold`, `cancelHold` and `cancelInvoice` with the signatures in `contracts/gateway.md`.
- **FR-042**: Before every `payInvoice`, the gateway MUST check, in order, that the payee in the parsed invoice equals the expected payee, the amount equals the expected amount, the currency is `FIBER_CURRENCY` (and the UDT script matches when RUSD is enabled), the invoice has not expired, the amount plus the expected fee is within the remaining cap when one is given, and the caller's precondition (for ticks, session running and both present) still holds at that instant. Any failure MUST refuse the payment before anything is sent.
- **FR-043**: The gateway MUST never send a payment for a payment hash that already has a payment in `Created`, `Inflight` or `Success` on the payer's account, and MUST return that payment instead.
- **FR-044**: Payment kinds MUST use their documented options. Ticks use `STUDENT_MAX_FEE_RATE` and `TICK_PAYMENT_TIMEOUT_SECONDS`. Deposits use `STUDENT_MAX_FEE_RATE`, `TLC_EXPIRY_LIMIT_MS` and no timeout, and report `Inflight` as held. Transfers to the hub (withdrawal, refill) and hub refill payments to demo accounts (FR-060) use a zero fee limit since they are one hop.
- **FR-045**: `createHoldInvoice` MUST use the caller's payment hash with SHA-256 and `HOLD_FINAL_EXPIRY_MS`. `settleHold` MUST be the only path that gives a preimage to a node. `cancelHold` MUST work on `Open` invoices and, subject to spike D3, on `Received` invoices. `cancelInvoice` MUST withdraw any `Open` invoice a caller created (007's preflight, tick and superseded invoices).
- **FR-046**: The gateway MUST send at most one payment at a time per payer account, MUST serialise state changing calls (`send_payment`, `new_invoice`, `settle_invoice`, `cancel_invoice`, `open_channel`) per node, and MUST back off with jittered exponential delays when a node answers HTTP 429 on any call, counting the backoff toward the caller's retry budget.
- **FR-047**: The gateway MUST convert between `bigint` shannons and Fiber's hex strings in one place, and MUST map Fiber errors to typed gateway errors with plain reasons (`route_not_found`, `insufficient_balance`, `invoice_expired_or_unknown`, `node_unreachable`, `rate_limited`, `version_mismatch`, `timeout`, `unknown`).
- **FR-048**: Every gateway call MUST be recorded (method, node role and account, related session, booking or money event, result, duration) through 012's audit service, with preimages, keys and invoice secrets never recorded.

**Reconciliation hooks and mirroring**

- **FR-049**: System MUST mirror every channel's state and balances into the database at least once a minute and on every money operation, keeping a balance history entry whenever a balance changes.
- **FR-050**: System MUST provide read only functions for 009 that return node truth for an invoice by payment hash on a payee account, a payment by payment hash on a payer account, and current channel balances for an account.
- **FR-051**: System MUST emit an internal `money.mismatch` signal to 012 when a mirrored balance and the node's balance differ for longer than one sync interval without an explaining operation.

**Events**

- **FR-052**: System MUST emit `tutor.ready`, `topup.completed` and `withdrawal.completed` with the payloads in `contracts/events.md`, exactly once per occurrence.

**RUSD stretch**

- **FR-053**: When RUSD is enabled, channels, invoices and payments MUST carry the RUSD type script, channel reserves MUST use the RUSD reserve, amounts MUST carry `currency` `RUSD`, and the CKB path MUST keep working unchanged.

**Account lifecycle**

- **FR-054**: System MUST provide `closePaymentAccount(userId)` for 004's deletion flow, which refuses while a tutor has a withdrawable balance or a session or deposit is open, then closes channels cooperatively, retires the node permanently (never reassigned) and marks the account `closed`.
- **FR-055**: The node provider interface MUST allow a future provider where keys stay on the user's device, without changing the gateway contract (Later).

**Honesty and copy**

- **FR-056**: Every wallet screen on testnet MUST show the testnet banner and the custody line, and link to the real versus mocked page. Simulated outcomes MUST say "(simulated)".
- **FR-057**: No user facing screen or message from this feature MAY use crypto vocabulary from the banned word list.
- **FR-058**: All wallet screens MUST work at 360 px with 44 px targets, meet WCAG 2.2 AA, and announce progress and outcomes.

**Cross feature services**

- **FR-059**: System MUST emit the internal signal `money.readiness_changed` (never a webhook, DR-044) whenever a tutor's readiness changes state or a student's ability to pay changes (`can_pay` flips, or the account becomes unreachable or reachable), so 007 can resume sessions paused for low balance or an unready account without polling.
- **FR-060**: The gateway MUST allow the hub to send a real payment to a user account only with kind `hub_refill`, only when the payee payment account belongs to a demo account (013's marker, re-checked with `isDemoUser` immediately before sending), and only one hop over an existing channel, refusing anything else with `not_demo_account` (DR-046). Pilot accounts never receive hub payments.
- **FR-061**: System MUST provide 013 with `ensureTutorReady`, `ensureStudentFunded`, `spendableBalance`, `tutorLiquidity`, `demoReturnTutorBalance`, `demoRefillStudent`, `dryRunRoute` and `invoiceStatusForTutor` as specified in `contracts/money-service.md`, each refusing non demo accounts except the read only ones.
- **FR-062**: System MUST provide 012 with the read models `hubStatus`, `paymentAccounts`, `tutorLiquidity` and `treasuryBalance` in the shapes of 012's `contracts/owner-read-services.md`, plus the operator actions `retryActivation` and `abandonStuckChannel`.
- **FR-063**: The display currency MUST be read from the User (004). When none is set, the formatter MUST default to KES for tutors, USD for students, and for anonymous visitors KES when the browser time zone is Africa/Nairobi and USD otherwise (DR-010).

### Key Entities *(include if feature involves data)*

- **PaymentAccount**: A user's (or the hub's) Fiber node. Holds who it belongs to, its role, provider, node identity, funding address, status, tutor readiness and the version it reported.
- **Channel**: A mirror of one Fiber channel between the hub and a user, or the hub and a public node. Holds purpose, state, funding, balances seen from the account, fee, and timestamps for opening, ready and closing.
- **TreasuryTransfer**: One on chain testnet transfer from the treasury, with its purpose, recipient, amount, transaction reference and status.
- **WalletEvent**: A money movement a user or operator sees (top up, withdrawal, refill), with stage, status, mock flag, references and the demo rate in force.
- **BalanceSnapshot**: A point in time record of an account's spendable, held and inbound amounts, written when they change, used for history and reconciliation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 95 percent of tutor activations reach "Ready to get paid" within 5 minutes of publishing, and 100 percent reach either ready or an operator alert within twice the activation timeout.
- **SC-002**: 95 percent of testnet top ups show the new balance within 3 minutes of confirming.
- **SC-003**: Zero payments are ever sent that fail a guard, and zero payment hashes are ever paid twice, verified by the guard test matrix and by reconciliation over the pilot.
- **SC-004**: Displayed balances equal node balances to the smallest display unit in 100 percent of reconciliation checks during the pilot.
- **SC-005**: Demo tutors stay able to receive through January 2027 with no manual intervention other than the scheduled refill, measured by zero `delayed` or `action_needed` demo tutors at daily checks.
- **SC-006**: Every failure state in the failure matrix produces a plain message for users and, where listed, an operator alert, verified by the failure scenarios in quickstart.
- **SC-007**: Treasury outflow never exceeds the configured per top up, per student per day and daily limits.
- **SC-008**: Zero keys or preimages appear in logs, audit entries or browser responses, verified by a log search before the freeze.

## Assumptions

- Spike D1 (day 2) chooses the node provider. The plan treats the Dakika hosted fnn option as the default because it is fully under our control, and describes KeyWay as an alternative adapter. If KeyWay wins, 004's sign in may need KeyWay's email code, which is a cross feature question.
- Spike D2 (day 3) confirms the hub routing fee. Spike D3 (day 6) confirms `cancel_invoice` on `Received`. Spike D5 (day 7) decides RUSD.
- Every constant this feature uses is registered in `docs/specs/constants.md` (DR-014) under 006 (for example `TUTOR_ACTIVATION_TIMEOUT_MINUTES`, `TOPUP_MAX_PER_DAY`, `TOPUP_MAX_CKB`, `TREASURY_LOW_CKB`, `TREASURY_DAILY_LIMIT_CKB`, `TUTOR_INBOUND_LOW_MINUTES`, `NODE_POOL_MIN_SPARE`, `CHANNEL_RESERVE_CKB`, `ONCHAIN_CHANGE_BUFFER_CKB`, `DEMO_KES_PER_USD`, `DEMO_USD_PER_CKB`), 007 (`TICK_PAYMENT_TIMEOUT_SECONDS`), 008 (`HOLD_FINAL_EXPIRY_MS`, `TLC_EXPIRY_LIMIT_MS`, `DEPOSIT_MINUTES`) and 013 (`DEMO_TUTOR_INBOUND_CKB`). Environment names follow 001 (`DAKIKA_ENV`, `FIBER_CURRENCY`, `NODE_PROVIDER`, `FIBER_HUB_RPC_URL`, `TREASURY_PRIVATE_KEY`, DR-016). The RUSD switch `RUSD_ENABLED` is not yet registered and is requested for `docs/specs/constants.md`.
- The v0.10.1 RPC reference says `cancel_invoice` works only on `Open` invoices. Spike D3 tests whether a `Received` hold can still be cancelled. Until it passes, 008 must be ready to use the settle and refund fallback in research R-015.
- A spendable balance is the node's reported local balance on ready channels. Spike D1 confirms whether the node already excludes the channel reserve, and the balance function is adjusted once if not.
- Session payments (ticks) and deposits are recorded by 007 and 008. This feature records only money movements it starts (top ups, withdrawals, refills) and the infrastructure state around them.
- 012 owns operator screens, alerts delivery and the audit log. This feature produces the data and signals.
- 013 schedules the nightly demo tutor refill and uses `refillTutorLiquidity`.
- In production the treasury, mock top ups and mock withdrawals are switched off by configuration, and the partner integrations are separate future work.
