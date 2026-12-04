# F. Occupied idea space on Fiber Network, competitor intelligence and white space (as of 2026-12-04)

Scope. Every Fiber Network (and CKB payments) consumer or product project found in public sources, plus what other teams in "Show Me the Use Case" (4 to 18 Dec 2026) have revealed, plus a vertical by vertical white space matrix. This builds on `A-current-hackathon-sources.md` section 10 and `B-fiber-technical.md` sections 9, 10 and 13, and does not repeat their detail.

Labels. **[Fact]** is stated in the linked source. **[Inference]** is my reading. Status uses idea, devnet, testnet, mainnet. Funding is what the source says (Spark is the small grant track, DAO is the Community Fund DAO).

Method. Nervos Talk JSON API (search for `spark fiber`, `fiber dao`, `fiber`, `spark program`, `fiber payments`, `fiber app`, `fiber testnet`, `remittance`, `tipping`, `merchant`, `POS`, `RUSD`, `m-pesa`, `question time`, five pages each), category listings for Spark (77), Community Fund DAO (65), Applications (70) and Infrastructure (69), 141 topic dumps, reply threads scanned for committee decisions, the Biweekly Update thread (topic 9821, issues #32 to #35), the Fiber Showcase page, GitHub repository search (created after 2026-11-15) and README reads, `nervosnetwork/fiber` issues opened after 2026-11-19, and the recent repos of 30 known Fiber builders. All retrieved 2026-12-04. Web search for X posts returned nothing useful (search engines do not index recent X posts well), so X coverage relies on links found inside Talk and GitHub.

---

## 0. TL;DR

1. **At least seven teams have already revealed hackathon entries on GitHub, and five of the seven sit in two verticals.** Three build payment links for small sellers (two Indonesian), two build Indonesian migrant remittance, one builds freelance escrow with payouts, one builds pay per prompt AI. [Fact, section 3]
2. **Indonesia plus remittance plus payment links is now the most crowded spot in the whole hackathon.** Fiber PayLink, Nyebrang, KirimKilat and KirimLah all target Indonesian money flows, and FiberTill does generic seller links. The organiser's VC advisors are Indonesian, so others read the same signal. [Fact plus Inference]
3. **AI or API pay per use, creator tipping, content paywalls, merchant checkout and metered connectivity are saturated** by funded projects, past hackathon entries and about 25 CKBoost Campaign #8 "pay to unlock" repos from late November. [Fact]
4. **Empty verticals on Fiber** (no product, proposal or demo found) are savings groups or chama, health, agriculture, charity or aid disbursement, and payroll or earned wage access. **Weakly covered** are transport and mobility (only the EV charging demo and a fictional locker), ticketing and events, education (pay per lesson or tutoring), utilities pay as you go (only a rejected L1 prepaid pass and Wi Fi), B2B settlement, and social. [Fact for absence in sources searched, Inference that it is a gap]
5. **The Spark committee says what it wants.** The Q3 2026 report says payment, swap and liquidity tools keep recurring without reuse, and asks for more Fiber "production side and consumer side applications" that help "creators, merchants and service providers" and give consumers a real reason to use them. The Q4 outlook adds censorship resistance (keep paying or publishing when a central service stops). https://talk.nervos.org/t/11077 [Fact, translated from Chinese]
6. **The Spark committee repeatedly rejects payment UI that overlaps fiber-checkout.** TapFiber, Fiber Pay Studio, WooCommerce Gateway, Zedify, TITANHOLD CKB Pay, FiberTap and FiberSplit were all rejected, several for overlap. Judges are likely to see a seventh checkout page the same way. [Fact for the rejections, Inference for the judges]

---

## 1. Master list of Fiber and CKB payments product projects

Ordered by vertical. "Fiber?" says whether it actually settles over Fiber (Y), only plans to (Plan), or is CKB L1 only (L1).

### 1.1 Remittance, ramps, cross border, mobile money

| Name | One liner | Audience or vertical | Fiber? | Status | Funding | Link |
|---|---|---|---|---|---|---|
| Dular | Mobile money stablecoin wallet with Fiber settlement and an M-Pesa pilot | Kenyan and African mobile money users | Y | Spark completed Q3 2026, founder lessons post | Spark $2,000 (Q2 table) | https://talk.nervos.org/t/10212 , https://talk.nervos.org/t/10717 |
| Twine | Non custodial P2P desk to buy and sell CKB for local fiat, CKB locked by hold invoice on Fiber, orders on Nostr | Users locked out of exchanges (Nigeria, US Zelle) | Y | Testnet beta, DAO discussion stage, update 2 Dec | DAO ask about $12,000 | https://talk.nervos.org/t/11228 , https://talk.nervos.org/t/11416 |
| EasyO | Pay any UPI, PIX, QRIS, VietQR, PromptPay QR from CKB stablecoins, merchant gets fiat | Travellers and users in 10 emerging markets | Plan | Idea | Spark $2,000 rejected 2026-11-28 | https://talk.nervos.org/t/11252 |
| Owl Pilot and Owl Paymaster | M-Pesa to CKB P2P escrow using zkTLS (TLSNotary) payment proofs | Kenya | unclear | Listed in Biweekly #34 | none found | https://talk.nervos.org/t/9821 (post 34) |
| ckb-on-ramp | Pay a Lightning invoice from any BTC wallet and receive assets in a browser Fiber channel | New users with only BTC | Y | Testnet demo by DevRel (RetricSu) | none | https://talk.nervos.org/t/11050 , https://onramp.retric.uk |
| CKBolt (TEX Labs) | Browser hub linking Lightning and Fiber, pay CKB merchants from Lightning | BTC Lightning users, merchants | Y | Testnet, CKBA Question Time 2 Dec | none found | https://talk.nervos.org/t/11144 , https://talk.nervos.org/t/11414 |
| Swap book (LusoCryptoLabs) | P2P order book CKB against USDC, ETH or BTC with per chain vaults | Traders | L1 | Testnet | none | https://talk.nervos.org/t/11164 |
| CKB Anywhere Card | Spend CKB anywhere Visa is accepted via Apple or Google Wallet, Fiber later | Card spenders | Plan | DAO discussion, V2 reduced ask | DAO ask reduced from $20,000+ | https://talk.nervos.org/t/10522 , https://talk.nervos.org/t/10119 |
| ChatPay | CKB wallet inside WhatsApp conversations | WhatsApp users | Plan | DAO discussion (Nov 2025), no vote found | DAO ask $19,000 | https://talk.nervos.org/t/9681 |
| Chat-and-Pay (Sonny) | Chat app with inline Fiber payments, rebuilt on the SDK | Demo | Y | Demo | none | https://talk.nervos.org/t/10369 , https://talk.nervos.org/t/9621 |

### 1.2 Merchant checkout, POS, payment links, commerce

| Name | One liner | Audience | Fiber? | Status | Funding | Link |
|---|---|---|---|---|---|---|
| fiber-checkout | Stripe style React "Pay with Fiber" component | Web developers | Y | Completed, stable maintenance | Spark $1,000 approved and completed | https://talk.nervos.org/t/10045 , https://talk.nervos.org/t/10337 |
| Cellula on Fiber (wallet, Checkout, agent) | Passkey wallet with Fiber built in, two line shop checkout, AI agent spending, on a public mainnet LSP | Consumers, shops, AI agents | Y | Testnet, mainnet LSP funded, new repos `cellula-checkout`, `cellula-lsp-gateway` (26 Nov) | DAO passed 2026-11-17, $22,258 plus $1,664 contingency | https://talk.nervos.org/t/11089 , https://talk.nervos.org/t/11117 , https://github.com/LusoCryptoLabs/cellula-checkout |
| Blackbox POS | Hardware POS terminal for fiat and CKB or Fiber, preparing a Kenya merchant trial | Physical merchants | Y | Spark completed (Q1), on terminal payment confirmation added | Spark (amount in thread) | https://talk.nervos.org/t/9583 , https://x.com/blackbox_pos , http://blackboxpos.com |
| FiberFlow | Self hosted merchant payments with live demo | Online stores | Y | Testnet demo | none | https://talk.nervos.org/t/10574 |
| Zedify | Template storefronts for food, fashion, gadget and vehicle sellers with Fiber checkout | Emerging market merchants | Plan | Idea | Spark rejected 2026-09-30 | https://talk.nervos.org/t/10751 |
| Fiber Network Payment Gateway for WooCommerce | WooCommerce plugin | WordPress shops | Plan | Idea | Spark $1,000 rejected 2026-07-25 | https://talk.nervos.org/t/10500 |
| Fiber Pay Studio | Payment request and channel dashboard | Merchants | Y | Prototype | Spark $1,000 rejected 2026-07-25 | https://talk.nervos.org/t/10485 |
| TapFiber | NFC and QR payment intent bound to one invoice with a signed receipt | Physical merchants | Y | Prototype | Spark $900 rejected 2026-11-05 (overlap with fiber-checkout) | https://talk.nervos.org/t/11079 |
| TITANHOLD CKB Pay | CKB checkout for orders taken by an AI assistant and Telegram bot | Small business clients of one agency | Plan | Idea | Spark rejected 2026-11-17 | https://talk.nervos.org/t/11211 |
| ShareCut | Promoter QR codes, shop's Fiber node pays the referral cut per sale, 3 shop pilot in Lagos | Small shops, promoters | Y | Testnet MVP, revise and resubmit | Spark $687 ask, "invitation to revise" 2026-11-18 | https://talk.nervos.org/t/11218 |
| Fiber Offers | Static signed offer that resolves to fresh invoices (like BOLT 12 or a static shop QR) | Shops, devs | Y | Active, `@fiber-offers/sdk` 0.1.0 | Gone in 60ms entry | https://github.com/leothatguy/fiber-offers |
| FiberGate | Merchant gateway SDK | Devs | Y | `@fibergate/sdk` 0.1.0 | Gone in 60ms entry | https://github.com/tiennt0212/FiberGate |
| Kaze | Self custodial wallet and geolocation rewards app, university tours in Kenya | Kenyan students | Plan or partial | Live app, Unitour Phase 2 (95 new wallets) | DAO $3,000 passed (tours) | https://talk.nervos.org/t/11355 , https://talk.nervos.org/t/10736 , https://x.com/usekaze/status/2086270791876772047 |
| Paying a .cell name over Fiber | Pay a human readable name over Fiber | Consumers | Y | Testnet proof | none | https://talk.nervos.org/t/10787 |

### 1.3 Gaming

| Name | One liner | Fiber? | Status | Funding | Link |
|---|---|---|---|---|---|
| FiberSurvivors | Browser survivors-like, earn CKB per level, buy upgrade cards by invoice | Y | Testnet | none | https://talk.nervos.org/t/10898 |
| FiberQuest | Retro game tournament on Fiber micropayments | Y | Showcase | Gone in 60ms era | https://github.com/toastmanAu/fiberquest |
| Counter Strike port | 1v1 shooter where every hit's damage is a Fiber payment | Y | Testnet demo (DevRel) | none | https://talk.nervos.org/t/10647 |
| fiber-game (quake) | Trustless two player game with adaptor signatures and hold invoices | Y | Official demo | none | https://github.com/quake/fiber-demo |
| Micro-payment Game (docs example) | Phaser retro game, pay for continues | Y | Official example | none | https://github.com/nervosnetwork/fiber-docs/tree/master/example/simple-game |
| Universal turn based framework | Design for turn based PvP over Fiber | Y | Design article | none | https://talk.nervos.org/t/9925 |
| Fiber WebGL SDK | Unity WebGL bridge | Y | SDK | Gone in 60ms entry | https://github.com/TranNhi27/FiberWebGLSDK |
| PayMOD | Top down extraction game on CKB | L1 (no Fiber mention) | Live demo paymod.xyz | Spark $800 ask, 2026-12-04 | https://talk.nervos.org/t/11421 |
| UTXOPlay | Community gaming portal, 16 games, founder seeking co-founders | mostly L1 | Alpha | none | https://talk.nervos.org/t/11049 , https://talk.nervos.org/t/11423 |
| Crowns, Turnmark, Streak, CKB Poker, Nine Cells, qq-farm | Race, prediction, sports picks, poker, tower defence, farming | L1 | Testnet or DAO discussion | CKB Poker DAO ask $20,000 | https://talk.nervos.org/t/11367 , https://talk.nervos.org/t/11250 , https://talk.nervos.org/t/11084 , https://talk.nervos.org/t/11025 |

### 1.4 Creator tipping, memberships, content and media

| Name | One liner | Fiber? | Status | Funding | Link |
|---|---|---|---|---|---|
| Fiber Link | Tipping and micropayment layer for communities, Discourse plugin first, fiberlink.me | Y | Testnet live (109 tips by April) | DAO passed 2026-02-07 | https://talk.nervos.org/t/9845 , https://fiberlink.me/ |
| Scryve (ex InkHaven) and Scryve Reads | Long form publishing, pay as you read by Fiber HTLC, tipping via Liquid Cells | Y and L1 | Scryve live, Reads testnet demo | Spark expert test rejected (Q1) | https://talk.nervos.org/t/10304 , https://talk.nervos.org/t/10467 , https://talk.nervos.org/t/10387 |
| Backr | Creator memberships and paid content, renewals over the creator's own Fiber node | Y | Live app backr.site | none | https://talk.nervos.org/t/10191 |
| FiberTap | One line tipping widget for any website | Y | Prototype | Spark rejected 2026-08-27 | https://talk.nervos.org/t/10655 |
| Fiber Audio Player | Self hosted podcast with per second payments | Y | Official demo | none | https://github.com/RetricSu/fiber-audio-player |
| fiber-l402 blog | Paid reading blog with L402 | Y | Official demo | none | https://talk.nervos.org/t/10140 |
| Trickle | Budget capped streaming micropayments | Y | Gone in 60ms entry, pinned to 0.8.1 | none | https://talk.nervos.org/t/10493 |
| Tiko | Ticketing and creator commerce | L1 | Prototype | Spark rejected twice (Jun 2026) | https://talk.nervos.org/t/10231 , https://talk.nervos.org/t/10370 |
| Werra | Kenya first creator marketplace with escrow | L1 (no Fiber) | Testnet POC | DAO discussion, $1,500 budget | https://talk.nervos.org/t/10453 |
| AI agent tipping and curation | AI curated content tipping over Fiber | Plan | DAO discussion 2025, no outcome found | DAO ask 81,000 USDT | https://talk.nervos.org/t/8734 |
| AI short drama platform idea | Buy single films instead of a membership | Plan | Idea post | none | https://talk.nervos.org/t/9820 |
| Echo | Sonic and visual Fiber liveness demo | Y | Demo | none | https://talk.nervos.org/t/10152 |
| CKBoost Campaign #8 entries (about 25 repos) | Pay to unlock encrypted data, preimage is the AES key. Variants include research briefs (Briefly, FiberBrief, BriefLock), creator posts (PayStream), aircraft data (MLAT_FIBER), smart locker pickup codes (LockerPay), SQL datasets | Y | Testnet tutorials, 18 to 25 Nov | CKBoost points and CKB | https://github.com/Rampop01/ckb-paystream , https://github.com/ulegend01/briefly , https://github.com/chrisfrank0922-creator/ckb-fiber-campaign , https://github.com/Jeremicarose/MLAT_FIBER , https://www.fiber.world/docs/build/encrypted-data-payment |

### 1.5 Metered connectivity, utilities, physical services

| Name | One liner | Fiber? | Status | Funding | Link |
|---|---|---|---|---|---|
| MeterNet | Pay per MB Wi Fi hotspot box, phone stays online while payments arrive | Y | Testnet, field pilot | Spark $980 approved, 40% interim pending video | https://talk.nervos.org/t/11041 |
| FiberVPN | Pay per hour or per MB WireGuard exit | Y | Testnet repo | Spark $750, invitation to revise 2026-11-28 | https://talk.nervos.org/t/11300 , https://github.com/kd-designs/fibervpn |
| PagePay (and kd-designs payprint) | Per printed page, hold invoice settles only when the page prints | Y | Devnet working, Spark ask posted 2 Dec | Spark $1,000 ask | https://talk.nervos.org/t/11403 , https://github.com/kd-designs/payprint |
| ServiceSeal | Prepaid utility passes, phone charging kiosk pilot in Lagos | L1 | Prototype | Spark $900 rejected 2026-11-28 | https://talk.nervos.org/t/11215 |
| Charge as you go | EV charging paid every 5 s | Y | Official demo | none | https://talk.nervos.org/t/10293 |
| AirFi | Wi Fi payments | unclear | Terminated | Spark funding terminated Jan 2026 | https://talk.nervos.org/t/9863 |
| Fiber Storybook | Nap pod and luggage storage story at an airport | Y (explainer) | Explainer | none | https://talk.nervos.org/t/10251 |

### 1.6 AI, API and machine pay per use (most crowded)

| Name | One liner | Status | Funding | Link |
|---|---|---|---|---|
| Infern | Serve a local AI model and get paid per request over Fiber | Testnet | none | https://talk.nervos.org/t/10408 |
| Paid AI agent calling (RetricSu) | Pay per call to someone else's Claude Code or Codex over Fiber | Experiment | none | https://talk.nervos.org/t/10229 |
| Routed Machine Payment Sessions (TEX Labs) | Multi hop machine payment sessions | Feedback post | none | https://talk.nervos.org/t/10694 |
| Clasp | Permission layer so apps and agents can spend from a Fiber wallet within limits | Live useclasp.xyz | Gone in 60ms overall winner | https://talk.nervos.org/t/11222 |
| FiberPass | Prepaid revocable payment sessions | Prototype | Spark $1,500 rejected 2026-09-10 | https://talk.nervos.org/t/10679 |
| CapKey | Spend capped sub keys for dApps and agents | Repo | Spark $720 rejected 2026-11-28 | https://talk.nervos.org/t/11271 |
| FiberLatch Access | Paid Fiber payment to signed access receipt | Delivered | DAO $3,000 | https://talk.nervos.org/t/10414 |
| Fiber402, AgentPay, FiberAgentPay, CKB Alpha Agent, Omniflow, PactAgent, Fiber Pilot | Claw & Order agent hackathon projects paying over Fiber | Showcase | hackathon prizes | https://www.fiber.world/showcase , https://talk.nervos.org/t/10173 |
| Fiber Paid HTTP, Conduit, FiberMeter, fiber-pay L402 proxy | HTTP 402 paywalls | Repos | Gone in 60ms entries | https://talk.nervos.org/t/10561 |
| AI workflow parameter monetisation | Hide and sell ComfyUI workflow parameters | Idea | none | https://talk.nervos.org/t/10175 |

### 1.7 Escrow, freelance, P2P agreements

| Name | One liner | Fiber? | Status | Link |
|---|---|---|---|---|
| fiber-escrow (quake) | Buyer seller escrow with hold invoices | Y | Official demo | https://github.com/quake/fiber-demo |
| CKB Escrow | Goods and services escrow | L1 | Testnet | https://talk.nervos.org/t/10542 |
| PactAgent and Klaveroq | Agent based payment agreements, routes payouts over Fiber | Partial | Live beta | https://talk.nervos.org/t/10352 , https://talk.nervos.org/t/10680 |
| SkillPass and SkillPass Care | Portable service rights and transferable warranties | L1 | Testnet, Spark $500 ask | https://talk.nervos.org/t/11253 |

### 1.8 Savings, subscriptions, treasury, recurring

| Name | One liner | Fiber? | Status | Link |
|---|---|---|---|---|
| CadencePay | Recurring payments the payer controls, one collection per period | L1 | Testnet (CKBuilders capstone) | https://talk.nervos.org/t/11137 |
| FiberSplit | Shared subscription splitting via channels | Y | Idea | Spark $1,200 declined 2026-08-13, https://talk.nervos.org/t/10579 |
| QuotaCell | Delegated treasury spending with shared caps | L1 | Testnet, CKBA Question Time | https://talk.nervos.org/t/11002 , https://talk.nervos.org/t/11394 |
| CKAutomata | Payment automation and Nervos DAO harvest | L1 | Testnet | https://talk.nervos.org/t/10813 |
| Message in a Cell | Seal a letter plus CKB until a date | L1 | Testnet | https://talk.nervos.org/t/11138 |
| CrowdCell (ex CKB Kickstarter) | All or nothing crowdfunding | L1 | Testnet, DAO discussion | https://talk.nervos.org/t/10937 |

### 1.9 Ecash, privacy, wallets and access (enablers that ship as consumer apps)

| Name | One liner | Status | Funding | Link |
|---|---|---|---|---|
| FiberNuts and Community Market | RUSD Cashu mint over Fiber, event market app where attendees pay with ecash | Live testnet | DAO $6,000 ask, discussion stage per Biweekly #33 to #35 (A notes say passed, unconfirmed here) | https://talk.nervos.org/t/11051 , https://talk.nervos.org/t/10792 |
| CKB KeyWay | Email OTP onboarding with hosted Fiber node per user | Active | Gone in 60ms winner | https://github.com/officialcmg/ckb-keyway |
| Fiber Studio and studio-lsp | Desktop app, JIT liquidity for wallets without inbound | Active, PR #1766 open | DAO $6,000 passed (Fiber Desktop) | https://talk.nervos.org/t/10317 , https://talk.nervos.org/t/11375 |
| Fiber Claim Cell | Receive without a channel, claim on chain later | DAO discussion | DAO ask | https://talk.nervos.org/t/11254 |
| FiberContinuity | Browser Fiber node backup and recovery | Spark ask $300 | pending | https://talk.nervos.org/t/11396 |
| `@fiber-pay/react-native`, `fiber_dart` | Mobile SDKs | Early | none | https://talk.nervos.org/t/11147 , https://github.com/Abdulrasheed1729/fiber_dart |

Infra only projects (LiquidLane, ChannelForge, Sluice, FiberScope, FiberGuard, Opticrum, Fiber Weir, Fiber RGB++ Swap, Submarine Swap, market board for swaps, Fiber Mystery Shopper, ckb-whitehat) are not consumer products and are listed in `B-fiber-technical.md` section 10 or the Spark threads. Most were rejected. They matter only as proof that the committee is tired of liquidity and swap tooling.

---

## 2. Signals from funders and media

* **Spark Q3 2026 report.** Payment, swap and liquidity tools appear again and again with little reuse. The committee wants Fiber applications on the production and consumption side for creators, merchants and service providers, plus a reason for consumers to use them. Q4 direction is censorship resistance and self hosted services. https://talk.nervos.org/t/11077 [Fact]
* **Spark Q2 2026 report.** "Fiber's protocol capabilities are being turned into real-world products" with fiber-checkout and Dular named. The "build it and they will come" assumption is called a common failure mode. https://talk.nervos.org/t/10396 [Fact]
* **Fiber Showcase** lists 37 projects. Only ten are consumer facing (Audio Player, Fiber Link, Checkout, L402 blog, Chat, FiberQuest, BlackBox, EV charging, two games). The rest are agents, tools, tests and tutorials. https://www.fiber.world/showcase [Fact]
* **CKBA Question Time** interviews so far feature Fiber Forge (dev tool), Clasp (permissions), QuotaCell (L1 treasury), Noir CKB (ZK), CKBolt (Lightning bridge). None is a consumer vertical app. https://talk.nervos.org/t/11163 , https://talk.nervos.org/t/11118 , https://talk.nervos.org/t/11394 , https://talk.nervos.org/t/11359 , https://talk.nervos.org/t/11414 [Fact]
* **Build on CKB Campaign #8** (Fiber pay to unlock, about 18 to 25 Nov) produced roughly 25 public repos with near identical "sell a research brief" products. Any "unlock content with a payment" pitch will look like a reskin of the official starter. [Fact for the repos, Inference for perception]
* **Biweekly #35 (24 Nov)** says Blackbox is preparing a Kenya merchant trial and lists new Spark asks (EasyO, ShareCut, FiberVPN, TITANHOLD). https://talk.nervos.org/t/9821 [Fact]

---

## 3. Competitor scan for "Show Me the Use Case"

### 3.1 Teams that have publicly revealed an entry

| Team (GitHub) | Product | Vertical and market | What it uses | Maturity on 4 Dec | Link |
|---|---|---|---|---|---|
| masboyalexandria | **Fiber PayLink**, one link checkout for Indonesian micro sellers (UMKM, freelancers) paid from abroad | Payment links, Indonesia | Browser fiber-js nodes on both sides, `newInvoice`, `sendPayment`, invoice polling | Repo since 28 Nov, README names the hackathon, has BUILD-LOG | https://github.com/masboyalexandria/fiber-paylink |
| bayusd | **Nyebrang**, payment links and QR for Indonesian sellers paid from abroad (Bali, Australia corridor), USD priced with IDR display | Cross border seller payments, Indonesia | Own LSP fnn 0.10.1 with auto accept, hold invoice deposits with auto refund, tip jars, pay to unlock delivery, browser payer wallet, RUSD roadmap, licensed rupiah off ramp roadmap, docs/BUSINESS.md | **Most advanced**, live demo and 122 s demo video already | https://github.com/bayusd/nyebrang , https://bayusd.github.io/nyebrang/ |
| mohammad-modares | **FiberTill**, Stripe style payment link builder with seller dashboard, CSV export, receipts, CKB or RUSD | Payment links, generic small sellers | fiber-checkout component, proxy whitelisting `new_invoice` and `get_invoice`, real invoice tested on fnn 0.10.1, hosted demo simulated and labelled | Live demo on GitHub Pages, solo | https://github.com/mohammad-modares/fiber-till |
| agusher21 | **KirimKilat**, family in Indonesia invoices in IDR, worker abroad pays over a hub with trampoline routing, about 0.5% fee versus 5.71% World Bank average | Migrant remittance, Indonesia | Three fnn 0.10.1 nodes (sender, hub, receiver), `@ckb-ccc/fiber`, CCC wallet connect, CoinGecko FX, IDR payout simulated | Day 2 progress log, created 4 Dec | https://github.com/agusher21/kirimkilat |
| Apihpih96 | **KirimLah**, remittance on Fiber | Migrant remittance (likely Indonesia or Malaysia) | Two fnn 0.10.1 nodes with RUSD, 2 hop CKB payment working | Revealed only via Fiber issue #1826 (RUSD faucet broken). No public repo yet. The account mostly posts AI agent bounty repos (make.fun), so this may be an agent run entry [Inference] | https://github.com/nervosnetwork/fiber/issues/1826 |
| solutiono1 | **Serio**, escrow that can't be frozen plus instant payouts for cross border contract workers, with an ed25519 signed income credential for lenders | Freelance escrow, payroll lite, credit evidence | Hold invoices on the worker's node, preimage reveal on approval, Neon Postgres, Railway API | Deployed live app against live Fiber nodes | https://github.com/solutiono1/serio , https://serio.iamsolution.dev |
| ngominhtam1998 | **FiberStream Pay**, per prompt AI and per second research HTTP 402 gateway, USDI or CKB, CCH quotes | AI or API metering | Zero dependency Node server, own invoice codec, in memory simulated channel mesh by default | Mostly simulated, created 4 Dec | https://github.com/ngominhtam1998/fiber-payflow |

Weaker signals, not confirmed as entries.
* `Abdulrasheed1729/fiber_dart` (created 1 Dec), a Dart SDK for Fiber, suggests a Flutter mobile entry. https://github.com/Abdulrasheed1729/fiber_dart [Inference]
* `LusoCryptoLabs/cellula-checkout` and `cellula-lsp-gateway` are DAO funded work, so not eligible as new, but they will be the reference checkout and agent wallet judges know. [Fact for funding, Inference for eligibility]
* Indonesian CKBuilders participants (for example `Pradypta/ckbuilder`, `ariady-putra/ckbuilder`) are learning CKB now and may enter. [Inference]

### 3.2 Past top builders, new repos since 2026-11-15

| Builder | New repos since 15 Nov | Fiber hackathon work visible? |
|---|---|---|
| Drey (Enoch208, Clasp) | `secondline` (milestone escrow on QIE, not CKB), `morven`, `open-math-agents`, `day-one` | No. Note `secondline` is escrow with provider handover, so he thinks about escrow [Inference] |
| officialcmg (KeyWay) | none new, KeyWay pushed 4 Dec | No |
| truthixify (Fiber Forge, Infern) | `identity`, `Rivet` (empty descriptions) | Unclear |
| code3ks (FiberNuts) | none new | No |
| Ajay (Ajayfrizzy, PactAgent) | `encrypted-data-payment` (Campaign #8), `aftercare` (purchase protection) | Campaign only |
| RobaireTH | GitHub user not found under that handle | Unknown |
| keith (Keith-CY, Fiber Link) | `mlx-rt` | No |
| toastmanAu (wyltek, FiberQuest, Blackbox site) | `ckb-pqr-passkey`, `ckb-node-shield`, `sf1-connector` | No consumer Fiber app |
| Ticoworld (FiberLatch, QuotaCell) | `trycove` (ecosystem collaborator workbench) | No |
| nhkhanq (Fiber Test Lab) | none | No |
| lov-eth (Lightr) | `mvv-market` (Paystack shop), `envirowatch` | No Fiber |
| LusoCryptoLabs (Cellula, Trickle) | cellula checkout, LSP gateway, wallet scripts | Funded work |
| chukwuma619 (Fiber Studio) | `studio-lsp`, `twine-push` | Infra |
| longdevbf (TEX Labs, CKBolt) | `fiber-brief-unlock` (Campaign #8), `ckbdapps` | No new product yet |
| kd-designs | `fibervpn`, `payprint` (21 Nov, both Spark) | Spark, not hackathon |
| DegenerateAlchemist, Rendevor-ling | `paymod`, `pagepay` | Spark, not hackathon |

Takeaway. None of the past winners has revealed a hackathon entry yet. The revealed entries come from new or lesser known accounts and cluster in Indonesia money flows. [Fact for repos, Inference for the pattern]

### 3.3 Fiber repo issues since 2026-11-20

Only #1826 (KirimLah) mentions the hackathon. Other non core issue authors (chainTe, gpBlockchain, Xcodes-chain, jiangxianliang007) report protocol bugs, not products. The core team is landing v0.11.0-rc2 and LSP hardening PRs daily (#1820 to #1832), which confirms the trap in B section 13 about not upgrading mid hackathon. https://github.com/nervosnetwork/fiber/issues?q=created%3A%3E2026-11-19 [Fact]

---

## 4. White space matrix

Occupancy scale. **Saturated** means a funded product plus several demos or hackathon entries. **Crowded** means at least one live product or a direct competitor in this hackathon. **Weak** means only a demo, an L1 project, an explainer or a rejected proposal. **Empty** means nothing found on Fiber.

| Vertical | Who occupies it on Fiber (and nearby on CKB L1) | Hackathon competitors | Occupancy |
|---|---|---|---|
| Remittance | Dular (mobile money, M-Pesa), Twine (P2P fiat), EasyO (rejected), Owl Paymaster (M-Pesa escrow), CKBolt, ckb-on-ramp | KirimKilat, KirimLah, Nyebrang, Fiber PayLink | **Saturated** (Indonesia especially) |
| Merchant checkout or POS | fiber-checkout, Cellula Checkout (DAO), Blackbox POS (Kenya trial), FiberFlow, Fiber Offers, FiberGate, TapFiber, Zedify, WooCommerce, Pay Studio, TITANHOLD (all rejected), ShareCut | FiberTill, Fiber PayLink, Nyebrang | **Saturated** |
| Gaming | FiberSurvivors, FiberQuest, Counter Strike port, fiber-game, docs game, WebGL SDK, turn based framework (L1 PayMOD, UTXOPlay, Crowns, Poker) | none revealed | **Crowded** for arcade pay per action. Weak for real world skill competitions, local LAN or esports cafes |
| Creator tipping or gifting | Fiber Link (DAO), Scryve, Backr, FiberTap, Cellula tip, AI tipping DAO idea | Nyebrang tip jars | **Saturated** |
| Social | fiber-chat demo, Chat-and-Pay demo, ChatPay WhatsApp (idea), Twine uses Nostr | none | **Weak**. No shipped consumer social product, paid DMs, anti spam inbox or group payments |
| Metered connectivity | MeterNet (Spark approved), FiberVPN, AirFi (terminated) | none | **Saturated** |
| AI or API pay per use | Infern, RetricSu agent calls, TEX Labs sessions, Clasp, FiberPass, CapKey, FiberLatch, seven Claw & Order agents, four L402 or 402 paywalls, Cellula agent | FiberStream Pay | **Saturated** (also flagged as commodity by CKBA opportunity map) |
| Content or media streaming | Audio Player, L402 blog, Scryve Reads, Trickle, about 25 Campaign #8 pay to unlock repos | none beyond campaign | **Saturated** for text and files. Weak for live video, live events or radio |
| Escrow or freelance | fiber-escrow demo, PactAgent, CKB Escrow (L1), Werra (L1), SkillPass (L1) | Serio | **Crowded** (Serio is strong and live) |
| Savings or chama (ROSCA, group savings) | none on Fiber. CadencePay and CrowdCell are L1 | none | **Empty** |
| Payroll or earned wage access | none on Fiber. QuotaCell and CKAutomata are L1 treasury tools | Serio touches contractor payouts | **Empty** for wages, shift pay, gig day pay |
| Ticketing or events | FiberNuts Community Market (event payments via Cashu), Tiko (L1, rejected), Nervlith gate fees (L1) | none | **Weak** |
| Education | Fiber Storybook, simulators, Kaze Unitour (wallet education), PayStream mentions teachers | none | **Weak**. No pay per lesson, tutoring by the minute, exam fees or school canteen |
| Health | none (one L1 wellness concept, topic 10379) | none | **Empty** |
| Agriculture | none (only a farming game on L1) | none | **Empty** |
| Transport or mobility | EV charging demo, Storybook (luggage, nap pod), LockerPay (fictional locker, Campaign #8) | none | **Weak**. No transit fares, boda boda or ojek rides, parking, bike or scooter share, tolls |
| Utilities | ServiceSeal (L1, rejected, phone charging kiosk), MeterNet, EV demo | none | **Weak**. No pay as you go solar, water ATM, gas, laundry |
| Charity or aid | CrowdCell and CKB Kickstarter (L1 crowdfunding) | none | **Empty** on Fiber |
| B2B settlement | Swap book, CKBolt, CCH, Fiber RGB++ Swap (shut down), market board, LiquidLane (rejected), TITANHOLD (rejected) | none | **Weak**. No supplier invoices, distributor and retailer settlement, or inter merchant netting |
| Also occupied, not in the list | Printing (PagePay, payprint), referral payouts (ShareCut), prepaid passes (ServiceSeal), lockers (LockerPay), subscriptions split (FiberSplit), P2P trading (Twine), crowdfunding (CrowdCell) | | Avoid |

### 4.1 Emptiest verticals, ranked by fit with Fiber and with the judges

1. **Savings groups or chama or arisan.** Empty. Fiber fit comes from many tiny contributions and rotating payouts between members, and hold invoices can lock a round. Indonesia (arisan) and Kenya (chama) match the VC and Catalyst regional focus. Risk is that the core value is custody and schedule, which may not need Fiber, so the pitch must explain why channels beat L1 cells. [Inference]
2. **Payroll or earned wage access for daily or shift workers.** Empty for wages. Fiber fit comes from per hour or per shift streaming and instant payout without card fees. Enterprise angle matches MDI and BRI Ventures who want corporate customers. Serio is adjacent (contractor milestones), so differentiate on employer side wage streaming. [Inference]
3. **Agriculture.** Empty. Candidate shapes are pay per use of shared equipment (milling, cold storage, irrigation pump minutes), or cooperative produce settlement. Overlaps a little with metered utilities. [Inference]
4. **Health.** Empty. Candidate shapes are pay per minute teleconsult, pharmacy micro top ups, clinic queue deposits with hold invoice refund. Regulatory and privacy load is high for two weeks. [Inference]
5. **Charity or aid disbursement.** Empty on Fiber. Fiber fit is streaming aid to many recipients with verifiable per payment receipts, but recipients need wallets and inbound liquidity, which is the known hard part (LSP, Claim Cell). [Inference]
6. **Transport or mobility.** Weak. Ojek or boda per km fare, parking per minute, shared scooter per minute all fit metered Fiber payments and are visible in a demo. Must not look like the EV charging demo reskinned. [Inference]
7. **Ticketing and events.** Weak. Hold invoice deposits with no show refunds, pay per entry at venues. FiberNuts already does event payments via ecash, so stay away from "community market". [Inference]
8. **Education.** Weak. Per minute tutoring or per question homework help is metered and B2C, but it edges toward AI pay per use if an AI tutor is involved. [Inference]

### 4.2 Areas to avoid outright

Indonesian remittance or seller payment links (four entries already), generic merchant checkout (fiber-checkout plus Cellula plus three entries), pay to unlock content (about 25 Campaign #8 repos), AI or API pay per call (most crowded on Fiber), Wi Fi and VPN metering, printing, referral payouts, P2P CKB trading, community tipping. [Fact for occupancy]

---

## 5. Gaps in this research

* X posts were not searchable in a useful way. Teams that only posted on X or Telegram (Build on CKB group https://t.me/+FpFa74ubID4xNzg0) are missed.
* The CKBoost submission quests are not published yet, so entries not on GitHub are invisible until then.
* FiberNuts DAO status conflicts between `A-current-hackathon-sources.md` (passed) and Biweekly #33 to #35 (discussion stage). Not resolved here.
* Fiber Link and Blackbox grant amounts were not extracted from their threads.
* Owl Pilot and Owl Paymaster have no link beyond the Biweekly listing.
* GitHub search only finds repos whose name, description or README contain the search words, so private or undescribed repos are missed. Repeat the scan around 11 Dec and 17 Dec.
