# D. Historic Nervos and CKB hackathons, 2018 to 2026

Research note for the "Show Me the Use Case" Fiber Network Product Hackathon. Compiled 4 December 2026.

Every fact carries a source URL. Where a winner list or a detail could not be found, this note says so rather than guessing. The two 2026 Nervos Community Catalyst hackathons (Claw & Order, Gone in 60ms) are covered in depth in a separate note and are summarised only briefly here.

## How this was researched, and the gaps

* Nervos Talk forum search API (`/search.json`) for "hackathon", "hackathon winners", "gitcoin", "dorahacks", "devpost", "黑客松", "黑客马拉松", "hacker house", "demo day", "ETHDenver", "ETHGlobal", "Encode", "spore hackathon", "joyid hackathon", "bitcoin hackathon" and others, then every relevant topic read as JSON.
* The old Nervos blog (`nervos.org/blog`, later `archive.nervos.org`) no longer resolves. One post (the #NervosHack wrap-up) was recovered from the Wayback Machine, which then rate-limited further requests. Most blog posts survive as full Chinese translations on the forum, which were used instead.
* Medium (`medium.com/nervosnetwork`) returned HTTP 403 to automated fetches, so Medium posts are cited only by URL where the forum or Wayback copy carries the same text.
* Devpost galleries (Web3 World Championship, MIT Bitcoin Hackathon 2023) and itch.io (BlockJam 2022) were read directly. DoraHacks pages load winners client side, so the Vietnam Rust Hackathon CKB track winners could not be read.
* Searched for and found **no evidence** of Nervos sponsor prizes at ETHGlobal events (ETHOnline, HackFS), ETHDenver hackathon prizes, Encode Club, HackerEarth, a "Common Knowledge" branded hackathon, a "CKB Hack Rush", a Spore protocol hackathon, or a DoraHacks RGB++ or BTCFi hackathon run by Nervos. Nervos teams attended ETHDenver 2023 as exhibitors, not as hackathon sponsors (https://talk.nervos.org/t/71-nervos-2023-godwoken-bit-ethdenver/7041). Absence here means "not found", not "proven never happened".

## Master timeline

| Year | Event | Role of Nervos or CKB | Prize pool | Winners found |
|---|---|---|---|---|
| 2019 | Nervos Bug Bounty and CKB testnet mining competition | Organiser (not hackathons) | $1M bug bounty pool | n/a |
| 2019 | DeFi Hackathon (SF Blockchain Week) | Nervos engineer Tannr Allard judged | unknown | No |
| 2020 (Aug to Oct) | #NervosHack, 10-day virtual hackathon | Organiser | not published | Yes |
| 2021 (Aug) | Nervos x Gitcoin bounties "Broaden the Spectrum" | Organiser with Gitcoin | $50k in CKB | No list (task bounties) |
| 2021 (Sep to Oct) | Nervos Hackathon: Broaden the Spectrum (Gitcoin) | Organiser with Gitcoin | $150k in CKB | Yes |
| 2021 (Dec) | India Blockchain Accelerator | Platinum partner | n/a | n/a |
| 2022 (Mar) | Gitcoin GR13 Hackathon | Core sponsor with bounties | not published | No |
| 2022 (Mar to May) | Web3 World Championship (Devpost) | Organiser | $75k in CKB | Yes |
| 2022 (Jun to Jul) | BlockJam 2022 game jam (itch.io) | Organiser via Build Club | $50k+ advertised | Yes |
| 2023 (Apr) | Cryptape Doc Hackathon ("Dockathon") | Organiser (Cryptape) | $10k in CKB | Yes (names, not places) |
| 2023 (Apr) | MIT Bitcoin Hackathon 2023 | Sponsor prize up to $2k | $2k CKB prize | Yes |
| 2023 (Jun) | Web3 Mass Adoption Hack Night, Seoul | Co-organiser with JoyID | not published | No |
| 2023 (Aug to Sep) | CKBull Signer API Hackathon | Judged by Nervos Foundation | 1.5M CKB | No |
| 2024 (Jun) | Vietnam Rust Hackathon (DoraHacks) | CKB Eco Fund track sponsor | $4k USDT track | No |
| 2025 (Mar) | Rock Web5 Nantang CodeCamp | Organiser (CKB Eco Fund) | ~$1.9k plus wallets | Yes |
| 2026 (Mar) | Claw & Order: CKB AI Agent Hackathon | Organiser (Catalyst) | $10k | Yes (brief) |
| 2026 (Jul to Aug) | Gone in 60ms: Fiber Infrastructure Hackathon | Organiser (Catalyst, CKBA prizes) | $20k | Yes (brief) |
| 2026 (Dec) | Show Me the Use Case: Fiber Product Hackathon | Organiser | see announcement | Running now |
| 2027 (proposed) | CKB Productathon, Kisumu, Kenya | Community Fund DAO proposal | $10,925 ask | n/a |

---

## 2018 and 2019. No Nervos-run hackathon found

* No Nervos-organised hackathon was found for 2018. Forum results for 2018 are meetups, for example the Nervos x Celer Hangzhou meetup (https://talk.nervos.org/t/nervos-x-celer-10-20-nervos-meetup/310).
* In 2019 the developer-facing competitions were a testnet **mining competition** and a **bug bounty** with up to $25,000 per bug and $1,000,000 in total (https://talk.nervos.org/t/nervos-bi-weekly-report-21-are-you-ready-to-be-a-bounty-hunter/3683). Neither is a hackathon.
* Nervos developer Tannr Allard was listed as judge and mentor at a "Defi Hackathon" in late 2019. The Chinese report dates it 1 to 3 November (https://talk.nervos.org/t/nervos-21/3674) and the English report says 1 to 3 December (https://talk.nervos.org/t/nervos-bi-weekly-report-21-are-you-ready-to-be-a-bounty-hunter/3683). No winners or Nervos prize were found.
* A forum discussion of UDT standards in November 2019 suggested "a hackathon or a dev competition on UDT", which shows no such event existed yet (https://talk.nervos.org/t/discussion-on-udt-standard-evaluation-criterion/3774).

---

## 2020. #NervosHack (10-day virtual hackathon)

| Field | Detail |
|---|---|
| Dates | Held in late August 2020 (winner repos were created 24 to 30 August 2020, see GitHub links below). Wrap-up published 17 October 2020 (https://www.nervos.org/blog/nervoshack-wrap-up/ via Wayback) |
| Organiser | Nervos, "hosted with teams already building in the ecosystem" (https://www.nervos.org/blog/nervoshack-wrap-up/) |
| Format | Invite-style, 10-day virtual hackathon, five teams (https://talk.nervos.org/t/resumen-del-nervoshack-hackathon/4994) |
| Gitcoin? | No evidence this event ran on Gitcoin. The wrap-up does not mention Gitcoin |
| Prize pool | Not published in any source found |
| Judges | Not published |
| Submissions | 5 projects (https://talk.nervos.org/t/resumen-del-nervoshack-hackathon/4994) |
| Prep material | Lecture series "Dapps with CKB", Capsule, Lumos, PW-Core and Keypering tutorials (same source) |

**All five projects**

| Team | Project | What it is | Link |
|---|---|---|---|
| SECBIT Labs | Clover protocol | Lightweight zkRollup for CKB based on aggregatable subvector commitments (aSVC) | https://github.com/sec-bit/clover-protocol |
| NerBRos | Pictosis | NFT auction marketplace | https://github.com/Pictosis-Development/PictoBid |
| LeapDAO | Spin DeFi | Borrowing and lending CKB | https://github.com/leapdao/nervos-defi |
| GrowFi | On-chain info cells for sUDT | Token metadata cells | Google Drive link in https://www.nervos.org/blog/nervoshack-wrap-up/ |
| Rebase | Token Bridge | Move DAI from Ethereum to CKB | https://github.com/rebase-network/tokenbridge |

**Winners** (https://talk.nervos.org/t/resumen-del-nervoshack-hackathon/4994 and https://talk.nervos.org/t/sesion-de-preguntas-y-respuestas-con-los-ganadores-del-nervoshack-secbit-nerbros-y-leapdao/5025)

1. **Clover protocol** by SECBIT. The team said it came from their zero-knowledge research and saw it as "the starting point" for privacy payments on Layer 2, usable "directly for Layer 2 payments, transfers" (https://talk.nervos.org/t/sesion-de-preguntas-y-respuestas-con-los-ganadores-del-nervoshack-secbit-nerbros-y-leapdao/5025).
2. **Pictosis** by NerBRos, an NFT auction marketplace and crowdsourced design platform. The wrap-up highlights its use of open transactions for auction design (https://www.nervos.org/blog/nervoshack-wrap-up/).
3. **Spin DeFi** by LeapDAO, CKB lending.

**Why they won.** No judging rationale was published. The winners Q&A frames all three as serious teams already building infrastructure (https://talk.nervos.org/t/sesion-de-preguntas-y-respuestas-con-los-ganadores-del-nervoshack-secbit-nerbros-y-leapdao/5025).

**Afterwards.** The Clover repo was last pushed on 31 August 2020 and the LeapDAO repo on 30 August 2020, so neither continued in public (GitHub API, https://github.com/sec-bit/clover-protocol and https://github.com/leapdao/nervos-defi). The Pictosis repo now returns 404 (https://github.com/Pictosis-Development/PictoBid). No grant or product follow-up was found for any of the three.

---

## 2021. Nervos x Gitcoin bounties ("Broaden the Spectrum", August)

| Field | Detail |
|---|---|
| Dates | Launched 4 August 2021, one month (https://talk.nervos.org/t/nervos-gitcoin-5/6001) |
| Organiser | Nervos with Gitcoin, part of the "Autumn Is For Building" season (https://talk.nervos.org/t/nervos-network-entra-en-la-siguiente-fase-de-desarrollo-con-autumnisforbuilding/6005) |
| Format | Graded tasks 0 to 10 on Gitcoin teaching Godwoken, Polyjuice and Force Bridge. Tasks 7 and 8 required porting an Ethereum dApp to Polyjuice and accepting Force Bridge assets (https://talk.nervos.org/t/8-10-nervos-gitcoin-faq/6046). Two extra tasks were added because demand exceeded expectations (https://talk.nervos.org/t/nervos-8/6150) |
| Prize pool | $50,000 in CKB (https://talk.nervos.org/t/nervos-gitcoin-5/6001) |
| Onboarding page | https://gitcoin.co/hackathon/nervos/onboard |
| Winners | Task bounties, so no ranked winner list exists. Individual payouts not found |

## 2021. Nervos Hackathon: Broaden the Spectrum (Gitcoin, September to October)

| Field | Detail |
|---|---|
| Dates | 10 September 2021 17:00 UTC to 4 October 2021. Judging 5 to 8 October. Winners planned for 11 October (https://talk.nervos.org/t/nervos/6155) but published 20 November 2021 on the forum (https://talk.nervos.org/t/nervos-x-gitcoin/6307) |
| Organiser | Nervos with Gitcoin (https://talk.nervos.org/t/nervos-hackathon-broaden-the-spectrum/6105) |
| Theme | DeFi on Godwoken, Polyjuice and Force Bridge. Suggested ideas were DEXs, collateralised stablecoins, lending, oracles, synthetics, DAOs (https://talk.nervos.org/t/nervos/6155) |
| Prize pool | Advertised as $200k overall. That is $150k hackathon cash plus the earlier $50k bounty program. Structure 1 x $40k, 2 x $20k, 5 x $10k, 10 x $2k, all in CKB (https://talk.nervos.org/t/nervos-hackathon-broaden-the-spectrum/6105 and https://talk.nervos.org/t/nervos-8/6150) |
| Rules | Deploy on Aggron testnet, 5 to 10 minute demo video, English docs, no coding before kickoff, source available to judges (https://talk.nervos.org/t/nervos/6155) |
| Criteria | Six scores of 0 to 5 each, total 30. Theme fit, originality and innovation, usability (UI/UX), sustainability (market viability), technical complexity, completeness (https://talk.nervos.org/t/nervos/6155) |
| Judges (9) | Kevin Wang (Nervos co-founder), Kevin Hammond (IOHK), Christopher Heymann (1kx), Galen Danziger (MouseBelt), Longfei Wang (Filecoin), Toni Norwood (MXC), Ben Morris (Nervos), Retric Su (Cryptape), Matt Quinn (Nervos) (https://talk.nervos.org/t/nervos/6155) |
| Submissions | Count not published in any source found |
| Results post (EN) | https://www.nervos.org/blog/nervos-gitcoin-hackathon-winners-announced (offline, Chinese mirror below) |

**Winners** (all from https://talk.nervos.org/t/nervos-x-gitcoin/6307)

| Place | Prize | Builder | Project | What it is |
|---|---|---|---|---|
| 1st | $40,000 CKB | nhaga (David Duarte) | **NervOpt** | Call options on ckETH with quarterly expiries and strikes at 115% of prior spot. Repo https://github.com/nhaga/nervos-hackathon-2 (linked from https://talk.nervos.org/t/nervos-godwoken/6387, now 404 on GitHub API) |
| 2nd | $20,000 CKB | chaitanyasjoshi (Chaitanya Joshi) | **Insure DeFi** | Insurance for borrowers' crypto collateral, pays 100% of the loan if collateral falls 90% or more. https://github.com/chaitanyasjoshi/nervos-insure |
| 2nd | $20,000 CKB | niklr (Roman Niklaus) | **CrowdMint** | NFT-based crowdfunding with All-or-Nothing and Keep-It-All modes |
| 3rd | $10,000 CKB | Hexamate | **Opathy** | DeFi lending |
| 3rd | $10,000 CKB | irshadnilam | **Fomaj** | No-loss prediction market inspired by PoolTogether and PancakeSwap Predictions |
| 3rd | $10,000 CKB | jpeterd | **LinoB Vault** | USD-pegged stable value vault on Layer 2 |
| 3rd | $10,000 CKB | nicoderpro | **Godwoken Balance Tracker** | Chrome extension tracking balances across Godwoken testnet and Ethereum |
| 3rd | $10,000 CKB | pandatea | **NolayReading** | Pay-to-read component, articles unlocked by holding a Mibao NFT, login via UniPass |
| HM | $2,000 CKB | luisantoniocrag | Backable | not described |
| HM | $2,000 CKB | fsy412 | Nervos Exchange | not described |
| HM | $2,000 CKB | x777 | Nerbot | not described |

Only 3 of the planned 10 honourable mentions are listed (https://talk.nervos.org/t/nervos-x-gitcoin/6307).

**Why they won.** No per-project rationale was published. Only the six criteria above.

**Afterwards.**
* Nervos said hackathon winners got the green light for the Godwoken mainnet beta whitelist and would build on Godwoken "in the coming months" (https://talk.nervos.org/t/nervos-godwoken/6387).
* The Insure DeFi repo was last pushed 25 November 2021 (GitHub API, https://github.com/chaitanyasjoshi/nervos-insure). No live product was found for any 2021 winner.
* Godwoken itself lost ecosystem momentum. The old v0 testnet was deprecated in 2022 (https://talk.nervos.org/t/deprecating-old-godwoken-v0-testnet/6718), and the Nervos.Land team later wrote that "circumstances" led them "to part ways with Godwoken" (https://talk.nervos.org/t/dis-nervos-land-online-nft-strategy-game-development/7524).
* Two winners kept building on Nervos. chaitanyasjoshi won a 100M Dash prize in the 2022 Web3 World Championship (https://devpost.com/software/uniswap-godwoken-port). x777 (YD) went on to win in 2022 and pitch Nervos.Land to the Community Fund DAO in 2023 (see below).

---

## 2021. India Blockchain Accelerator (sponsorship, not a hackathon)

Nervos joined as a Platinum partner of the four-month India Blockchain Accelerator run by the Telangana government, CoinSwitch Kuber and Lumos Labs, launched 17 December 2021 (https://talk.nervos.org/t/nervos/6368, EN original https://www.nervos.org/blog/nervos-sponsor-india-blockchain-accelerator). No Nervos-specific cohort or winners were found.

---

## 2022. Gitcoin GR13 Hackathon (Nervos as core sponsor)

| Field | Detail |
|---|---|
| Dates | 9 to 30 March 2022, demos 8 April (https://talk.nervos.org/t/nervos-gitcoin-gr-13/6542) |
| Role | Nervos was a core sponsor with its own bounties (https://talk.nervos.org/t/26-nervos-das-bit/6548) |
| Bounty list | https://gitcoin.co/hackathon/gr13/prizes/?org=nervosnetwork |
| Winners | **Not found.** The Gitcoin bounty pages no longer list results |

---

## 2022. Web3 World Championship

| Field | Detail |
|---|---|
| Dates | 18 March to 2 May 2022. Judging 4 to 11 May. Winners due around 18 May (https://talk.nervos.org/t/nervos-web3-world-championship-45/6543) |
| Organiser | Nervos Foundation. Site web3champs.com, Devpost https://web3champs.devpost.com (same source). Press release https://prnewswire.com/news-releases/nervos-to-host-the-web3-world-championship-global-hackathon-301505764.html |
| Partners | Kollect.me for NFT minting, SafePal hardware wallets as extra prizes, Indonesian artist Ilham for the enrolment NFT (press release and forum above) |
| Prize pool | Over $75,000 in CKB plus NFTs (same sources) |
| Participants | 1,127 registered on Devpost (https://web3champs.devpost.com) |
| Judges | Shown only as an image in the forum post. Names not extractable (https://talk.nervos.org/t/nervos-web3-world-championship-45/6543) |

**Tracks** (https://talk.nervos.org/t/nervos-web3-world-championship-45/6543)

* **100M Dash.** Port a preselected open-source Ethereum dApp to Godwoken. First 10 correct finishers win $1,000 each plus a SafePal wallet. Judged on speed and deployment quality.
* **Relay.** Solo sign-ups matched into teams of three (Solidity dev, front-end dev, marketer). $12,000 and $7,500. Judged also on marketing and community traction.
* **Marathon.** Build and launch a dApp on Godwoken testnet. $15,000, $13,000, $7,500. Judged on technical implementation, design, potential impact, creativity.
* **Art Attack.** Mint an NFT on Kollect.me, no code. Top 10 win $1,000 each.

**Winners** (Devpost "Winner" badges, read from https://web3champs.devpost.com/project-gallery)

| Track | Place | Project | What it is | Link |
|---|---|---|---|---|
| Marathon | 1st | **Jioswap** | Multi-chain StableSwap DEX for stablecoins and pegged assets | https://devpost.com/software/jioswap-fianace |
| Marathon | 2nd | **Nervos Lands** (x777) | Village-economy browser game on Godwoken, each village is a contract | https://devpost.com/software/todo-name , https://github.com/x777/nervos-lands |
| Marathon | 3rd | **Quasar** | Page says only "under further construction under a Nervos Grant" | https://devpost.com/software/quasar-9isvto |
| 100M Dash | prize | gwswap.xyz | Godwoken swap port | https://devpost.com/software/gwswap-xyz |
| 100M Dash | prize | Port SushiSwap to Godwoken v1 | SushiSwap port | https://devpost.com/software/port-sushiswap-to-godwokenv1 |
| 100M Dash | prize | Uniswap for Nervos L2 Godwoken | Uniswap port | https://devpost.com/software/sushiswap-for-godwoken-testnet |
| 100M Dash | prize | BoltSwap | SushiSwap fork | https://devpost.com/software/boltswap , https://github.com/kryptopoo/boltswap |
| 100M Dash | prize | Uniswap Godwoken Port (chaitanyasjoshi) | Uniswap port | https://devpost.com/software/uniswap-godwoken-port |
| 100M Dash | prize | godwoken-uniswap-v2 (tianlitao) | Uniswap v2 fork | https://devpost.com/software/godwoken-uniswap-v2 , https://github.com/tianlitao/godwoken-uniswap |
| Art Attack | 10 prizes | ckbitz, Demon Bear of the Yokai, CyberPunk, Animal Soul Collection, WebStepLegacy, Virgin PE, Brokoli NFT, The Creeper and the Skeleton, Art Attack from Ukraine, Heikō the Samurai Warrior | Kollect.me NFTs | https://web3champs.devpost.com/project-gallery |
| Relay | n/a | **No Relay winner is marked on Devpost.** Whether the Relay prizes were awarded was not found | | |

Only 6 of the 10 possible 100M Dash prizes carry a winner badge (same gallery).

**Why they won.** No per-project rationale was published. The scoring criteria are listed above.

**Afterwards.** Quasar moved into a Nervos grant per its own page (https://devpost.com/software/quasar-9isvto). Nervos Lands carried on into BlockJam 2022 and a 2023 Community Fund DAO proposal (below). The 100M Dash repos were last pushed within days of the event (GitHub API, for example https://github.com/tianlitao/godwoken-uniswap).

---

## 2022. BlockJam 2022 (game jam)

| Field | Detail |
|---|---|
| Dates | Opened 17 June 2022, talks 18 to 22 June, jam 20 June to 12 July on itch.io, results around 10 July (https://talk.nervos.org/t/blockjam-2022-5/6634 and https://itch.io/jam/blockjam-2022) |
| Organiser | Nervos Foundation through Build Club, host Eric (Nervos DevRel lead) (https://talk.nervos.org/t/blockjam-2022/6696) |
| Partners and bounty sponsors | ChainSafe (web3.unity SDK), Filecoin / Protocol Labs, Dignitas esports, Machinations (same source). ChainSafe recap https://blog.chainsafe.io/jammin-with-web3-unity-at-blockjam-2022/ |
| Prize pool | "Over $50,000" advertised (https://talk.nervos.org/t/blockjam-2022-5/6634). itch.io lists public-vote prizes of $15,000 and $5,000 payable in USDC or CKB plus partner bounties (https://itch.io/jam/blockjam-2022) |
| Submissions | About 20 submitted, 12 qualified, 569 ratings (https://talk.nervos.org/t/blockjam-2022/6696 and https://itch.io/jam/blockjam-2022/results) |
| Judging | Community vote on itch.io plus partner bounty judges |

**Winners** (https://talk.nervos.org/t/blockjam-2022/6696)

* Community vote, category 1 (new blockchain game). 1st **Melon Husk, Mission to Mars** (https://ares9323.itch.io/melonhusk), 2nd **Dongo** (https://mekury.itch.io/dongo).
* Community vote, category 2 (blockchain added to an existing game). 1st **Nervos.Land** (https://speculari.itch.io/nervosland), 2nd **Zom** (https://cryptowingnut.itch.io/zom).
* Filecoin bounty. 1st **Genetic Koonies** (https://kalinka.itch.io/genetic-koonies), with 2nd shared by Dongo and Nervos.Land, two $5,000 awards (Allison of Filecoin, same forum post).
* Dignitas bounty. Rewarded Nervos.Land, Genetic Koonies, Melon Husk and FFT (Ian of Dignitas, same forum post).
* ChainSafe bounty. **Drawing Edge** was the one entry to use web3.unity (same forum post and https://blog.chainsafe.io/jammin-with-web3-unity-at-blockjam-2022/).
* **Prize amount conflict.** The Chinese forum recap lists the community-vote prizes as $1,500 and $500, while itch.io lists $15,000 and $5,000. The itch.io figure is the primary source but the amount actually paid was not confirmed.

**Why they won.** Dignitas said Melon Husk was "fun, beautiful" with an "amazing" soundtrack and that the chosen games used blockchain "reasonably" while staying fun (https://talk.nervos.org/t/blockjam-2022/6696).

**Afterwards.** Nervos.Land (YD / x777 and louraider) posted a Community Fund DAO proposal in November 2023 to build an online NFT strategy game on CKB L1, saying the game "was created during a hackathon" (https://talk.nervos.org/t/dis-nervos-land-online-nft-strategy-game-development/7524). The vote outcome was not found. The entrant "wyltek" (GoodNoon, https://wyltekoutlookcom.itch.io/goodnoon) shares a handle with the builder of FiberQuest, 4th in Claw & Order 2026 (https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173). That they are the same person is likely but not confirmed.

---

## 2023. Cryptape Doc Hackathon ("Dockathon", HaCKBee)

| Field | Detail |
|---|---|
| Dates | 3 to 13 April 2023. Build window 8 to 9 April (48 hours), judging 10 to 12 April, winners 13 April (https://github.com/cryptape/2023-ckb-documentation-hackathon) |
| Organiser | Cryptape (same source) |
| Prize pool | $10,000 in CKB, split $5,000, $3,000, $2,000 (same source) |
| Criteria | Problem solving 40, functionality 35, UX 30, code quality 15, plus 15 to 20% bonus for hard projects (same source) |
| Judges | "Judges from the CKB ecosystem", names not published. Each team got a Cryptape mentor (same source) |
| Submissions | 7 projects (https://github.com/cryptape/2023-ckb-documentation-hackathon/blob/main/Project%20list.md) |

**Winners.** "CKBGPT, Jason and Toastman" shared the $10,000 pool (https://talk.nervos.org/t/79-nervos-mit-nervos-x-x-handshake-do-you-mine-matt-quinn-nervos/7172). Exact places were not published in the sources found, the order given is the forum's.

* **CKBGPT** by tianlitao. ChatGPT and LangChain chatbot over the `nervosnetwork/ckb` codebase. https://github.com/tianlitao/toly-gpt
* **CKB Academy** by Jason Huang. Interactive courses for new CKB developers. https://github.com/Flouse/ckb-academy
* **Nervos Doc Search** by Toastman (Phill). Custom search engine plus Telegram bot running on an ESP32. https://github.com/toastmanAu/Nervos-Doc-Search-Bot

**Afterwards.** CKB Academy became a lasting resource. Its repo was still being pushed in May 2026 and points to https://academy.ckb.dev (GitHub API, https://github.com/Flouse/ckb-academy). CKBGPT and Doc Search repos stopped within days (GitHub API). tianlitao is a repeat winner across 2022 (100M Dash), 2023 (CKBGPT) and 2026 (CKB Lottery, 5th in Claw & Order, https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173).

---

## 2023. MIT Bitcoin Hackathon (Nervos sponsor prize)

| Field | Detail |
|---|---|
| Dates | 21 to 23 April 2023, MIT (https://talk.nervos.org/t/79-nervos-mit-nervos-x-x-handshake-do-you-mine-matt-quinn-nervos/7172) |
| Organiser | MIT Bitcoin Club. Nervos sponsored a prize of up to $2,000 for any project using CKB, on top of the host's $18,000 (same source) |
| Workshop | Jordan Mack ran a CKB workshop on 20 April (https://www.youtube.com/watch?v=Ybl3tBdOPU8) |
| Participants | 480 registered (https://mitbitcoin2023.devpost.com) |

**Winner of the CKB prize ("Build an application utilizing CKB").** **CKBSafe**, a multi-signature dApp for CKB hosted on Sia decentralised storage (https://devpost.com/software/ckbsafe, code https://github.com/neerav1234/ckb-multisig-mit). Its repo was last pushed 23 April 2023 (GitHub API), so it did not continue.

**Side project.** Community member taurenshaman built **Veins**, a JoyID location-based NFT demo, explicitly to enter this hackathon (https://talk.nervos.org/t/lbs-joyid-demo-veins-20230826/7171). No prize was found for it.

---

## 2023. Web3 Mass Adoption Hack Night (Seoul)

Nervos and JoyID with SojuDAO, Joy Protocol, Biconomy, Catalyze Research and Magnet Ventures ran a small hackathon on 1 June 2023 in Seoul. The goal was to get developers to integrate JoyID into existing dApps, with Nervos rewarding the best integration (https://talk.nervos.org/t/81-nervos-x-x-hns-do-you-mine-nervos-joyid-web3-mass-adoption-hack-night/7181). Registration https://www.eventbrite.com/e/web3-mass-adoption-hack-night-tickets-628927147027. **Winners not found.**

## 2023. CKBull Signer API Hackathon

| Field | Detail |
|---|---|
| Dates | 21 August to 3 September 2023 (https://talk.nervos.org/t/ckbull-signer-api/7325) |
| Organiser | CKBull wallet team (PeerSyst), judged with the Nervos Foundation (same source) |
| Prize pool | 1.5M CKB. 750k, 375k, 225k, plus 2 x 75k encouragement (same source) |
| Judges | Matt Quinn (Nervos Foundation ED), Jordan Mack (Nervos DevRel), Ferran Prat (PeerSyst CEO), Adrià Carrera (PeerSyst CTO) (same source) |
| Criteria | Technical completeness, ambition of the problem, design and UX (same source) |
| Winners | **Not found** on the forum or the web |

---

## 2024. Vietnam Rust Hackathon, CKB Eco Fund track (DoraHacks)

| Field | Detail |
|---|---|
| Dates | Submissions 16 May to 8 June 2024. Hacking days 5 to 6 June, pitching 8 June at Thiskyhall Sala Convention Center, 10 Mai Chi Tho Street, as the official hackathon of Vietnam Blockchain Week (https://dorahacks.io/hackathon/vietnam-rust-hackathon/detail) |
| Organiser | zkPlabs. CKB Eco Fund sponsored a track (same source) |
| Prize | CKB Eco Fund track $4,000 USDT within a $160k to $165k total, mostly service credits (same source and https://dorahacks.io/hackathon/vietnam-rust-hackathon/tracks) |
| Winners | **Not found.** DoraHacks loads results client side and no recap was found |

No other 2024 Nervos or CKB hackathon (RGB++, BTCFi, Spore, UTXO Stack) was found. 2024 ecosystem incentives found were trading events such as the RGB++ NFT Trading Fest, not hackathons (https://app.blockworks.com/report/state-of-nervos-network-q4-2024).

---

## 2025. Rock Web5 Nantang CodeCamp (Fuyang, Anhui, China)

| Field | Detail |
|---|---|
| Dates | 16 to 22 March 2025. Three days of talks, two days of coding, then Demo Day (https://talk.nervos.org/t/rock-web5-nantang-five-heartwarming-projects-lighting-up-the-web5-sky/8707) |
| Organiser | CKB Eco Fund, first stop of a planned "Rock Web5" series (https://talk.nervos.org/t/rock-web5-codecamp/8667) |
| Theme | "Web5 = Web2 + Web3", encouraged use of RGB++, Fiber Network, USDI and practical, fun community apps (same source) |
| Prizes | Best Project $1,000 plus a round trip to the April Hong Kong carnival. Best Innovation, Best Technical Implementation, Most Market Potential $300 each. CKB x OneKey hardware wallet for finishers (same source) |
| Format | In-person hacker house, teams formed on site |

**Winners** (https://talk.nervos.org/t/rock-web5-nantang-five-heartwarming-projects-lighting-up-the-web5-sky/8707)

* **Best Project. Neural Er Gou**, an AI community companion that tips CKB content creators on Nostr and answers questions in Discord and Telegram. https://github.com/D-lyw/tipping-agent . Why it won. The team launched it before Demo Day and ran a live community event to test the full tipping workflow, plus a mascot and sticker pack for distribution.
* **Most Market Potential. Constellar**, a DAO "values star map" where key moments become stars weighted by engagement. https://github.com/rink1969/constellar . Why it won. It addressed alignment and onboarding pain in growing communities.
* **Best Technical Implementation. Anti Hero**, gamified Q&A onboarding that mints a DOB after a quiz, built with create-ccc-app by a team with no professional developer using AI tools. https://github.com/pianpian324/anti-hero/tree/ppbase
* **Best Innovation. Proof of Understanding.** https://github.com/notthere-2023/proof-of-understanding
* A fifth project. https://github.com/Gamer-BTC/nantang

**Afterwards.** The Neural Er Gou team (D-lyw) posted a Community Fund DAO proposal in April 2025 asking 81,000 USD (about 18.6M CKB) for an AI curation and tipping agent paying creators over **Fiber** micropayments (https://talk.nervos.org/t/dis-ai-agent-ai-agent-driven-content-tipping-and-curation-system/8734). The vote outcome was not found. The tipping-agent repo was last pushed 21 April 2025 and Anti Hero in December 2025 (GitHub API).

---

## 2026. Nervos Community Catalyst hackathons (brief, covered elsewhere)

* **Claw & Order: CKB AI Agent Hackathon.** 11 to 25 March 2026, $10,000, 22 submissions. 1st **PactAgent** ($5,000), milestone escrow and payments with a UI "fully optimised for average users". 2nd NERVE Agent Marketplace, 3rd 1-Tok, 4th **FiberQuest** (Fiber-paid entry fees for retro gaming tournaments), 5th CKB Lottery (https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173). Afterwards PactAgent's builder launched a product on PactAgent infrastructure (https://talk.nervos.org/t/klaveroq-is-now-live-in-beta-the-first-product-built-on-pactagent-infrastructure/10680).
* **Gone in 60ms: Fiber Network Infrastructure Hackathon.** July 2026, $20,000 sponsored by the CKB Association, 66 submissions (https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418). Overall winner **Clasp** (permissioned wallet payments). Category winners fiber-forge (local Fiber network in one command) and **FiberNuts** (Cashu over Fiber). Others placed include CKB KeyWay, FiberGuard Session, Fiber Test Lab, Lightr, Fiber LSP Kit, Fiber Paid HTTP (https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671). Afterwards FiberNuts built a community market demo and FiberPass, Fiber Forge and others kept shipping (https://talk.nervos.org/t/nervos-community-catalyst-quarterly-reports/8822).

## Related programmes (noted, not hackathons)

* **Nervos Bug Bounty (2019).** $1M pool (https://talk.nervos.org/t/nervos-bi-weekly-report-21-are-you-ready-to-be-a-bounty-hunter/3683).
* **Lay2 Community Bounty 0x01 (2021).** 50,000 CKB bonus for adapting PW-Core to back-end use (https://talk.nervos.org/t/lay2-community-bounty-0x01-proposal-with-a-50-000-ckb-bonus-for-adapting-pw-core-to-back-end-usage/5301).
* **Hashnode x Nervos writing contest (2022).** Content, not code (https://townhall.hashnode.com/nervos-writing-contest).
* **CKB Community Fund DAO (from January 2023).** Grant votes that several hackathon teams later used (https://talk.nervos.org/t/ckb-community-fund-dao-willing-to-back-every-ckb-buidler-up/6877).
* **CKB Eco Fund Spark Program (2025 onward).** Micro-grants up to $2,000 for small ideas ready to ship (https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173). Many 2026 Fiber apps came through Spark, for example fiber-checkout, ShareCut, MeterNet, FiberVPN (forum titles listed in https://talk.nervos.org/search.json?q=Spark%20Program).
* **CKBuilders and Build on CKB.** Catalyst developer cohort with weekly tasks and prizes, run through CKBoost (https://talk.nervos.org/t/build-on-ckb-ckbuilders-and-new-frontiers/10329).
* **CKB Off-Chain meetups (2026).** Nairobi with Web3Clubs (https://talk.nervos.org/t/ckb-off-chain-nairobi-event-overview/10529), Aba with Abia Web3 Network (https://talk.nervos.org/t/ckb-off-chain-aba-event-overview/10808), Hanoi (https://talk.nervos.org/t/ckb-off-chain-hanoi-event-overview/10860). Meetups, not hackathons.
* **Kaze x CKB university tours, Kenya.** Passkey wallet onboarding tours, $3,000 continuation ask (https://talk.nervos.org/t/dis-kaze-x-ckb-unitour-continuation-proposal/10736).
* **CKB Productathon (proposed, Kisumu, Kenya).** $10,925 ask, January to February 2027. Only teams live on CKB mainnet enter the hacker house, and prize winners must show on-chain activity from at least 5 beta users (https://talk.nervos.org/t/dis-ckb-productathon-ship-on-ckb-kisumu-kenya/11262).

---

## Lessons for a Fiber payments product hackathon

### 1. Which kinds of payment and consumer projects have won

* **Payments wrapped in a real workflow win, raw payment plumbing rarely does at product level.** The clearest consumer payment winner is PactAgent (milestone escrow for freelance work), praised for a UI "fully optimised for average users" (https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173). FiberQuest won by using Fiber's instant payments for game entry fees, which judges valued as proof that Fiber has uses "outside of financial" tooling (same source).
* **Tipping and creator payments keep recurring.** NolayReading (pay-to-read with NFTs, 3rd in 2021, https://talk.nervos.org/t/nervos-x-gitcoin/6307), Neural Er Gou (AI tipping, Best Project 2025, https://talk.nervos.org/t/rock-web5-nantang-five-heartwarming-projects-lighting-up-the-web5-sky/8707), and its follow-on Fiber micropayment proposal (https://talk.nervos.org/t/dis-ai-agent-ai-agent-driven-content-tipping-and-curation-system/8734). Judges in 2025 rewarded the team that ran a live community test before Demo Day.
* **Safety and permissioning around payments wins with infrastructure judges.** Clasp (permissioned payments) was the 2026 overall winner, and CKBSafe (multisig) took the MIT 2023 CKB prize (https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671 and https://devpost.com/software/ckbsafe).
* **2021 and 2022 winners were DeFi clones and ports** (options, insurance, lending, swaps on Godwoken). None became a lasting product, and the Godwoken platform they targeted faded (https://talk.nervos.org/t/nervos-godwoken/6387 and https://talk.nervos.org/t/dis-nervos-land-online-nft-strategy-game-development/7524). Copying Ethereum DeFi onto a new rail did not create users.
* **Games are a reliable crowd-pleaser.** Nervos Lands won in two 2022 events, and FiberQuest placed in 2026 (sources above). Fun plus a payment loop scores well on originality.

### 2. What judges have said they value

* 2021 Gitcoin criteria weighted usability and sustainability (market viability) alongside technical complexity (https://talk.nervos.org/t/nervos/6155).
* 2022 Relay track explicitly scored marketing and community traction (https://talk.nervos.org/t/nervos-web3-world-championship-45/6543).
* 2023 Dockathon weighted problem-solving highest at 40 points (https://github.com/cryptape/2023-ckb-documentation-hackathon).
* 2026 judges praised completeness (repo, hosted demo, video) and warned against AI output without real understanding (https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671).
* The proposed Kenya Productathon goes furthest, requiring mainnet deployment and 5 real beta users to win (https://talk.nervos.org/t/dis-ckb-productathon-ship-on-ckb-kisumu-kenya/11262). That is the direction the ecosystem is moving, from demos to users.

### 3. Did major ecosystem projects grow out of hackathons?

* **JoyID.** No. It was designed by Cipher (Nervos co-founder) and introduced as a product spec on the forum in October 2022 (https://talk.nervos.org/t/joyid/6780). Hackathons later promoted JoyID integrations (Seoul Hack Night 2023, https://talk.nervos.org/t/81-nervos-x-x-hns-do-you-mine-nervos-joyid-web3-mass-adoption-hack-night/7181).
* **.bit (formerly DAS).** No hackathon origin was found. It appears in the forum only as an existing ecosystem product (https://talk.nervos.org/t/26-nervos-das-bit/6548).
* **UTXO Stack, Stable++ / RUSD, Spore, RGB++.** No hackathon origin was found in any source searched. They are company or core-team projects.
* **Yokai / YokaiSwap.** Funded by the InNervation fund, not a hackathon (https://talk.nervos.org/t/nervos-8/6150).
* **What hackathons actually produced that lasted.** CKB Academy (2023 Dockathon, still live at academy.ckb.dev, https://github.com/Flouse/ckb-academy). Nervos.Land's multi-year persistence into a DAO proposal (https://talk.nervos.org/t/dis-nervos-land-online-nft-strategy-game-development/7524). Repeat builders such as tianlitao and x777 who kept returning. In 2026, PactAgent's follow-on product and FiberNuts, Fiber Forge and Clasp continuing as Spark or DAO work (https://talk.nervos.org/t/nervos-community-catalyst-quarterly-reports/8822).
* **Most winners died within days of the event.** Clover, Spin DeFi, CKBSafe, CKBGPT and the 100M Dash ports all show last commits within a week of judging (GitHub API checks cited above). The ones that survived had a follow-on funding path (Nervos grant, Community Fund DAO, Spark).

### 4. Practical takeaways for "Show Me the Use Case"

1. Build a consumer or merchant workflow where the Fiber payment is invisible and instant, as PactAgent and FiberQuest did, rather than another wallet or DEX.
2. Show real usage before judging. Neural Er Gou won by running a live community test, and the ecosystem is moving toward a "5 real users" bar.
3. Pick a use case Lightning-style rails suit and Ethereum clones do not. Micropayments, tipping, pay-per-use and game entry fees fit, and 2021-style DeFi clones aged badly.
4. Ship completeness. Public repo, hosted demo, short video, clear docs. Every Nervos judging rubric since 2021 rewards it.
5. Plan the after-life now. A Spark micro-grant or a Community Fund DAO proposal is the path that kept past winners alive.
