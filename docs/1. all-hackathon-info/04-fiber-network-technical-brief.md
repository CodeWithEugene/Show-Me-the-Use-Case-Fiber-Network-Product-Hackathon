# Fiber Network technical brief for builders

What Fiber can and cannot do on 4 December 2026, written so we choose a product that will work in a live demo. The full research, with every source, is in `docs/_research/notes/B-fiber-technical.md`.

## What Fiber is

Fiber Network is a payment channel network on Nervos CKB, similar in design to Bitcoin's Lightning Network. Two parties lock funds in a channel on CKB once, then pay each other off chain as many times as they like, instantly and almost free. Payments can hop across several channels to reach someone you have no direct channel with. Unlike Lightning, channels can hold CKB or a token (a UDT such as the RUSD stablecoin), and the node can run inside a web browser through WebAssembly.

Nervos CKB is a proof of work layer 1 blockchain. Its Cell model is a generalised UTXO model, and its virtual machine is RISC-V, so it can verify almost any cryptography.

## Versions and stability

| Version | Date | Status | Use it? |
|---|---|---|---|
| v0.11.0-rc2 | 2 Dec 2026 | Release candidate, "not for mainnet", first hosted LSP | Only if offline receive is essential, and then run both ends yourself |
| **v0.10.1** | 13 Nov 2026 | **Latest stable** | **Yes. Pin this and do not upgrade during the hackathon** |
| v0.9.x and older | before Nov 2026 | Old | No. A 0.10 node cannot open a new channel with a 0.9 peer |

The v0.10 change broke channel opening with older peers. Most July hackathon libraries and both official product demos predate it and need updating before reuse. The RPC is still marked "not stable yet".

## What works today on testnet

| Capability | Status | Product use |
|---|---|---|
| CKB channels and payments | Works | Any CKB priced product |
| RUSD stablecoin channels | Works, but the RUSD faucet was failing on 4 Dec (fiber issue 1826) and public nodes give zero RUSD inbound | Dollar priced products, if we obtain RUSD early |
| Multi hop routing and trampoline routing | Works | Paying anyone through a hub |
| Invoices (fibt prefix), amountless invoices | Works. Not compatible with Lightning invoices | Checkout, QR payments |
| Hold invoices | Works. Funds held until the receiver settles or cancels. Minimum expiry 16 hours | Escrow, pay on delivery, fair exchange, game wagers |
| Keysend (pay to a node key without an invoice) | Works. The receiver cannot see keysend payments over RPC | Tips, streaming ticks |
| Custom records on a payment (up to 2048 bytes) | Works | Messages, receipts, metadata attached to a payment |
| Basic multi path payments | Works. Atomic multi path is research only | Larger payments |
| One way channels | Works, private only | Pay as you go sessions |
| Dry run route and fee check | Works | Show "this will cost X" before paying |
| Browser node (`@nervosnetwork/fiber-js` 0.10.1) | Works. Needs COOP and COEP headers. Stops when the tab closes | No install wallets |
| Built in watchtower | On by default | Safety while offline |
| Cross chain hub to Bitcoin Lightning | Demo grade with open bugs. CKBolt by TEX Labs is the usable third party option | Accept payments from Lightning wallets |
| Hosted multi tenant LSP with offline receive | Release candidate only | Mobile wallets later |

## What does not exist yet

* No mainstream wallet holds a Fiber balance. JoyID and Neuron do not. Our product must embed a browser node, host a node per user, or use a hub or custodial model.
* No webhook for "invoice paid" and no `list_invoices`. The merchant backend polls `get_invoice` by payment hash.
* No official mobile SDK.
* No offline receive on the stable version.
* No in-payment asset swap, no PTLCs, no general conditional payment protocol beyond hold invoices.
* No mainnet stablecoin channels with the public nodes, since they hold no USDI.

## Channel economics on testnet

| Item | Amount |
|---|---|
| Reserve per side of a CKB channel | 100 CKB, not spendable |
| Minimum funding public nodes auto accept | 500 CKB (499 stays pending) |
| What public nodes add to your channel | 250 CKB, so you get 400 CKB outbound and 150 CKB inbound |
| Extra on chain CKB to keep for change and fees | about 62 CKB |
| Reserve per side of an RUSD channel | 181 CKB, plus at least 20 RUSD to be auto accepted |
| Routing fee default | 0.1 percent per hop |
| Example fee | 3 CKB over two hops cost 0.006 CKB |

## Real world speed

The README claims around 20 ms. Builders measure about 0.5 seconds in ideal setups and 3 to 5 seconds through an LSP with external signing. The official EV charging demo pays one invoice every 5 seconds. Design the interface for 1 to 5 seconds per payment and always show a pending state.

## Public testnet nodes

| Name | Node key | Browser address |
|---|---|---|
| bottle | `02b6d4e3ab86a2ca2fad6fae0ecb2e1e559e0b911939872a90abdda6d20302be71` | `/dns4/bottle.fiber.channel/tcp/443/wss/p2p/QmXen3eUHhywmutEzydCsW4hXBoeVmdET2FJvMX69XJ1Eo` |
| bracer | `0291a6576bd5a94bd74b27080a48340875338fff9f6d6361fe6b8db8d0d1912fcc` | `/dns4/bracer.fiber.channel/tcp/443/wss/p2p/QmbKyzq9qUmymW2Gi8Zq7kKVpPiNA1XUJ6uMvsUC4F3p89` |

TCP addresses use port 8119 on the same hosts. More nodes at https://dashboard.fiber.channel/nodes.

## The architecture that works in two weeks

```
User's browser (fiber-js 0.10.1 node, or a hosted node per user via CKB KeyWay)
      |  WebSocket over TLS
      v
Our hub node (fnn 0.10.1 on a VPS, public, WSS on 443, funded with testnet CKB)
      |  hub opens channels toward merchants so they can receive
      v
Merchant or service node(s)  <--  our app backend (private JSON-RPC, polls get_invoice, business logic)
```

There is no shared public LSP for this hackathon, so the hub is ours to run. It is our "LSP".

## Libraries worth building on

| Library | Why |
|---|---|
| `@nervosnetwork/fiber-js` 0.10.1 | Official browser node |
| CKB KeyWay (`@ckb-keyway/react` 0.2.16, MIT, updated 4 Dec) | Email login, signing keys held through Lit, and a hosted Fiber node per user. The best onboarding shortcut available. Third party, single maintainer, testnet only |
| fiber-pay (`@fiber-pay/sdk` 0.3.3, MIT, by Fiber DevRel) | Typed SDK, React hooks for browser nodes with passkeys, L402 proxy |
| `@ckb-ccc/core` 1.24.0 | On chain wallet connection and signing (JoyID and others) |
| fiber-forge (`@truthixify/fiber-forge` 0.4.1) | One command local Fiber network for development and tests |
| Fiber Test Lab | Reproduces nine failure scenarios to test our error handling |
| FiberNuts and cdk-fiber | Cashu ecash on Fiber, if the product needs private bearer balances |
| Fiber Offers (`@fiber-offers/sdk`) | Static payment offers that resolve to fresh invoices, like a printed shop QR |
| fiber-checkout 0.1.2 | React QR checkout component that polls invoice status |

Avoid repositories without a licence (FiberGuard Session, FiberKit, Conduit, Fikey). We cannot legally reuse that code.

## What is safe to demo end to end, ranked by confidence

1. Metered or streaming pay as you go services (per minute, per MB, per call, per second of media).
2. Merchant QR checkout where we also ship the payer app.
3. Paywalls and HTTP 402 for content and APIs.
4. Hold invoice escrow (marketplace, bounty, milestone, wager, pay for verified result).
5. Pay per message social or tipping using custom records.
6. RUSD stablecoin products, only if RUSD is secured early.
7. Ecash on FiberNuts, with the custodial mint stated openly.

## Traps to avoid

1. Mixing versions. Check `node_info.version` on both ends.
2. Upgrading to the 0.11 release candidate mid hackathon.
3. Counting on RUSD without having it in hand.
4. Funding 499 CKB to a public node.
5. Paying immediately after `ChannelReady`. Retry with backoff when you see "Failed to build route".
6. Opening channels live on camera. Pre open them.
7. Exposing the node RPC port (8227) to the internet. Put a backend in front.
8. Expecting a paid webhook. Poll and verify on the server before delivering anything.
9. Forgetting COOP and COEP headers for the browser node, and hosting on a platform that cannot set them.
10. Relying on a browser tab for long running sessions. Network drops of 14 to 30 seconds mid payment can force close a channel.
11. Losing browser node keys. Persist and back them up.
12. Designing a hold invoice that should expire in seconds. Cancel explicitly instead.
13. Promising sub second payments on stage.
14. Sending many concurrent payments. The node returns HTTP 429 under load, so batch ticks every few seconds.
15. Depending on stale July repos.
16. Claiming mainnet readiness. Testnet with honest labels is expected.

## Day one checklist

1. Pin fnn 0.10.1 and fiber-js 0.10.1.
2. Run fiber-forge locally for development.
3. Stand up the VPS hub with WSS on 443 and open channels to bottle and bracer.
4. Claim testnet CKB for every node and every demo account. Ask in Build on CKB for RUSD if the product needs it.
5. Check that the hosting platform can set cross origin isolation headers.
6. Pre open demo channels and record a fallback video of the payment flow by day 10.
