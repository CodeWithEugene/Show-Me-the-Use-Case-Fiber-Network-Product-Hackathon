# E. Market research for the Fiber Network Product Hackathon

Prepared 4 December 2026 for the "Show Me the Use Case" Fiber Network Product Hackathon (4 to 18 December 2026). The goal is to pick a product with a clearly defined audience, real evidence of pain, and a reason why a payment channel network (and not a plain stablecoin transfer on a layer 1) is the right rail.

**How to read this document.** Every number carries a source and a date. Most figures come from secondary reporting (news sites, vendor blogs) rather than primary datasets, and several sources conflict. Where they conflict, both are shown. Figures marked "unverified" should be checked before they go into the submission deck. Company traction numbers are almost always self reported.

---

## 1. Executive summary

1. **Lightning's consumer winners hid the rail completely.** Strike, ZBD, Wallet of Satoshi, Fountain and Machankura succeeded where users never saw a channel, a node or even bitcoin. Products that asked users to understand the technology (Chivo, most circular economy wallets) stalled once incentives ran out. NBER found only about 20% of Chivo users kept using it after spending the $30 sign up bonus ([NBER w29968](https://nber.org/papers/w29968)).
2. **Lightning volume is growing, but through exchanges and larger payments, not micropayments.** River estimated $1.17B in monthly Lightning volume in November 2025 across 5.22M transactions, with the average payment rising from $118 to $223 in a year ([Cointelegraph, Feb 2026](https://cointelegraph.com/news/bitcoin-lightning-network-1b-monthly-volume)). True micropayment products (Fountain, Stacker News, zaps) are real but small. Fountain creators earned $191,180 in all of 2024 ([Fountain 2024](https://fountain.fm/2024)).
3. **The fastest growing micropayment market in 2026 is machine payments.** Coinbase's x402 protocol passed 100M transactions on Base by early June 2026 and about 138.5M by the end of Q3 2026, with 87% of transactions under $0.10 ([Cointelegraph](https://cointelegraph.com/news/agentic-payment-activity-surpasses-100m-transactions-on-base), [Brave New Coin citing Chainalysis](https://bravenewcoin.com/insights/coinbases-x402-records-138-5m-transactions-chainalysis-shows-ai-agents-reshaping-crypto-payments)). Lightning Labs is pushing L402 for the same market ([Lightning Labs, Mar 2026](https://lightning.engineering/posts/2026-03-11-L402-for-agents/)). This is the strongest "why channels" story, because sub cent, high frequency payments are exactly where a per payment on chain fee hurts.
4. **Stablecoins are eating bitcoin's share of crypto commerce, which is good news for Fiber.** Fiber can move stablecoins (RUSD and other UDTs) natively inside channels, something Lightning only gets through Taproot Assets, announced with Tether in January 2025 and still without public volume data ([Lightning Labs](https://lightning.engineering/posts/2025-01-30-Tether-on-Lightning/)).
5. **Indonesia is a huge, digitised market where consumer crypto payments are illegal.** QRIS had about 66M users and 44.86M merchants by mid 2026 ([RRI](https://rri.co.id/en/business/2631916/qris-transactions-surpass-half-of-bis-2026-annual-target)), but Law 7 of 2011 makes the rupiah the only legal tender for domestic payments, and Bank Indonesia said in January 2026 that stablecoins are an investment tool and not a payment tool ([IDX Channel](https://www.idxchannel.com/banking/dicky-kartikoyono-ungkap-fungsi-rupiah-digital-yang-dikembangkan-bi-ini-bedanya-dengan-stablecoin)). An Indonesia pitch to BRI Ventures and MDI Ventures has to treat Fiber as a back end settlement or cross border rail with rupiah at the edges, never as a consumer payment method in rupiah land.
6. **Africa has the stronger near term user story.** Sub Saharan Africa received about $205B in crypto value from July 2024 to June 2025, with stablecoins around 43% of transaction volume and Nigeria at $92.1B ([tech.africa](https://tech.africa/sub-saharan-africa-crypto-205bn/)). Sending $200 into the region cost 8.46% on average in Q3 2025, against 6.36% globally ([African Exponent citing World Bank](https://www.africanexponent.com/chart-of-the-day-sending-200-home-to-sub-saharan-africa-costs-8-46-percent/)). Kenya now has a licensing regime for stablecoin and virtual asset payment providers ([Kenya VASP Act 2025](https://new.kenyalaw.org/akn/ke/act/2025/20)).
7. **The honest weakness.** For a single $50 or $200 transfer, a stablecoin transfer on Base, Solana or Tron is already fast and cheap. Fiber's edge is real only when payments are tiny, frequent, metered, conditional, private or need to cross into Bitcoin Lightning. The best products lean on those properties.
8. **Recommendation in one line.** Build a metered, pay per use product (AI access, connectivity or live creator support) for a specific African or Southeast Asian audience, with a merchant or operator side Fiber node and a no install user wallet, and show a credible fiat edge through a licensed partner (mocked in the demo and disclosed as such).

---

## 2. What Fiber offers today (and what it does not)

These facts set the boundary of what can be demoed honestly in two weeks.

- **Release status.** The Fiber node (FNN) shipped v0.10.0 on 13 November 2026 and v0.11.0-rc2 on 2 December 2026 ([GitHub releases](https://github.com/nervosnetwork/fiber/releases)). The installer supports `NETWORK=mainnet`, so mainnet nodes exist, and the README still warns the implementation is a work in progress ([README](https://github.com/nervosnetwork/fiber)).
- **Features available.** Multi asset channels (CKB, UDT stablecoins such as RUSD, RGB++ assets), multi hop routing, basic multi path payments, watchtowers, cross network transfers to and from Bitcoin Lightning, and a browser friendly WASM runtime (`fiber-js`) whose productisation is still in progress.
- **Not yet released.** "Programmable conditional payment" (PTLC, hold invoice application protocols, agent fair exchange) and "advanced channel liquidity management" (loop in and out, provider mode) are open roadmap items in the README. Escrow style products must either build hold invoice logic themselves or say what is simulated.
- **RUSD.** Stable++ issues RUSD on CKB mainnet, over collateralised by BTC and CKB ([TokenPost](https://www.tokenpost.kr/news/breaking/201585), [Stable++ docs](https://stablepp.gitbook.io/stable++/general)). Testnet RUSD comes from a faucet in the Fiber docs. No public circulating supply figure was found, so liquidity depth for a real launch is an open question.
- **Hackathon constraint.** There is no shared public LSP for this hackathon. Teams must run their own Fiber service ([brief](https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371)).
- **Reusable work from the previous Fiber infrastructure hackathon** ([results, Aug 2026](https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671)). CKB KeyWay (email accounts plus an in browser Fiber node), FiberNuts (Cashu ecash backed by RUSD, so users can hold and spend without a node), Fiber LSP Kit (just in time inbound liquidity and hold invoices), Fiber Paid HTTP (HTTP 402 gateway with replay protection), Clasp and FiberGuard Session (scoped, spend limited app sessions), FiberMeter (usage metering). A product team can stand on these, but must build something new and user facing, since the rules exclude repurposed and infrastructure projects.

---

## 3. Bitcoin Lightning analogues

### 3.1 Summary table

| Product | Problem solved | Audience | Traction (dated) | Verdict |
|---|---|---|---|---|
| ZBD (Zebedee) | Real money rewards inside games without card rails | Mobile gamers, game studios | Series A $11.5M (2021), Series B $35M (Jul 2022), Series C $40M, about $90M raised in total ([SiliconANGLE](https://siliconangle.com/2022/07/19/zebedee-raises-35m-power-blockchain-payments-virtual-worlds-games/), [GamesBeat](https://gamesbeat.com/?p=315016)) | Worked as B2B rails for studios, consumer wallet custodial |
| THNDR Games | Earn small sums by playing casual games | Casual mobile gamers, mostly outside the US | 100,000 users in 2021, 80% new to bitcoin, only 13% of payouts to US users ([Bitcoin Magazine](https://bitcoinmagazine.com/business/play-games-win-bitcoin-with-thndr-games-ceo-desiree-dickerson), [crypto.news](https://crypto.news/bitcoin-game-developer-processes-more-lightning-network-payments-for-users-outside-us/)) | Good onboarding funnel, later pivoted toward casino style games ([Blockworks](https://blockworks.co/news/game-studio-betting-pivot)) |
| Fountain | Listeners pay podcasters directly per minute or per boost | Podcast listeners and independent podcasters | 2024 totals of 63.2M sats streamed, 134.7M sats in 39,855 boosts (average 3,380 sats), creators earned $191,180, up 60% ([Fountain 2024](https://fountain.fm/2024)). 4% fee ([support](https://support.fountain.fm/article/50-how-to-support-podcasts-on-fountain)) | Works in a niche, boosts beat streaming |
| Stacker News | Sats as upvotes to reward good posts | Bitcoin community | One week sample had about 1,630 recipients, median zap 21 sats, mean 200 sats, top 1% took 62% ([Stacker News](https://stacker.news/items/1581256)) | Engagement mechanic works, money concentrated |
| Wavlake | Musicians paid per stream and per tip | Independent musicians | 10% fee, one artist earned 300,000 sats in 24 hours and passed five years of streaming income within a year (self reported) ([Podnews](https://podnews.net/press-release/wavlake-zbd)) | Anecdotes only, no aggregate data found |
| Nostr zaps | Tipping native to a social protocol | Nostr users | About 40,000 to 42,000 zaps and 9M to 10M sats per week in April 2025 ([nostr.at weekly stats](https://nostr.at/nevent1qqsrhelkzv2saldlt32ncrj4lwwrnren00kgktr5glh5y7xtrtfzk3gzyr9wtdl2xj90alzvzq4m0vf9cjfg7y288x38hpmud08mukne9qpcgj9qeps)), over 1M zaps cumulative ([No Bullshit Bitcoin](https://www.nobsbitcoin.com/nostr-protocol-1-million-zaps/)) | Proves social tipping, small dollar value |
| Strike Send Globally | Cheap remittance where neither side touches bitcoin | US senders to Nigeria, Kenya, Ghana, later the Philippines | Launched Dec 2022 with Bitnob as the African off ramp ([Business Wire](https://www.businesswire.com/news/home/20221206005453/en/Strike-Launches-Lightning-Fast-Money-Transfers-to-Africa), [Fortune](https://fortune.com/crypto/2023/01/31/strike-expands-cross-border-payments-feature-philippines-remittances)) | Rail invisible, fiat on both ends, partner owns licensing |
| Chivo (El Salvador) | State wallet for bitcoin as legal tender | All Salvadorans | About 20% kept using it after the $30 bonus, 5% paid taxes in bitcoin, only 1.6% of remittances arrived via digital wallets in Feb 2022 ([NBER w29968](https://nber.org/papers/w29968), [The Block](https://www.theblock.co/amp/post/144927/everyday-bitcoin-usage-in-el-salvador-remains-low-despite-government-push-us-academic-study-finds)) | Failed, incentive led and privacy concerns |
| Machankura | Bitcoin over USSD on feature phones | Africans without smartphones or data | 2,900 users in 8 countries and 15,000 users in different undated interviews, 1% fee ([Decrypt](https://decrypt.co/123641/machankura-african-bitcoin-adoption-feature-phones-text), [TechCabal Mar 2026](https://techcabal.com/2026/03/04/machankuras-solution-for-crypto-transactions/)) | Clever access, held back by on ramps and USSD cost |
| Bitcoin Ekasi (South Africa) | Township circular economy | Mossel Bay township residents and shops | More than 57 shops accepting bitcoin (Blink, Dec 2025, unverified) ([Blink](https://blink.sv/blog/weekly-brief-50-2025)), 180 people with direct exposure (Jun 2026) ([The Block](https://www.theblock.co/post/404563/bitcoin-ekasi-btc-prague)) | Founder calls it a proof of concept, not a scaling model |
| Bitcoin Jungle (Costa Rica) | Tourist and local payments with a cash out to colones | Tourists and farmers market vendors | About 1,000 MAU and later about 5,000 users, 200 to 600 merchants ([BTCPay case study](https://blog.btcpayserver.org/case-study-bitcoin-jungle-cr/), [Bitcoin Magazine](https://bitcoinmagazine.com/culture/bitcoin-beach-spawns-offshoot)). Bull Bitcoin processed 32,774 bitcoin to fiat conversions from May 2024 to May 2025 ([Bull Bitcoin](https://blog.bullbitcoin.com/blog/bull-bitcoin-expands-bitcoin-exchange-and-payments-services-to-costa-rica-via-sinpe-movil-in-partnership-with-bitcoin-jungle)) | Survived because merchants can exit to the local instant rail (SINPE Movil) |
| Bitcoin Lake (Guatemala) | Circular economy plus paid lake clean ups | Panajachel residents, students | 17 merchants at launch, later more than 60, 90% unbanked ([Bloomberg Linea](https://www.bloomberglinea.com/english/bitcoin-lake-guatemalas-crypto-enclave-launches/), [Bitcoin Magazine](https://bitcoinmagazine.com/culture/inside-guatemalas-bitcoin-lake)) | Earn first loops help, still not fully circular |
| Blink (ex Bitcoin Beach wallet) | Custodial Lightning wallet with web POS and merchant map | Circular economies worldwide | Galoy based, powers several community wallets ([App Store](https://apps.apple.com/ng/app/blink-bitcoin-wallet/id1531383905)) | Infrastructure for communities, not a mass market brand |
| BTCPay Server | Self hosted merchant checkout without a processor | Merchants, events | Guinness record of 4,187 POS transactions in eight hours at Bitcoin 2025 ([BTCPay case study](https://blog.btcpayserver.org/case-studies/btcinc.pdf)). BTC Map counted 59% more bitcoin accepting locations in 2025 ([Velas Commerce](https://velascommerce.substack.com/p/bitcoin-commerce-by-the-numbers)) | Works where a community pushes it |
| Bitrefill | Gift cards and top ups paid in crypto | Crypto holders in emerging markets | By 2024, 28% of payments used Ethereum and 90% of Lightning growth came from one integration (Belo) ([bitcoinblog.de](https://bitcoinblog.de/2024/09/03/bitcoin-loses-significance-for-bitrefill/)). CoinGate saw Lightning at 11.7% of BTC orders in 2025 ([CoinGate](https://coingate.com/blog/post/lightning-network-year-over-year-data)) | Shows stablecoins displacing bitcoin in commerce |
| LN Markets | No KYC bitcoin derivatives funded from a Lightning wallet | Traders | 25,000 trades and $10M volume by Sep 2020, record $50M month reported ([The Block](https://www.theblock.co/news/markets/2020-09-08-bitfinex-invests-ln-markets-derivatives-bitcoin-lightning-network-77137), [No Bullshit Bitcoin](https://nobsbitcoin.com/ln-markets-50m-monthly-volume)) | Speculation drives volume, wrong fit for this brief |
| L402 and Lightning Agent Tools | Pay per request APIs for AI agents with no accounts | Developers, AI agents | Agent tools open sourced 11 Feb 2026, l402.tech site launched, no usage numbers published ([Lightning Labs](https://lightning.engineering/posts/2026-02-11-ln-agent-tools/), [The Defiant](https://thedefiant.io/news/infrastructure/lightning-labs-launches-site-for-l402-bitcoin-agent-payments)) | Early, but the direction of travel |
| Satoshis Games | Bitcoin rewards in games | Gamers | No reliable traction data found | Not usable as evidence |

### 3.2 Notes on each analogue

**ZBD.** ZBD sells payment rails to game studios and runs a consumer wallet that receives rewards. Its users never open a channel. The lesson for Fiber is that the paying customer was the studio, while the player was the distribution. Its total raise of about $90M shows investors will fund "payments for virtual worlds" as a category.

**THNDR Games.** THNDR shared ad and in app purchase revenue with players as bitcoin prize draws. Eighty percent of users were new to bitcoin, and Brazil, the Philippines and Venezuela outranked the US ([crypto.news](https://crypto.news/bitcoin-game-developer-processes-more-lightning-network-payments-for-users-outside-us/)). Earning first is a powerful onboarding loop in emerging markets. The later pivot to casino style games shows the economic pull toward gambling, which is a regulatory trap in Indonesia and much of Africa.

**Fountain.** Boosts (a single tip with a message) brought in about twice as many sats as per minute streaming in 2024. People like to pay deliberately and be seen paying. Total creator income was modest, so the business depends on a subscription tier as well as payment fees.

**Stacker News and Nostr zaps.** Sats as a social signal sustain engagement in a committed community. The median zap of 21 sats (a few US cents) is exactly the payment size that card rails cannot handle. Earnings are heavily concentrated, as in every creator economy.

**Wavlake.** Wavlake shows the pitch to artists ("more in a year than five years of streaming") but no aggregate figures. Its partnership with ZBD shows small apps tend to outsource payment infrastructure.

**Strike Send Globally.** This is the clearest proof that the rail should be invisible. Dollars become bitcoin, cross Lightning and become naira or shillings through Bitnob, and Strike was careful not to claim it was always cheapest ([Yahoo Finance](https://malaysia.news.yahoo.com/jack-mallers-strike-send-globally-121210213.html)). A Fiber remittance product would copy this shape with a stablecoin in the middle instead of volatile bitcoin.

**Chivo.** Chivo is the textbook failure. The government paid people to download it, merchants were told to accept bitcoin, and usage decayed once the $30 was spent. The study's authors put the fixed cost of adoption at about 0.7% of annual income per capita and found privacy was a key barrier ([BFI summary](https://bfi.uchicago.edu/insight/research-summary/are-cryptocurrencies-currencies-bitcoin-as-legal-tender-in-el-salvador/)). Do not build a product whose traction depends on airdrops.

**Machankura.** USSD reaches users without data, which matters in Africa. It also shows the operational cost of that access. A USSD code through Africa's Talking costs about ₦200,000 in Nigeria, and when an on ramp goes down users cannot fund wallets ([TechCabal](https://techcabal.com/2026/03/04/machankuras-solution-for-crypto-transactions/)).

**Circular economies (Ekasi, Beach, Lake, Jungle).** They are valuable as living labs and terrible as scaling models. The ones that last give merchants a one tap exit to the local instant rail (SINPE Movil in Costa Rica). The African equivalent is M-Pesa, and the Indonesian one is QRIS or bank transfer through a licensed partner.

**BTCPay Server.** Open source, self hosted checkout spreads through communities and events. A Fiber merchant product would benefit from the same "drop in plugin plus event activation" go to market.

**Bitrefill and CoinGate data.** Lightning is a minority of crypto commerce, and stablecoins are taking share. This is an argument for Fiber's multi asset design, since a merchant can price and settle in RUSD without bitcoin volatility.

**LN Markets.** The volume came from leverage and no KYC trading, which is not a fit for a user friendly, VC advised hackathon with bank linked advisors.

**L402.** The agent payments thesis is credible because agents cannot fill in card forms or pass KYC, and per call payments make metered APIs possible. Adoption is still unproven for L402, whereas x402 on Base has hard numbers (section 4).

### 3.3 Network level context

- River estimated $1.17B Lightning volume and 5.22M transactions in November 2025, below the 6.6M transaction peak of August 2023, with exchanges and businesses as the main drivers ([Cointelegraph](https://cointelegraph.com/news/bitcoin-lightning-network-1b-monthly-volume), [Crypto News AU](https://cryptonews.com.au/news/bitcoin-lightning-network-surpasses-us1-billion-in-monthly-volume-despite-price-slump-132977/)). Public capacity was about 5,606 BTC in December 2025.
- The takeaway is that Lightning found product market fit as an exchange and merchant settlement rail first, and as a consumer micropayment rail second. Fiber products should expect the same and pick a use case with a business that benefits from the rail.

---

## 4. Stablecoins on Lightning and the competitive set

### 4.1 Stablecoins on Lightning

- **Tether on Lightning via Taproot Assets.** Announced 30 January 2025, built by Lightning Labs ([Lightning Labs](https://lightning.engineering/posts/2025-01-30-Tether-on-Lightning/), [CoinDesk](https://hotfix.coindesk.com/business/2025/01/30/tether-brings-its-usd140b-usdt-stablecoin-to-bitcoin-and-lightning-networks)). Taproot Assets v0.6 improved minting, sending and receiving stablecoins over Lightning ([Nasdaq](https://www.nasdaq.com/articles/lightning-labs-releases-taproot-assets-v06-updates-stablecoin-support-bitcoin)). No public volume figures were found as of this research. Critics note it is still a centralised stablecoin ([Nasdaq](https://www.nasdaq.com/articles/usdt-lightning-good-bad-and-unknown)).
- **Implication for Fiber.** Lightning's stablecoin story is bolted on through edge nodes that swap between the asset and bitcoin. Fiber treats UDT stablecoins as first class channel assets on CKB and adds a cross chain hub to Lightning. A product that receives sats from any Lightning wallet and settles to a merchant in RUSD is a feature Lightning itself does not offer cleanly.

### 4.2 Consumer and merchant stablecoin payments on Base and Solana

| Player | What it does | Numbers (dated) |
|---|---|---|
| x402 (Coinbase, now x402 Foundation under the Linux Foundation) | HTTP 402 pay per request in USDC, mostly on Base | 100M transactions on Base by early June 2026 ([Cointelegraph](https://cointelegraph.com/news/agentic-payment-activity-surpasses-100m-transactions-on-base)), about 138.5M by end of Q3 2026 with 87% under $0.10 ([Brave New Coin](https://bravenewcoin.com/insights/coinbases-x402-records-138-5m-transactions-chainalysis-shows-ai-agents-reshaping-crypto-payments)). Monthly figures conflict across outlets, from 3.1M transactions worth $1.2M in the 30 days to 29 May 2026 ([Crypto Briefing](https://cryptobriefing.com/x402-protocol-ai-agents-stablecoin-transfers/)) to much higher claims |
| Helio (now MoonPay) | Solana merchant checkout and pay links | More than 6,000 merchants and over $1.5B annual transactions when MoonPay bought it in Jan 2025 for a reported $175M ([The Block](https://www.theblock.co/post/334269/moonpay-acquires-premiere-solana-payment-firm-helio-in-175-million-deal), [PYMNTS](https://www.pymnts.com/acquisitions/2025/moonpay-acquires-cryptocurrency-payment-processor-helio/)) |
| Sphere | B2B cross border stablecoin payments, started on Solana | $2.8M seed (Feb 2024) and $5M from Coinbase Ventures and Kraken Ventures (Dec 2024) ([Fortune](https://fortune.com/crypto/2024/12/11/sphere-crypto-fundraising-round-cross-border-payment-stablecoin-coinbase-kraken/)) |
| Daimo | Stablecoin payment app, now Daimo Pay checkout and ramps | Founded 2024 per ethereum.org listing ([ethereum.org](https://ethereum.org/apps/daimo-pay/)). No verified funding data found |
| Yellow Card | Pan African stablecoin exchange and payment API | About $6B processed across 20 countries, mostly USDT and USDC, connected to M-Pesa (reported) ([Spark research](https://www.spark.money/research/africa-mobile-money-stablecoin-bridge)), partnerships with Visa and Mastercard ([allAfrica, May 2026](https://allafrica.com/stories/202605080429.html)) |

**What this means.** Plain stablecoin checkout and plain remittance are crowded, well funded and already cheap on Base and Solana. A Fiber product will not win by being "stablecoins but on CKB". It wins only where channels change the economics or the experience.

### 4.3 When channels beat an on chain stablecoin transfer

| Property | Why it matters | Strongest use cases |
|---|---|---|
| Per payment cost near zero | Even $0.001 per transfer is 10% of a $0.01 payment. Fiber's README cites fees of 0.00000001 cent | Per API call, per message, per second of streaming, per MB of data |
| Instant, final between peers | No block wait (CKB blocks take seconds, card settlement takes days) | Point of sale, live gifting, game actions |
| High frequency without chain load | Thousands of updates per channel, no gas spikes | Metering, streaming payroll, IoT |
| Privacy | Payments are seen only by involved peers, unlike a public ledger | Salaries, remittances, creator income |
| Conditional payments (HTLC, hold invoices) | Funds locked until a condition (delivery, preimage) | Escrow, fair exchange for agents, ticket redemption |
| Lightning interoperability | Receive from the existing Lightning wallet base, settle in a stablecoin | Accepting tips or payments from global Lightning users |
| Minimums disappear | Blink Charging requires a minimum of 0.50 USDC for on chain crypto charging payments ([Blink Charging](https://blinkcharging.com/blog/the-electric-vehicle-owner-s-guide-to-blink-ev-charging-cryptocurrency)) | Any product where the natural purchase is cents |

Where channels do not help much. One off transfers of tens or hundreds of dollars, monthly savings contributions, and B2B invoices. These still need a stablecoin, but an L1 transfer is good enough.

---

## 5. Onboarding friction and how Lightning apps hide it

### 5.1 The patterns

| Pattern | Examples | Trade off |
|---|---|---|
| Fully custodial account | Wallet of Satoshi (historically), Strike, Cash App, ZBD | Easiest UX, highest counterparty and licensing burden ([Spark glossary](https://www.spark.money/glossary/custodial-lightning)) |
| Self custody with an LSP opening channels just in time | Phoenix (ACINQ), Breez SDK partner apps | User holds keys, LSP manages liquidity, first receive costs one on chain transaction ([Bitcoin Magazine](https://bitcoinmagazine.com/technical/assessing-the-lightning-networks-last-mile-solutions)) |
| Embedded SDK | Breez SDK, reportedly in twelve partner apps in Q1 2026 (single secondary source) ([Spark research](https://www.spark.money/research/lightning-mobile-wallets-architecture)) | Apps add payments without becoming wallet companies |
| Channel free layers | Spark (Wallet of Satoshi moved to it for self custody) ([Nasdaq](https://www.nasdaq.com/articles/wallet-satoshi-partners-spark-offer-self-custodial-bitcoin-lightning-experience)) | Removes channel management with different trust assumptions |
| Ecash bearer tokens | Cashu mints | Instant, private, small balances, mint is trusted |
| Feature phone access | Machankura USSD | Reaches users without data, custodial and costly to operate |
| Lightning Address | user@domain receiving | Removes invoice copy and paste for receivers |

Phoenix was pulled from US app stores in May 2024 after the Samourai indictments and returned in April 2025 ([Spark research](https://www.spark.money/research/lightning-mobile-wallets-architecture)). Regulatory pressure on non custodial wallets is a real risk to plan around.

### 5.2 The Fiber equivalents already built

- **Browser node with email identity.** CKB KeyWay runs a Fiber node in the browser and signs with an email recoverable key ([results post](https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671)).
- **Ecash for nodeless holders.** FiberNuts lets anyone mint RUSD backed Cashu tokens in a browser wallet and spend them peer to peer.
- **Just in time inbound liquidity.** Fiber LSP Kit solves the merchant cold start where a new merchant cannot receive its first RUSD payment.
- **Scoped spending.** Clasp and FiberGuard Session let a user grant an app a capped, revocable payment session, which is exactly what an AI agent or a metered service needs.

### 5.3 Recommended onboarding shape for the hackathon product

1. The business side (merchant, hotspot operator, API gateway, creator platform) runs a Fiber node with liquidity.
2. The end user gets a no install web wallet (browser node or ecash balance) and a capped session for the product.
3. Funding happens through a familiar rail (M-Pesa, bank transfer, QRIS via a licensed partner, or a Lightning wallet through the cross chain hub). In the demo the fiat leg can be mocked, and the submission must say so.
4. Prices are shown in local currency, settlement happens in RUSD, and the word "channel" never appears in the consumer UI.

---

## 6. Indonesia and Southeast Asia

### 6.1 Market facts

| Area | Data (dated, sourced) |
|---|---|
| QRIS | Q3 2025 about 58M users, 41M merchants, 4.28B transactions, up 147.7% year on year ([Databoks](https://databoks.katadata.co.id/en/finance/statistics/6944c027919cc/the-number-of-qris-users-increased-in-q3-2025)). H1 2026 had 12.55B transactions, about 66M users and 44.86M merchants ([RRI](https://rri.co.id/en/business/2631916/qris-transactions-surpass-half-of-bis-2026-annual-target)). 93.16% of merchants were MSMEs at end of July 2025 |
| QRIS fees | 0% MDR for micro merchants on transactions up to Rp500,000 and 0.3% above, from July 2023 ([Bank Mandiri](https://bankmandiri.co.id/en/qris)). BI extended 0% MDR on transactions up to Rp100,000 from 1 October 2026 ([BI release](https://www.bi.go.id/en/publikasi/ruang-media/news-release/Pages/sp_2815926.aspx), [Antara](https://www.antaranews.com/berita/5697901/bi-perluas-kebijakan-mdr-qris-0-persen-untuk-pelaku-umkm)) |
| E-wallets | Ipsos (Feb 2026) usage rates of ShopeePay 91%, GoPay 67%, DANA 67%, OVO 44% ([Ipsos](https://www.ipsos.com/en-id/mapping-digital-wallet-landscape-2026-which-platform-leads-users-preferred-choice-according-ipsos)). Other surveys rank GoPay first for awareness and DANA first for some usage measures ([Databoks](https://databoks.katadata.co.id/en/finance/statistics/6a4496fc1766a/gopay-e-wallet-with-the-highest-total-awareness-in-indonesia-in-2025)) |
| UMKM (MSMEs) | 65.5M units contributing 61.9% of GDP (BPS via the ministry) ([Antara](https://www.antaranews.com/berita/4968741/kementerian-umkm-)), 99.7% of them micro ([Katadata](https://katadata.co.id/finansial/makro/6acebf857b24d/umkm-sumbang-60-5-pdb-tetapi-99-7-usahanya-masih-mikro)) |
| Games | Market estimates of about $1.78B to $2B for 2025 ([Ken Research](https://www.kenresearch.com/industry-reports/indonesia-video-game-market.md), [Bisnis](https://teknologi.bisnis.com/read/20260729/564/1991952/pasar-gim-ri-terbesar-di-asean-pengembang-lokal-baru-kuasai-5-persen)), with one outlier at $4.28B ([Antom](https://knowledge.antom.com/indonesia-gaming-payment-trends-report-mobile-only-nation-community-driven-play-and-a-new-generation-of-paying-gamers?hs_amp=true)). Codashop Indonesia averaged more than 13M monthly visits and over 1M monthly buyers (May 2025 to Mar 2026), over 90% of transactions are under $5 and about 44% are paid by e-wallet ([Coda](https://cn.codapayments.com/market-guide/indonesia)). Local developers hold only 2.5% to 5% of the domestic market and are strongest in voucher and top up distribution |
| Creators | More than 1M Indonesians work as TikTok creators, about 60% full time ([Jakarta Post, Jun 2026](https://thejakartapost.com/business/2026/06/27/businesses-tap-tiktoks-creator-economy-to-boost-sales)). TikTok keeps roughly 50% of gift value (US data) ([Tubefilter](https://www.tubefilter.com/?p=189710)). Saweria takes about 5% per tip plus Rp5,000 per withdrawal, minimum Rp50,000, up to 2x24 hours ([Fortune IDN](https://www.fortuneidn.com/news/cara-mencairkan-saldo-saweria-00-mv2nm-gcjdz5)). Trakteer is about 5% with Rp5,000 for instant withdrawal ([quasa.io](https://quasa.io/id/media/saweria-atau-trakteer-potongan-sama-biaya-pembayaran-membalik-pilihan)) |
| Gig workers | Grab had 3.7M registered drivers in Dec 2025 but only 700,000 to 800,000 completed an order in a month ([Katadata](https://katadata.co.id/amp/digital/startup/69a023f631f0d/grab-ungkap-ciri-ciri-driver-taksi-online-dan-ojol-yang-raup-rp-10-jutabulan/)). IDEAS found average gross daily income of Rp126,313 and net monthly income of Rp1.7M in 2025, down from Rp2.9M in 2023 ([Jakarta Post](https://www.thejakartapost.com/opinion/2026/07/29/gig-platforms-evade-commission-caps-through-hidden-fees), [APSN](https://www.asia-pacific-solidarity.net/news/2026-05-30/operational-costs-cut-indonesias-ride-hailing-drivers-income-just-95.html)) |
| Migrant remittances | About Rp288T in 2025, up 14% from Rp253T in 2024 ([Kompas, Feb 2026](https://nasional.kompas.com/read/2026/02/24/16290761/remitansi-dari-tki-pada-2025-capai-rp-288-triliun-gerakkan-ekonomi)). BI's host country table shows about $15.7B for 2025 (header only seen, country rows not verified) ([BI table V.31](https://www.bi.go.id/seki/tabel/tabel5_31.pdf)). More than 286,000 new placements in 2025 ([Antara](https://en.antaranews.com/news/397096/indonesia-migrant-worker-placements-top-2025-target)). The minister says about 70% of migrant income goes to consumption |
| Remittance cost | Malaysia to Indonesia averaged 5.41% total cost in Q4 2024, up from 4.77% in Q3 ([World Bank RPW](https://remittanceprices.worldbank.org/corridor/Malaysia/Indonesia)). A quarter of plantation workers in Malaysia travel at least 30 km to reach a regulated remittance channel ([World Bank blog](https://blogs.worldbank.org/eastasiapacific/three-things-to-know-about-migrant-workers-and-remittances-in-malaysia)) |
| Crypto investors | 20.19M registered investors at end 2025 and 21.07M accounts in Feb 2026. Transaction value fell to Rp482.23T in 2025 from Rp640.61T in 2024, and about 72% of licensed exchanges were unprofitable ([RRI](https://rri.co.id/en/business/2183266/indonesias-crypto-investor-base-hits-2019-million-in-2025), [VOI](https://voi.id/en/amp/551011), [BeInCrypto](https://beincrypto.com/20m-user-indonesia-exchanges-unprofitable)) |

### 6.2 Regulation (the deciding constraint)

- **OJK took over crypto supervision from Bappebti on 10 January 2025** under POJK 27/2024, later amended by POJK 23/2025 ([HSF Kramer](https://www.hsfkramer.com/notes/fintech/2025-posts/ojk-assumes-regulatory-oversight-of-digital-financial-assets), [OJK](https://iru.ojk.go.id/iru/WebSite/ArticleList/View/977_OJK_Regulation_Number_23_2025_concerning_Amendment_to_POJK_27_2024_concerning_Provision_of_Trading_of_Digital_Financial_Assets_Including_Crypto_Assets)). Crypto is a tradable digital financial asset. Disposals on licensed platforms are taxed at 0.21% from 1 August 2025 ([Chambers](https://chambers.com/practice-guides/guides/blockchain-crypto-assets-2026/indonesia/law-and-practice)).
- **Payments must be in rupiah.** Law 7 of 2011 on Currency, and Bank Indonesia has repeatedly said crypto is not a legitimate payment instrument and fintechs may not use it in payment activities ([DFDL](https://www.dfdl.com/insights/content-hub/articles/crypto-assets-in-indonesia/), [The Asian Banker](https://theasianbanker.com/press-releases/indonesias-central-bank-bans-use-of-cryptocurrencies-by-fintech-companies)).
- **Stablecoins.** In January 2026 a BI deputy governor candidate said stablecoins will not be a payment instrument and that the digital rupiah will be the benchmark for stablecoin development ([IDX Channel](https://www.idxchannel.com/banking/dicky-kartikoyono-ungkap-fungsi-rupiah-digital-yang-dikembangkan-bi-ini-bedanya-dengan-stablecoin)). OJK said on 11 June 2026 that PT Adhyoka Berkah Maju passed a sandbox for the IDRP rupiah stablecoin, and a stablecoin POJK is reported for January 2027 (unverified) ([Investortrust](https://investortrust.id/market/118744/pojk-stablecoin-terbit-januari-2027-begini-kabar-terbaru-dari-ojk-termasuk-soal-rupiah-digital)). BI's digital rupiah (Project Garuda) completed its first proof of concept phase in December 2024 ([BI](https://www.bi.go.id/en/rupiah/digital-rupiah/default.aspx)).
- **IDRX** is a rupiah stablecoin in MDI Ventures' portfolio. It claims more than $50M cumulative volume since early 2024 ([Antara](https://www.antaranews.com/berita/4871613/idrx-suarakan-kedaulatan-rupiah-di-forum-keuangan-digital-global)) and went live on Celo on 15 September 2026 ([Cryptowisser](https://www.cryptowisser.com/news/indonesian-rupiah-stablecoin-idrx-goes-live-on-celo/)), while market data pages show only thousands of dollars of daily trading.

**Consequence for product design.** A Fiber product that lets Indonesian consumers pay Indonesian merchants in RUSD is not legally viable. Viable Indonesian angles are (a) inbound cross border value (migrant workers abroad, foreign fans, foreign API buyers) paid out in rupiah through a licensed partner, (b) B2B or interbank settlement where Fiber is invisible, (c) in game points and rewards that are not money, and (d) a future rupiah stablecoin (IDRX, IDRP) issued as a UDT once rules allow it.

### 6.3 What BRI Ventures and MDI Ventures invest in

**BRI Ventures** (VC arm of Bank Rakyat Indonesia, the bank of Indonesian micro business).
- Sembrani Nusantara fund (2020), OJK licensed, for MSME fintech, microfinance and its EARTH thesis (education, agro maritime, retail, transportation, healthcare) ([Entrepreneur](https://www.entrepreneur.com/en-au/news-and-trends/indonesias-bri-ventures-launches-ojk-licensed-tech/352344)).
- Sembrani Kiqani, about $50M (Rp784B), final close July 2023, for D2C consumer brands "and initiatives in the field of web3" ([DailySocial](https://en.dailysocial.id/post/bri-ventures-sembrani-kiqani-fund-final-round)).
- Portfolio includes Xendit (payment infrastructure), Bukalapak, Payfazz and LinkAja ([CB Insights](https://www.cbinsights.com/investor/bri-ventures)).

**MDI Ventures** (CVC of Telkom Indonesia).
- Revamped thesis on AI, blockchain and digital assets, including Singapore startups ([DealStreetAsia](https://www.dealstreetasia.com/stories/mdi-ventures-singapore-startups-497244/)). 2025 investments included Cyfirma, Whale and IDRX, and a February 2026 statement emphasised portfolio value creation with Telkom Group ([Antara](https://en.antaranews.com/news/405534/indonesias-mdi-ventures-doubles-down-on-execution-and-trust-to-unlock-regional-portfolio-value)). Reported 2026 shift toward AI and tokenisation ([Forklog](https://forklog.com/en/indonesias-mdi-ventures-shifts-focus-to-ai-and-tokenization/)).
- A 2021 joint venture with Binance to grow Indonesia's blockchain ecosystem (CB Insights snippet, verify).

**Governance note.** In 2024 executives at both firms were reportedly detained in a graft probe tied to investments in the defunct agritech TaniHub (seen in secondary search summaries, primary article not retrieved, verify before citing). Expect the advisors to weigh compliance, licensing paths and governance heavily.

**What they would likely find investable (inference).** A product that (1) plugs into a distribution asset they already own (BRI's micro merchant and agent base, Telkomsel's subscribers and digital content billing), (2) has a clear compliance path with rupiah at the consumer edge, (3) targets a known revenue pool (remittances, gaming top ups, creator monetisation, AI and digital services), and (4) shows real users or letters of intent, not only a protocol. "Telco grade metered digital services" and "cheaper inbound remittances for migrant worker families" map most directly onto MDI and BRI respectively.

---

## 7. Africa

### 7.1 Market facts

| Area | Data (dated, sourced) |
|---|---|
| M-Pesa scale | Reported Sh41.68T transacted in the year to March, 2.4 times Kenya's GDP, Sh182.7B revenue, more than 72M customers in Kenya and Ethiopia, over 300,000 agents (figures from secondary search summaries, verify against Safaricom's annual report). Limits are Ksh250,000 per transaction and Ksh500,000 balance ([Safaricom](https://www.safaricom.co.ke/personal/m-pesa/mpesa-charges)) |
| M-Pesa fees | About Ksh13 to send Ksh1,000 and Ksh29 to withdraw it at an agent ([Techweez](https://techweez.com/2024/12/30/m-pesa-charges-withdrawal-and-send-money-fees-2025/)). Safaricom halved till to wallet and Paybill charges in August 2026 under CBK pricing principles ([The Standard](https://www.standardmedia.co.ke/counties/article/2001554316/safaricom-halves-m-pesa-merchant-fees-in-cbk-led-move)) |
| Cross border cost | Sub Saharan Africa averaged 8.46% to receive $200 in Q3 2025 versus 6.36% globally, and nine of the 13 corridors above 20% originate in the region ([African Exponent](https://www.africanexponent.com/chart-of-the-day-sending-200-home-to-sub-saharan-africa-costs-8-46-percent/)). GSMA puts cross border mobile money at a 3.54% benchmark ([GSMA](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/wp-content/uploads/2024/12/Cross-border-Mobile-Money-Remittance-Cost-Survey.pdf)), while an investigation claims hidden FX markups above 7% across EAC corridors ([Streamline Feed](https://streamlinefeed.co.ke/news/mobile-money-cross-border-interoperability-hidden-tariffs-east-africa-2026)). COMESA opened a probe into Airtel and MTN over undisclosed fees and FX rates in February 2025 ([TechCabal](https://techcabal.com/2025/02/03/comesa-probes-airtel-mtn/)) |
| Crypto and stablecoins | $205B received by Sub Saharan Africa from July 2024 to June 2025, up about 52%, Nigeria $92.1B, stablecoins about 43% of volume ([tech.africa](https://tech.africa/sub-saharan-africa-crypto-205bn/), [Technext](https://technext24.com/2025/09/12/nigeria-fuels-ssa-205bn-crypto-surge/)). Stablecoin remittance value in the region reportedly doubled from $235M to $492M in the following year ([allbusiness.africa](https://allbusiness.africa/insights/africa-crypto-stablecoins-2026)) |
| Freelancers | Stripe survey of 2,303 people in 20 markets found 68% of Sub Saharan independent workers would accept stablecoin payouts and 22% already receive them. 35% named fees or FX conversion as their biggest payout problem and 26% named delays ([EdgeX summary of Stripe](https://pro.edgex.exchange/en-US/news/article/stripe-survey-african-workers-stablecoin-payouts)). Payoneer reportedly charges a $4 flat fee on USD bank transfers under $400 and up to 3.5% FX markup ([Techeconomy](https://techeconomy.ng/how-nigerian-freelancers-can-stop-losing-10-to-cross-border-payment-fees)). Nigerian gig workers say they prefer stablecoins to the naira ([Nairametrics, Feb 2026](https://nairametrics.com/2026/02/24/why-nigerian-gig-workers-prefer-stablecoin-payments-to-the-naira/)) |
| Kenya diaspora corridor | Stablecoin settled transfers on the Kenya corridor cost an estimated 2% to 3% against about 6.5% for traditional money transfer operators (LemFi and BVNK) ([Nation](https://nation.africa/kenya/brand-book/what-lemfi-bvnk-partnership-means-for-diaspora-economy-5533962)) |
| Nigeria payments pain | Fraud losses of about N52.26B in 2024, up from N17.67B, rising failed USSD transactions, and school fee transfers stuck for weeks or months awaiting reversal ([Nairametrics](https://nairametrics.com/2025/08/28/the-hidden-cost-of-ussd-how-nigerians-are-losing-money-to-failed-bank-transactions/), [The Nigeria Lawyer](https://thenigerialawyer.com/?p=461901), [Humangle](https://www.humanglemedia.com/how-nigerians-absorb-the-cost-of-delayed-digital-payments)) |
| cNGN | Naira stablecoin launched Feb 2025 under the SEC incubation programme, 121.3M tokens across 127 holders in March 2025, adoption modest ([TechCabal](https://techcabal.com/2025/03/19/quidax-nigeria-lists-cngn/), [Ledger Insights](https://www.ledgerinsights.com/nigerias-regulated-stablecoin-cngn-launches/)) |
| Chamas | Kenya's informal savings groups manage over Sh300B in assets (Ministry of Co-operatives via People Daily, Jul 2025), most still keep records in notebooks ([People Daily](https://peopledaily.digital/insights/how-chamas-are-quietly-powering-kenyas-economy/amp)). 59% of Kenyans save regularly through banks or chamas ([The Standard citing Tala](https://standardmedia.co.ke/sports/amp/business/2001544275/why-kenyans-prefer-digital-lenders-chamas-for-emergencies)) |
| Data and Wi-Fi | About $0.39 per GB in Nigeria and $0.59 in Kenya in 2025 rankings ([Pulse](https://www.pulse.com.gh/story/africa-cheapest-internet-data-2025-2025100515173749592)), yet 1GB averages 5.7% of monthly income across Africa against the 2% affordability target ([BusinessDay](https://businessday.ng/technology/article/rising-smartphone-taxes-data-costs-threaten-300bn-opportunity/)). Safaricom public Wi-Fi sells Ksh10 per hour, Ksh50 per day passes ([Tech-ish, Jun 2026](https://tech-ish.com/2026/06/08/safaricom-public-wi-fi-plans/)). Poa Internet ran 3,000 hotspots at Ksh10 per hour ([Wi-Fi NOW](https://wifinowevents.com/news-and-blog/poa-internet-deploys-3000-public-wi-fi-hotspots-in-kenya/)) and Safaricom is preparing micro priced tokens for informal settlements ([TechMoran, Dec 2025](https://techmoran.com/2025/12/02/safaricom-targets-public-wi-fi-market-with-low-cost-fibre-pay-as-you-go-hotspots/)) |

### 7.2 Regulation

- **Kenya.** The Virtual Asset Service Providers Act 2025 was assented on 15 October 2025 and commenced in early November 2025 ([Kenya Law](https://new.kenyalaw.org/akn/ke/act/2025/20), [EY](https://taxnews.ey.com/news/2025-2314-kenya-enacts-virtual-asset-service-providers-act-2025-a-new-regulatory-era)). The CBK oversees wallet providers, virtual asset payment processors and stablecoin issuance, and the CMA oversees exchanges. Final regulations were published on 22 July 2026 ([Oraro](https://www.oraro.co.ke/wp-content/uploads/2026/08/Virtual-Asset-Service-Providers-Regulations-2026.pdf)). A Kenyan Fiber payment product has a clear licence to aim for, which is a plus for a VC conversation.
- **Nigeria.** The SEC treats stablecoins as virtual assets and warns that yield bearing stablecoins resemble securities ([TechCabal](https://techcabal.com/2025/09/26/nigerians-invest-with-cngn/)).

### 7.3 Local competitors and partners

- **Kotani Pay** (Nairobi), a B2B layer linking crypto to mobile money with USSD access, $2M pre seed in 2023 ([TechCrunch](https://techcrunch.com/?p=2593722)).
- **Fonbnk**, converting prepaid airtime into stablecoins in 17 markets ([Spark research](https://www.spark.money/research/africa-mobile-money-stablecoin-bridge)).
- **Yellow Card**, the largest pan African ramp, with M-Pesa connectivity.
- **Bitnob**, the off ramp behind Strike's African launch.

These are potential off ramp partners for a hackathon product, not competitors, as long as the product sits on top of them.

---

## 8. Other high signal use cases for instant micropayments

| Use case | Market and evidence | Channel fit | Onboarding friction | Verdict |
|---|---|---|---|---|
| AI agent and API pay per call | x402 at 100M to 138.5M transactions in 2026, 87% under $0.10 ([Chainalysis via Brave New Coin](https://bravenewcoin.com/insights/coinbases-x402-records-138-5m-transactions-chainalysis-shows-ai-agents-reshaping-crypto-payments)). Lightning Labs agent tools (Feb 2026) | Excellent, sub cent and high frequency, scoped sessions exist (Clasp) | Low for developers, medium for consumers | Strong, and builds on Fiber Paid HTTP |
| Metered connectivity (Wi-Fi, data) | Ksh10 per hour hotspot passes, data at 5.7% of income | Excellent, pay per minute or per MB, no wasted prepaid time | Medium, operator runs the node, user needs a funded wallet | Strong for a Kenya based team |
| Live stream gifting and tipping | TikTok keeps about 50%, Saweria 5% plus Rp5,000 per withdrawal. Fountain and zaps prove the behaviour | Very good, many small gifts, instant creator payout | Medium, fans need funds, Lightning interop widens the fan base | Strong if cross border |
| In game economies and top ups | Codashop Indonesia over 1M monthly buyers, over 90% under $5 | Good for frequent micro rewards, weak for a single top up | Low inside a game SDK | Medium, gambling and Indonesian payment law are traps |
| EV and e-motorbike charging | Satimoto streams sats while charging, Strom adds Lightning to chargers ([GitHub](https://www.github.com/stromenergy/strom)), Blink Charging needs a 0.50 USDC minimum on chain | Excellent technically | High hardware dependency | Weak for this hackathon, Fiber already has a "Charge as you go" demo, so it lacks novelty |
| Content paywall per article | Blendle shut micropayments after only 150,000 of over 1M Dutch users ever paid ([Nieman Lab](https://www.niemanlab.org/2023/08/the-poster-child-for-micropayments-for-news-is-getting-out-of-the-micropayments-business/)). Mental transaction costs kill per item decisions ([Digiday](https://digiday.com/media/micropayments-news-schemes-struggle-take-off/)) | Good technically | Low technically, high psychologically | Avoid unless pricing is automatic (streamed or capped) |
| Freelancer escrow | 35% of African freelancers cite fees, 26% delays (Stripe) | Medium, hold invoices give atomic release, but milestone amounts are large and infrequent | Medium | Medium, conditional payments are still a Fiber roadmap item |
| Streaming payroll and earned wage access | Superfluid claims over $750M cumulative across 350,000 wallets (unverified), Sablier figures unclear ([DefiLlama](https://defillama.com/protocol/sablier)). Indonesian ojol income is per order and volatile | Good, per minute streaming is natural in channels | Medium, employer needs liquidity | Medium |
| Group expense splitting | No hard pain data found | Weak, small number of payments | Low | Low |
| Ticketing | No strong data gathered | Medium (hold invoice for redemption) | Medium | Low |
| IoT and machine to machine | Speculative demand | Excellent technically | High | Low for a two week build |

**Lessons that apply to all of them.**
1. Hide per item decisions. Use streamed metering with a visible cap, or a prepaid session, so the user decides once (the Blendle lesson).
2. Make paying social or visible when possible (Fountain boosts beat silent streaming).
3. Charge the business, not the consumer, where you can (ZBD sells to studios, Strike's fees sit in the spread).

---

## 9. Scoring the candidate directions

Scores are 1 (weak) to 5 (strong). "Fiber fit" asks whether channels beat an L1 stablecoin transfer. "Demo" asks whether a real Fiber powered flow can be shown end to end in two weeks. "VC fit" asks how it lands with BRI Ventures and MDI Ventures.

| Direction | Pain evidence | Market size | Fiber fit | Demo | Regulatory risk (5 is low risk) | VC fit | Total |
|---|---|---|---|---|---|---|---|
| Pay per use AI access for builders and students without cards | 4 | 4 | 5 | 5 | 4 | 5 | 27 |
| Pay as you go Wi-Fi and data in informal settlements | 4 | 3 | 5 | 4 | 4 | 5 | 25 |
| Cross border live creator gifting with instant payout | 4 | 4 | 4 | 4 | 3 | 4 | 23 |
| Lightning to stablecoin inbound wallet for African earners | 4 | 4 | 4 | 4 | 3 | 4 | 23 |
| Migrant worker remittance corridor (Malaysia or Hong Kong to Indonesia, diaspora to Kenya) | 4 | 5 | 2 | 3 | 2 | 5 | 21 |
| Freelancer milestone escrow with instant release | 4 | 3 | 3 | 3 | 4 | 3 | 20 |
| Skill game micro rewards SDK for SEA and African studios | 3 | 4 | 4 | 4 | 2 | 3 | 20 |
| Streaming wages for casual and gig workers | 3 | 4 | 4 | 3 | 3 | 3 | 20 |
| Tourist and diaspora merchant checkout settling to M-Pesa | 3 | 3 | 3 | 4 | 3 | 3 | 19 |
| Digital chama with micro contributions | 3 | 3 | 2 | 4 | 4 | 2 | 18 |

---

## 10. Ranked shortlist of product directions

**1. Pay per prompt AI access for African and Southeast Asian builders without cards.**
A web app where a student or developer tops up once (M-Pesa, bank or Lightning through the cross chain hub, fiat leg mocked in the demo) and pays per message or per API call to AI models and tools, streamed over a Fiber channel with a visible spending cap. The pain is subscription pricing in dollars that does not fit local incomes and card access that is often blocked or expensive (worth gathering survey quotes from the team's own community). Channels fit perfectly because each call costs fractions of a cent, as 87% of x402 payments already do on Base. It reuses Fiber Paid HTTP and scoped sessions, it is fully demoable, and it matches MDI Ventures' stated AI and blockchain thesis. Risk is that the market is crowded at the protocol level, so the product must own a specific audience (for example Kenyan and Nigerian university developer communities) and a local currency price list.

**2. Pay as you go Wi-Fi and data for informal settlements (Kenya first).**
A captive portal for small hotspot operators that bills per minute or per MB in RUSD over Fiber, with prices in shillings and no wasted prepaid hours. Ksh10 per hour passes from Safaricom and Poa prove the price point, data costs 5.7% of monthly income on average, and Safaricom itself is moving into micro priced tokens, which validates demand. The operator runs the Fiber node, users get a browser wallet. The team is in Kenya and can show real routers, and the story maps directly onto MDI Ventures (a telco CVC). Risk is that the user still has to fund a wallet, so an M-Pesa top up partner (Kotani Pay or similar) must be part of the plan, and incumbents could match on price.

**3. Cross border live creator gifting with instant payout.**
An overlay for TikTok, YouTube or Twitch style streams where fans anywhere (including any Lightning wallet through Fiber's cross chain hub) send small gifts that land instantly, and creators in Indonesia, Nigeria or Kenya cash out through a licensed partner. TikTok keeps about half of gift value and Saweria charges about 5% plus Rp5,000 per withdrawal with a Rp50,000 minimum, so a near zero fee, instant settlement pitch is concrete. Fountain's boost data shows visible, social tips work. In Indonesia the product must pay creators in rupiah via a partner, since consumer crypto payment is banned. Strong demo, clear audience, regulatory care required.

**4. A "receive from Lightning, keep in dollars" wallet for African earners.**
A mobile web wallet with a Lightning Address that accepts sats from the global Lightning user base (tips, freelance gigs, bounties, zaps) and settles instantly into RUSD over Fiber's cross chain hub, with optional cash out to M-Pesa. It uses a feature Lightning lacks natively (stablecoin settlement of Lightning receipts) and a pain African freelancers report (fees and delays, per Stripe's survey). Reach is limited by the size of the Lightning paying audience, so pair it with direction 3 or 1 as a funding route rather than a standalone business.

**5. Migrant worker remittance corridor with rupiah or shilling payout.**
The biggest money pool (Rp288T into Indonesia in 2025, Sub Saharan corridors at 8.46%) and the most natural fit for BRI Ventures, whose parent bank serves migrant worker families. Fiber would sit in the middle as a private, instant stablecoin rail between licensed partners, with the cash out mocked in the demo. Its weakness is that channels add little over an L1 stablecoin transfer for a $200 payment, licensing dominates the real work, and LemFi, Yellow Card and others are already there. Pitch it as a long term roadmap that one of the directions above can grow into, not as the hackathon build.

**6. Freelancer milestone escrow with instant release.**
Clients lock RUSD for a milestone, and the freelancer is paid the instant the client approves, with partial streaming for hourly work. The pain is well documented in African freelancer surveys, but escrow amounts are large and infrequent, and conditional payments are still a Fiber roadmap item, so the team would have to build hold invoice logic and disclose any simulation. Good if the team wants a B2B angle with a clear revenue fee.

**7. Skill game micro rewards for Southeast Asian and African mobile studios.**
A ZBD style SDK plus one showcase casual game where players earn cents for achievements and spend them on in game items, settled in RUSD channels. THNDR proved earn first onboarding (80% of users new to bitcoin) and Indonesia's top up culture (over 1M Codashop buyers a month, over 90% under $5) proves spending habits. Gambling rules and Indonesian payment law make it risky, and judges may see it as a demo game rather than a business unless a real studio partner is named.

**8. Streaming wages for casual and gig workers.**
Employers of day labourers, delivery riders or shift staff stream pay per minute worked so workers can withdraw at the end of each shift instead of waiting for weekly pay. Indonesian ojol drivers earn about Rp126,000 a day with high volatility, and earned wage access is a proven category in fiat. Channels fit well, but employers need upfront liquidity, and paying wages in a crypto asset raises labour law questions in both Indonesia and Kenya.

**9. Tourist and diaspora merchant checkout settling to M-Pesa.**
A QR checkout for Kenyan hospitality and market vendors that accepts Fiber RUSD and Lightning payments from tourists and settles to the merchant's M-Pesa. Bitcoin Jungle shows the off ramp to the local instant rail is what keeps merchants, and BTCPay shows event activations drive adoption. It is easy to demo and understand, but tourists rarely hold Fiber balances today and the per payment edge over an L1 stablecoin is small.

**10. Digital chama with micro contributions and transparent payouts.**
A savings group app where members contribute small daily amounts and the group's rules are enforced on CKB. Chamas manage over Sh300B and most still use notebooks, so the pain of record keeping and trust is real. Fiber adds little because contributions are infrequent, so it is better served by a CKB L1 contract (QuotaCell style) than by channels. Keep it only if combined with daily micro saving from direction 2 or 8.

---

## 11. Gaps and things to verify before submission

- Fiber mainnet liquidity and RUSD supply on mainnet (no public figure found).
- Indonesian country level remittance rows in BI table V.31, and corridor costs from Hong Kong, Taiwan and Saudi Arabia.
- Primary data on card access problems for African developers paying for AI tools (gather in community surveys during the hackathon week as user research evidence).
- Current Wavlake, Satoshis Games and LN Markets traction (no recent data found).
- Whether the reported January 2027 OJK stablecoin regulation exists in final form.
- The exact x402 monthly volume, since outlets disagree by an order of magnitude.

