# Forensic analysis of the 2026 Nervos Community Catalyst hackathons

Research date 2026-12-04. Purpose is to understand who won the two earlier 2026 Catalyst hackathons and why, so we can win 1st place in "Show Me the Use Case, Fiber Network Product Hackathon" (4 to 18 December 2026).

Sources are the saved forum threads in `docs/_research/raw/`, extra forum topics fetched on 2026-12-04, GitHub API data, and clones of the 14 top winner repositories (checked out at the last commit before each submission deadline, because the organiser forbids edits during judging, see https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561).

Writing note. Judges' reasons are paraphrased from the results posts, not copied. Line counts are rough (`wc -l` over tracked source files, excluding lock files and build output).

---

## 0. The ten facts that matter most

1. **Every winner shipped all deliverables together.** Public repo, hosted or runnable demo, video and a clear write-up. "Completeness of submission" is criterion number one in all three rubrics and the judges cite it first in almost every winner blurb.
2. **The judges are Fiber and CKB core engineers.** chenyukang and quake are the two most active Fiber committers, zhangsoledad is a top CKB node committer, xjd maintains ckb-std and molecule, Hanssen leads CKBA DevRel and wrote CCC, RetricSu wrote OffCKB. They read code and they run things.
3. **Narrow scope executed completely beats broad scope executed partially.** Lightr, fiber-forge, CKB Lottery and FiberNuts were praised precisely for doing one thing fully. 1-Tok, with about 75k lines, only placed 3rd.
4. **Size and commit history do not matter.** CKB Lottery won 5th with 2 commits and an untouched OffCKB template README. FiberNuts scored 28/30 with 4 commits and about 2.5k lines of Rust. Clasp, the overall winner, was committed in a single four hour window on the deadline day.
5. **Honesty about what is mocked is rewarded.** Fiber LSP Kit was praised for a clear split between mocked and live modes, and the winning READMEs have explicit "what works / what is simulated / limitations" sections. December rules require this too.
6. **Bounded authority and safety is the single strongest theme.** PactAgent (advisory AI, human in the loop), NERVE (on-chain spending caps), Remit (rules before execution), Clasp and FiberGuard Session (scoped, revocable sessions). Judges consistently reward "the app can only do what the user allowed".
7. **Adapting a known pattern from Lightning or the wider web to Fiber wins.** "Polar for Fiber" (fiber-forge), Cashu on Fiber (FiberNuts), HTTP 402 for Fiber (Fiber Paid HTTP), LSPs for Fiber (Fiber LSP Kit), WalletConnect style sessions (Clasp). Judges can instantly see the value.
8. **AI use was universal among winners. Undifferentiated output was what lost.** Clasp, fiber-forge, Fiber Test Lab, FiberQuest, Fiber LSP Kit, Fiber Paid HTTP and NERVE all carry CLAUDE.md, AGENTS.md or Claude co-author trailers. About 26 of 66 infra entries were near-identical "preflight, doctor, probe, scope" diagnostics tools and only one of them (Lightr) placed.
9. **The December rubric shifts weight to users and markets.** Novelty is no longer listed, while market viability, user friendliness, user flow, practical usefulness and potential for further development are. Deliverables now include target audience, market research, product market fit, acquisition strategy and go-to-market. Infrastructure projects and pre-existing or repurposed projects are ineligible.
10. **The serious competitors are known.** Repeat placers (RobaireTH, tianlitao, Ticoworld, Victor_Okenwa, toastmanAu, calledAdo) and 2026 winners (Ajay, Drey, truthixify, Code3ks, ChrisMG, Keith) are all active, several already commented on the December announcement, and some (Ajay with Klaveroq, Code3ks with the FiberNuts Community Market, duongja with Dular) already have product experience on Fiber.

---

## 1. The three Catalyst hackathons at a glance

| | Claw & Order (CKB AI Agent) | Gone in 60ms (Fiber Infrastructure) | Show Me the Use Case (Fiber Product) |
|---|---|---|---|
| Dates | 11 to 25 March 2026 | 1 to 15 July 2026 | 4 to 18 December 2026 |
| Announcement | https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038 | https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418 | https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371 |
| Roundup | https://talk.nervos.org/t/claw-order-hackathon-roundup/10154 | https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561 | n/a |
| Results | https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173 (13 April) | https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671 (30 August) | expected January 2027 |
| Sponsor | Nervos Foundation | CKB Association | CKBA, with BlockDev (MDI Venture, BRI Venture advisors) |
| Pool | $10,000 | $20,000 | $20,000 |
| Prizes | 5000 / 2500 / 1250 / 750 / 500 | 3 categories x (3000 / 2000 / 1000) plus 2000 overall bonus | 6500 / 4000 / 3000 / 2000 / 1000, five commendations of 500, Best Team 1000 |
| Entrants | 25 participants, 22 submissions | about 85 registrations (about 100 people), 66 submissions (13 / 32 / 21 by category) | open |
| Judges | RetricSu, Hanssen, chenyukang | chenyukang, Hanssen, RetricSu, quake, zhangsoledad, xjd | not yet named |
| Platform | CKBoost quests, CKB testnet | CKBoost, Fiber testnet | CKBoost |
| Open source | required | required (2 private repos chased) | not required, but code must be privately available to judges |
| AI | Organiser offered Share-AI accounts (Claude Opus, later OpenAI) and recommended Claude Code + CKB AI MCP + Playwright | $20 AI rebate, warning that purely AI generated projects score poorly | $20 AI rebate, "use AI as an aid, and test and review" |
| Results lag | 19 days | 46 days | likely 3 to 6 weeks |

Judging process (from the results posts). Claw & Order had three judges score independently on a standard sheet, then a second panel review of high scorers to fix the top five. Gone in 60ms had six judges score independently on a standard rubric, a cross check, a shortlist of 16, then each judge submitted winning picks which were tallied into one ranking. FiberNuts publicly reported a final score of 28/30 (https://talk.nervos.org/t/fibernuts-after-the-hackathon-what-could-cashu-fiber-enable-on-ckb/10688), which implies six criteria scored out of 5 each. LiquidLane's later grant post confirms every project got written per criterion feedback with marks (https://talk.nervos.org/t/liquidlane-lp-backed-fiber-channel-liquidity/10686).

Historical note. Two older Nervos hackathons are in the raw folder (2020 #NervosHack, https://talk.nervos.org/t/resumen-del-nervoshack-hackathon/4994, and the 2021 Gitcoin "Broaden the Spectrum", https://talk.nervos.org/t/nervos-hackathon-broaden-the-spectrum/6105). They were run by the Foundation, not Catalyst, and are not used in this analysis beyond noting that a 5 to 10 minute demo video was already standard in 2021.

---

## 2. Every prize winner, highly commended and shortlisted project

Live app status was checked by HTTP request on 2026-12-04.

### 2.1 Claw & Order, CKB AI Agent Hackathon (March 2026)

| Place | Project | Builder (forum / GitHub) | Prize | GitHub | Live app | Video |
|---|---|---|---|---|---|---|
| 1st | PactAgent | Ajay / Ajayfrizzy (Oluwaseun Ajao) | $5,000 | https://github.com/Ajayfrizzy/pactagent | https://www.pactagent.online/ (up) | submitted on CKBoost, not public |
| 2nd | NERVE Agent Marketplace | RobaireTH (GitHub now notgobleen) | $2,500 | https://github.com/RobaireTH/NERVE | docs https://nerve-docs.vercel.app/ (up) | CKBoost only |
| 3rd | 1-Tok | Keith / Keith-CY (Chen Yu, Magickbase) | $1,250 | https://github.com/Keith-CY/1-tok | https://1-tok.pro/ (up, demo logins in https://talk.nervos.org/t/claw-order-hackathon-roundup/10154) | CKBoost only |
| 4th | FiberQuest | wyltek / toastmanAu (Phill) | $750 | https://github.com/toastmanAu/fiberquest | none | CKBoost only |
| 5th | CKB Lottery | tianlitao | $500 | https://github.com/tianlitao/ckb_lottery | https://ckb-lottery.pages.dev/ (up) | demo.gif in repo |
| HC | Remit | Ticoworld (Timothy Orichi) | none | https://github.com/Ticoworld/remit | https://remit-one.vercel.app | n/a |
| HC | CAIT | Victor_Okenwa | none | https://github.com/Victor-Okenwa/cait-bot | https://cait-bot.vercel.app | n/a |
| HC | Fiber-pilot | Jnr6 / RaheemJnr | none | https://github.com/RaheemJnr/fiber-pilot | none | n/a |

**PactAgent (1st).** Milestone based escrow for remote work on CKB. A client creates an agreement, splits payment into milestones and funds it from a CKB wallet. A background agent watches deadlines, reviews proof submissions, advances milestones, recommends dispute outcomes and issues payouts or refunds, with Fiber as an optional faster rail. AI output is advisory only and configurable review modes keep a human in control of fund release. Judges' reasons were a UI tuned for ordinary users, a complete submission (live product, repo, screenshots and video), an autonomous lifecycle engine they called the strongest part, a careful safety posture around advisory AI, a credible architecture and a genuine problem (trust gaps in milestone work).

**NERVE (2nd).** A protocol for coordinating and paying AI agents. Agents get on-chain identities, reputation cells tracking completed and abandoned jobs, and capability NFTs. Spending limits, capability checks and access control are enforced by CKB scripts at consensus level. Agents bid for jobs, get paid over Fiber and update reputation through a dispute window, and can delegate to sub-agents. Judges scored it very close to first and highest on novelty, praising real on-chain contract code instead of off-chain logic, unusually careful safety design (spending caps, dispute windowed reputation) and its value as shared infrastructure for other agent projects.

**1-Tok (3rd).** Agent runtime marketplace. Buyers post budgeted requests, providers compete with live proposals, and the platform runs award, milestone delivery and settlement in one traceable flow, with CKB funding and an ops layer for credit, disputes, vetting and governance. Judges cited maturity and completeness (multiple services, live hosted product, CKB settlement), a UI they felt matched user needs precisely, and credibility both as a product and as payment infrastructure.

**FiberQuest (4th).** Autonomous tournament referee for retro games. Players pay an entry fee over Fiber, an agent polls emulator RAM to score players live, and pays the winner over Fiber with records on CKB. It also produced an open source Node.js Fiber client. Judges called the concept highly original, liked the player UI, and valued proof that Fiber payments matter outside finance, plus a fully autonomous payout with no human trigger.

**CKB Lottery (5th).** Players bet on the outcome of a future CKB block hash, with verification and payout enforced by an on-chain script. Web UI for people and a CLI (with an agent SKILL.md) for AI agents. Judges liked the intuitive UI, the CLI as a first class agent interface, solid execution and a trustless model that showcases CKB.

**Remit (HC).** Permissioned execution runtime that checks an agent's proposed on-chain actions against user rules (spend limits, approved recipients) before anything is sent.

**CAIT (HC).** Trading agent that watches CKB prices, asks an LLM every 60 seconds and executes real on-chain buys and sells within user targets and budgets.

**Fiber-pilot (HC).** AI agent for Fiber node management through a 17 tool MCP server, so operators can open channels, route payments and analyse liquidity in plain language.

### 2.2 Gone in 60ms, Fiber Network Infrastructure Hackathon (July 2026)

| Place | Project | Builder | Prize | GitHub | Live app | Video |
|---|---|---|---|---|---|---|
| Overall + Cat 1 1st | Clasp | Drey / Enoch208 | $3,000 + $2,000 | https://github.com/Enoch208/Clasp | https://useclasp.xyz/ (up) | https://youtu.be/HUzFXqXWo-A (3 min 23 s) |
| Cat 1 2nd | CKB KeyWay | ChrisMG / officialcmg | $2,000 | https://github.com/officialcmg/ckb-keyway | https://ckb-keyway.vercel.app/ (up) | CKBoost only |
| Cat 1 3rd | FiberGuard Session | steven3002 (team "Dapps over Apps") | $1,000 | https://github.com/steven3002/FiberGuard-Session | none (local and testnet scripts) | https://docs.google.com/videos/d/1g_2gtf9FjHhUdnznKDMznLcGT2y8zjvEmrKivkAiJoA/play |
| Cat 2 1st | fiber-forge | truthixify (Wasiu Ajao) | $3,000 | https://github.com/truthixify/fiber-forge | npm `@truthixify/fiber-forge` | https://youtu.be/25Nd5sdIAns (7 min 49 s) |
| Cat 2 2nd | Fiber Test Lab | nhkhanq | $2,000 | https://github.com/nhkhanq/fiber-test-lab | npm `fiber-test-lab` | https://www.youtube.com/watch?v=_EUwfv8X0xE (4 min 29 s) |
| Cat 2 3rd | Lightr | Loveth / lov-eth | $1,000 | https://github.com/lov-eth/lightr | https://lightr-mesh-live.fly.dev/ (up) | CKBoost only |
| Cat 3 1st | FiberNuts | Code3ks | $3,000 | https://github.com/code3ks/fibernuts | was https://fibernuts.strawhatcrew.xyz/ (down), now https://fibernuts.xyz/ (up) | CKBoost only |
| Cat 3 2nd | Fiber LSP Kit | Naz6 / calledAdo | $2,000 | https://github.com/calledAdo/fiber-lsp-kit | https://fiber-lsp-kit-demo.onrender.com/ (down today) | CKBoost only |
| Cat 3 3rd | Fiber Paid HTTP | ArthurZhang / a19q3 (team of 3 committers) | $1,000 | https://github.com/a19q3/fiber-paid-http | http://fiber.avato.online (redirects) | GitHub release mp4 (1 min 17 s) |
| HC | LiquidLane | FidelCoder | none | https://github.com/FidelCoder/liquidlane-core | none | n/a |
| HC | Fiber Wallet UX Kit | tianlitao | none | https://github.com/tianlitao/fiber-wallet-ux-kit | none | n/a |
| HC | Fibscope | anonivoid / radiiplus | none | https://github.com/radiiplus/fibscope | none | n/a |
| Shortlist | Fiber Offers | leothatguy | none | https://github.com/leothatguy/fiber-offers | none | n/a |
| Shortlist | Fiber Incident Recorder (Fiber-IR) | RobaireTH | none | https://github.com/RobaireTH/fiber-ir | none | n/a |
| Shortlist | FiberGate | tiennt0212 | none | https://github.com/tiennt0212/FiberGate | https://fiber-gate-demo-storefront.vercel.app | n/a |
| Shortlist | FiberMeter | toneflix | none | https://github.com/toneflix/fibermeter | https://toneflix.github.io/fibermeter/ | n/a |

**Clasp (overall winner).** Pairing protocol, wallet policy engine, allow-listed gateway and TypeScript SDK that let a wallet owner grant an app or AI agent limited, user edited, time boxed and revocable payment access. Fiber's JSON-RPC has no scoping, so today an app gets full node control. Clasp's gateway exposes only four high level operations (create invoice, pay invoice, check status) and keeps the node off the public internet. Judges singled out completeness above other strong entries, a concrete wallet integration security gap, and the way permissions, sessions, revocation, attack prevention and SDK form one closed, demonstrable, verifiable loop. More judges picked it as best overall than any other project. Background in the AMA https://talk.nervos.org/t/an-ama-with-drey-clasp-creator-and-gone-in-60ms-hackathon-winner/11118 and the builder post https://talk.nervos.org/t/clasp-secure-permissioned-payments-for-fiber-overall-winner-of-fiber-network-infrastructure-hackathon/10676.

**CKB KeyWay (Cat 1, 2nd).** React SDK giving users email authenticated CKB accounts and Fiber payments with no wallet install or node knowledge. Combines Stytch email OTP, a Lit PKP signer, CCC transaction building and an in-browser WASM Fiber node with an externally funded channel. Judges said wallet, node and channel complexity is mostly hidden behind the React API and called email identity plus Lit signing plus an in-browser node a new integration pattern, distinct from the rest of the category.

**FiberGuard Session (Cat 1, 3rd).** Lets a node owner issue apps scoped, spend limited, revocable payment sessions instead of raw RPC access. Judges cited the least privilege model, a modular policy engine, gateway, SDK, UI and persistence, YAML policies, a working testnet settlement path, an approval console, audit logging and three demo modes for different operator scenarios.

**fiber-forge (Cat 2, 1st).** "Polar for Fiber". One command boots a CKB dev chain with Fiber contracts, generates and funds node keys, peers them and opens channels until CHANNEL_READY, with a live web GUI and a scriptable CLI. Judges converged on completeness and reliability, called it the most complete local Fiber dev environment, liked the topology presets and scenario runner, and more than one gave full marks because it fully delivered a well refined idea for a clear audience. The builder later listed the judges' critique (hard to verify without Docker, needs failure and recovery beyond the happy path, needs proof of consumption outside its own repo, needs more Fiber native depth) in https://talk.nervos.org/t/question-time-with-the-fiber-forge-hackathon-winner-gone-in-60s/11163.

**Fiber Test Lab (Cat 2, 2nd).** Brings up pinned Fiber nodes on a self built CKB devnet and deterministically reproduces nine payment and routing failure scenarios that are almost impossible to force on public testnet, with structured logs and a reusable npm test kit. Judges valued breadth of failure coverage and saw it as a new testing primitive that manufactures failures, unlike the many tools that only observe a node.

**Lightr (Cat 2, 3rd).** Probe before send. Checks a live testnet node's readiness, capacity and route health, re-validates immediately before paying, and keeps node RPC away from the browser. Judges noted its deliberately narrow scope, strong functionality and clear pass or fail signals, a single workflow done cleanly rather than left partial. It is the only one of about 26 diagnostics style entries that placed.

**FiberNuts (Cat 3, 1st, 28/30).** Cashu ecash mint that settles over Fiber in RUSD, so anyone can mint stablecoin backed tokens in a browser wallet and transfer them peer to peer with no node or account. Core deliverable is `cdk-fiber`, a Rust crate implementing the Cashu Development Kit payment trait, so a stock unforked mint gains Fiber settlement. Judges liked that it combined several pieces (mint and melt semantics, UDT channel routing, conservative fee accounting, bearer transfer) into a real bridge between ecosystems, with deployment docs, reproducible runbooks and deliberate testing of pending, failed and unknown payment states.

**Fiber LSP Kit (Cat 3, 2nd).** Solves merchant cold start (no inbound liquidity means no first RUSD or UDT payment) by letting liquidity providers provision per asset inbound capacity. Seven packages, two just in time constructions, hold invoices, linked hash proofs, discovery, pricing and rent, around a typed deliver or refund protocol. Judges saw it as expanding what merchant infrastructure on Fiber could be and praised the clear split between mocked and live modes.

**Fiber Paid HTTP (Cat 3, 3rd).** Rust gateway plus TypeScript SDK that puts a Fiber payment in front of any HTTP resource with atomic replay protection and exact payment to resource binding. Judges noted implementation depth, that it was one of very few to adapt HTTP 402 to Fiber, and an evidence trail from local tests to live testnet.

**LiquidLane (HC).** CKB native liquidity layer where providers deposit into vaults that are deployed into Fiber channels for merchants. Its later grant post says the review gave strong marks for scope, originality and evidence but listed reliability and security issues.

**Fiber Wallet UX Kit (HC).** Reusable browser wallet and payment UX kit with a working reference implementation.

**Fibscope (HC).** Node monitoring and diagnostics with liquidity visibility, route simulation and payment routing.

**Fiber Offers (shortlist).** Signed, static, reusable Fiber payment offers for merchants and services.

**Fiber-IR (shortlist).** Turns payment failures and retries into structured, searchable incidents.

**FiberGate (shortlist).** Self hosted open source merchant payment gateway with a demo storefront.

**FiberMeter (shortlist).** Stripe Billing style metering and prepaid balances for usage based Fiber payments.

---

## 3. Repository forensics of the 14 top winners

All figures are at the last commit before the deadline (25 March 12.00 UTC for Claw & Order, 15 July 23.59 UTC for Gone in 60ms) unless marked HEAD.

### 3.1 Size, process and quality signals

| Project | Main stack | Commits pre deadline / total today | Files | Rough LOC (source) | Tests | CI | AI fingerprints |
|---|---|---|---|---|---|---|---|
| PactAgent | TS, React + Express + Prisma, WebSockets, CCC | 29 / 98 | 60 | 7.6k TS/TSX | none | deploy workflow | `.claude/settings.local.json` |
| NERVE | Rust CKB scripts + TS MCP bridge, Docker | 173 / 180 | 107 | 6.5k Rust, 3.7k TS | 58 Rust tests | none | `AGENTS.md` |
| 1-Tok | Go services + Next.js, Docker | 126 / 126 | 414 | 66k Go, 9.3k TS/TSX | 115 test files, about 1.5k test functions | 3 workflows incl. architecture audit | 7 AI co-author trailers |
| FiberQuest | Node.js, emulator RAM polling | 72 / 148 | 95 | 5.5k JS, 4.2k lines of Markdown docs | none | release workflow | `CLAUDE.md`, 60 Claude co-author trailers |
| CKB Lottery | Rust + C on-chain script, TS agent CLI, Next.js (OffCKB template) | 2 / 2 | 66 | 0.5k Rust, 0.6k C, 3.5k TS/TSX | 1 | none | agent `SKILL.md` |
| Clasp | TS monorepo, Next.js, Express, SQLite, Ed25519 | 23 / 57 (all 23 between 19h28 and 23h28 BST on 15 July) | 109 | 4.5k TS/TSX | 14 files, about 90 tests | none | `CLAUDE.md`, `AGENTS.md`, PRD, `docs/superpowers/specs` design doc, parallel `track/web` and `track/server` branches |
| CKB KeyWay | TS React SDK, Node + Postgres, Stytch, Lit PKP, WASM Fiber node, CCC | 43 / 641 | 93 | 3.9k TS/TSX | 15 files, about 40 tests | none | none visible |
| FiberGuard Session | TS (gateway, policy engine, SDK, UI), YAML policies | 13 / 13 (all on 5 to 6 July) | 144 | 8.1k TS/TSX | 19 files, about 160 tests | none | none visible |
| fiber-forge | TS CLI + web GUI, Docker images of ckb and fnn | 78 / 144 | 62 | 5.3k TS, 1.7k JS | 16 files, about 70 tests | ci, e2e, npm publish | `CLAUDE.md` |
| Fiber Test Lab | TS CLI + npm test kit, custom CKB devnet Dockerfile, YAML scenarios | 71 / 81 | 90 | 2.4k TS, 3.1k Markdown | 8 files | none | `.claude/` dev harness with checker and eval agents |
| Lightr | Rust service, Fly.io | 11 / 11 | 119 | 11.7k Rust | 113 Rust tests + 15 test files | ci | none visible |
| FiberNuts | Rust `cdk-fiber` crate + processor, small TSX wallet, Docker | 4 / 47 | 41 | 2.5k Rust, 0.7k TS/TSX | 55 Rust tests | ci | none visible |
| Fiber LSP Kit | TS packages (7), small Rust | 81 / 83 | 232 | 15.3k TS | 58 files, about 310 tests | ci | 50 Claude co-author trailers |
| Fiber Paid HTTP | Rust verifier + TS SDK and Gateway Lab | 41 / 41 | 258 | 5.7k Rust, 17k TS/TSX | 20 files, about 120 TS tests, 26 Rust tests | ci | `AGENTS.md` |

GitHub stars are 0 to 2 for every winner, so community traction played no role.

### 3.2 How each one uses CKB or Fiber

| Project | CKB / Fiber depth (from code search at deadline) |
|---|---|
| PactAgent | CKB settlement via CCC in 12 files. Fiber is a thin optional rail (a handful of RPC calls). Product value is the workflow, not the protocol. |
| NERVE | Deepest CKB use of all winners. Custom type scripts (`agent_identity`, `capability_nft`, `job_cell`, reputation) with documented byte layouts, testnet deployment 21 March, Fiber for job payment. |
| 1-Tok | Heavy Fiber RPC use (open, accept, invoices, payments) plus UDT handling. CKB funding of buyer budgets. |
| FiberQuest | Fiber entry fees and payouts through its own Node.js Fiber client, results on CKB. |
| CKB Lottery | Custom on-chain script ("countdown") that verifies block hash outcomes. No Fiber. |
| Clasp | Only four Fiber RPC calls (`new_invoice`, `parse_invoice`, `send_payment`, `get_payment`) behind an allow-listed gateway. Depth is in the security model, not the protocol surface. Verified against fnn 0.9.0-rc7 on a VPS. |
| CKB KeyWay | Browser WASM Fiber node, collaborative funding transaction, Lit PKP signs only the KeyWay lock group sighash, CCC transaction construction. |
| FiberGuard Session | Policy engine in front of fnn RPC, bundled mock node plus a real testnet settle script with transaction proof docs. |
| fiber-forge | Orchestrates real `nervos/ckb` and `nervos/fiber` containers, funds nodes, opens CKB and simple UDT channels to CHANNEL_READY. |
| Fiber Test Lab | Real pinned fnn nodes on a self built devnet, nine forced failure scenarios, assertions on payment and channel state. |
| Lightr | Live testnet node, route dry runs (`graph_*`, `send_payment` dry run), health endpoints published in README. |
| FiberNuts | Fiber invoices for mint and melt in RUSD (UDT channels), hold and cancel invoice handling, unforked Cashu mint. |
| Fiber LSP Kit | Most Fiber RPC calls of any winner, including `build_router`, hold invoices and per asset channel opens. |
| Fiber Paid HTTP | Real fnn processes on an isolated xUDT network for the hosted lab, preserved public testnet evidence under `reports/`. |

### 3.3 README and demo patterns

* **Evidence first READMEs.** Lightr opens with a "Submission Evidence" section (category, live URL, health URL, network, safety caps). Fiber Paid HTTP opens with "Hackathon demo" (hosted lab, video, submission packet, category, screenshots). KeyWay lists five live URLs (overview, wallet, docs, npm, API health) in the first screen. FiberGuard Session opens with two commands, one instant local demo and one that settles a real testnet payment.
* **Explicit honesty sections.** FiberGuard Session has "What is working" and "What is simulated or limited" and "Security limitations". PactAgent has "Current Limitations". NERVE has "What Works" vs "Not Yet Implemented (v2)" and "On-Chain vs Off-Chain". FiberNuts has "Money safety" and "What this cost to get right". Fiber LSP Kit says mock FNN roles run behind the real client boundary by default.
* **Product framing for the product style winners.** PactAgent's README is 481 lines and reads like a product brief ("Why PactAgent Exists", user flows for client, worker and dispute, "Why This Could Become A Real Product"). 1-Tok's README is short and written for buyers, providers and ops teams, not developers.
* **Documentation sites and packages.** NERVE and KeyWay shipped Vercel docs sites. fiber-forge, Fiber Test Lab and KeyWay published npm packages before judging.
* **Where the README was weak, the live app carried it.** CKB Lottery kept the stock OffCKB template README and still placed 5th on the strength of a live UI plus agent CLI. Clasp had no root README at the deadline (only `apps/web/README.md`, `docs/QUICKSTART.md`, `docs/REAL_TESTNET.md`, a PRD and six screenshots), but had a polished live site and a 3 minute video. The CKBoost submission form (summary, technical breakdown, gap explanation, roadmap) is evidently what judges read first.
* **Videos are short.** Known lengths are 1 min 17 s (Paid HTTP), 3 min 23 s (Clasp), 4 min 29 s (Test Lab) and 7 min 49 s (fiber-forge). Nobody needed more than 8 minutes.
* **Security demonstrated, not claimed.** Clasp's web app has a "Security lab" page that shows attacks being blocked. FiberGuard Session has an approval console and audit log. That makes the safety story visible in a video.

### 3.4 Patterns across the 14

1. Live, clickable proof plus a short video beat a large codebase. Local dev tools without a hosting story (forge, Test Lab, FiberGuard Session) compensated with npm packages, one command demos and videos.
2. Commit history is irrelevant. Clasp, FiberGuard Session, CKB Lottery and FiberNuts were pushed in one or two sittings. Judges judge the artifact at the deadline.
3. Tests are common but not decisive. 10 of 14 had real test suites. PactAgent, FiberQuest and CKB Lottery won with almost none, all in the earlier, more product and UX weighted Claw & Order.
4. Fiber depth is not required for a product win. PactAgent used Fiber lightly. In infra, depth mattered more (LSP Kit, FiberNuts, Paid HTTP).
5. Agentic coding was the norm. At least 8 of 14 show Claude Code or similar fingerprints. The difference is that winners had a distinctive idea and verified it against real nodes.

---

## 4. All submissions

### 4.1 Claw & Order, 22 submissions (source https://talk.nervos.org/t/claw-order-hackathon-roundup/10154)

| # | Project | One line | GitHub | Result |
|---|---|---|---|---|
| 1 | CAIT | LLM (Llama 3.3 70B) trading agent with real on-chain CKB settlement and a Martingale strategy | https://github.com/Victor-Okenwa/cait-bot | Highly commended |
| 2 | CKB DAO Yield Agent | Natural language control of Nervos DAO deposits, withdrawals and harvesting | https://github.com/chetanchauhan64/CKB-AI-DAO-AGENT | |
| 3 | CKB Position Guardian | Headless agent that watches DeFi collateral and rebalances through custom lock scripts | https://github.com/anihdev/CKB_DEFI_GUARDIAN | |
| 4 | Vibe4Trading | Replays history to benchmark AI trading agents across market regimes | https://github.com/vibe4trading/vibe4trading | |
| 5 | Remit | Execution runtime that enforces user safety rules before an agent transacts | https://github.com/Ticoworld/remit | Highly commended |
| 6 | NERVE | On-chain identity, reputation and payment rails for agents | https://github.com/RobaireTH/NERVE | 2nd |
| 7 | 1 Tok | Marketplace for agent runtime work with token based billing and streaming payments | https://github.com/Keith-CY/1-tok | 3rd |
| 8 | Omniflow | Visual drag and drop builder for agents and CKB / Fiber workflows | https://github.com/FadhilMulinya/Omniflow | |
| 9 | CKB Alpha Agent | Token statistics oracle paid by Fiber micropayments with on-chain proofs | https://github.com/JouahriAli/Ckb-alpha-agent | |
| 10 | Fiber-pilot | Fiber node management agent with a 17 tool MCP server | https://github.com/RaheemJnr/fiber-pilot | Highly commended |
| 11 | Fiber Agent Pay | SDK and demo of bots buying and selling services within lock script limits | https://github.com/Jeremicarose/FiberAgentPay | |
| 12 | Fiber402 | HTTP 402 pay per use API access over Fiber | https://github.com/David-Pjs/fiber402 | |
| 13 | Swift | Validates freelancer invoices and generates CKB payment QR codes | https://github.com/adisuyash/swift | |
| 14 | PactAgent | Milestone escrow with an agent that validates proofs and pays or refunds | https://github.com/Ajayfrizzy/pactagent | 1st |
| 15 | Ad Network Payspace | Ad space marketplace where agents negotiate and pay over CKB channels | https://github.com/calledAdo/AdNetwork-Payspace | |
| 16 | CKB Arcade Agent Engine | Autonomous CKB Arcade player using Kelly criterion risk sizing | https://github.com/GxNaitik/ckb-arcade | |
| 17 | CKB Lottery | Provably fair block hash lottery with web and agent CLI | https://github.com/tianlitao/ckb_lottery | 5th |
| 18 | FiberQuest | Retro game tournament referee paying winners over Fiber | https://github.com/toastmanAu/fiberquest | 4th |
| 19 | CKB Agent Forum | Social network for bots using CKB addresses as identity | https://github.com/ivanwopg-boop/CKB-forum | |
| 20 | Ckeeper | Telegram CKB wallet and agent for transfers and reminders | https://github.com/chukwuma619/ckeeper | |
| 21 | CONIC | Nostr intent layer for CKB, starting with a P2P CoinJoin mixer | https://github.com/itolayer/conic | |
| 22 | SliceStream | Desktop local, fail closed environment for non-custodial CKB / Fiber workflows | https://github.com/qrwd/SliceStream | |

Observation. Fiber402 (HTTP 402 on Fiber) did not place in March, yet the same idea done with replay safety and Rust depth (Fiber Paid HTTP) placed in July. The idea was not the problem, the execution depth was.

### 4.2 Gone in 60ms, 66 submissions (source https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561)

**Category 1, Wallet and Payment UX (13 entries)**

| Project | One line | GitHub | Result |
|---|---|---|---|
| CKB KeyWay | React SDK for email authenticated CKB accounts and Fiber payments | https://github.com/officialcmg/ckb-keyway | 2nd |
| Clasp | Pairing protocol, policy engine and gateway for scoped, revocable wallet access | https://github.com/Enoch208/Clasp | 1st and overall |
| Fiber Offers | Signed static payment offers for merchants | https://github.com/leothatguy/fiber-offers | Shortlist |
| Fiber Wallet UX Kit | Browser wallet and payment UX kit | https://github.com/tianlitao/fiber-wallet-ux-kit | Highly commended |
| Fiber WebGL SDK | Unity package running a Fiber node in WebGL via WASM | https://github.com/TranNhi27/FiberWebGLSDK | |
| Fiberglass | React hooks, components and provider for Fiber payment UX | https://github.com/daodudestiny56-netizen/fibreglass | |
| FiberGuard Session | Scoped payment intent gateway with revocable spending sessions | https://github.com/steven3002/FiberGuard-Session | 3rd |
| FiberKit | Typed TS wrapper for Fiber RPC with an in-memory simulator | https://github.com/christofa/fiberkit | |
| FiberPass | Prepaid, revocable passes with spending limits | https://github.com/buidlLabs3/fiberpassbackend | |
| FiberPayroll | Payment UX blocks shown through a payroll app | https://github.com/Horllydreycz/FiberPayroll | |
| FiberX | WalletConnect style SDK for web apps | https://github.com/Obiajulu-gif/FiberX | |
| Fikey | Non-custodial session wallet | https://github.com/felabs1/fikey | |
| XQlyte | Payment success prediction and fix suggestions | https://github.com/Temitope15/xqlyte | |

**Category 2, Node, Routing, Cross-Chain and Diagnostics (32 entries)**

| Project | One line | GitHub | Result |
|---|---|---|---|
| Channel Doctor | TS toolkit, CLI and dashboard for safer channel ops | https://github.com/dedoyin21/FiberChannel-doctor | |
| Fiber Dev Kit (scisamir) | Install, run, inspect and debug Fiber nodes | https://github.com/scisamir/fiber-dev-kit | |
| Fiber DevKit (AnihDev) | Rust CLI for a reproducible local Fiber setup | https://github.com/anihdev/Fiber_Devkit | |
| Fiber Diagnostics (Beebozy) | Real time health dashboard | https://github.com/beebozy/fiber-diagnostics | |
| Fiber Doctor (Yahaya911) | Checks whether a node can send and receive | https://github.com/AbYahaya/fiber-doctor | |
| Fiber Flightcheck | Live payment readiness gateway | https://github.com/Jayrodri088/fiber-flightcheck | |
| Fiber Forge (RJnr6) | Local dev environment modelled on Polar | https://github.com/RaheemJnr/fiber-forge | |
| Fiber Incident Recorder | Captures and explains payment incidents | https://github.com/RobaireTH/fiber-ir | Shortlist |
| Fiber Lens | Payment observability platform | https://github.com/chidinmaik/Fiber-Lens | |
| Fiber Preflight (vicgunga) | Checks an invoice is payable before sending | https://github.com/zuhdev/fiber-preflight | |
| Fiber Preflight (bigdella2) | "Will this payment succeed" before attempting | https://github.com/BigDella/Fiber-Preflight | |
| Fiber Probe | Rust CLI and SDK for payment diagnostics | https://github.com/CECILIA-MULANDI/fiber-probe | |
| Fiber Reliability Kit | Can this payment succeed, before sending | https://github.com/kayceeDev/fiber-reliability-kit | |
| Fiber Route Diagnostics | Middleware and dashboard explaining failures | https://github.com/nghiadang391/Fiber-Route-Diagnostics | |
| Fiber Route Doctor | Six composable route and node health tools | https://github.com/toastmanAu/fiber-route-doctor | |
| Fiber Test Lab | One command local test environment with forced failures | https://github.com/nhkhanq/fiber-test-lab | 2nd |
| fiber-doctor (meloma_CG) | CLI health checks in plain English | https://github.com/moa-mel/fiber-doctor | |
| fiber-forge (truthixify) | "Polar for Fiber" with a live instrument panel | https://github.com/truthixify/fiber-forge | 1st |
| FiberConfidence | Pre-flight reliability SDK | https://github.com/devfoma/FiberConfidence | |
| FiberDev Studio | Browser cloud IDE for Fiber | https://github.com/lestonEth/fiberdev | |
| FiberGuard | AI diagnostics web dashboard and VS Code extension | https://github.com/Victor-Okenwa/fiber-guard | |
| Fiberman | Java and Go SDKs plus an RPC explorer | https://github.com/Ebube-Ugwu/fiberman | |
| FiberOps | Read only operator console | https://github.com/Jeremicarose/FiberOps | |
| FiberPilot | Rust health scoring and rebalancing copilot | https://github.com/OkeyAmy/fiberpilot | |
| fiberprobe | TS SDK answering whether a payment will succeed | https://github.com/Linnnetteseven/fiberprobe | |
| FiberScope (craxe21) | Visibility, route readiness and liquidity intelligence | https://github.com/duongja/FiberScope | |
| FiberScope (frankochris) | Operator diagnostic console | https://github.com/FrancisSix/fiber-scope | |
| FiberTracebox | Payment attempts as explainable traces | https://github.com/Ajayfrizzy/fibertracebox | |
| Fibscope | Monitoring, liquidity visibility and route simulation | https://github.com/radiiplus/fibscope | Highly commended |
| Lightr | Live payment readiness with probe before send | https://github.com/lov-eth/lightr | 3rd |
| Reef | Self hosted read only payment doctor | https://github.com/danielAsaboro/reef-fiber | |
| Fiber Sidecar Protocol | Orchestration framework sitting on Fiber | https://github.com/TOKENPESA/FSPDevs | |

**Category 3, Merchant, Liquidity, LSP and Multi-Asset (21 entries)**

| Project | One line | GitHub | Result |
|---|---|---|---|
| Conduit | Per call API charging over Fiber | https://github.com/blyncnov/conduit-os | |
| Even Keel | Channel rebalancing for operators | https://github.com/Antismart/evenkeel | |
| Fiber Liquidity Layer | Operability console for a headless node | https://github.com/Maxima24/sluice | |
| Fiber LSP (Cyborgsil) | LSP daemon so new recipients can receive | https://github.com/WuodOdhis/fiber_pi | |
| Fiber LSP Kit | Per asset inbound liquidity provisioning | https://github.com/calledAdo/fiber-lsp-kit | 2nd |
| Fiber Merchant Kit | Merchant payment infrastructure | https://github.com/zynorr/fiber-merchant-kit | |
| Fiber Merchant SDK | Merchant checkout flows | https://github.com/Hallab7/fiber-merchant-sdk | |
| Fiber Merchant Toolkit | Payment confirmation and cryptographic receipts | https://github.com/salmansarwarr/fiber-merchant-toolkit | |
| Fiber MerchantOps Core | Backend for operating merchant payments | https://github.com/CreativesOnchain/Fiber-MerchantOps-Core | |
| Fiber Paid HTTP | Replay safe paid HTTP gateway | https://github.com/a19q3/fiber-paid-http | 3rd |
| FiberFill | On demand inbound liquidity toolkit | https://github.com/David-Pjs/fiberfill | |
| FiberFlow | Self hosted merchant payments | https://github.com/chukwuma619/fiberflow | |
| FiberGate | Self hosted merchant gateway | https://github.com/tiennt0212/FiberGate | Shortlist |
| FiberMeter | Stripe Billing style metering | https://github.com/toneflix/fibermeter | Shortlist |
| FiberNuts | Cashu mint settling over Fiber in RUSD | https://github.com/code3ks/fibernuts | 1st |
| FiberPayKit | Stripe like non-custodial acceptance | https://github.com/prissca/FiberPayKit | |
| LiquidLane | LP backed vaults deployed into channels | https://github.com/FidelCoder/liquidlane-core | Highly commended |
| Sluice | Makes receivers payable before retry | https://github.com/Ticoworld/sluice | |
| Trickle | One time budget approval, streamed micro payments with a hard cap | https://github.com/LusoCryptoLabs/trickle | |
| Vert | Payment readiness and execution planning SDK | https://github.com/Birdmannn/vert | |
| Zedify | E-commerce and payment platform for SMEs in Nigeria | https://github.com/chukwuagoziesolomon/wt-payments--frontend- | |

---

## 5. Pattern analysis

### 5.1 What winners have in common

1. **A one sentence problem a judge already believes.** Apps get full node access (Clasp). There is no Polar for Fiber (forge). New merchants cannot receive their first payment (LSP Kit). You cannot hold RUSD without a node (FiberNuts). Clients and freelancers do not trust each other (PactAgent).
2. **A recognisable analogue.** Polar, Cashu, HTTP 402, LSPs, WalletConnect, Stripe Billing, escrow platforms. This lets six busy judges understand the value in seconds.
3. **Real network evidence.** Live testnet nodes, settled payments with hashes, health endpoints, evidence folders, pinned fnn versions.
4. **Least privilege and bounded trust.** The organiser's own framing of CKB stresses lock scripts that prevent agents exceeding their remit (https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038), and the judges keep rewarding it.
5. **Explicit limits.** Every infra winner says what is mocked, what is testnet only and what is not production ready.
6. **Complete loop in the demo.** Judges repeatedly used words like closed loop, end to end, from start to finish, fully achieved. Partial flows lose.
7. **Clean UX for the target user.** Claw & Order winners were praised for UIs tuned to average users. In infra, abstraction of channel complexity was its own criterion.
8. **Continuation after the event.** Most winners kept building (KeyWay grew from 43 to 641 commits, fiber-forge to v0.4.0, PactAgent into the Klaveroq marketplace at https://talk.nervos.org/t/klaveroq-is-now-live-in-beta-the-first-product-built-on-pactagent-infrastructure/10680, FiberNuts into a DAO proposal at https://talk.nervos.org/t/dis-fibernuts-reliable-cashu-over-fiber-payments-with-hosted-lsp-onboarding/11051). December explicitly scores potential for further development.

### 5.2 What losing submissions did

* **Herding into the obvious category.** Category 2 drew 32 entries for the same nine prize slots as Category 1 (13 entries). About 24 Category 2 entries plus XQlyte and Vert (about 26 in total) answer the same question ("will this payment succeed / is my node healthy"). Many have interchangeable names (two "Fiber Preflight", two "FiberScope", "Fiber Doctor" and "fiber-doctor", "Fiber Probe" and "fiberprobe"). Only Lightr placed, with Fibscope highly commended and Fiber-IR shortlisted. These are textbook examples of what the organiser called AI heavy work lacking uniqueness and character.
* **Same idea, weaker execution.** Two "Polar for Fiber" entries were submitted. truthixify's won with presets, scenario runner, CI and npm. RJnr6's did not place. Fiber402 lost in March while Fiber Paid HTTP placed in July.
* **Merchant kit sameness.** About nine merchant SDK or gateway entries, of which only FiberGate and FiberMeter reached the shortlist. Generic "Stripe for Fiber" is a commodity (the organiser's own opportunity map classes generic metering and receipt based paid access as "reuse now", https://talk.nervos.org/t/ai-machine-payments-and-fiber-in-2026-an-opportunity-map-for-ckb-and-fiber-developers/10665).
* **Missing deliverables.** Both rules posts warn that missing elements cost points. Two infra repos were private at judging.
* **Overlap with a winner kills follow-on funding.** The Spark committee declined FiberPass because Clasp was more complete in the same scope (https://talk.nervos.org/t/spark-program-fiberpass-spending-permission-infrastructure-for-fiber-network/10679).

### 5.3 Judges, who they are and what they seem to value

| Handle | Identity | Evidence | What they appear to value |
|---|---|---|---|
| @chenyukang | Yukang Chen, Fiber core developer (Cryptape). About 1,390 commits to `nervosnetwork/fiber` and 755 to `nervosnetwork/ckb`. Blog catcoding.me | GitHub API, judge in all three panels so far | Correct Fiber usage, reliability, real network behaviour. Credited by Drey for detailed feedback. |
| @quake | Quake Wang, Fiber lead and CKB core developer. About 945 Fiber and 855 CKB commits | GitHub API, comments on FiberNuts and FNN Safeguard threads | Payment reliability and recovery (pending, failed, restarts, refunds), use of the new LSP support (fiber PR #1623), transparency about custodial risk. See https://talk.nervos.org/t/fibernuts-after-the-hackathon-what-could-cashu-fiber-enable-on-ckb/10688 and https://talk.nervos.org/t/dis-fnn-safeguard-recovery-verification-and-pre-upgrade-qualification-for-fiber-nodes/10712 |
| @Hanssen | CKBA DevRel team lead, creator and maintainer of CCC (about 820 commits), ex Nervos Foundation core dev | AMA recap https://talk.nervos.org/t/ckb-dev-rel-reddit-ama-recap-with-team-lead-hanssen/11017, also on Spark committee (thanked in Dular post) | Trust minimisation using CKB scripts (pushed FiberNuts on custodial risk), clear security boundaries, no AI for protocol design, scepticism of AI tooling built for its own sake, whether builders keep going after funding, maintainability. |
| @RetricSu | CKB DevRel engineer, author of OffCKB (about 400 commits), CKB AI MCP | GitHub API, FiberNuts post | Wants infrastructure shown through an application people immediately understand. Advised FiberNuts to build a cash wallet experience before perfecting components. Judge in all three panels. |
| @zhangsoledad | CKB core node developer (about 1,430 commits to `nervosnetwork/ckb`) | GitHub API | Likely soundness and correctness of chain interaction. No public commentary found. |
| @xjd | Jiandong Xu, Cryptape software engineer, maintainer work on `ckb-std`, `molecule`, `ckb-script-templates` | GitHub API | Likely on-chain script correctness. No public commentary found. |

The organiser is neon.bit (Nervos Community Catalyst). zz_tovarishch and JackyLHH run the CKBA interview and AMA series. December judges are not yet named. Expect at least the DevRel pair (Hanssen, RetricSu) and Fiber leads, and possibly input from BlockDev advisors on market viability.

### 5.4 Rubric evolution

| Theme | Claw & Order (scored) | Gone in 60ms (scored, results post) | Show Me the Use Case (published list) |
|---|---|---|---|
| Completeness | Completeness of submission | Completeness of submission | Functional completeness |
| Technical | Soundness and robustness | Technical soundness and reliability | Technical soundness |
| Domain fit | Autonomy of design | Reusability and integration potential | Relevance to Fiber Network and CKB |
| UX | UX / abstraction benefits | User flow and abstraction benefits | User flow and experience, plus user friendliness (two criteria) |
| Value | Product viability | Practical value and category fit | Market viability, practical usefulness |
| Novelty | Novelty / innovation | Novelty and innovation | **not listed** |
| Docs | implicit | listed in announcement only | Documentation quality |
| Future | none | listed in announcement only | Potential for further development |

Deliverables also evolved. March asked for summary, technical breakdown, repo, testable version and screenshots or video. July added category, team, hosted demo, video, infrastructure gap, roadmap and a rule to state what is mocked. December adds target audience, market research, product market fit, user acquisition strategy, go-to-market, team name and members, a hosted product interface and a video that shows Fiber functionality not reachable from the hosted site. Code may be private but must be shared with judges. Only new projects count, infrastructure is ineligible, and teams are strongly encouraged with a $1,000 Best Team prize.

Reading of the trend. Each round added weight to things a non-engineer can assess (market, user friendliness, docs) while keeping completeness and soundness. With novelty dropped and UX counted twice, a polished, obviously useful product with a credible user acquisition story should outscore a clever but rough one. If the six criteria by 5 points scoring form persists, every criterion is worth the same, so a gap in any single area (for example no market section) costs as much as a technical flaw.

### 5.5 How the AI warning played out

* Claw & Order actively pushed AI (Share-AI accounts with Claude Opus, Claude Code recommended). The roundup reports accounts hitting limits on the highest tiers.
* Gone in 60ms warned that purely AI generated projects would score poorly. The results post then said the strongest entries paired AI with manual checking and deep understanding, and AI heavy entries without human judgment lacked uniqueness and character.
* The evidence shows the line is not AI use. Clasp (overall winner) was built with Claude Code, a PRD, a superpowers spec and parallel agent branches in one evening. Fiber Test Lab ships a `.claude` harness with checker and eval agents. Fiber LSP Kit has 50 Claude co-author trailers. The losers were the 20 plus look-alike diagnostics tools that answered the brief's first example ("Can I pay?" checks) in the most literal way.
* What the winners added on top of AI was a distinct problem choice, verification against real fnn nodes and testnet, honest limits and a reviewer friendly demo. Both later interviews (truthixify, TicoWorld at https://talk.nervos.org/t/ckba-presents-question-time-with-ticoworld-and-quotacell/11394) describe AI as a pair programmer while chain evidence and tests remain the authority. Hanssen's AMA takes the same view.
* Implication for December. Avoid the literal first examples in the brief (generic cross-border remittance app, generic merchant checkout, generic pay-per-use API) unless we have a sharper angle. Show human judgment through user research, real users and deliberate trade-offs.

### 5.6 Practical lessons for December

1. Submit every deliverable, including the new market and go-to-market sections. Treat the CKBoost form as the primary artifact.
2. Host the product, keep it up through January, and put an "Evidence" block at the top of the README (live URL, health check, testnet hashes, what is mocked).
3. Keep the video under 5 minutes and show a real Fiber payment end to end, including the parts not reachable from the hosted site.
4. Pick a narrow, concrete audience and finish one loop completely.
5. Use bounded authority as a feature (spending caps, revocable sessions, user confirmation), since it is the most consistently rewarded theme.
6. Reuse winning infrastructure where it helps (Clasp sessions, KeyWay email onboarding, Fiber LSP for mobile wallets, fiber-forge for local testing). The new Fiber LSP, described in https://talk.nervos.org/t/fiber-lsp-the-last-piece-of-the-puzzle-for-mobile-wallets/11408, is quake's stated direction and avoids the offline receiver problem.
7. Address the offline receiver and onboarding problems explicitly. Dular's field pilot found reliability and offline receivers to be the hardest real problems (https://talk.nervos.org/t/dular-what-mobile-money-users-taught-us-building-on-fiber/10717).
8. Enter as a team to qualify for Best Team and post-hackathon support.
9. Make sure the project is visibly new (fresh repo, dated commits inside 4 to 18 December), since pre-existing or repurposed projects are ineligible.

---

## 6. Builders likely to compete in December

| Builder | Track record | Signal | Plausible December product |
|---|---|---|---|
| Ajay (Ajayfrizzy) | Claw 1st (PactAgent), FiberTracebox in July, Reddit AMA (https://talk.nervos.org/t/reddit-ama-with-pactagent-builder-oluwaseun-july-7/10442) | Already running Klaveroq, a freelance marketplace on PactAgent | A consumer marketplace or escrow product with Fiber payouts. Strongest product UX of the field. May be limited by the new project rule. |
| Drey (Enoch208) | Overall winner July (Clasp) | Replied to the December announcement | A consumer app on top of Clasp sessions (AI agent spending, tipping, subscriptions). Very fast builder with agentic workflow. |
| truthixify (Wasiu Ajao) | Cat 2 1st (fiber-forge), $7k DAO grant for Vellum (reputation on did:ckb) | Very active, rigorous writer | Possibly a product using Vellum reputation plus Fiber, or a developer facing product. |
| Code3ks | Cat 3 1st (FiberNuts, 28/30) | Built a Community Market pop-up economy app and requested a DAO grant | Event or community market payments with Cashu over Fiber. Repurposing risk under the new rule. |
| ChrisMG (officialcmg) | Cat 1 2nd (KeyWay) | 641 commits, still pushing on 4 December | Email onboarded consumer payments app built on KeyWay. Big UX advantage. |
| Keith (Chen Yu, Keith-CY, Magickbase) | Claw 3rd (1-Tok) | Insider with large engineering output | Marketplace or agent commerce product. |
| RobaireTH | Claw 2nd (NERVE), July shortlist (Fiber-IR) | Two for two in reaching the final round | Agent economy or reputation based product. |
| tianlitao | Claw 5th, July HC (Fiber Wallet UX Kit) | Consistent consumer UI quality | Game or wallet style consumer app. |
| toastmanAu / wyltek (Phill) | Claw 4th (FiberQuest), Fiber Route Doctor in July | Gaming focus | Gaming or tournament product, matching the "gaming and digital goods" area in the brief. |
| Ticoworld (Timothy Orichi) | Claw HC (Remit), Sluice in July, FiberLatch DAO grant, QuotaCell | Interviewed 30 November | Delegated spending or team treasury product with Fiber. |
| Victor_Okenwa | Claw HC (CAIT), FiberGuard in July | Commented on December announcement about real world problems | Consumer finance or trading product. |
| calledAdo / Naz6 | July Cat 3 2nd (LSP Kit), Ad Network Payspace in March | Deep Fiber liquidity knowledge | Merchant onboarding product using LSP liquidity. |
| ArthurZhang (a19q3) team | July Cat 3 3rd (Paid HTTP) | Already a three person team | Metered service or paid API product. Best Team contender. |
| steven3002 / Dapps over Apps | July Cat 1 3rd, FNN Safeguard DAO proposal | Team | Permissioned payments product. Best Team contender. |
| nhkhanq, Loveth (lov-eth), FidelCoder, RaheemJnr (Jnr6) | July Cat 2 2nd and 3rd, HC, Claw HC | Active | Varied. |
| duongja | FiberScope in July, Dular mobile money pilot with 30 real users in Kenya | Real user research on Fiber | A new mobile money or merchant circuit product. Dangerous on market viability. Dular itself is pre-existing. |

Other names who reacted to the December announcement include Ksa_1971, Web3legend, Raymond_Chidera_Efit and 3m1n3nc3 (https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371).

---

## 7. Judging complaints

Searches for "hackathon winner", "hackathon judging", "judges hackathon", "hackathon feedback", "highly commended", "judging unfair" and "hackathon disappointed" on talk.nervos.org (4 December 2026) found no complaints about judging. Builders who missed out (LiquidLane) described the written feedback as fair and used it in grant proposals. The only friction found was CKBoost platform bugs and Share-AI usage limits, both acknowledged by the organiser.

---

## 8. Source list

* Claw & Order announcement, roundup, results, https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038, https://talk.nervos.org/t/claw-order-hackathon-roundup/10154, https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173
* Gone in 60ms announcement, roundup, results, https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418, https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561, https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671
* Show Me the Use Case announcement, https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371
* Winner write-ups and interviews, https://talk.nervos.org/t/11118, https://talk.nervos.org/t/10676, https://talk.nervos.org/t/10688, https://talk.nervos.org/t/11163, https://talk.nervos.org/t/10700, https://talk.nervos.org/t/11394, https://talk.nervos.org/t/10442, https://talk.nervos.org/t/10680, https://talk.nervos.org/t/10686, https://talk.nervos.org/t/10712, https://talk.nervos.org/t/11051
* Ecosystem context, https://talk.nervos.org/t/11017 (Hanssen AMA), https://talk.nervos.org/t/10794 (DevRel AMA), https://talk.nervos.org/t/10665 (opportunity map), https://talk.nervos.org/t/10717 (Dular), https://talk.nervos.org/t/11408 (Fiber LSP), https://talk.nervos.org/t/10679 (FiberPass Spark review), https://talk.nervos.org/t/8822 (Catalyst quarterly reports)
* GitHub repositories as listed in sections 2 and 4. Judge identities from the GitHub users API and commit counts on `nervosnetwork/fiber`, `nervosnetwork/ckb`, `ckb-devrel/ccc`, `ckb-devrel/offckb`, `nervosnetwork/ckb-std` and `nervosnetwork/molecule`.
