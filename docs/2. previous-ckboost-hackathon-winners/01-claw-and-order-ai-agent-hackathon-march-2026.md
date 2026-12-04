# Claw & Order, CKB AI Agent Hackathon (March 2026)

The first hackathon run by Nervos Community Catalyst on CKBoost. Full forensic notes are in `docs/_research/notes/C-2026-catalyst-hackathons.md`.

## Facts

| Item | Detail |
|---|---|
| Dates | 11 to 25 March 2026 (two weeks) |
| Theme | Autonomous, user authorised AI agents on CKB, using the Cell model and Fiber for micropayments |
| Organiser and sponsor | Nervos Community Catalyst, prizes from the Nervos Foundation |
| Prize pool | $10,000 ($5,000, $2,500, $1,250, $750, $500) |
| Entrants | 25 participants, 22 submissions, all open source |
| Judges | RetricSu, Hanssen, chenyukang |
| Results | 13 April 2026, 19 days after the deadline |
| AI support | Share-AI accounts with Claude Opus were offered. Recommended stack was Claude Code, Claude Opus, the CKB AI MCP server and Playwright |
| Links | Announcement https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-announcement/10038, roundup https://talk.nervos.org/t/claw-order-hackathon-roundup/10154, results https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173 |

## Judging criteria used

1. Completeness (summary, technical explanation, public repo, working demo with visuals)
2. Technical soundness and robustness
3. Autonomy of design
4. UX and abstraction benefits
5. Product viability (clear use case and audience, plausible path to adoption)
6. Novelty and innovation

## Winners

| Place | Project | Builder | Prize | Code | Live |
|---|---|---|---|---|---|
| 1st | PactAgent | Ajay (Oluwaseun Ajao, GitHub Ajayfrizzy) | $5,000 | https://github.com/Ajayfrizzy/pactagent | https://www.pactagent.online/ |
| 2nd | NERVE Agent Marketplace | RobaireTH | $2,500 | https://github.com/RobaireTH/NERVE | https://nerve-docs.vercel.app/ |
| 3rd | 1-Tok | Keith (Chen Yu, Magickbase) | $1,250 | https://github.com/Keith-CY/1-tok | https://1-tok.pro/ |
| 4th | FiberQuest | wyltek (Phill, GitHub toastmanAu) | $750 | https://github.com/toastmanAu/fiberquest | none |
| 5th | CKB Lottery | tianlitao | $500 | https://github.com/tianlitao/ckb_lottery | https://ckb-lottery.pages.dev/ |
| Highly commended | Remit | Ticoworld (Timothy Orichi) | none | https://github.com/Ticoworld/remit | https://remit-one.vercel.app |
| Highly commended | CAIT | Victor_Okenwa | none | https://github.com/Victor-Okenwa/cait-bot | https://cait-bot.vercel.app |
| Highly commended | Fiber-pilot | Jnr6 (RaheemJnr) | none | https://github.com/RaheemJnr/fiber-pilot | none |

## Why each one won

**PactAgent, 1st.** Milestone escrow for remote work. A client creates an agreement, splits payment into milestones and funds it from a CKB wallet. A background agent watches deadlines, reviews proof of work, advances milestones, suggests dispute outcomes and pays out or refunds. Settlement is on CKB with Fiber as an optional faster rail. AI is advisory only, so a human stays in control of releasing money. The judges praised a UI "fully optimised for average users", a complete submission (live product, repo, screenshots and video together), an autonomous lifecycle they called the strongest part, a "thoughtful safety posture" and a "credible operational model". They also spelled out the genuine problem, which is trust gaps, slow approvals and messy disputes in remote milestone work. Notably, Fiber was used only lightly. The product value was the workflow. It has since grown into Klaveroq, a freelance marketplace in beta (https://talk.nervos.org/t/klaveroq-is-now-live-in-beta-the-first-product-built-on-pactagent-infrastructure/10680).

**NERVE, 2nd.** A protocol for coordinating and paying AI agents. Agents get on chain identities, reputation cells and capability NFTs. Spending caps, capability checks and access control are enforced by CKB scripts at consensus level. Agents bid for jobs, get paid over Fiber and earn reputation through a dispute window. It scored very close to first and highest on novelty. Judges praised "real contract code instead of mostly-off-chain logic" and careful safety design.

**1-Tok, 3rd.** A marketplace where buyers post budgeted requests for agent work, providers bid live, and the platform handles award, delivery and settlement in one traceable flow, funded on CKB. Judges cited maturity (about 75,000 lines, many services, a live product) and a UI "perfectly optimised" for its users. A forum user later said they could not see who would use it, which shows that size does not equal product clarity.

**FiberQuest, 4th.** An autonomous referee for retro game tournaments. Players pay an entry fee over Fiber, an agent reads the emulator's memory to score players live, and pays the winner over Fiber automatically. Judges called it "highly original", liked the player UI, and valued proof that Fiber has uses "outside of financial tooling".

**CKB Lottery, 5th.** Players bet on a future CKB block hash, with fairness and payout enforced by an on chain script. It has a web UI for people and a command line interface for AI agents. It placed with only two commits and the untouched template README, because the live UI was intuitive and the trustless model showed off CKB.

**Highly commended.** Remit checks an agent's proposed actions against user rules before sending. CAIT is an LLM trading agent with real on chain trades within user budgets. Fiber-pilot manages a Fiber node through plain language and a 17 tool MCP server.

## All 22 submissions

| Project | One line | Result |
|---|---|---|
| CAIT | LLM trading agent with real CKB settlement | Highly commended |
| CKB DAO Yield Agent | Natural language control of Nervos DAO deposits | |
| CKB Position Guardian | Agent that protects DeFi collateral with lock scripts | |
| Vibe4Trading | Benchmarks AI trading agents on historical data | |
| Remit | Rules engine that checks agent actions before execution | Highly commended |
| NERVE | On chain identity, reputation and payments for agents | 2nd |
| 1-Tok | Marketplace for agent work with streaming payments | 3rd |
| Omniflow | Drag and drop builder for agents and Fiber workflows | |
| CKB Alpha Agent | Token analytics paid by Fiber micropayments | |
| Fiber-pilot | Fiber node management agent with MCP tools | Highly commended |
| Fiber Agent Pay | Bots buying services within lock script limits | |
| Fiber402 | HTTP 402 pay per use API over Fiber | |
| Swift | Validates freelancer invoices and makes payment QR codes | |
| PactAgent | Milestone escrow with an agent that pays or refunds | 1st |
| Ad Network Payspace | Agents negotiate and pay for ad space | |
| CKB Arcade Agent Engine | Agent that plays CKB Arcade with Kelly sizing | |
| CKB Lottery | Provably fair block hash lottery | 5th |
| FiberQuest | Retro tournament referee with Fiber payouts | 4th |
| CKB Agent Forum | A Twitter for bots with CKB identities | |
| Ckeeper | Telegram CKB wallet and reminder agent | |
| CONIC | Nostr intent layer, starting with a CoinJoin mixer | |
| SliceStream | Local fail closed desktop environment for CKB and Fiber | |

GitHub links for all 22 are in `docs/_research/notes/C-2026-catalyst-hackathons.md` section 4.1.

## Lessons from this event

1. **The winner was a product, not a protocol.** PactAgent solved a human problem with a polished UI and a full set of deliverables, and used Fiber lightly. This event is the closest precedent for a product hackathon.
2. **Safety posture is a feature.** Advisory AI, human control over funds, spending caps and rules before execution all scored.
3. **Fiber outside finance is attractive.** FiberQuest placed partly because it showed payments inside a game.
4. **Polish and clarity beat size.** CKB Lottery with two commits placed, while some larger entries did not.
5. **The same idea can lose or win depending on depth.** Fiber402 did not place here, while a deeper HTTP 402 gateway placed in July.
