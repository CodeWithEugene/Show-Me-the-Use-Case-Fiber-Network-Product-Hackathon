# Contract: Scoring map against the nine judging criteria

The nine published criteria, each linked to the evidence that proves it. The live copy with self scores is `docs/8. submission/submission/13-scoring-map.md`, reviewed on 16 December (US7). No weighting is published, so every criterion is treated as equal and none may be weak (`docs/1. all-hackathon-info/02-rules-deliverables-and-judging.md`).

Self scores use 1 to 5, where 5 means a Fiber core engineer would find nothing missing. Any score of 3 or lower needs an owned action before the feature freeze, or a written acceptance of the gap.

| # | Criterion | What judges look for | Primary evidence | Secondary evidence | Owner |
|---|---|---|---|---|---|
| 1 | Functional completeness | One closed loop on testnet, no dead ends, every deliverable present | Video scenes 2 to 6, judge guide run on a fresh profile | CKBoost field map complete, receipts with payment references | P |
| 2 | User flow and experience | A normal person finishes the main job quickly, complexity hidden | Video scene 2 stopwatch, screenshots 02 to 05 | Onboarding time in the snapshot, pilot quotes | W |
| 3 | User friendliness | No crypto words, local currency, plain errors, mobile and accessible | Screenshots on phone (02, 03, 05), paused and failure copy in video | Accessibility pass notes, captions and alt text | W |
| 4 | Relevance to Fiber Network and CKB | Uses what only a payment channel network gives | Video scene 7, `06-technical-breakdown-and-fiber.md` | Hub channel funding transactions on the explorer, hold invoice deposits in scene 3 and 6, routing fee revenue | F |
| 5 | Technical soundness | Pinned versions, guards, failure handling, tests, honest custody | Failure clip in scene 7, test count and CI on the tag | Health output, reconciliation, gateway allow list in the README | F |
| 6 | Market viability | Named audience, evidence of demand, revenue model, distribution | `02-audience-market-pmf-acquisition.md` with interview and pilot data | Deck slides 3, 6, 8, 9 | P |
| 7 | Practical usefulness | Real people used it for a real job | Pilot counts and quotes in the snapshot, scene 1 and 8 | Talk post and pilot tutor feedback | P |
| 8 | Potential for further development | Credible roadmap, funding path, expansion | `07-roadmap-and-go-to-market.md`, deck slide 9 and 10 | Spark and DAO plan in `contracts/operations-and-comms.md` | P |
| 9 | Documentation quality | Evidence first README, deploy steps, architecture, Fiber explanation, mocks stated | README evidence block, run locally time measured by a reviewer | `docs/` folders, runbooks, specs | F and W |

## Memorability checks (for the tally of picks)

These do not map to one criterion but decide first place when several entries score well (`docs/3. what-to-build-research/07-scoring-strategy-and-submission-plan.md`).

| Check | Pass condition |
|---|---|
| A real user on camera | Scene 1 or 8 shows a consenting pilot tutor or student, otherwise the persona Amina labelled "Persona" is used and this check is recorded as an accepted gap (PD-03) |
| The two money moments | Scene 5 (student leaves, tutor keeps every minute) and scene 6 (tutor no-show, deposit released) both present |
| A number judges can repeat | "Keep 100 percent of your rate instead of 67" appears in the video, README and deck |
| Fiber depth core developers respect | Invoice per minute confirmed on the receiver, hold invoices, hub liquidity, pinned version, failure handling all named in scene 7 |
| Not a happy path demo | Failure and recovery shown on camera |
