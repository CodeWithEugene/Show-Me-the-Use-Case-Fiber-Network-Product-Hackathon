# A. Current hackathon sources: everything public about "Show Me the Use Case" (as of 2026-12-04)

Scope: everything about this hackathon beyond the saved announcement (`docs/_research/raw/topic-11371.md`). Every fact has a URL. **[Fact]** means stated in the source. **[Inference]** means my reading, not stated anywhere.

---

## 0. Most decision-relevant findings (TL;DR)

1. **No updates since 27 Nov.** The announcement thread has 9 posts. The last, by neon.bit on 2026-11-27, says registration is live and that "presentations on different topics" will run this week. As of 2026-12-04 nobody has posted setup instructions, AI tips, a presentation schedule, recordings or judge names on Nervos Talk. [Fact] https://talk.nervos.org/t/11371.json
2. **The CKBoost campaign is readable on chain, so no browser is needed.** It is a CKB testnet cell plus Nostr events (details in section 2). Today it has only **Quest 1 "Registration"**, which asks for Telegram handles and emails for all team members. Submission quests are not published yet. In the last two hackathons they appeared at kickoff or the halfway point. [Fact] (section 2)
3. **The same judging process ran twice before.** Each judge scores every project on a standard scoresheet. A shortlist (16 of 66 last time) gets a second round, and the judges' picks are tallied into one ranking. Judges were Fiber and CKB core engineers (chenyukang, Hanssen, RetricSu, quake, zhangsoledad, xjd). Judges for this event are **not announced**. [Fact] https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671
4. **What wins, going by past judge write-ups.** "Completeness" is the first criterion every time and decided the overall winner. Judges also rewarded a closed loop where everything works and can be verified, a clear split between mocked and live parts, testing of pending, failed and unknown states, deployment docs and runbooks, and a narrow scope done fully rather than left partial. [Fact] (section 4)
5. **Organiser warning about AI.** "Submissions that leaned too heavily on AI, without that layer of human judgment behind them, lacked the uniqueness and character it takes to impress judges." [Fact] https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671
6. **Business viability is a stated strategic priority, not decoration.** The Catalyst Q3 2026 report says "renewed emphasis must be given towards creating projects which have sound business, as well as technical, rationale" and names "helping builders progress from demo creation … towards market strategy and business viability" as a key concern. [Fact] https://talk.nervos.org/t/nervos-community-catalyst-quarterly-reports/8822/7
7. **The VC advisors are Indonesian state-linked corporate VCs and say they want enterprise traction.** Alvin Evander (MDI Ventures, Telkom) said in August 2026 that MDI wants mature startups with well-known clients, a clear path to profitability, and a "strong use case with enterprise, with corporate". Markus Liman Rahardja (BRI Ventures, the venture arm of bank BRI) has said "not to sell the technology but to deliver the use cases" and "obsess with your customers". (sections 6 and 7)
8. **Indonesia and South East Asia is a strategic fit.** Catalyst is expanding CKBuilders into Vietnam and Indonesia and calls South East Asia a priority. BlockDev is an Indonesian builder community. [Fact] https://talk.nervos.org/t/nervos-community-catalyst-quarterly-reports/8822/7 , https://blockdev.org/
9. **Many Fiber consumer ideas are already taken by funded projects**, and "pre-existing or repurposed projects are not eligible". Examples are pay-per-page printing, pay-per-MB Wi-Fi, a pay-per-hour VPN, referral payouts for shops, prepaid utility passes, P2P fiat desks, mobile money, POS terminals, Cashu event markets and EV charging. Ideas need clear differentiation (section 10).

---

## 1. Nervos Talk: the announcement thread and follow-ups

- Thread: https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371 (JSON at `/t/11371.json`). [Fact]
  - The thread has 9 posts. Post #1 is the announcement (2026-11-26T09:15Z). Posts #2 to #8 are community cheers. Post #9 is neon.bit on 2026-11-27T08:35Z: "Registrations are now live on CKBoost! Registration is required for project submission and to receive important updates. Over the coming week, we'll have presentations on different topics related to the hackathon to get builders warmed up!"
  - There are no posts after 27 Nov. No technical setup, AI tips, FAQ, judge list or presentation recordings are posted.
- Nervos Talk search for "fiber hackathon", "CKBoost", "BlockDev", "Community Catalyst" and "hackathon" (search.json, 2026-12-04) found no other topic about this hackathon. "BlockDev" appears only in topic 11371. [Fact] https://talk.nervos.org/search.json?q=BlockDev
- Latest topics from 26 Nov to 4 Dec (https://talk.nervos.org/latest.json?order=created) show related activity but no hackathon posts. Relevant items:
  - "Fiber LSP — The Last Piece of the Puzzle for Mobile Wallets" (2026-12-02, joii2020) explains the public trampoline node, per-user tenants and the Rust `fiber-lsp-sdk` where the wallet keeps keys. This matters because the hackathon says LSP infrastructure is "available" but there is no shared public LSP. https://talk.nervos.org/t/fiber-lsp-the-last-piece-of-the-puzzle-for-mobile-wallets/11408
  - "Receive CKB on Fiber without a channel or inbound liquidity" (2026-11-26, ebubedev). https://talk.nervos.org/t/11375
  - "CKB DeFi – yield opportunities, iCKB, Fiber Network…" (2026-12-02). https://talk.nervos.org/t/11418
  - "Twine update: non-custodial P2P for Nervos CKB on Nostr and Fiber" (2026-12-02). https://talk.nervos.org/t/11416
  - Spark projects built on Fiber: PagePay (11403), FiberContinuity (11396), PayMOD game (11421).
- The Chinese-language side of Nervos Talk has no Chinese post about this hackathon. Earlier Catalyst hackathons (Claw & Order) had a bilingual repost, this one does not. [Fact, from latest.json and search]

## 2. CKBoost campaign page: retrieved without a browser

The campaign page is a JS dApp. Its data lives on **CKB testnet** (campaign cell) plus **Nostr** (long text as kind-30078 events). I fetched both.

- Campaign URL: https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450
- Contract deployment info (campaign type script type hash `0x0bf18a83f13ec240d84b322ee8b1827b811137024749c7d5fbf4d6bdeed81778`): https://github.com/Alive24/CKBoost/blob/main/deployments.json [Fact]
- To query it: call testnet RPC `get_cells` on https://testnet.ckb.dev/ with that code_hash, `hash_type: type`, and prefix search on args. The cell whose args contain `279c0e33…ca450` is the campaign (out point tx `0x3925d63515f92397531e863ce890d073edee05381e46a48cf193450de15e8578`). [Fact, reproduced 2026-12-04]
- **On-chain strings in the campaign cell:** [Fact]
  - Title: "Show Me the Use Case: Fiber Network Product Hackathon"
  - Short description: "Build products with a credible path to market on Fiber Network! $20,000 prize pool"
  - Rules, word for word as in the announcement: individuals and teams; only new projects; "Projects must be viable user-facing products. Infrastructure-focused projects are not eligible"; code private to judges is OK; plagiarism means disqualification; submit only via CKBoost; no deadline extensions.
  - **Only one quest exists: Quest 1 "Registration".**
- **Quest 1 content** (Nostr event `913997f3…b094`, created 2026-11-26): "Share your contact details to ensure you are officially registered … and added to the appropriate comms channels." Its subtasks are (1) Telegram handle, "plus any additional handles belonging to your team members", and (2) email address, plus team members' emails. Difficulty 1, estimate 30 min. [Fact] Relays: wss://relay.primal.net, wss://nos.lol, wss://relay.nostr.net
- **Long description** (Nostr event `32bdbcea…d350`) matches the Talk announcement, with these extras: [Fact]
  - "Please ensure you register promptly to get regular hackathon updates across email and Telegram."
  - "Note: Please follow the official Nervos Talk announcement thread for all updates and instructions."
  - The BlockDev link points to **https://x.com/blockdev_org**
  - Query contact: **neon@nervos.community**
- **Expected submission quests, based on the previous Fiber hackathon** (Gone in 60ms campaign `0x3ba194e0…2e6d`, quests published 2026-07-15 as Nostr events): [Fact for that event. **Inference** that this event will use a similar shape, adapted to the new deliverables list]
  - Quest 2 "Share project details": category; project overview ("what your project does and who the target audience is"); "What problem does it solve?"; system design ("important user and developer flows"); setup environment ("local environment details and stack"); tooling ("What CKB / Fiber scripts, tooling or SDKs"); current functionality ("in detail"); future functionality.
  - Quest 3 "Project submission": requirements say "quality and completeness of documentation factors in to scoring. All Github repositories should have a README with instructions for deployment and an explanation of the project". Subtasks are a GitHub link, a video link ("uploaded to an appropriate media-sharing site"), a hosted setup ("must remain live after the hackathon for judges to test it"), and screenshots.
  - For this event, expect extra fields for target audience, market research, PMF, user acquisition, team, go-to-market and roadmap, plus the AI allowance claim (from the announcement deliverables list). [Inference]
- **CKBoost platform quirks** (testing report after Claw & Order, 2026-04-12): [Fact] https://talk.nervos.org/t/dis-ckboost-gamified-community-engagement-platform-proposal/8832/31
  - Images over about 80 KB were rejected by Nostr relays or slow to confirm. Compress screenshots, or link to externally hosted images.
  - Quest fields auto-filled with data from earlier quests. Some users lost progress on refresh. Draft answers offline and paste them in.
  - Initial sync takes 5 to 10 s. Quest actions cost testnet CKB, so get tokens from https://faucet.nervos.org/
  - The organiser exports submissions to XLS for judging, so judges read the answers as spreadsheet text. [Fact that an XLS export exists. **Inference**: plain, well-structured text in fields beats rich formatting]
- Past timing: Gone in 60ms submission quests unlocked at the midpoint (2026-07-08). Claw & Order quests unlocked at kickoff. https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418/3 , https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038/7 [Fact]
- Platform repo and issues: https://github.com/Alive24/CKBoost (developer Alive24). [Fact]

## 3. Nervos Community Catalyst (organiser)

- Founded and announced 2025-05-05 by **neon.bit (Neon)**, founder of the Nervos Nation Telegram and maker of Nervos Nation explainer videos. He was described as "founder and sole team member". It is supported by the Nervos Foundation, and its stated aim is to prepare the community for when the Foundation "will eventually disband". It was planned to be "eventually overseen and funded by the CKB Community DAO v2". [Fact] https://talk.nervos.org/t/announcing-the-launch-of-the-nervos-community-catalyst/8759
- It runs three initiatives: Community Keeps Building (CKBuilders, which pays a monthly stipend), CKB Off-Chain (regional meetups) and CKBoost. Website https://nervoscatalyst.org/ shows "Supported by" Nervos Nation and Nervos Foundation, with contact neon@nervos.community. [Fact]
- Quarterly reports: https://talk.nervos.org/t/nervos-community-catalyst-quarterly-reports/8822. Key points from **Q3 2026 (posted 2026-10-19)**: [Fact] https://talk.nervos.org/t/nervos-community-catalyst-quarterly-reports/8822/7
  - CKBuilders have nearly 100 active builders and alumni, and over 25 joined in Q3, "predominantly from Vietnam and Indonesia".
  - CKBoost has about 150 users.
  - "renewed emphasis must be given towards creating projects which have sound business, as well as technical, rationale."
  - "Planning will begin for the next Fiber hackathon, focusing on products and market-facing applications. Linked to this is the challenge of helping builders progress from demo creation and community grants towards market strategy and business viability."
  - Expansion focus: Nigeria, Kenya and Vietnam, "in particular South East Asia".
  - It highlights "long-lasting endeavours" from past hackathons, Klaveroq (built on PactAgent) and the FiberNuts Community Market, which shows that follow-through after a hackathon is valued.
- Q1 2026 report: Catalyst introduced the CKB AI Scholarship (Share-AI and personal Claude accounts for CKBuilders). Claw & Order submissions were forked to https://github.com/Nervos-Community-Catalyst. [Fact] https://talk.nervos.org/t/nervos-community-catalyst-quarterly-reports/8822/5
- Prize money for past events: Claw & Order was sponsored by the Nervos Foundation and Gone in 60ms by the CKB Association. For this event the announcement says only "supported by the Common Knowledge Base Association". [Fact] https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038 , https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418

### Catalyst's past hackathons

| Event | Dates | Entries | Prize | Judges | Source |
|---|---|---|---|---|---|
| Claw & Order: CKB AI Agent | 11 to 25 Mar 2026 | 25 participants, 22 entries | $10k (1st $5k) | RetricSu, Hanssen, chenyukang | https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173 |
| Gone in 60ms: Fiber Infrastructure (Part 1) | 1 to 15 Jul 2026 | about 85 registrations, about 100 people, 66 entries | $20k (3 categories, $3k, $2k, $1k plus $2k overall) | chenyukang, Hanssen, RetricSu, quake, zhangsoledad, xjd | https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671 |
| **Show Me the Use Case: Fiber Product (Part 2)** | 4 to 18 Dec 2026 | ? | $20k (1st $6.5k) | not announced | https://talk.nervos.org/t/11371 |

- Results timing: Claw & Order took about 19 days after the deadline and Gone in 60ms about 46 days. Expect results around late January 2027. [Fact for past events, **Inference** for this one]
- Rule from the last event: "projects should not be edited during the judging process, as this may result in a points reduction or ineligibility … fork your project into a new repository". [Fact] https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561
- Gone in 60ms was explicitly "Part 1". Part 2 was described as "product and consumer solutions built on top of Fiber, hopefully putting some of the infrastructure that surfaces from this event to work in real applications." [Fact] https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561 . **Inference**: building on Part 1 winners (Clasp, CKB KeyWay, FiberNuts/cdk-fiber, Fiber LSP Kit, Fiber Paid HTTP, fiber-forge) shows the ecosystem compounding, which organisers want. Reusing open-source components is not "repurposing" as long as the product itself is new. Confirm that with the organiser.

## 4. How judges think: evidence from past write-ups

### Gone in 60ms (same organiser, same Fiber domain, July 2026)
Source: https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671 [Fact]
- Criteria as scored: Completeness of Submission (summary, category, public repo, working hosted demo, video walkthrough); Technical Soundness & Reliability ("are Fiber/CKB primitives used correctly?"); Reusability; User Flow & Abstraction ("hide Fiber/channel complexity"); Practical Value & Category Fit ("genuine problem for a defined audience"); Novelty.
- Overall winner Clasp: "a level of completeness that stood out", "a concrete … security gap in a comprehensive manner", "a single closed loop … complete, demonstrable, and verifiable".
- CKB KeyWay (2nd): "wallet, node, and channel complexity is largely hidden", with email identity plus in-browser Fiber node plus PKP signing, called "a new integration pattern".
- FiberGuard Session (3rd): "working testnet settlement path, approval console, and audit logging", with "three separate demo modes".
- fiber-forge (1st): "refined a specific idea very well and fully achieved what they set out to build for their target … audience". Some judges gave it full marks.
- Lightr (3rd): "narrow focus", "the single workflow was implemented cleanly rather than left partial".
- FiberNuts (1st): "combining several separate pieces", "a genuine bridge between two ecosystems rather than a Fiber feature grafted on", "deployment documentation, reproducible runbooks, … testing approach around pending/failed/unknown payment states".
- Fiber LSP Kit (2nd): "clear separation between its mocked and live modes".
- Fiber Paid HTTP (3rd): "one of the only submissions to adapt the HTTP 402 pattern", "an evidence trail running from local testing through to a live testnet deployment".
- On AI: "The strongest submissions paired AI assistance with manual checking, careful review, and deep understanding … Submissions that leaned too heavily on AI … lacked the uniqueness and character it takes to impress judges."
- The Part 1 announcement said: "Purely AI generated projects are likely to score poorly." and "Missing deliverables will result in points reduction." https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418

### Claw & Order (product viability was a criterion)
Source: https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173 [Fact]
- Winner PactAgent (milestone escrow for remote work): a UI "fully optimised for average users". Judges praised "live hosted product, public repository, screenshots, and video all delivered together", a "thoughtful safety posture" (AI kept advisory, human in the loop), and "clear architecture with a credible operational model". The write-up also says the "problem … is genuine" and spells out who suffers and why.
- Product Viability was defined as "clear use case and target audience? … real problem with a plausible path to real-world adoption?"
- FiberQuest (4th): rewarded for showing Fiber payments "have genuine applications outside of financial tooling", with "awesome UI for players".
- CKB Lottery (5th): rewarded for treating "both human and agent interaction as first-class".
- Neon on deadline day: "one of the judging criteria is completeness of submission, so missing elements or information may result in docked points." https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038/8

### Judge feedback reported by a winner (fiber-forge)
Source: https://talk.nervos.org/t/question-time-with-the-fiber-forge-hackathon-winner-gone-in-60s/11163 [Fact]
- The judges' critiques were (1) the runtime was hard to verify without installing Docker and running the stack, (2) it needed to "go beyond a happy-path demo" on failure and recovery, (3) it needed evidence that others can consume it, and (4) it needed more Fiber-native depth.
- **Inference**: make the product verifiable by judges in a browser with zero setup (hosted plus video), show failure and recovery paths on screen, and use Fiber features that a plain on-chain transfer could not replace.

### Outside observer
- Telmo (Scryve), who read all Part 1 repos, prized projects "built for people outside the CKB ecosystem" and called many entries "near-identical payment-status tools". https://scryvehq.com/article/fiber-hackathon-who-wins-my-pick-mtel [Fact, his opinion]

### Judging criteria compared: this event and Part 1 [Fact from announcements]
This event drops reusability, integration potential, maintainability and category fit. It adds **Relevance to Fiber Network and CKB, User friendliness, Market viability and Practical usefulness**, and keeps functional completeness, user flow and experience, technical soundness, documentation quality and potential for further development. **Inference**: about half the criteria are product and UX. The rest are engineering quality and Fiber relevance. Judges will probably again be core devs scoring on a rubric. The VC advisors are described as business advisory partners and are **not stated to be judges**.

## 5. BlockDev (business advisory partner)

- X handle **@blockdev_org** (linked from the CKBoost campaign description). https://x.com/blockdev_org [Fact]
- Website https://blockdev.org/ (https://blockdev.id redirects there). Tagline "Empowering Indonesia's Builders". The copyright holder is **Yayasan Literasi Rantai Digital** (an Indonesian foundation). It claims "15K+" community members, "100+" events and "800+" innovative solutions. Programmes are seminars, bootcamps, workshops, incubation ("Inkubasi") and hackathons. [Fact] https://blockdev.org/
- LinkedIn describes it as a Jakarta-based Web3 developer community with 2 to 10 staff, aiming to accelerate Web3 adoption in Indonesia. https://www.linkedin.com/company/blockdevid [Fact]
- Track record:
  - Education partner for the Lisk Builders Challenge (Round 1 demo day in Jakarta on 31 May 2025, and Round 3 from Sep 2025 to Jan 2026). https://www.jpnn.com/news/event-hackathon-blockchain-lisk-builder-challenge-round-i-sukses-digelar , https://lisk-builders-challenge-3.devfolio.co/ [Fact]
  - Co-organised the Infinity Hackathon 2025 with **OJK** (Indonesia's Financial Services Authority). The winner Kraflab.id got 8 days of mentoring from Lisk, GitLab, AWS, East Ventures and **MDI Ventures**. (from search summary of Indonesian press; the primary article was not opened) [Fact, secondary]
  - Partnered with Coinvestasi on a community Web3 competition. https://www.jpnn.com/news/blockdevid-dan-coinvestasi-gelar-kompetisi-web3-berbasis-komunitas [Fact, title only]
- **Inference**: BlockDev connects Indonesian builders with regulators, Lisk and Monad-type ecosystems, and corporate VCs. Its advisors will judge from a startup and Indonesian-market angle (regulation, distribution through partners, revenue).
- The BlockDev presentations ("essentials of building a blockchain startup", "what makes a startup investable") have **no public page, recording or Luma link** that I could find as of 2026-12-04. They were probably announced only in the Build on CKB Telegram and by email to registrants. [Inference, from absence]

## 6. Markus Liman Rahardja (BRI Ventures)

- Current title: **CEO of BRI Ventures**. Indonesian press cites him as CEO on 25 Nov 2026 (ISO 37001 anti-bribery certification). He was CIO in 2023 and VP Investment & Business Development in 2022. Before BRI Ventures he was CEO of the career platform Zelos. https://www.bloombergtechnoz.com/detail-news/128873/bri-ventures-raih-iso-37001-2025-perkuat-tata-kelola , https://www.forbes.com/profile/markus-liman-rahardja/ , https://www.linkedin.com/in/markus-lr/ [Fact, titles via secondary search summaries]
- BRI Ventures is the venture arm of Bank Rakyat Indonesia, the largest microfinance and SME bank. Early fintech portfolio: Investree, Modalku, Payfazz, LinkAja, Nium. Fund "Sembrani Nusantara" goes "beyond fintech" (education, agro-maritime, retail, transport and logistics, health). Fund "Sembrani Kiqani" targets D2C consumer brands **and web3 initiatives**. https://globalventuring.com/corporate/bri-ventures-brings-in-corporate-capital/ , https://en.dailysocial.id/post/sembrani-kiqani-bri-ventures-managed-fund [Fact]
- Crypto activity: a blockchain accelerator with Tokocrypto (2022) and the "Tokenize Indonesia" RWA accelerator with Saison Capital and Coinvestasi (2025). https://e27.co/tokocrypto-bri-ventures-launch-blockchain-accelerator-programme-20220121/ , https://decrypt.co/316378/saison-capital-bri-ventures-coinvestasi-launches-tokenize-indonesia-a-rwa-startup-accelerator [Fact]
- 2025: Rp124 trillion "synergy value" from portfolio startups working with BRI Group units. This is the corporate VC's key metric. https://ekonomi.republika.co.id/berita/toqkfo370/bri-ventures-catat-synergy-value-rp124-triliun-sepanjang-2025 [Fact, title]
- Public views:
  - 2023 interview (as CIO): "The best way is not to sell the technology but to deliver the use cases." "Web3 and Blockchain are definitely not about throwing out some new jargon." "It is simply to obsess with your customers." BRI's thesis is stricter than other investors' because it sits inside a bank. It prioritises infrastructure such as **payment systems and digital identity**. https://thenewscrypto.com/expansion-of-web3-and-blockchain-beyond-existence-bri-ventures-cio-2/ [Fact]
  - 19 Nov 2026 roundtable on Indonesia's 300M market: digital growth is outpacing "the maturity of financial services". There is a gap between inclusion and literacy. He described "three waves" of fintech and gave gold tokenization as an example ("making gold tradable on the blockchain creates room for new distribution channels"). He asked foreign partners for "capital, discipline, and trust". https://finance.biggo.com/news/49e71b3a-5df2-44cd-a459-d426fe83f57c [Fact]
- **Inference**: he will reward a concrete customer, distribution through existing networks (banks, agents, merchants, SMEs), compliance awareness and low jargon. "Synergy with a big partner" is the language of a corporate VC.

## 7. Alvin Evander (MDI Ventures)

- Title: **VP Strategy & Sustainability, MDI Ventures** (the corporate VC of Telkom Indonesia). Earlier roles were VP Business Development, head of the impact fund (2022) and head of synergy and accelerator (2020). Previously at Nexticorn, HUB.ID and Indigo (Telkom's incubator). Monash IT graduate. https://theorg.com/org/mdi-ventures/org-chart/alvin-evander , https://e27.co/mdi-ventures-to-launch-an-impact-fund-with-alvin-evander-at-the-helm-20220530/ [Fact]
- **Most relevant quotes**, from the Indonesia Blockchain Week Summit 2026 (13 Aug 2026, Jakarta): https://investortrust.id/market/112836/bear-market-jadi-momentum-mdi-ventures-tetap-incar-startup-web3-blockchain-ini-syaratnya [Fact]
  - MDI is still open to Web3 and blockchain despite the bear market and sees large prospects in Indonesia.
  - "Pastinya yang sudah cukup mature. Sudah punya klien yang ternama." ("Fairly mature, already with well-known clients.")
  - "Belum (harus profitable). Tapi setidaknya sudah ada clear path to profitability." ("Not necessarily profitable, but at least a clear path to profitability.")
  - "Kalau punya use case yang strong dengan enterprise, dengan corporate itu baru kita tertarik." ("A strong use case with enterprise or corporate clients is what interests us.")
  - It is not limited to sub-sectors (NFT, tokens). It looks at product strength and business application. Deal flow includes **tokenization, cross-border settlement, IP financing for creators**. Investments include the **IDRX rupiah stablecoin** (pre-seed, through eMerge by MDI) and a crypto exchange.
  - A bear market is good for building because builders can focus on product and use case.
- **Inference**: for MDI, a pitch should name the enterprise or institutional buyer or partner (for example a telco, bank, payment gateway or merchant network), the revenue model and the path to profitability. Cross-border settlement and rupiah stablecoin rails match their deal flow directly.

## 8. Resources linked in the announcement (URLs checked, all HTTP 200 on 2026-12-04)

| Resource | URL | Notes |
|---|---|---|
| Introduction to Nervos CKB | https://docs.nervos.org/docs/ckb-fundamentals/nervos-blockchain | |
| How CKB Works | https://docs.nervos.org/docs/getting-started/how-ckb-works | Quick Start and dApp tutorials |
| AI resources and training tools | https://docs.nervos.org/docs/ai-agents/ai-resource | |
| CKB AI MCP server (recommended in Claw & Order) | https://ckb-ai.ckbdev.com/ | The Claw & Order "recommended stack" was "Claude Code + Claude Opus (latest) + CKB AI + Playwright" (https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038) |
| Learning CKB (24 lessons) | https://website-sooty-chi-72.vercel.app/lessons | community |
| Learn CKB in 45 minutes | https://github.com/truthixify/learn-ckb-in-45-minutes | by the fiber-forge winner |
| Fiber documentation | https://www.fiber.world/docs | |
| Fiber Storybook (Pico's Airport Journey) | https://talk.nervos.org/t/fiber-storybook-explaining-fiber-through-pico-s-airport-journey/10251 | 2026-05-13 |
| Toolchain overview | https://www.fiber.world/docs/build/toolchain | |
| Interactive tutorials ("highly recommended") | https://www.fiber.world/docs/build/interactive-tutorials | |
| Fiber Showcase | https://www.fiber.world/showcase | open-source demos and community apps |
| Fiber Hackathon documentation | https://github.com/RetricSu/fiber-hackathon-docs | **Last commit 2026-06-26, not updated for this event**. Files: README, onboarding.md, resources.md, tutorials/fiber-game.md, tutorials/fiber-l402.md |
| Charge as you go (EV charging demo) | https://talk.nervos.org/t/charge-as-you-go-running-fiber-network-inside-an-ev-charging-scenario-fiber-network/10293 | |
| Fiber chat (decentralized social demo) | https://talk.nervos.org/t/fiber-chat-a-decentralized-social-demo-based-on-fiber-network/10166 | messages in `send_payment.custom_records` |
| Nervos Pudge Faucet | https://faucet.nervos.org/ | testnet CKB for CKBoost quests |
| Build on CKB Telegram (main support channel) | https://t.me/+FpFa74ubID4xNzg0 | private invite link, so contents are not publicly readable |
| Fiber dev releases and logs | https://github.com/nervosnetwork/fiber/releases/tag/v0.10.1 , https://github.com/nervosnetwork/fiber/discussions/1745 | v0.10.1 has V2 P2P messaging. **v0.9.x and v0.10.x nodes cannot open new channels with each other.** (from https://talk.nervos.org/t/ckb-ecosystem-biweekly-update/9821/35) |
| Build on CKB Campaign #8 (pay-to-unlock with two browser Fiber nodes on testnet) | https://ckboost.netlify.app/campaign/0x0846b87630f0c8cf2e4179bed0cf2b0dd0ed438b203a4be1129024465049cda9 | a good warm-up and reference for browser-node flows |

## 9. X/Twitter, YouTube, Telegram, Reddit, Medium, Chinese sources

- Web searches (2026-12-04) for the hackathon name, BlockDev with Nervos, and the investability presentation returned **no** indexed X posts, YouTube or X Spaces recordings, Luma pages, Reddit, Medium or Binance Square posts about this hackathon. X content cannot be fetched without login. [Fact: nothing found. This does not prove nothing exists]
- Accounts to watch manually: @NervosNetwork https://x.com/NervosNetwork , @CKBDevrel https://x.com/CKBDevrel , @FiberDevs https://x.com/FiberDevs , @blockdev_org https://x.com/blockdev_org , Neon on Telegram http://t.me/Neonckb (from the Claw & Order announcement).
- Reddit r/NervosNetwork carries Catalyst AMAs, for example the Drey/Clasp AMA: https://www.reddit.com/r/NervosNetwork/comments/1xms28r/an_ama_with_drey_clasp_creator_and_gone_in_60ms/ [Fact]
- **Gap**: the 30 Nov to 4 Dec presentations (senior dev sessions, BlockDev startup and investability sessions, AI tips) were probably delivered in Telegram or by email to registrants. **Action**: register on CKBoost now and join Build on CKB to get them. [Inference]

## 10. Idea space already occupied by funded or public Fiber products (eligibility and differentiation risk)

The rules say "Only new projects are eligible … Pre-existing or repurposed projects are not eligible." These public Fiber consumer and product projects already exist, so do not clone them, and differentiate clearly if you work nearby. [Fact that each exists]
- PagePay, pay-per-printed-page over Fiber (Spark): https://talk.nervos.org/t/11403
- MeterNet, pay-per-MB Wi-Fi hotspots (Spark): https://talk.nervos.org/t/spark-program-meternet-pay-per-mb-wi-fi-hotspots-metered-by-fiber-payments/11041
- FiberVPN, pay-per-hour WireGuard: https://talk.nervos.org/t/spark-program-fibervpn-pay-per-hour-wireguard-tunnels-over-fiber/11300
- ShareCut, referral payouts for small shops: https://talk.nervos.org/t/spark-program-sharecut-referral-payouts-for-small-shops-over-fiber-testnet/11218
- ServiceSeal, prepaid utility passes: https://talk.nervos.org/t/spark-program-serviceseal-prepaid-utility-passes-on-ckb/11215
- Twine, non-custodial P2P CKB and fiat desk on Nostr plus Fiber (DAO application): https://talk.nervos.org/t/dis-twine-non-custodial-p2p-for-nervos-ckb-on-nostr-and-fiber/11228
- Cellula on Fiber, a wallet, checkout and AI agent on a public mainnet LSP (DAO passed): https://talk.nervos.org/t/dis-cellula-on-fiber-a-wallet-a-checkout-and-an-ai-agent-on-a-public-mainnet-lsp/11089
- FiberNuts Community Market, Cashu event payments (DAO passed): https://talk.nervos.org/t/fibernuts-community-market-a-testnet-app-for-cashu-fiber/10792
- Blackbox POS, a hardware POS preparing a Kenya merchant trial: https://x.com/blackbox_pos , http://blackboxpos.com
- Dular, mobile-money lessons on Fiber: https://talk.nervos.org/t/10717
- Kaze, a geolocation rewards app integrating CKB and Fiber: https://x.com/usekaze/status/2086270791876772047
- FiberSurvivors (game): https://talk.nervos.org/t/10898 . PayMOD (game, Spark): https://talk.nervos.org/t/11421 . FiberQuest (retro tournament): https://github.com/toastmanAu/fiberquest
- Fiber Paid HTTP (402 API paywall), Conduit (pay-per-API-call), FiberMeter, Trickle (budgeted streaming): see https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561
- An opportunity map by CKBA (Aug 2026) says generic usage metering and receipt-based paid access are "reuse now", commodity patterns that x402, Stripe and Lightning already cover. The Fiber-specific advantage appears with bidirectional sessions, CKB or UDT assets (for example RUSD), multi-hop routing, browser self-custody, rights tied to CKB cells, or Lightning to Fiber bridging. https://talk.nervos.org/t/ai-machine-payments-and-fiber-in-2026-an-opportunity-map-for-ckb-and-fiber-developers/10665 [Fact]
- **Inference**: to score on "Relevance to Fiber Network and CKB", explain why a card, a plain on-chain transfer or USDC x402 would not do the job as well.

## 11. Open questions to put to the organiser (neon@nervos.community or Build on CKB)

1. Who are the judges? Are the BlockDev and VC advisors scoring, or only advising after the hackathon?
2. What exactly are the submission quest fields, and when do they unlock?
3. The "technical setup instructions" promised before the hackathon have not been posted on Talk as of 4 Dec. Where are they?
4. Can we use testnet stablecoins (RUSD) and the Fiber LSP stack (`fiber-lsp-sdk`) ourselves, given there is no shared public LSP?
5. Does building on open-source Part 1 winners (for example Clasp or CKB KeyWay) count as "repurposed"?
6. What are the criteria for the "Best Team" prize, and does a team need a minimum size?

---
*Method note: Nervos Talk JSON API (topic dumps of 11371, 10418, 10561, 10671, 10038, 10154, 10173, 8759, 8822, 8832, 9821, 11163, 11118, 10665, 11408 and others). CKB testnet RPC plus Nostr relays for CKBoost data. GitHub API. Web search and fetch for the people and companies. All retrieved on 2026-12-04.*
