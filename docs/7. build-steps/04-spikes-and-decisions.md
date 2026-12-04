# Spikes and decisions

Open technical questions are settled by short, time boxed spikes. Each decision is recorded here with its date and evidence.

## Open spikes

### D1. Node model (day 2, 1 day box)

Question. Do we use CKB KeyWay hosted nodes (option A) or our own hosted fnn containers (option B)?

Test.
1. Create a tutor and a student under each option.
2. Hub opens a channel toward the tutor. Student channel to the hub.
3. Server creates an invoice on the tutor node and pays it from the student node 10 times in a row, one a minute.
4. Measure latency and failures. Note what control our server has.
5. Check how much on chain CKB a node needs to accept a channel where it contributes no funding (channel reserve), and set `TUTOR_ONCHAIN_RESERVE_CKB` from the result.

Decide A if all 10 payments succeed with server driven ticks and KeyWay's API allows it without a human in the loop for each payment. Otherwise B.

Result. _to fill_

### D2. Fee through hub routing (day 3, half day box)

Question. Can Dakika's 2.5 percent fee be collected as the hub's routing fee?

Test.
1. Open the hub to tutor channel with `tlc_fee_proportional_millionths` 25,000, or set it with `update_channel`.
2. Dry run and pay a tick from the student with `max_fee_rate` 30.
3. Check the payment's `fee` field and the hub's channel balances.

Decide yes if the fee appears as expected and payments with `max_fee_rate` 30 succeed. Fallback is a separate hub fee invoice every 10 ticks.

Result. _to fill_

### D3. Cancelling a held deposit (day 6, half day box)

Question. Does `cancel_invoice` release a hold invoice in `Received` state on v0.10.1? The RPC comment says only `Open`, the v0.10.1 source (`fiber/network.rs`, `cancel_invoice`) allows it when no preimage is stored.

Test. Create a hold invoice with `final_expiry_delta` of 16 hours, pay it from the student without a short `timeout` and with `tlc_expiry_limit` of 2 days, confirm `Received` and that the payment stays `Inflight`, call `cancel_invoice`, confirm the student's spendable balance returns and the invoice is `Cancelled`. Repeat with `settle_invoice` and confirm `Paid` and `Success`.

Fallback. Settle the deposit and pay a refund from the tutor node back to the student (worse, because it needs the tutor node to have outbound balance).

Result. _to fill_

### D4. Video call (day 9, half day box)

Question. Embed a call (Jitsi or Daily) in the room, or use "use your own call" mode with presence only?

Decide embed if it works on mobile browsers in under half a day. Otherwise presence only, which is honest and still demonstrates the meter.

Result. _to fill_

### D5. RUSD (day 7, decision only)

Question. Have we obtained testnet RUSD? If yes, add RUSD channels as F28. If not, CKB with USD display stays.

Result. _to fill_

## Decisions already made

| Date | Decision | Why |
|---|---|---|
| 2026-12-04 | Build Dakika, paid live sessions by the minute, Kenyan tutors as the beachhead | `docs/3. what-to-build-research` |
| 2026-12-04 | Licence MIT, copyright CodeWithEugene | Matches the Fiber ecosystem, keeps grant routes open |
| 2026-12-04 | Pin fnn 0.10.1 everywhere, no 0.11 release candidates | Channel compatibility and stability |
| 2026-12-04 | Invoices per tick, not keysend | Receivers cannot see keysend payments over RPC |
| 2026-12-04 | Hosted nodes, no browser Fiber node in the MVP | Cross origin isolation conflicts with embedded calls, tabs sleep |
| 2026-12-04 | Tick length 60 seconds, 15 seconds in demo mode | Safe rate for Fiber, one minute worst case |
| 2026-12-04 | Deposit is 10 minutes, bookings within 12 hours | Hold invoices need at least 16 hours of final expiry |
| 2026-12-04 | Tutors receive 100 percent of their rate, students pay a 2.5 percent fee on top as the hub's routing fee | Consistent with Fiber's fee model and simplest to explain |
| 2026-12-04 | The deposit settles at minute 10 with both present, and is released on an earlier end with completed minutes billed normally | Keeps guarantees G1 and G2 true in every case |
| 2026-12-04 | Minutes are billed at their end, partial final minutes are free | The tutor's exposure stays under one minute and the student never pays for undelivered time |
| 2026-12-04 | The cap covers everything the student pays, deposit and fees included | One number the student can trust |
| 2026-12-04 | Testnet rates limited to $0.50 a minute, mock withdrawals refill hub liquidity | Keeps the demo usable through January |
| 2026-12-04 | Postgres as the database | One choice everywhere |
