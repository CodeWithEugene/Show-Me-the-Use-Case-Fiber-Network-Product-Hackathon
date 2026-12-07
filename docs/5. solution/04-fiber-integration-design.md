# Fiber integration design

Exactly how Dakika uses Fiber Network v0.10.1. Method names and parameters were checked against the v0.10.1 RPC reference (`crates/fiber-lib/src/rpc/README.md` at tag v0.10.1) and, for hold invoice cancellation, the v0.10.1 source. Re-check against the running node on day 1, because the RPC is marked "not stable yet".

## Network topology

```
student node  ==(channel, funded by student, public=false)==>  HUB  ==(channel, funded by hub)==>  tutor node
                                                                |
                                                   public channels to bottle and bracer
                                                   (testnet public nodes, optional, for reachability)
```

* Every user node peers only with the hub. Users never open channels with each other.
* The hub opens a channel toward each tutor so the tutor has inbound liquidity from the first minute.
* Each student node opens a channel to the hub when the student tops up.
* All payments are two hops. Student node to hub, hub to tutor node.

## Configuration constants (Fiber core)

The complete registry of every constant, environment variable and secret is [`docs/specs/constants.md`](../specs/constants.md). Where the two differ, the registry wins (DR-014). The table below keeps the Fiber core values for reading this document on its own.

| Name | Default | Notes |
|---|---|---|
| `FIBER_VERSION` | 0.10.1 | Check `node_info.version` on every node at startup and refuse to run otherwise |
| `CURRENCY` | `Fibt` | Testnet invoices. `Fibb` is mainnet |
| `TICK_SECONDS` | 60 | Length of a billed minute |
| `DEMO_TICK_SECONDS` | 15 | Demo mode only. Each 15 seconds bills one full minute's price, labelled "Demo speed" |
| `DEPOSIT_MINUTES` | 10 | Held at booking, settled at minute 10 if both are present, released otherwise |
| `NO_SHOW_GRACE_MINUTES` | 10 | After the booked start time |
| `DEMO_NO_SHOW_GRACE_MINUTES` | 2 | Demo mode only, so judges can see a deposit resolve |
| `BOOKING_MAX_LEAD_HOURS` | 12 | Bookings further ahead need deferred deposits (roadmap) |
| `PRESENCE_HEARTBEAT_SECONDS` | 5 | Browser sends a heartbeat |
| `PRESENCE_TIMEOUT_SECONDS` | 15 | Missing for this long pauses the session |
| `ABANDON_AFTER_MINUTES` | 10 | Paused this long ends the session |
| `TICK_RETRY_DELAYS_SECONDS` | 2, 5, 10 | Then pause |
| `TICK_INVOICE_EXPIRY_SECONDS` | 120 | Short lived per tick invoices |
| `HOLD_FINAL_EXPIRY_MS` | 57,600,000 (16 hours) | The minimum Fiber allows for `final_expiry_delta` |
| `HUB_FEE_PPM` | 25,000 (2.5 percent) | Hub's `tlc_fee_proportional_millionths` on channels toward tutors, verified by spike D2 |
| `STUDENT_MAX_FEE_RATE` | 30 per thousand | `send_payment.max_fee_rate`, must exceed the hub fee |
| `TUTOR_INBOUND_CKB` | 3,000 | Size of the hub's channel toward each pilot tutor on testnet. 6,000 for demo tutors |
| `TUTOR_ONCHAIN_RESERVE_CKB` | 200 | On chain CKB the treasury sends each tutor node so it can hold its side of the channel reserve. Confirm the exact need in spike D1 |
| `TESTNET_RATE_MAX_USD_PER_MINUTE` | 0.50 | Keeps testnet liquidity from draining. Production allows up to $5 |
| `MIN_CHANNEL_CKB` | 500 | Never fund below this |
| `DEMO_USD_PER_CKB` | 0.01 | Display only, testnet only, always labelled |
| `TLC_EXPIRY_LIMIT_MS` | 172,800,000 (2 days) | Passed as `tlc_expiry_limit` on deposit payments so the 16 hour hold plus the hub's expiry delta fits. Confirm in spike D3 |

Worked example. A rate of $0.25 a minute at 0.01 USD per CKB is 25 CKB a minute, which is 2,500,000,000 shannons, `"0x9502f900"` in hex. A 20 minute demo session moves 500 CKB. A student top up of $20 opens a 2,000 CKB channel.

## How Dakika earns its fee on Fiber

The cleanest design uses Fiber's own routing fees. The hub sets `tlc_fee_proportional_millionths` to 25,000 (2.5 percent) on its channels toward tutors. Fiber computes a forwarding fee from the outbound channel, so every payment the hub forwards to a tutor pays the hub 2.5 percent. The tutor receives the full rate, and the student pays rate plus 2.5 percent as the route fee, which `send_payment` reports in `fee`.

* The student's payment must allow it, so the gateway passes `max_fee_rate` of 30 (per thousand) or an explicit `max_fee_amount`.
* Fees are set with `open_channel` (`tlc_fee_proportional_millionths`) or later with `update_channel`.
* Spike D2 (day 3) confirms this works end to end on testnet. Fallback is a separate fee invoice from the hub every 10 ticks.

This is a Fiber native business model. Dakika is a routing node that earns fees for liquidity and reliability, which is exactly how a payment channel network is meant to work.

## RPC call sequences

All calls are JSON-RPC 2.0 over HTTP to a node's RPC port (default 8227), made only by the gateway. Numbers are hex strings. Examples use placeholders.

### A. Hub setup (once)

1. `node_info` on the hub. Check `version` is 0.10.1, read `pubkey`.
2. `connect_peer` with the bottle and bracer addresses.
3. `open_channel` to each public node with at least 500 CKB, `public: true`.
4. `list_channels` until each is `ChannelReady`.

### B. Tutor activation (J1)

```json
{"jsonrpc":"2.0","id":1,"method":"connect_peer","params":[{"address":"<tutor node multiaddr>"}]}
{"jsonrpc":"2.0","id":2,"method":"open_channel","params":[{
  "pubkey":"<tutor node pubkey>",
  "funding_amount":"0x45d964b800",
  "public":true,
  "tlc_fee_proportional_millionths":"0x61a8"
}]}
```

Before this, the treasury sends `TUTOR_ONCHAIN_RESERVE_CKB` (200 CKB) on chain to the tutor node, because each side of a v0.10 channel keeps a reserve of about 100 CKB (99 for the commitment cell plus 1 for the shutdown fee). Sent to the hub. `0x45d964b800` is 3,000 CKB. `0x61a8` is 25,000 ppm. The tutor node must accept it (auto accept, or `accept_channel` from the tutor node if auto accept is off). Then poll `list_channels` on the hub until the channel is `ChannelReady`, wait a few seconds for gossip, and run a dry run payment to confirm the route.

### C. Student top up (J2, testnet mock)

1. Treasury sends testnet CKB on chain to the student node's funding address (CCC transaction). The amount covers the channel funding plus the 100 CKB reserve and about 62 CKB for change and fees.
2. Student node `connect_peer` to the hub.
3. Student node `open_channel` to the hub with the top up amount plus reserve. `public: false` is fine since the student only sends.
4. Poll until `ChannelReady`.

### D. One tick (J4)

Tutor node.

```json
{"jsonrpc":"2.0","id":3,"method":"new_invoice","params":[{
  "amount":"0x9502f900",
  "currency":"Fibt",
  "description":"dakika:<session_id>:<minute>",
  "expiry":"0x78"
}]}
```

Returns `invoice_address` and `invoice`. Gateway then calls `parse_invoice` on the student node and checks the payee and amount (see Guards).

Student node.

```json
{"jsonrpc":"2.0","id":4,"method":"send_payment","params":[{
  "invoice":"<invoice_address>",
  "max_fee_rate":"0x1e",
  "timeout":"0x1e"
}]}
```

Returns `payment_hash` and `status`. Poll `get_payment` on the student node until `Success` or `Failed`, and `get_invoice` with the `payment_hash` on the tutor node until `Paid`. Record `fee` from the payment for the receipt.

Preflight dry run. The first tick of a session, and the first tick after any failure, is preceded by the same `send_payment` with `"dry_run": true`, which checks a route exists and returns the fee without paying.

### E. Booking deposit with a hold invoice (J3, J5)

1. Gateway generates a random 32 byte preimage and its SHA-256 hash. Stores the preimage encrypted against the booking.
2. Tutor node.

```json
{"jsonrpc":"2.0","id":5,"method":"new_invoice","params":[{
  "amount":"0x5d21dba00",
  "currency":"Fibt",
  "description":"dakika-deposit:<booking_id>",
  "payment_hash":"<hash>",
  "hash_algorithm":"sha256",
  "expiry":"0xe10",
  "final_expiry_delta":"0x36ee800"
}]}
```

`0x5d21dba00` is 250 CKB (10 minutes at 25 CKB). `0x36ee800` is 57,600,000 ms, the 16 hour minimum.

3. Student node `send_payment` with the invoice, **without** the short tick `timeout` (a timeout cancels a payment that has not completed, and a held payment stays incomplete until settled) and with `tlc_expiry_limit` set to `TLC_EXPIRY_LIMIT_MS`. The tutor node's `get_invoice` shows `Received` while the funds are held. Booking becomes `deposit_held`. Deposit payments are exempt from the "stuck Inflight" rule in the failure matrix, since `Inflight` is their normal state while held.
4. Resolution.
   * Settle (both present for 10 minutes, at minute 10, or student no-show after the grace period).

```json
{"jsonrpc":"2.0","id":6,"method":"settle_invoice","params":[{"payment_hash":"<hash>","payment_preimage":"<preimage>"}]}
```

   * Cancel (tutor no-show, timely student cancel, neither attends, or the session ends before minute 10, in which case the completed minutes are then paid with one normal invoice).

```json
{"jsonrpc":"2.0","id":7,"method":"cancel_invoice","params":[{"payment_hash":"<hash>"}]}
```

Important finding. The RPC comment says `cancel_invoice` works only on `Open` invoices, but the v0.10.1 source (`fiber/network.rs`, `cancel_invoice`) also allows cancelling a `Received` hold invoice as long as no preimage has been stored, and then fails the held payment back to the payer. That is exactly the tutor no-show path. Test it on day 6, and never store the preimage on the tutor node until we intend to settle.

Hold invoice timing. Funds are held up to `final_expiry_delta` (at least 16 hours). That is why bookings in the MVP must start within 12 hours, leaving a 4 hour safety margin, and why the deposit resolution job must always run. An unresolved hold locks the student's funds and the route's liquidity.

## Guards (in the gateway, before any payment)

1. The method is in the allow list. Anything else is rejected.
2. For a tick invoice, `parse_invoice` payee pubkey equals the session's tutor node pubkey.
3. Invoice amount equals the session's frozen tick amount, and currency is `Fibt`.
4. Session total spend (settled deposit, paid ticks and their fees) plus this tick and its expected fee is at most the cap.
5. The session is `running` and both participants are present.
6. Idempotency. A tick `(session_id, minute)` can be paid only once. A retry reuses the same invoice if it is still `Open`, otherwise it creates a new one only if the previous is `Expired` or `Cancelled` and the student's payment is `Failed`.

## Failure handling matrix

| Error or state | Where seen | Action |
|---|---|---|
| `Failed to build route` | `send_payment` or dry run | Retry with backoff. Common right after `ChannelReady` while gossip catches up |
| Payment `Failed` with an insufficient balance error | `get_payment` | Pause session, prompt the student to top up |
| `IncorrectOrUnknownPaymentDetails` | `get_payment` | Invoice expired or mismatched. Create a fresh invoice and retry once |
| Tick payment stuck `Inflight` past the timeout | `get_payment` | Treat as failed for UI, keep polling in the background, reconcile later. Never applies to deposit payments |
| Tutor node unreachable | gateway | Pause, show "We could not reach Amina's payment account" |
| Version mismatch | startup check | Refuse to start the node, alert the operator |
| HTTP 429 from a node | gateway | Back off, and never send ticks for the same node concurrently |
| Short network drop (14 to 30 seconds) during an in flight payment | known Fiber issue 1791 can force close | Use wired VPS networking, never run nodes on laptops or Wi-Fi during demos |

## Liquidity budget for testnet

| Item | CKB |
|---|---|
| Hub channels to bottle and bracer | 2 x 1,000 = 2,000 |
| Hub channels toward 3 pilot tutors | 3 x 3,000 = 9,000 |
| Hub channels toward 3 demo tutors (larger, used by judges through January) | 3 x 6,000 = 18,000 |
| Student channels (6 students, funded by mock top ups from the treasury) | 6 x 2,000 = 12,000 |
| On chain reserve for each tutor node | 6 x 200 = 1,200 |
| Hub side reserves on student channels, if the hub must hold one | 6 x 100 = 600 |
| Change and fees (about 62 per node for 13 nodes) plus margin | 1,500 |
| Total to raise from the faucet and DevRel | about 45,000 |

Keeping demo tutors liquid through January. Each 20 minute judge trial at $0.25 a minute moves 500 CKB from the hub to the demo tutor. The mock withdrawal therefore pays the tutor's balance back to the hub (a normal Fiber payment from the tutor node to a hub invoice), which refills the hub's outbound capacity toward that tutor. An operator script does the same nightly for demo tutors.

Ask in Build on CKB on day 1 for extra testnet CKB if the faucet limit is low, and for RUSD if we want stablecoin channels (the RUSD faucet was failing on 4 December).

## RUSD stretch (only if obtained by day 7)

* Channels for RUSD need `funding_udt_type_script` on `open_channel` and `udt_type_script` on invoices and payments, plus 181 CKB reserve per side.
* Public nodes give zero RUSD inbound, which does not affect us because the hub provides inbound to tutors.
* The RUSD type script on testnet is code hash `0x1142755a044bf2ee358cba9f2da187ce928c91cd4dc8692ded0337efa677d21a`, hash type `type`, args `0x878fcc6f1f08d48e87bb1c3b3d5083f23f8a39c5d5c764f253b55b998526439b`.

## Things we deliberately do not use

| Feature | Why not |
|---|---|
| Keysend | The receiver cannot see keysend payments over RPC, and the tutor must confirm every minute |
| Browser node (fiber-js) in the MVP | Needs COOP and COEP headers that conflict with embedded calls, and stops when the tab sleeps. Roadmap |
| Cross chain hub to Lightning | Demo grade with open bugs. Roadmap via CKBolt |
| fnn 0.11 release candidate and its hosted LSP | Not for production, irreversible migration, known force close bug. Roadmap once stable |
| Multi path payments | Ticks are tiny, so single path is enough |
