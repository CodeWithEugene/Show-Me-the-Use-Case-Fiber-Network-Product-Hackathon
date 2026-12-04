# B. Fiber Network technical picture (as of 4 December 2026)

Research note for picking a product that will actually work in a live demo during "Show Me the Use Case" (4 to 18 December 2026, submissions close 18 December 23:59 UTC). Everything below was checked against primary sources on 4 December 2026. Where something could not be verified it says so.

Primary sources used throughout

* Fiber repo, default branch `develop` https://github.com/nervosnetwork/fiber
* Releases https://github.com/nervosnetwork/fiber/releases
* RPC reference (generated) https://github.com/nervosnetwork/fiber/blob/develop/crates/fiber-lib/src/rpc/README.md
* Official docs https://www.fiber.world/docs
* Hackathon announcement https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371
* Hackathon docs (from the July event, still linked) https://github.com/RetricSu/fiber-hackathon-docs

---

## 1. Headline facts for decision making

1. **Use Fiber v0.10.1 and nothing older.** v0.10.0 (13 Nov) introduced Channel V2 P2P messaging. A 0.10.x node cannot open a new channel with a 0.9.x or older peer. Every hackathon library pinned to 0.8 or 0.9 is broken for new channels against today's public testnet nodes unless it is upgraded. Notice from the Fiber team https://talk.nervos.org/t/notice-fiber-v0-10-1-documentation-is-live/11226
2. **v0.11.0-rc2 (2 Dec) is a release candidate and says "Do not use it on mainnet".** It removes V1 completely and ships the first hosted LSP. It is wire compatible with 0.10.x for V2 traffic, but an open issue shows a channel force closing after one side upgrades (https://github.com/nervosnetwork/fiber/issues/1796). Only use it if the product needs the hosted LSP, and then run both ends yourself.
3. **Testnet is the place to demo.** Mainnet works and has two public nodes, but the mainnet public nodes hold no USDI, so UDT (stablecoin) channels cannot be opened with them. On testnet the public nodes accept RUSD channels. https://github.com/nervosnetwork/fiber/blob/develop/docs/network-nodes.md
4. **The testnet RUSD faucet is broken today.** Issue opened 4 December by another hackathon team (building a remittance app called KirimLah). Claiming RUSD through JoyID fails with script error code 26. https://github.com/nervosnetwork/fiber/issues/1826 . A stablecoin demo needs a plan B (see Traps).
5. **There is no shared public LSP for the hackathon.** The organisers say teams must run the Fiber service they need themselves, locally or on a server. Community LSPs exist on testnet but run unmerged forks.
6. **Receiving needs inbound liquidity and an online node.** Public testnet nodes give only 250 CKB inbound on a CKB channel and zero inbound on a UDT channel. Offline receive only exists in the 0.11 RC hosted LSP.
7. **Real world payment latency is seconds, not 20 ms.** The README claims p2p latency around 20 ms. Measured numbers from builders are about 0.5 s in ideal conditions and 3 to 5 s through an LSP with external signing (sources in section 9).

---

## 2. Version, cadence, stability

| Version | Date | Status | Notes |
|---|---|---|---|
| v0.11.0-rc2 | 2026-12-02 | pre-release | V1 removed, DB epoch `20261113000001`, hosted LSP, "Not for mainnet" |
| v0.11.0-rc1 | 2026-11-27 | pre-release | same scope |
| **v0.10.1** | 2026-11-13 | **Latest stable** | V2 shutdown and reestablish fixes |
| v0.10.0 | 2026-11-13 | stable | Channel V2 P2P, breaking for new channels with older peers |
| v0.9.1 | 2026-09-11 | stable | |
| v0.9.0 | 2026-08-06 | stable | migration system, backup and restore, install scripts |
| v0.8.0 / v0.8.1 | 2026-04-03 / 04-15 | stable | `peer_id` replaced by `pubkey` in all RPCs, external funding, `fnn-cli`, `list_payments` |
| v0.7.x, v0.6.x | Nov 2025 to Feb 2026 | old | |

Source https://github.com/nervosnetwork/fiber/releases and https://github.com/nervosnetwork/fiber/blob/develop/CHANGELOG.md

Cadence is roughly one minor release every one to two months with several RCs in between. Breaking changes are frequent (0.8 renamed RPC fields, 0.10 changed the channel protocol, 0.11 removes V1 and changes storage). The RPC README itself says "APIs are not stable yet and may change in the future". The README warns the implementation "is still a work in progress". Releases ship prebuilt binaries for macOS (arm64 and x86), Linux and Windows, plus Docker images `nervos/fiber` and `ghcr.io/nervosnetwork/fiber`.

The repo is MIT licensed (license added in v0.10.0), 61 stars, 124 open issues, last push 3 December 2026.

Practical rule. Pin `fnn` 0.10.1 and `@nervosnetwork/fiber-js@0.10.1` (npm `latest` is 0.10.1, `next` is 0.11.0-rc2). Do not upgrade during the hackathon.

---

## 3. RPC surface (v0.10.1 / develop)

Full reference https://github.com/nervosnetwork/fiber/blob/develop/crates/fiber-lib/src/rpc/README.md . The docs site mirrors it at https://www.fiber.world/docs/api-reference . JSON-RPC over HTTP on `127.0.0.1:8227` by default. The RPC README says exposing the port to arbitrary machines is "dangerous and strongly discouraged". Auth is optional Biscuit tokens (https://github.com/nervosnetwork/fiber/blob/develop/docs/biscuit-auth.md).

### Modules and methods

| Module | Methods | What matters for a product |
|---|---|---|
| Info | `node_info` | pubkey, version, features, auto accept policy, UDT config |
| Peer | `connect_peer`, `disconnect_peer`, `list_peers` | peers are identified by hex `pubkey` since 0.8 |
| Channel | `open_channel`, `accept_channel`, `abandon_channel`, `list_channels`, `shutdown_channel`, `update_channel`, `open_channel_with_external_funding`, `submit_signed_funding_tx`, `get_channel_signing_status`, `submit_channel_signature` | external funding lets a user's own wallet sign the funding tx |
| Invoice | `new_invoice`, `parse_invoice`, `get_invoice`, `cancel_invoice`, `settle_invoice` | hold invoices supported, see below |
| Payment | `send_payment`, `get_payment`, `build_router`, `send_payment_with_router`, `list_payments` | keysend, MPP, trampoline, custom records, dry run |
| Graph | `graph_nodes`, `graph_channels` | gossip view of the network |
| Cch | `send_btc`, `receive_btc`, `get_cch_order` | Lightning bridge, see section 6 |
| Watchtower | `create_watch_channel`, `remove_watch_channel`, `update_revocation`, settlement and preimage methods, signing status | built in watchtower is on by default |
| Lsp (0.11 RC) | `lsp_get_status`, `lsp_register_tenant`, `lsp_ensure_tenant`, `lsp_evict_tenant`, `lsp_revoke_tenant_tokens`, `lsp_list_tenants`, `lsp_get_payment_delivery` | multi tenant hosted LSP |
| Subscription | `subscribe` over WebSocket on `rpc.ws_listening_addr` | topics are only `channel_signing` and `watchtower_signing` |
| Admin, Dev, Prof | `backup`, low level TLC and commitment methods, `pprof` | not for products |

### Invoices

* Format is Fiber specific, BOLT 11 inspired but molecule encoded and bech32m. Prefix `fibt` for testnet, `fibb` mainnet, `fibd` devnet. **Not compatible with Lightning invoices.** Spec https://github.com/nervosnetwork/fiber/blob/develop/docs/specs/payment-invoice.md
* `new_invoice` params are amount, description, currency (`Fibt`), optional preimage or hash, `expiry` in seconds, `final_expiry_delta` (minimum 16 hours, maximum 14 days), `udt_type_script` for stablecoin invoices, `hash_algorithm` (`ckb_hash` default or `sha256`), `allow_mpp`, `allow_trampoline_routing`.
* Statuses are `Open`, `Received` (TLC held, not settled), `Paid`, `Cancelled`, `Expired`.
* **Hold invoices work.** Pass `payment_hash` without a preimage, the TLC is held in `Received` until you call `settle_invoice` with the preimage or `cancel_invoice`. Official demos use this for escrow and games (https://github.com/quake/fiber-demo) and an interactive tutorial covers it.
* Amountless invoices are allowed (donation style).
* **There is no `list_invoices` and no push event for "invoice paid".** You poll `get_invoice` by payment hash. The community `fiber-checkout` component polls every 2 seconds. Build the backend around polling.

### Payments

* `send_payment` takes `invoice` or `target_pubkey` plus `amount`. Options include `keysend`, `udt_type_script`, `max_fee_amount`, `max_fee_rate` (default 5 per thousand), `max_parts` (MPP), `trampoline_hops`, `hop_hints` for private last hop channels, `custom_records` (map of u32 to bytes, total at most 2048 bytes), `allow_self_payment` for rebalancing, `timeout`, and `dry_run` to check route and fee without paying.
* **Keysend works** (`keysend: true`, random hash generated).
* **Basic MPP works.** Atomic MPP is a research item only (README roadmap).
* Status flow is `Created` to `Inflight` to `Success` or `Failed`. `get_payment` and `list_payments` (paginated, default 15) are sender side only.
* A receiver of a keysend has no RPC view of the incoming payment. The Trickle library meters on channel balance deltas for this reason (https://github.com/LusoCryptoLabs/trickle). Fiber Chat reads messages by watching payment records on nodes it controls.
* Default forwarding fee is 1000 ppm (0.1 percent) per hop, configurable per channel.

### Channels

* Default `commitment_delay_epoch` is 1 epoch (about 4 hours). Default `tlc_expiry_delta` 4 hours (open) or 1 day (accept).
* **One way channels** (`one_way: true`) exist, private only, payer to acceptor only. Good fit for pay as you go.
* Private channels (`public: false`) are not announced and need `hop_hints` to be paid through.
* State machine `NegotiatingFunding`, `CollaboratingFundingTx`, `SigningCommitment`, `AwaitingTxSignatures`, `AwaitingChannelReady`, `ChannelReady`, `ShuttingDown`, `Closed`, `Stale`.

### Roadmap items that do **not** exist yet

From the README TODO list. Programmable conditional payments (PTLC, hold invoice application protocols, on chain conditions) are not done. Advanced liquidity management (Loop In and Out, provider mode) is "under active development, not yet released". Atomic MPP is long term research.

---

## 4. Assets, stablecoins and UDT channels

* Channels can be funded in CKB or in a whitelisted UDT (xUDT). RGB++ assets are listed as supported by the README but no public node advertises an RGB++ asset today.
* The default testnet config whitelists exactly one UDT, **RUSD** (Stable++ testnet). Type script code hash `0x1142755a044bf2ee358cba9f2da187ce928c91cd4dc8692ded0337efa677d21a`, args `0x878fcc6f1f08d48e87bb1c3b3d5083f23f8a39c5d5c764f253b55b998526439b`. https://github.com/nervosnetwork/fiber/blob/develop/config/testnet/config.yml
* Mainnet whitelists **USDI**, but mainnet public nodes hold none, so no UDT channel can be opened with them yet.
* Testnet public nodes auto accept RUSD channels of at least 20 RUSD and contribute **zero** RUSD inbound.
* A UDT channel also needs a CKB reserve, 181 CKB per side for a token with 32 byte args such as RUSD (https://www.fiber.world/docs/faq/troubleshooting).
* Getting RUSD. Official path is the Stable++ faucet https://testnet0815.stablepp.xyz/faucet , claimed through a wallet such as JoyID testnet and then transferred to the node address (https://github.com/nervosnetwork/fiber/blob/develop/docs/public-nodes.md). That faucet is failing today (issue 1826).
* Any other xUDT is possible if **both** channel peers add it to `udt_whitelist`. That means your own nodes only, public nodes will not route it.
* Cross asset swap in a single payment is advertised in the README but there is no RPC for it and no public node offers it. Treat multi asset as "pick one asset per channel".
* cWBTC (wrapped BTC for the Lightning bridge) has a testnet faucet at https://faucet-cwbtc.ckb.dev .

---

## 5. Fiber in the browser, mobile and wallets

### Browser (fiber-js / WASM)

* `@nervosnetwork/fiber-js` 0.10.1 on npm (MIT). It runs a full Fiber node in two Web Workers with IndexedDB storage. API mirrors the RPC (`fiber.invokeCommand("list_peers", [])`, `nodeInfo()`, etc). https://github.com/nervosnetwork/fiber/blob/develop/fiber-js/README.md and https://www.fiber.world/docs/build/sdk/wasm-node
* Hard requirements. The page must be cross origin isolated (COOP and COEP headers) because it creates `SharedArrayBuffer`. ESM bundler, WASM served as `application/wasm`.
* Browser nodes cannot accept inbound connections. They dial public nodes over WSS (`/dns4/bottle.fiber.channel/tcp/443/wss/...` and `bracer`). Two browser nodes can only pay each other through a public node.
* The node lives only while the tab lives. Docs say long lived scenarios "should usually prefer fnn". Keys must be persisted by the app, clearing browser data loses the node unless backed up.
* Proven in the wild. The official "Charge as you go" demo, CKB KeyWay (optional browser node), CKBolt and the interactive tutorials all run fiber-js.
* Interactive tutorials (browser labs against live testnet) cover WASM node connect, channel open and keysend, one way channel, close and recover, multi hop invoice, hold invoice, pay for verified result, unlock encrypted data with the preimage, and RUSD payment. https://www.fiber.world/docs/build/interactive-tutorials
* Chrome extension works via an Offscreen Document (Chromium only, Firefox and Safari not supported). https://www.fiber.world/docs/build/browser-extension

### Mobile

* No official mobile SDK. `fiber-ffi` (https://github.com/joii2020/fiber-ffi) is a personal exploratory C ABI wrapper pinned to fnn **v0.9.0-rc2**, so it cannot open channels with 0.10 peers. Android demo https://github.com/joii2020/fiber-android-demo is from June 2026.
* fiber-js targets mobile browsers with WASM, Workers and IndexedDB, but a backgrounded mobile tab will drop the node.
* `@fiber-pay/react-native` exists but is experimental and its `payInvoice` has not been run end to end (https://github.com/RetricSu/fiber-pay).
* The Fiber team's own answer for mobile is the hosted LSP with signing kept in the wallet (https://talk.nervos.org/t/fiber-lsp-the-last-piece-of-the-puzzle-for-mobile-wallets/11408), which is RC only.

### Wallets

* **No mainstream wallet supports Fiber channels today.** The Fiber team said in January 2026 it is "actively pushing integration with JoyID" (https://talk.nervos.org/t/fiber-protocol-complete-network-tested-development-status-challenges-and-2026-outlook/9827). I found no release announcing it. Neuron has no Fiber support.
* JoyID is used only as an on chain wallet to claim faucet tokens or sign external funding.
* Community wallets and apps. Fiber Studio desktop app (https://github.com/chukwuma619/fiber-studio, MIT, getfiberstudio.com) runs fnn locally with a GUI and has a JIT LSP build. Cellula wallet (LusoCryptoLabs, web and Android, testnet only, passkey) uses their LSP2. CKB KeyWay wallet (email login, testnet). CKBolt (browser node plus Lightning bridge, https://ckbolt.texlabs.org).
* Implication. Your demo users will not "connect their Fiber wallet". The product must either embed a browser node, host a node per user, or use a custodial or LSP model.

---

## 6. Cross Chain Hub (CCH) to Bitcoin Lightning

* RPC module is literally described as "for cross chain hub demonstration". `send_btc` pays a Lightning invoice from Fiber, `receive_btc` lets a Lightning payer fund a Fiber invoice. It needs an operator running fnn with the CCH service plus an LND node. It uses one wrapped BTC token (cWBTC) at a fixed 1:1 rate.
* Open bugs include LND `fee_limit=0` causing "no route" (#1272), zero fee budgets from defaults (#1487), restart not recovering LND success (#1497), stuck TLC after cancel (#931), zero value `receive_btc` invoice not rejected (#1215). Many CCH hardening PRs are open right now (#1827).
* Usable third party option. **CKBolt** by TEX Labs runs a Lightning plus Fiber hub with dynamic pricing so Lightning wallets can pay CKB or RUSD merchants and vice versa, testnet, browser based. https://ckbolt.texlabs.org and https://talk.nervos.org/t/ckba-presents-question-time-with-tex-labs-and-ckbolt/11414 . Community self host kit "Fiber CCH Hub" is referenced by Twine.
* Verdict. Do not build a product whose core depends on running your own CCH in two weeks. If Lightning interop is a must, depend on CKBolt and show it as a third party rail, and label it in the submission.

---

## 7. LSP infrastructure (what exists, how to run it)

The announcement says "Fiber LSP infrastructure will be available for developers to use, but there will be no shared public LSP service". Concretely the options are below.

| Option | Status | What it gives | How to run |
|---|---|---|---|
| **Official hosted LSP** in fnn | v0.11.0-rc1/rc2 only (merged PR #1623) | One public trampoline node plus isolated tenant runtimes. Tenants keep channel signing keys in the wallet via `fiber-lsp-sdk` (Rust, compiles to WASM). Receive while client is offline via buffered delivery. Biscuit tenant tokens valid 30 days. | Enable `services: [fiber, ckb, rpc, lsp]`, generate Biscuit keypair with `biscuit-cli 0.6.0-beta.2`, set `rpc.biscuit_private_key_path`, fund the trampoline node. Docs https://github.com/nervosnetwork/fiber/blob/develop/docs/lsp.md , SDK https://github.com/nervosnetwork/fiber/blob/develop/crates/fiber-lsp-sdk/README.md , walkthrough https://talk.nervos.org/t/fiber-lsp-the-last-piece-of-the-puzzle-for-mobile-wallets/11408 |
| Cellula LSP2 (LusoCryptoLabs) | testnet, public, runs a fork (https://github.com/LusoCryptoLabs/fiber) | wallet channels held at LSP, keys on device. Scale tested to 11,496 channels. Mainnet LSP funded by Community Fund DAO on 16 Nov 2026 | Not self host friendly in two weeks. https://talk.nervos.org/t/dis-cellula-on-fiber-a-wallet-a-checkout-and-an-ai-agent-on-a-public-mainnet-lsp/11089 |
| Studio LSP (ebubedev) | testnet, needs unmerged PR #1766 | JIT receive with no channel. Sender pays 10 CKB open fee, min 100 CKB, CKB only | Only via Fiber Studio 1.1.6 build. https://talk.nervos.org/t/receive-ckb-on-fiber-without-a-channel-or-inbound-liquidity/11375 |
| Fiber LSP Kit (hackathon 2nd place) | MIT, mocked FNN by default, not published on npm | JIT liquidity protocol with hold invoices and Groth16 linked proofs | https://github.com/calledAdo/fiber-lsp-kit |
| FiberFill, Fiber LSP (Cyborgsil), Sluice | hackathon prototypes, July 2026 | JIT inbound | see section 10 |
| DIY "LSP" | works today on 0.10.1 | Your own fnn hub node opens a channel **to** each user with your CKB, giving them inbound | plain `open_channel` from the hub after the user connects |

Performance warning. Issue #1814 reports a performance regression after the LSP merge, and #1695 an LSP external signer deadlock.

Recommendation. For a two week product the realistic "LSP" is **your own always on hub fnn node (0.10.1) on a VPS** that users' browser or hosted nodes open channels with, and that pushes inbound to merchants by opening channels toward them. Only try the 0.11 hosted LSP if offline receive is the core of the product and you can afford the RC risk.

---

## 8. Practical setup

### Running fnn

* One line installer `curl -sSfL https://raw.githubusercontent.com/nervosnetwork/fiber/main/tools/install/install.sh | bash` (defaults to `~/.fiber`), or download the release tarball (includes `fnn`, `fnn-cli`, configs), or Docker `nervos/fiber:v0.10.1`.
* Key file `ckb/key` holds a raw CKB private key. Start with `FIBER_SECRET_KEY_PASSWORD='...' RUST_LOG=info ./fnn -c config.yml -d .`
* Testnet config uses CKB RPC `https://testnet.ckbapp.dev/`. Local nodes do not need a public address. A public hub node needs ports 8228 (TCP) and optionally WSS on 443 for browser peers (https://github.com/nervosnetwork/fiber/blob/develop/docs/fiber-node-wss.md).
* Never expose 8227 publicly. Put a backend in front (Clasp, FiberGuard and Lightr all exist for this reason).

### Testnet public nodes (0.10.x)

| Name | Pubkey | TCP | Browser WSS |
|---|---|---|---|
| bottle | `02b6d4e3ab86a2ca2fad6fae0ecb2e1e559e0b911939872a90abdda6d20302be71` | `/dns4/bottle.fiber.channel/tcp/8119/p2p/QmXen3eUHhywmutEzydCsW4hXBoeVmdET2FJvMX69XJ1Eo` | `/dns4/bottle.fiber.channel/tcp/443/wss/p2p/QmXen3eUHhywmutEzydCsW4hXBoeVmdET2FJvMX69XJ1Eo` |
| bracer | `0291a6576bd5a94bd74b27080a48340875338fff9f6d6361fe6b8db8d0d1912fcc` | `/dns4/bracer.fiber.channel/tcp/8119/p2p/QmbKyzq9qUmymW2Gi8Zq7kKVpPiNA1XUJ6uMvsUC4F3p89` | `/dns4/bracer.fiber.channel/tcp/443/wss/p2p/QmbKyzq9qUmymW2Gi8Zq7kKVpPiNA1XUJ6uMvsUC4F3p89` |

Source https://www.fiber.world/docs/quick-start/network-resources . More nodes on https://dashboard.fiber.channel/nodes . Bootnodes (thrall, onyxia) are for discovery only and cannot hold channels.

### Funding and channel economics

* CKB from the Pudge faucet https://faucet.nervos.org (per claim amount not stated on the page, I could not verify the limit, plan for several claims or a team pooled wallet).
* V2 reserve is **100 CKB per side** of a CKB channel (99 commitment cell plus 1 shutdown fee), not spendable.
* Public nodes auto accept at **500 CKB** funding (499 is left pending as verified by the docs team), and contribute **250 CKB** of their own. So you get 400 CKB spendable outbound and 150 CKB inbound.
* Keep about 61 CKB extra for the change cell plus fees, so about 562 CKB on chain per node before opening.
* A UDT channel needs 181 CKB reserve per side plus at least 20 RUSD to be auto accepted by public nodes.
* On chain fees are tiny (shannons per KB). Off chain routing fee defaults to 0.1 percent per hop. The public nodes example showed 3 CKB sent over two hops costing 0.006003 CKB in fees.

### Time to CHANNEL_READY

* Requires the funding transaction to confirm on CKB testnet (block time around 8 to 10 seconds). In practice expect tens of seconds to a few minutes. I found no official figure.
* Known gotcha in the official manual. Right after `ChannelReady`, `send_payment` may fail with `Failed to build route` until gossip catches up, "wait a moment and try again".
* Issue #1560 documents channels stuck in `AwaitingChannelReady` for hours on 0.8.1 with no recovery RPC. Issue #1785 shows a channel stuck in `NegotiatingFunding` when auto accept fails TLC expiry validation.
* Script the open and pre open channels before the demo. Do not open a channel live on camera unless you have a fallback recording.

### Latency (measured, not marketing)

* README claim "0.0001 cent payment in your p2p connection latency, e.g. 20ms".
* LusoCryptoLabs LSP scale test. One payment between two wallets via LSP 3.8 to 5.0 s, 3.0 s on testnet after fixes (https://talk.nervos.org/t/one-fiber-lsp-11-496-channels/11068).
* Fiber team member reports about 500 ms per payment with a minimal setup and WebSocket signing (same thread).
* The official EV charging demo pays one invoice every 5 seconds.
* Design for 1 to 5 seconds per payment and show a pending state. Do not promise "instant" sub second UX on stage.

### Common errors reported by builders

From https://www.fiber.world/docs/faq/troubleshooting and the issue tracker.

* `Failed to build route` (no liquidity, target not in graph, or gossip lag).
* Version mismatch, 0.10 cannot open with pre 0.10 peer, "a successful peer connection alone does not prove channel version compatibility".
* Auto accept compares the **spendable** amount after reserve, so 150 CKB funding only offers 50 CKB.
* `IncorrectOrUnknownPaymentDetails` for expired or mismatched invoices.
* Cooperative close fails "while peer is offline" right after a restart, wait for reestablish.
* Short disconnects of 14 to 30 s during an in flight payment can force close a channel (#1791). Unstable Wi Fi on demo day is a real risk.
* `fnn --restore` onto a fresh node deletes restored table files (#1729). Back up the data dir by copying it while stopped.
* HTTP 429 under high concurrency payment load (#1742). Rate limit streaming payments.

---

## 9. The two official product demos

### "Charge as you go" EV charging

* Post https://talk.nervos.org/t/charge-as-you-go-running-fiber-network-inside-an-ev-charging-scenario/10293 (May 2026, by Sonny). Repo https://github.com/HappySonnyDev/fiber-charge-sim (no license file, last push May 2026). Live demo was https://54-180-28-237.sslip.io .
* Stack. Next.js 15 frontend with a **WASM Fiber light node in the browser**, Passkey login, Next API routes, SQLite admin dashboard, one Router (hub) fnn node and four Station fnn nodes, trampoline multi hop.
* Flow. Connect (passkey, browser node, auto connect to Router), Open Channel (user funds ≥100 CKB from faucet to the shown address), Start Charging (new invoice paid every 5 s at 0.5 CKB), Stop (session summary). The Router charges a 10 percent routing fee shown in the admin dashboard.
* Honest limits stated by the author. Everything runs on their VPS, all station nodes are theirs, revenue stats are in local SQLite, stations cannot self onboard.
* Relevance. It is the template for "metered service" products. It predates v0.10 so it needs re pinning to 0.10.1 before reuse.

### "Fiber chat" decentralized social

* Post https://talk.nervos.org/t/fiber-chat-a-decentralized-social-demo-based-on-fiber-network/10166 (April 2026, by chenyukang, a Fiber core dev). Repo https://github.com/chenyukang/fiber-chat (Rust, no license file). Docker `chenyukang/fiber-chat:latest`.
* Mechanism. Each message is JSON written into `send_payment.custom_records` on a tiny **keysend** payment. Intermediate hops earn fees and cannot read the payload (onion routing). Paying per message is anti spam.
* Stack. Chat UI frontend, Rust backend coordinating JSON-RPC and polling payment history on every node to rebuild the timeline, plus a bundled local CKB dev chain and three local Fiber nodes with seeded liquidity.
* Limits stated by the author. Local only, no inbox API in Fiber, backend observes all nodes, no E2E encryption, no wallet identity. The 2048 byte custom records cap bounds message size.

Other official demos worth knowing (all listed in https://www.fiber.world/showcase). `fiber-game` and `fiber-escrow` with hold invoices and adaptor signatures (https://github.com/quake/fiber-demo), `fiber-l402` paywall (https://github.com/RetricSu/fiber-l402), `fiber-audio-player` per second streaming (https://github.com/RetricSu/fiber-audio-player), and the Fiber Storybook explainer (https://fiber-storybook-seven.vercel.app/, story about a nap pod and luggage storage at an airport, https://talk.nervos.org/t/fiber-storybook-explaining-fiber-through-pico-s-airport-journey/10251). All predate v0.10.

---

## 10. Reusable libraries and SDKs

### Official or DevRel maintained (prefer these)

| Library | Status today | Use it for |
|---|---|---|
| `@nervosnetwork/fiber-js` 0.10.1 (MIT) | official, current | browser node |
| `@ckb-ccc/fiber` (MIT) | only a canary `0.0.0-canary-20260505020844`, documented at https://www.fiber.world/docs/build/sdk/js against node 0.10.1. The package is no longer in the CCC repo tree | typed camelCase RPC client (`FiberSDK`, `openChannel`, `newInvoice`, `sendPayment`, `settleInvoice`). Thin enough that raw fetch is a fine fallback |
| `@ckb-ccc/core` 1.24.0 | stable | on chain wallet connect (JoyID etc), external funding signing |
| `fiber-pay` by RetricSu (Fiber DevRel, judge) https://github.com/RetricSu/fiber-pay | MIT, `@fiber-pay/sdk` 0.3.3, targets Fiber 0.10.1 per its README, docs site says 0.10.1 "requires integration testing" | CLI, typed SDK, React hooks for browser WASM node with passkeys (`@fiber-pay/react`), L402 proxy, experimental React Native |
| `fiber-checkout` 0.1.2 | stable maintenance, but declares fiber-js 0.7.x | React invoice QR checkout that polls `get_invoice`. Fine with an RPC proxy backend |

### July 2026 infra hackathon projects

Repo links come from the roundup post JSON (topic 10561). Metadata pulled via GitHub API and npm on 4 December 2026. "Fiber pin" is what the README states.

| Project | Repo | License | Last push | Fiber pin | npm | Depend on it for 2 weeks? |
|---|---|---|---|---|---|---|
| **Clasp** (overall winner) | https://github.com/Enoch208/Clasp | MIT | 2026-12-01 | not stated | not published (`@clasp/*` 404) | Maybe as a pattern. Active, live at https://useclasp.xyz, added approval above amount and rate rules in Nov. Gateway exposes only create invoice, pay invoice, status. Vendoring it is a large surface |
| **CKB KeyWay** | https://github.com/officialcmg/ckb-keyway | MIT | 2026-12-04 | 0.10.1 | `@ckb-keyway/react` 0.2.16 (2 Dec) | **Yes, strongest candidate for onboarding.** Email OTP login, Lit PKP signing, **hosted native Fiber node per user** (default) or browser node, channel activation flow toward bottle or bracer. Managed API at https://api.ckbkeyway.dev , register origins at ckbkeyway.dev/dashboard. Testnet only. Single maintainer, third party dependency risk |
| FiberGuard Session | https://github.com/steven3002/FiberGuard-Session | none | 2026-07-16 | not stated | not published | No. No license, stale, mock node default |
| **fiber-forge** (truthixify) | https://github.com/truthixify/fiber-forge | MIT | 2026-11-13 | current | `@truthixify/fiber-forge` 0.4.1 | **Yes for development and CI.** One command local devnet plus nodes plus channels to ChannelReady with a GUI (Docker). Not for the hosted demo |
| fiber-forge (RJnr6) | https://github.com/RaheemJnr/fiber-forge | MIT | 2026-07-15 | old | no | No, use truthixify's |
| **Fiber Test Lab** | https://github.com/nhkhanq/fiber-test-lab | MIT | 2026-11-29 | 0.10.1 | no | Useful for testing failure handling (nine reproducible failure scenarios). Dev only |
| Lightr | https://github.com/lov-eth/lightr | MIT | 2026-07-15 | not stated | no | Pattern only (probe with `dry_run` before pay, keep RPC server side) |
| **FiberNuts / cdk-fiber** | https://github.com/code3ks/fibernuts | MIT | 2026-11-27 | 0.10.1 | Rust crate | Yes if the product is ecash or private bearer payments. Live at https://fibernuts.strawhatcrew.xyz , RUSD denominated Cashu mint with stock `cdk-mintd`. Custodial mint model. Blocked by the RUSD faucet issue unless you have RUSD |
| Fiber LSP Kit | https://github.com/calledAdo/fiber-lsp-kit | MIT | 2026-09-09 | not stated | not published | No. Mock FNN by default, Groth16 proofs, heavy |
| Fiber Paid HTTP | https://github.com/a19q3/fiber-paid-http | MIT | 2026-07-15 | not stated | no | Pattern only for HTTP 402. Prefer `fiber-pay` L402 proxy which DevRel maintains |
| Fiberglass | https://github.com/daodudestiny56-netizen/fibreglass | MIT | 2026-07-15 | old | `fiberglass-react` 0.1.0 | No, stale |
| FiberX | https://github.com/Obiajulu-gif/FiberX | MIT | 2026-07-08 | old | not published | No |
| FiberKit | https://github.com/christofa/fiberkit | none | 2026-07-15 | old | not published | No (in memory simulator idea is nice for tests) |
| **Trickle** | https://github.com/LusoCryptoLabs/trickle | MIT | 2026-11-02 | **v0.8.1** | not published | Pattern only. Passkey signed spending grant then keysend ticks with hard cap. Pinned to 0.8.1 so it must be ported to 0.10.1 |
| FiberMeter | https://github.com/toneflix/fibermeter | Apache-2.0 | 2026-07-15 | not stated | not published | No, stale. Read for prepaid balance and metering design |
| FiberGate | https://github.com/tiennt0212/FiberGate | MIT | 2026-09-05 | not stated | `@fibergate/sdk` 0.1.0 | Maybe for a merchant gateway pattern, test against 0.10.1 first |
| FiberPayKit | https://github.com/prissca/FiberPayKit | MIT | 2026-07-08 | not stated | not published | No |
| Fiber Offers | https://github.com/leothatguy/fiber-offers | MIT | 2026-12-04 | 0.10.1 | `@fiber-offers/sdk` 0.1.0 | Maybe. Static signed offer resolved to fresh invoices, like BOLT 12 offers or a static QR for a shop. Active |
| Fiber WebGL SDK | https://github.com/TranNhi27/FiberWebGLSDK | MIT | 2026-10-09 | not stated | no | Only if building a Unity WebGL game |
| Fiber Wallet UX Kit | https://github.com/tianlitao/fiber-wallet-ux-kit | MIT | 2026-07-11 | old | no | Reference UI only |
| LiquidLane | https://github.com/FidelCoder/liquidlane-core | MIT | 2026-09-29 | not stated | Rust | No |
| Conduit | https://github.com/blyncnov/conduit-os | none | 2026-07-12 | old | no | No license |
| FiberFill | https://github.com/David-Pjs/fiberfill | MIT | 2026-07-15 | old | no | No |
| Fikey | https://github.com/Felabs1/fikey | none | 2026-07-14 | old | no | No license |

All 66 submission repo URLs are in `../raw/topic-10561.json` (cooked HTML). Judges' notes are in `../raw/topic-10671.md`.

Takeaways. Only a handful of hackathon repos were touched after the 0.10 V2 break (KeyWay, Clasp, fiber-forge, Fiber Test Lab, FiberNuts, Fiber Offers, Trickle partly). Everything else should be treated as reading material, not a dependency. Note also the rule "Only new projects are eligible for prizes. Pre-existing or repurposed projects are not eligible", so using a library is fine but reskinning a previous submission is not.

---

## 11. Known limitations that rule out product ideas

* **Inbound liquidity cold start.** A new receiver cannot be paid until someone opens a channel toward it or it receives balance through its own channel. Public nodes give 150 CKB spendable inbound on CKB channels and none on RUSD. Issue #1308 asks exactly this. Merchants and peer to peer receive flows need your hub to open channels to them with your own CKB.
* **Offline receiving.** Not possible on 0.10.1. The receiver's node must be online with the invoice. Offline receive only via the 0.11 RC hosted LSP or unmerged community LSPs.
* **Channel open cost.** At least 500 CKB locked per user channel to a public node (100 CKB of it is reserve), plus 181 CKB reserve per side for RUSD channels. A "one channel per merchant per user" design does not scale, route through a hub.
* **Two step onboarding.** A user must get on chain CKB first (faucet on testnet), wait for a funding confirmation, then pay. On testnet you can pre fund demo accounts.
* **No wallet support.** Users cannot bring JoyID or Neuron to a Fiber checkout. You must embed a node or host one.
* **Mobile.** No production mobile SDK. A mobile web page with fiber-js works only while foregrounded.
* **No receiver side payment feed.** No `list_invoices`, no paid webhook, keysend receipts not visible. Poll `get_invoice` by hash, or observe balances.
* **Privacy.** Payments are onion routed and only seen by involved peers. Channel opens and closes are public on CKB. A hub operator sees amounts and timing of everything it forwards.
* **Hold invoices tie up liquidity** for up to `final_expiry_delta` (minimum 16 hours). Twine measured seller locks of 64 to 132 hours. Great for escrow, bad for high volume.
* **Lightning interop** only through a demo grade CCH or CKBolt.
* **Atomic swaps between assets** inside a payment are not offered by any node.
* **Mainnet stablecoin channels** are not possible with public nodes today.

---

## 12. What is feasible to demo end to end in 2 weeks

Ranked by confidence. "End to end" means real Fiber payments on testnet, shown in a hosted UI plus video, with the hub node run by the team.

1. **Metered or streaming pay as you go service (high confidence).** Examples are per minute access, per MB, per page, per API call, per second media. Architecture is one always on fnn 0.10.1 hub on a VPS acting as the merchant, user side is a browser node via fiber-js or a hosted node per user via KeyWay, payments are keysend or small invoices every N seconds with a client side cap (Trickle pattern), merchant credits service on `get_invoice` = `Paid`. Proven by the EV charging demo and `fiber-audio-player`. Use CKB, not RUSD, unless you already hold RUSD.
2. **Merchant checkout with QR invoice (high confidence).** Backend creates a `fibt` invoice, page shows a QR and polls status, customer pays from a browser node or a second hosted node. Use `fiber-checkout` or `@fiber-pay/react` and keep RPC behind your backend. The weak point is the customer side wallet, so ship your own payer app as part of the product.
3. **Paywall or HTTP 402 for content and APIs (high confidence).** `fiber-pay` L402 proxy and `fiber-l402` are maintained by DevRel. Good for AI agent and API products.
4. **Hold invoice escrow (medium to high).** Marketplace, bounty, freelance milestone, game wager, "pay for verified result". Hold invoices work on 0.10.1 and there is an official tutorial and demo. Keep windows short and explain the liquidity lock time.
5. **Pay per message social or tipping (medium).** Fiber Chat pattern with `custom_records` (≤2048 bytes) on keysend. Works when the team runs the nodes. A public multi user version needs each user to have a node, so use KeyWay hosted nodes or browser nodes.
6. **Stablecoin (RUSD) payments such as remittance or payroll (medium to low right now).** Technically supported and a tutorial exists, but the RUSD faucet is broken today and public nodes give zero RUSD inbound. Only pick this if you secure RUSD early (ask in the Build on CKB Telegram or on issue 1826) or issue your own test xUDT and run every node yourself.
7. **Ecash or private bearer payments on FiberNuts (medium).** Reuse cdk-fiber. Custodial model must be stated. Same RUSD dependency.

Not feasible to demo honestly in two weeks

* A product that requires mainnet stablecoins.
* A native iOS or Android app with an embedded Fiber node.
* Offline receive for end users on stable fnn.
* Your own production grade LSP or CCH.
* Anything that needs JoyID or Neuron to hold a Fiber balance.
* Cross asset swap inside a single payment.

Reference architecture that works

```
User browser (fiber-js 0.10.1 node, passkey or KeyWay email login)
      │ WSS
      ▼
Team hub fnn 0.10.1 on VPS (public, WSS on 443, funded with testnet CKB)
      │ channels opened by the hub toward merchant nodes (gives them inbound)
      ▼
Merchant fnn node(s) ◄── app backend (private JSON-RPC, polls get_invoice, owns business logic)
```

Day one checklist. Pin 0.10.1. Run fiber-forge locally. Stand up the VPS hub and open channels to bottle and bracer. Get CKB from the faucet for every node and every demo user. Pre open demo channels. Record a fallback video of the payment flow by day 10.

---

## 13. Traps to avoid

1. **Mixing versions.** Any 0.9.x code or Docker image (many July libraries, the EV and chat demos, fiber-ffi) cannot open channels with 0.10 public nodes. Check `node_info.version` on both ends before blaming your code.
2. **Upgrading to 0.11.0-rc during the hackathon.** Irreversible DB migration, V1 removal, a known force close bug after one sided upgrade (#1796), "RPC types and LSP APIs may change between RCs".
3. **Counting on RUSD.** The faucet fails today (#1826). Public nodes give zero RUSD inbound. Budget 181 CKB reserve per side per RUSD channel.
4. **Funding 499 CKB to a public node.** It stays pending. Fund 500 or more and keep about 62 CKB extra for change and fees.
5. **Paying immediately after ChannelReady.** Expect `Failed to build route` for a short while. Add retry with backoff.
6. **Opening channels live on stage.** Confirmation time varies and stuck opens are documented (#1560, #1785). Pre open.
7. **Exposing the fnn RPC port.** It has full control of funds. Put a backend or a scoped gateway in front.
8. **Expecting a paid webhook.** There is none. Poll `get_invoice` and treat browser callbacks as UI only, verify server side before delivering goods (fiber-checkout docs say the same).
9. **Assuming keysend receipts are visible to the receiver.** They are not via RPC. Use invoices when the merchant must confirm.
10. **Cross origin isolation for fiber-js.** Without COOP and COEP headers the WASM node will not start. Some hosts and embeds (iframes, third party scripts) break with these headers. Test the hosting platform on day one.
11. **Browser node lifetime.** Closing the tab stops the node. A payment interrupted mid flight or a 14 to 30 s network drop can force close a channel (#1791). Use a hosted node for anything long running and use wired or stable networking for the demo.
12. **Key loss in the browser.** fiber-js needs the same node key every start. Persist it and offer export, or use KeyWay's backup.
13. **Hold invoice expiry minimum is 16 hours.** Do not design "hold for 30 seconds" UX assumptions into the protocol layer, use cancel explicitly.
14. **Trusting the "20 ms" headline.** Plan UX for 1 to 5 s per payment and show progress.
15. **High frequency streams.** HTTP 429 under concurrent load (#1742). Batch ticks (for example every 5 s like the EV demo).
16. **Depending on unmaintained hackathon repos.** Most have not been touched since July and several have no license (FiberGuard Session, FiberKit, Conduit, Fikey). No license means you cannot legally reuse the code.
17. **Repurposing an old project.** Rules make pre existing or repurposed projects ineligible. Libraries are fine, reskinned submissions are not.
18. **Crowded ideas.** Already being built or funded on Fiber, so differentiate or avoid. Remittance (KirimLah, this hackathon), P2P CKB trading (Twine), pay per MB Wi Fi (MeterNet), VPN per hour (FiberVPN), print per page (PagePay), referral payouts (ShareCut), wallet plus checkout plus agent on LSP (Cellula), Lightning bridge (CKBolt), paid HTTP and agents (many). Source is the Nervos Talk Spark and DAO threads listed at https://talk.nervos.org/search?q=fiber .
19. **Claiming mainnet readiness.** The submission must say what is mocked. Testnet only is acceptable and expected.

---

## 14. Other links collected

* Toolchain overview https://www.fiber.world/docs/build/toolchain
* Community SDK policy https://www.fiber.world/docs/build/community-sdk
* FFI guide https://www.fiber.world/docs/build/ffi/ffi-user-guide
* Public nodes manual (step by step two node multi hop and RUSD) https://github.com/nervosnetwork/fiber/blob/develop/docs/public-nodes.md
* Trampoline routing spec https://github.com/nervosnetwork/fiber/blob/develop/docs/specs/trampoline-routing.md
* Cross chain HTLC spec https://github.com/nervosnetwork/fiber/blob/develop/docs/specs/cross-chain-htlc.md
* External funding https://github.com/nervosnetwork/fiber/blob/develop/docs/external-funding.md
* Channel rebalancing https://github.com/nervosnetwork/fiber/blob/develop/docs/channel-rebalancing.md
* Fiber on chain scripts https://github.com/nervosnetwork/fiber-scripts
* Showcase https://www.fiber.world/showcase
* Local multi node docker stack https://github.com/HappySonnyDev/fiber-demo-startup (branch demo-0.8, outdated)
* Fiber Studio desktop https://github.com/chukwuma619/fiber-studio
* Fiber Claim Cell proposal (async receive) https://talk.nervos.org/t/dis-fiber-claim-cell-async-receive-and-on-chain-claims-for-fiber-lsps/11254
* Fiber LSP design with wallet signing https://talk.nervos.org/t/fiber-lsp-running-channels-on-the-server-signing-in-the-wallet/11220
* Build on CKB Telegram (official support channel) https://t.me/+FpFa74ubID4xNzg0

Not verified. Pudge faucet per claim amount. Exact time to ChannelReady on testnet today. Whether JoyID has shipped any Fiber feature after January 2026. The current version of the bottle and bracer nodes (docs say they support 0.10.x V2).
