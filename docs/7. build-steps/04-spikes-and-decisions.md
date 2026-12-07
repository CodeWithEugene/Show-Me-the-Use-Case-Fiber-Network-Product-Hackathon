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

Result (7 December, public testnet, fnn 0.10.1). **B, our own nodes.** One hub and four pool nodes run from `server/infra/fiber/nodes.sh`, each funded from the Nervos faucet. Hub to tutor channel of 5,900 CKB reached `ChannelReady` about 80 seconds after `open_channel`. The first app session paid 8 of 8 minutes at demo speed with no retry (p50 0.68 s, max 2.4 s from the minute boundary to the tutor's invoice reporting `Paid`). KeyWay was not tried, because note J already showed it cannot pay from the server without an emailed code. Two lessons for the code. `open_channel` fails with "feature not found, waiting for peer to send Init" when called right after `connect_peer`, so the server now waits for the peer. The hub funds every channel from one on chain cell, so two opens in a row fail with "capacity not enough" until the first funding transaction is in a block, so provisioning now opens one channel at a time. Node RPC never leaves 127.0.0.1.

### D2. Fee through hub routing (day 3, half day box)

Question. Can Dakika's 2.5 percent fee be collected as the hub's routing fee?

Test.
1. Open the hub to tutor channel with `tlc_fee_proportional_millionths` 25,000, or set it with `update_channel`.
2. Dry run and pay a tick from the student with `max_fee_rate` 30.
3. Check the payment's `fee` field and the hub's channel balances.

Decide yes if the fee appears as expected and payments with `max_fee_rate` 30 succeed. Fallback is a separate hub fee invoice every 10 ticks.

Result (7 December). **Yes.** A 25 CKB payment from student to tutor through the hub carried a fee of exactly 0.625 CKB (2.5 percent, `tlc_fee_proportional_millionths` 25,000 on the hub's channel toward the tutor), paid with `max_fee_rate` 30 in 109 ms. Every app minute since shows the same fee. Script `server/infra/fiber/pay.mjs`.

### D3. Cancelling a held deposit (day 6, half day box)

Question. Does `cancel_invoice` release a hold invoice in `Received` state on v0.10.1? The RPC comment says only `Open`, the v0.10.1 source (`fiber/network.rs`, `cancel_invoice`) allows it when no preimage is stored.

Test. Create a hold invoice with `final_expiry_delta` of 16 hours, pay it from the student without a short `timeout` and with `tlc_expiry_limit` of 2 days, confirm `Received` and that the payment stays `Inflight`, call `cancel_invoice`, confirm the student's spendable balance returns and the invoice is `Cancelled`. Repeat with `settle_invoice` and confirm `Paid` and `Success`.

Fallback. Settle the deposit and pay a refund from the tutor node back to the student (worse, because it needs the tutor node to have outbound balance).

Result (7 December). **Yes, on fnn 0.10.1.** A 250 CKB hold invoice with `final_expiry_delta` 16 hours, paid with `tlc_expiry_limit` 48 hours and no timeout, reached `Received` in about 200 ms while the payer showed `Inflight`. `cancel_invoice` moved it to `Cancelled` and the payer to `Failed` in about 200 ms, and the student's spendable balance was unchanged throughout. The same flow with `settle_invoice` ended `Paid` and `Success`, and the student's balance dropped by 256.25 CKB (250 plus the 2.5 percent fee). Script `server/infra/fiber/hold.mjs`. While held, the amount stays inside the payer's `local_balance` and is also reported as `offered_tlc_balance` (102.5 CKB for a 100 CKB hold, fee included), so spendable is `local_balance - offered_tlc_balance`. The app counted it as spendable until this run, now fixed in `wallet/service.ts`.

### D4. Video call (day 9, half day box)

Question. Embed a call (Jitsi or Daily) in the room, or use "use your own call" mode with presence only?

Decide embed if it works on mobile browsers in under half a day. Otherwise presence only, which is honest and still demonstrates the meter.

Result. _to fill_

### D5. RUSD (day 7, decision only)

Question. Have we obtained testnet RUSD? If yes, add RUSD channels as F28. If not, CKB with USD display stays.

Result (7 December). **CKB with USD and KES display.** The RUSD faucet is still broken (Fiber issue #1826).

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
| 2026-12-07 | Own node pool (D1 option B), five fnn 0.10.1 nodes started by `server/infra/fiber/nodes.sh` | KeyWay cannot pay from the server without an emailed code, and our own nodes worked first time |
| 2026-12-07 | Lead the pitch with the booking guarantee, not the per minute meter | Sesh already pays coaches by the second. The held deposit and no-show handling are what it does not have |
| 2026-12-07 | Student nodes fund their own channel to the hub, prefunded from the faucet | Replaces the treasury transfer, so the money in the channel is the student node's, and testnet top ups work |
| 2026-12-07 | Side by side judge view at `/demo/live` with a session per frame | A judge sees both people in one window without a private window or second device |
| 2026-12-07 | Host the web app on Vercel and the API through the `dakika` Cloudflare tunnel at `dakika-api.codewitheugene.top`, from the Mac until a VPS exists | Live today. The free Cloudflare certificate does not cover `api.dakika.codewitheugene.top` |
