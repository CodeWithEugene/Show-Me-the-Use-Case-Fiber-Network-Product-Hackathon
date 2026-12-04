# Gone in 60ms, Fiber Network Infrastructure Hackathon (July 2026)

Part 1 of the Fiber builder programme. This December hackathon is Part 2. Full forensic notes are in `docs/_research/notes/C-2026-catalyst-hackathons.md`.

## Facts

| Item | Detail |
|---|---|
| Dates | 1 to 15 July 2026 (two weeks), preparation 25 June to 1 July |
| Theme | Reusable infrastructure that makes Fiber easier to use, integrate, operate or productise |
| Organiser and sponsor | Nervos Community Catalyst, prizes from the CKB Association, support from the Fiber team and DevRel |
| Prize pool | $20,000. Three categories each paid $3,000, $2,000 and $1,000, plus a $2,000 overall bonus |
| Entrants | about 85 registrations, about 100 people, 66 submissions (13 wallet and UX, 32 node and diagnostics, 21 merchant and liquidity), all open source |
| Judges | chenyukang, Hanssen, RetricSu, quake, zhangsoledad, xjd |
| Results | 30 August 2026, 46 days after the deadline |
| Links | Announcement https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418, roundup https://talk.nervos.org/t/gone-in-60ms-fiber-infrastructure-hackathon-roundup/10561, results https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671 |

## How it was judged

Criteria as scored. Completeness of submission. Technical soundness and reliability. Reusability and integration potential. User flow and abstraction benefits. Practical value and category fit. Novelty and innovation. FiberNuts reported a final score of 28 out of 30, which suggests six criteria marked out of five each. Every project received written feedback with marks per criterion.

Process. Each judge scored every entry on a standard rubric. After cross checking, 16 entries were shortlisted. Judges reviewed the 16 again and each submitted winning picks, which were tallied into one ranking.

## Winners

| Prize | Project | Builder | Code | Live or video |
|---|---|---|---|---|
| Overall winner and Category 1 first ($5,000 total) | Clasp | Drey (GitHub Enoch208) | https://github.com/Enoch208/Clasp | https://useclasp.xyz/ and video https://youtu.be/HUzFXqXWo-A (3 min 23 s) |
| Category 1 second ($2,000) | CKB KeyWay | ChrisMG (officialcmg) | https://github.com/officialcmg/ckb-keyway | https://ckb-keyway.vercel.app/ |
| Category 1 third ($1,000) | FiberGuard Session | steven3002 (team Dapps over Apps) | https://github.com/steven3002/FiberGuard-Session | video on Google Drive |
| Category 2 first ($3,000) | fiber-forge | truthixify (Wasiu Ajao) | https://github.com/truthixify/fiber-forge | https://youtu.be/25Nd5sdIAns (7 min 49 s) |
| Category 2 second ($2,000) | Fiber Test Lab | nhkhanq | https://github.com/nhkhanq/fiber-test-lab | https://www.youtube.com/watch?v=_EUwfv8X0xE (4 min 29 s) |
| Category 2 third ($1,000) | Lightr | Loveth (lov-eth) | https://github.com/lov-eth/lightr | https://lightr-mesh-live.fly.dev/ |
| Category 3 first ($3,000) | FiberNuts | Code3ks | https://github.com/code3ks/fibernuts | https://fibernuts.xyz/ |
| Category 3 second ($2,000) | Fiber LSP Kit | Naz6 (calledAdo) | https://github.com/calledAdo/fiber-lsp-kit | demo was down on 4 Dec |
| Category 3 third ($1,000) | Fiber Paid HTTP | ArthurZhang (a19q3, team of three) | https://github.com/a19q3/fiber-paid-http | 1 min 17 s video in the GitHub release |
| Highly commended | LiquidLane | FidelCoder | https://github.com/FidelCoder/liquidlane-core | |
| Highly commended | Fiber Wallet UX Kit | tianlitao | https://github.com/tianlitao/fiber-wallet-ux-kit | |
| Highly commended | Fibscope | anonivoid | https://github.com/radiiplus/fibscope | |
| Shortlisted | Fiber Offers, Fiber Incident Recorder, FiberGate, FiberMeter | various | see roundup | |

## Why each one won

**Clasp, overall winner.** Fiber's node RPC has no way to limit what an app can do, so connecting an app means giving it full control of the wallet. Clasp is a pairing protocol, policy engine, allow listed gateway and TypeScript SDK that lets a wallet owner give an app or AI agent access that is scoped, editable, time boxed and revocable. The gateway exposes only four operations (create invoice, pay invoice, check status) and keeps the node off the internet. Judges called its completeness outstanding and described permissions, sessions, revocation, attack prevention and SDK as one "closed loop" that is "complete, demonstrable, and verifiable". Its web app has a "Security lab" page that shows attacks being blocked, which made the safety story visible in the video. It was committed in a four hour window on deadline day using Claude Code with parallel agent branches.

**CKB KeyWay.** A React SDK that gives users an email login CKB account and Fiber payments, with no wallet install and no node knowledge. It combines email one time passwords, a Lit network signing key, CCC transaction building and an in-browser Fiber node with an externally funded channel. Judges said the wallet, node and channel complexity was largely hidden and called the combination a new integration pattern. It has since grown to 641 commits and is the best onboarding library for December.

**FiberGuard Session.** Spend limited, revocable payment sessions instead of raw node access, with YAML policies, an approval console, audit logs, a real testnet settlement path and three demo modes.

**fiber-forge.** "Polar for Fiber". One command starts a local CKB chain, funds and connects Fiber nodes and opens channels, with a live web GUI and a CLI. Judges called it the most complete local Fiber environment and several gave full marks because it fully achieved a refined idea for a clear audience. Its builder later shared the critique he received, which was that it was hard to verify without Docker, did not go beyond the happy path, lacked proof that others use it, and needed more Fiber native depth.

**Fiber Test Lab.** Reproduces nine payment and routing failures on demand on a local chain. Judges saw it as a new testing primitive because it manufactures failures rather than just observing them.

**Lightr.** Checks whether a payment will succeed before it is sent, using a live testnet node. It was the only one of about 26 near identical "will this payment work" tools to place, because its single workflow was done cleanly and completely.

**FiberNuts.** A Cashu ecash mint that settles over Fiber in RUSD, so anyone can hold and send a stablecoin backed token in a browser with no node. Its core is a Rust crate that plugs into the standard Cashu mint software without forking it. Judges called it a genuine bridge between two ecosystems and praised its runbooks and testing of pending, failed and unknown payment states. Score 28 of 30.

**Fiber LSP Kit.** Lets liquidity providers give new merchants inbound capacity so they can receive their first stablecoin payment. Judges praised its protocol scope and the clean split between mocked and live modes.

**Fiber Paid HTTP.** Puts a Fiber payment in front of any web resource using HTTP 402, with replay protection and exact binding between payment and resource. It was one of the only entries to adapt HTTP 402 to Fiber properly, with evidence from local tests through to live testnet.

## All 66 submissions by category

Category 1, wallet and payment UX (13). CKB KeyWay, Clasp, Fiber Offers, Fiber Wallet UX Kit, Fiber WebGL SDK, Fiberglass, FiberGuard Session, FiberKit, FiberPass, FiberPayroll, FiberX, Fikey, XQlyte.

Category 2, node, routing, cross chain and diagnostics (32). Channel Doctor, Fiber Dev Kit, Fiber DevKit, Fiber Diagnostics, Fiber Doctor, Fiber Flightcheck, Fiber Forge (RJnr6), Fiber Incident Recorder, Fiber Lens, Fiber Preflight (two different teams), Fiber Probe, Fiber Reliability Kit, Fiber Route Diagnostics, Fiber Route Doctor, Fiber Test Lab, fiber-doctor, fiber-forge (truthixify), FiberConfidence, FiberDev Studio, FiberGuard, Fiberman, FiberOps, FiberPilot, fiberprobe, FiberScope (two different teams), FiberTracebox, Fibscope, Lightr, Reef, Fiber Sidecar Protocol.

Category 3, merchant, liquidity, LSP and multi asset (21). Conduit, Even Keel, Fiber Liquidity Layer, Fiber LSP (Cyborgsil), Fiber LSP Kit, Fiber Merchant Kit, Fiber Merchant SDK, Fiber Merchant Toolkit, Fiber MerchantOps Core, Fiber Paid HTTP, FiberFill, FiberFlow, FiberGate, FiberMeter, FiberNuts, FiberPayKit, LiquidLane, Sluice, Trickle, Vert, Zedify.

One liners and GitHub links for every entry are in `docs/_research/notes/C-2026-catalyst-hackathons.md` section 4.2 and the raw roundup `docs/_research/raw/topic-10561.md`.

## Lessons from this event

1. **Herding loses.** About 26 of 66 entries built the same diagnostics tool, many with interchangeable names (two Fiber Preflights, two FiberScopes, Fiber Doctor and fiber-doctor). Only one placed. Around nine merchant SDK or gateway entries competed, and none won. The literal first examples in a brief attract the crowd.
2. **Familiar patterns, adapted well, win.** Polar, Cashu, HTTP 402, LSPs and WalletConnect style sessions were all instantly understandable to judges.
3. **Completeness and a closed loop decide the top spot.** Clasp beat strong rivals on completeness.
4. **Hide complexity.** KeyWay won on hiding wallets, nodes and channels.
5. **Be honest about mocks.** It was praised explicitly.
6. **Bounded authority keeps winning.** Clasp and FiberGuard Session both placed in Category 1.
7. **Post hackathon follow through is real.** KeyWay, fiber-forge and FiberNuts kept building and got grants or DAO interest. Spark declined FiberPass because Clasp already covered the same scope, so overlapping with a winner can block follow on funding.
8. **The organiser flagged AI overuse.** Entries that leaned on AI without human judgment "lacked the uniqueness and character it takes to impress judges". The winners also used AI heavily, so the difference was a distinct idea plus verification against real nodes.
