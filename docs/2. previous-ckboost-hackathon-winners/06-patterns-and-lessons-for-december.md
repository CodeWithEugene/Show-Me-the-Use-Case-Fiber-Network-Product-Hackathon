# Patterns and lessons for December

What every previous Nervos hackathon says about how to win first place in Show Me the Use Case.

## What winners have in common

1. **A one sentence problem a judge already believes.** "Apps get full control of your node" (Clasp). "There is no Polar for Fiber" (fiber-forge). "New merchants cannot receive their first payment" (Fiber LSP Kit). "You cannot hold RUSD without running a node" (FiberNuts). "Clients and freelancers do not trust each other" (PactAgent).
2. **A recognisable analogue.** Polar, Cashu, HTTP 402, LSPs, WalletConnect, Stripe Billing, escrow platforms. Busy judges understand the value in seconds.
3. **Every deliverable, together.** Repo, hosted demo, short video, clear write up. Completeness has been the first criterion in every rubric since 2021.
4. **One closed loop that works end to end.** Judges keep using words like closed loop, end to end, fully achieved. Partial flows lose.
5. **Real network evidence.** Live testnet nodes, settled payments with hashes, health endpoints, evidence folders, pinned versions.
6. **Bounded authority.** Spending caps, scoped and revocable sessions, AI kept advisory, human control over money. This is the most consistently rewarded theme across 2026 (PactAgent, NERVE, Remit, Clasp, FiberGuard Session).
7. **Honest limits.** "What works", "what is mocked", "what is not production ready".
8. **A UI tuned for the actual user.** Product winners were praised for UIs "fully optimised for average users".
9. **A visible future.** Winners kept building and many got grants. December now scores "potential for further development".

## What losers did

1. **Built the literal first example in the brief.** About 26 of 66 July entries built the same "will this payment succeed" checker, and nine built merchant SDKs. In December the equivalent crowd is already forming around Indonesian remittance, payment links and pay per use AI (see folder 3).
2. **Same idea, shallower execution.** Fiber402 lost in March, a deeper HTTP 402 gateway placed in July. Two "Polar for Fiber" entries competed and only the more complete one won.
3. **Missing deliverables**, which cost points by rule.
4. **Overlapping a winner.** Spark declined FiberPass because Clasp already covered it.
5. **AI output without human judgment**, called out by the organiser as lacking "uniqueness and character".
6. **DeFi copies of Ethereum apps** (2021 to 2022), none of which lasted.

## How the rubric has shifted

| Theme | March 2026 | July 2026 | December 2026 |
|---|---|---|---|
| Completeness | Completeness of submission | Completeness of submission | Functional completeness |
| Technical | Soundness and robustness | Soundness and reliability | Technical soundness |
| Domain fit | Autonomy of design | Reusability and integration | Relevance to Fiber Network and CKB |
| UX | UX and abstraction | User flow and abstraction | User flow and experience, plus user friendliness |
| Value | Product viability | Practical value and category fit | Market viability, plus practical usefulness |
| Novelty | Novelty and innovation | Novelty and innovation | not listed |
| Docs | implicit | in announcement | Documentation quality |
| Future | none | in announcement | Potential for further development |

Each round adds weight to things a non engineer can judge (market, friendliness, docs) while keeping completeness and soundness. Novelty is no longer scored, but crowded ideas still struggle to reach the shortlist because judges compare look alikes directly.

## The December winning formula

1. **Pick a specific audience in a vertical nobody on Fiber occupies**, where the reason for Fiber is obvious (high frequency, tiny, streamed or conditional payments). Avoid the crowded areas listed in folder 3.
2. **Make the Fiber part genuinely Fiber native.** Show at least one thing a card, M-Pesa or a plain on chain transfer cannot do. The judges are the people who wrote Fiber.
3. **Build one closed loop end to end on testnet**, with real payments, failure handling (pending, failed, retry, refund) and a visible safety model (caps, revocation, user confirmation).
4. **Hide every crypto concept from the end user.** No channels, no node words, prices in local currency.
5. **Bring real user evidence.** Interviews or a pilot with real people from the target audience during the two weeks. Neural Er Gou won Best Project in 2025 by running a live test, and the ecosystem is moving toward a "real users" bar.
6. **Write the market answers like a founder.** Named segment, sized market, sourced pain, revenue model, first 1,000 users plan, a licensed partner path, an enterprise or institutional partner for the VC lens.
7. **Ship the complete package.** Evidence first README, hosted app that stays live, a video under 5 minutes, honest mock labels, team entry for Best Team.
8. **Plan the after life.** Name the Spark or DAO step and the pilot partner. This answers "potential for further development" and is what the VC advisors want to see.
