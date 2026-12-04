# Winner repository forensics

What the 14 top winning repositories from 2026 actually looked like at the deadline. Each repository was checked at its last commit before the deadline, because the organiser forbids edits during judging. Line counts are rough. Source is `docs/_research/notes/C-2026-catalyst-hackathons.md` section 3.

## Size, process and quality

| Project | Main stack | Commits before deadline | Rough source lines | Tests | AI fingerprints |
|---|---|---|---|---|---|
| PactAgent (1st, March) | TypeScript, React, Express, Prisma, WebSockets, CCC | 29 | 7.6k | none | `.claude` settings |
| NERVE (2nd, March) | Rust CKB scripts, TypeScript MCP bridge | 173 | 6.5k Rust, 3.7k TS | 58 Rust tests | `AGENTS.md` |
| 1-Tok (3rd, March) | Go services, Next.js | 126 | 66k Go, 9.3k TS | about 1,500 test functions | AI co-author trailers |
| FiberQuest (4th, March) | Node.js, emulator memory polling | 72 | 5.5k JS | none | `CLAUDE.md`, 60 Claude trailers |
| CKB Lottery (5th, March) | Rust and C on chain script, TS CLI, Next.js template | 2 | 4.6k | 1 | agent `SKILL.md` |
| Clasp (overall, July) | TypeScript monorepo, Next.js, Express, SQLite | 23, all in four hours on deadline day | 4.5k | about 90 | `CLAUDE.md`, `AGENTS.md`, PRD, parallel agent branches |
| CKB KeyWay (July) | TS React SDK, Node, Postgres, email OTP, Lit signer, WASM Fiber node | 43 | 3.9k | about 40 | none visible |
| FiberGuard Session (July) | TypeScript gateway, policy engine, SDK, UI | 13, over two days | 8.1k | about 160 | none visible |
| fiber-forge (July) | TypeScript CLI and web GUI, Docker | 78 | 7k | about 70, with CI and npm publish | `CLAUDE.md` |
| Fiber Test Lab (July) | TypeScript CLI and npm kit, custom devnet | 71 | 2.4k | 8 files | `.claude` harness |
| Lightr (July) | Rust service on Fly.io | 11 | 11.7k | 113 Rust tests | none visible |
| FiberNuts (July) | Rust crate and processor, small TSX wallet | 4 | 3.2k | 55 Rust tests | none visible |
| Fiber LSP Kit (July) | Seven TypeScript packages, small Rust | 81 | 15.3k | about 310 | 50 Claude trailers |
| Fiber Paid HTTP (July) | Rust verifier, TypeScript SDK and gateway lab | 41 | 22.7k | about 146 | `AGENTS.md` |

GitHub stars were 0 to 2 for every winner, so popularity played no part.

## How deeply each used CKB and Fiber

| Project | Depth |
|---|---|
| PactAgent | CKB settlement through CCC. Fiber was a thin optional rail. The value was the workflow |
| NERVE | Deepest CKB use of all. Custom type scripts for identity, capability NFTs, jobs and reputation, deployed to testnet |
| 1-Tok | Heavy Fiber RPC use including UDT handling |
| FiberQuest | Fiber entry fees and payouts through its own Node.js Fiber client |
| CKB Lottery | Custom on chain script, no Fiber |
| Clasp | Only four Fiber RPC calls. The depth was in the security model |
| CKB KeyWay | Browser Fiber node, collaborative funding transaction, Lit signer, CCC |
| FiberGuard Session | Policy engine in front of the node RPC, mock node plus a real testnet settlement script |
| fiber-forge | Orchestrates real CKB and Fiber containers to a ready network |
| Fiber Test Lab | Real pinned nodes and nine forced failure scenarios |
| Lightr | Live testnet node, dry run routes, public health endpoints |
| FiberNuts | Fiber invoices for minting and melting in RUSD, hold and cancel handling |
| Fiber LSP Kit | The widest Fiber RPC use, including hold invoices and per asset channel opens |
| Fiber Paid HTTP | Real nodes on an isolated network plus preserved public testnet evidence |

## README and demo patterns

1. **Evidence first.** Lightr opens with a "Submission Evidence" section (live URL, health URL, network, safety caps). Fiber Paid HTTP opens with "Hackathon demo" (hosted lab, video, submission packet, screenshots). KeyWay lists five live links on the first screen. FiberGuard Session opens with two commands, one instant local demo and one that settles a real testnet payment.
2. **Honesty sections.** "What is working", "What is simulated or limited", "Security limitations", "Current limitations", "What works versus not yet implemented", "Money safety".
3. **Product framing for product entries.** PactAgent's README is 481 lines and reads like a product brief, with "Why PactAgent exists", user flows for each role and "Why this could become a real product".
4. **Docs sites and packages.** NERVE and KeyWay shipped docs sites. fiber-forge, Fiber Test Lab and KeyWay published npm packages before judging.
5. **The live app can carry a weak README.** CKB Lottery kept a template README and Clasp had no root README at the deadline, but both had polished live sites and videos. The CKBoost form answers are what judges read first.
6. **Short videos.** Known lengths were 1 min 17 s, 3 min 23 s, 4 min 29 s and 7 min 49 s. Nobody needed more than 8 minutes.
7. **Show safety, do not just claim it.** Clasp's "Security lab" page and FiberGuard's approval console and audit log made the safety story visible on camera.

## What this tells us

* Live, clickable proof plus a short video beats a big codebase.
* Commit history does not matter, the artifact at the deadline does. That said, for this hackathon "new project" eligibility makes a clean, dated history useful as proof.
* Tests are common among winners (10 of 14) but not decisive for product style entries.
* Deep Fiber use is not required for a product win (PactAgent), but this time "relevance to Fiber Network and CKB" is a named criterion and the judges are Fiber developers, so we should still show at least one feature that only a payment channel network can deliver.
* Agentic coding was normal among winners. The difference was a distinctive idea verified against real nodes.
