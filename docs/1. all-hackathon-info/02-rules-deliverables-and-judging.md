# Rules, deliverables and judging

This file covers what we must hand in, the rules that can disqualify us, and how judging has actually worked at this organiser's last two hackathons.

## Rules (verbatim from the campaign)

1. Individuals and teams may enter.
2. Only new projects are eligible for prizes. Pre-existing or repurposed projects are not eligible.
3. Projects must be viable user-facing products. Infrastructure-focused projects are not eligible for this hackathon.
4. Code does not have to be open source, but must be made privately available to the judges.
5. Plagiarism will result in disqualification and loss of prize eligibility.
6. All submissions must be made through CKBoost.
7. There can be no deadline extensions. Submissions added after the deadline without prior permission may be ineligible for prizes.

What the rules mean for us

* "New" means the product must be started inside the window. Using open source libraries (fiber-js, CKB KeyWay, fiber-pay, Clasp patterns) is normal. Re-skinning someone's July submission, or our own older project, is not allowed. Keep the git history clean and starting on or after 4 December so that the history itself proves the project is new.
* "User-facing" is a hard filter. An SDK, a gateway or a dashboard for node operators is out. Whatever we build, the hero of the demo must be a non-developer person doing something they care about.
* The repository can be private. We should still give judges access early and test the access link, since judges review code.

## Deliverables

Each submission must include all of the following. In July, missing items cost points ("Missing deliverables will result in points reduction").

| # | Deliverable | What a winning version looks like |
|---|---|---|
| 1 | Project summary | Two sentences a stranger understands, naming the user, the problem and the outcome |
| 2 | Target audience, market research, product-market fit and user acquisition strategy | A named segment with numbers, sourced pain evidence, real user interviews or survey results gathered during the hackathon, and a concrete first 1,000 users plan |
| 3 | Team name and members | Names, roles and links. Teams matter for the Best Team prize and for post hackathon support |
| 4 | Hosted product interface | A public URL that works without installing anything, kept live after the deadline |
| 5 | Video demonstration | Shows the real product including Fiber payments that may not be visible on the hosted site |
| 6 | Technical breakdown with an explanation of how the project uses Fiber | Architecture diagram, which Fiber features are used and why a card or plain on chain transfer would not work as well |
| 7 | Future roadmap and go-to-market strategy | Phased plan, pricing and revenue model, partners, licensing path |
| 8 | AI allowance claim, if applicable | Receipt for up to $20 of AI tooling |

Two further requirements are stated in the text.

* "Functional demos are required. Written proposals alone will not qualify."
* "Submissions should explain what is fully working and identify any parts that are mocked or simulated." Judges in July praised exactly this honesty (Fiber LSP Kit was commended for a "clear separation between its mocked and live modes").

The announcement also says a publicly hosted interface plus a video is sufficient, and that the video should show Fiber connected functionality that the hosted site may not expose. That is an important concession, because it means we may run the Fiber nodes ourselves and the judges do not need to install anything.

### Expected CKBoost submission fields

The submission quest is not published yet. In July it unlocked at the half way point and asked for the following, which is a good template to draft against now.

* Quest "Share project details" with category, project overview (what it does and for whom), the problem solved, system design (key user and developer flows), setup environment (local environment and stack), tooling (which CKB and Fiber scripts, tools or SDKs), current functionality in detail, and future functionality.
* Quest "Project submission" with a GitHub link, a video link, a hosted demo that "must remain live after the hackathon for judges to test it", and screenshots. The July quest also said "quality and completeness of documentation factors in to scoring. All Github repositories should have a README with instructions for deployment and an explanation of the project".
* For December we should expect extra fields for the market, PMF, acquisition, team, go-to-market, roadmap and AI claim.

Known CKBoost quirks from earlier events. Images over about 80 KB can fail to upload because data is stored on Nostr relays, so compress screenshots or link them. Quest fields sometimes auto fill from earlier quests and progress can be lost on refresh, so draft every answer offline first. Every quest action costs a little testnet CKB, so keep the wallet funded from the Pudge faucet. The organiser exports answers to a spreadsheet for judges, so plain, well structured text reads best.

## Judging criteria for this hackathon

The nine published criteria, grouped by what they really test.

| Group | Criteria | What judges will look for |
|---|---|---|
| Does it work | Functional completeness, Technical soundness | Real Fiber payments on testnet, a closed loop with no dead ends, failure handling, honest labelling of mocks |
| Is it a good product | User flow and experience, User friendliness, Practical usefulness | A normal person can finish the main job quickly, channels and nodes are hidden, the outcome is useful |
| Is it a business | Market viability, Potential for further development | Named audience, evidence of demand, revenue model, distribution, roadmap |
| Is it Fiber | Relevance to Fiber Network and CKB | Uses features only a payment channel network gives (micropayments, streaming, instant finality, hold invoices, privacy, stablecoin channels) |
| Is it explained | Documentation quality | README with deploy steps, architecture, Fiber explanation, market write up |

Compared with the July infrastructure hackathon, these criteria drop reusability, integration potential, maintainability and category fit, and add relevance to Fiber and CKB, user friendliness, market viability and practical usefulness. Roughly half the score is now about product and market. The rest is still engineering quality and Fiber depth.

No weighting has been published. In past events each criterion seems to have been scored on a standard form, so we should assume equal weight and leave no criterion weak.

## How judging has worked before

Both earlier Catalyst hackathons used the same process.

1. Entries were checked for completeness.
2. Every judge scored every entry independently on a standard scoresheet built from the published criteria.
3. Entries that scored well across several judges went to a shortlist (16 of 66 in July).
4. Judges reviewed the shortlist again and each picked winners.
5. The picks were tallied into one ranking.

Judges so far were CKB and Fiber core engineers.

| Event | Judges |
|---|---|
| Claw & Order, March 2026 | RetricSu, Hanssen, chenyukang |
| Gone in 60ms, July 2026 | chenyukang, Hanssen, RetricSu, quake, zhangsoledad, xjd |
| Show Me the Use Case, December 2026 | Not announced. The VC advisors are described as advisory partners, not as judges |

Implications.

* The people scoring us are likely to be Fiber protocol developers. They will read the code and will notice if Fiber is used superficially or incorrectly. chenyukang wrote the official Fiber Chat demo, RetricSu maintains fiber-pay and the hackathon docs, and quake wrote the official game and escrow demos.
* A tally of individual picks rewards a project that several judges each consider best, so consistency across all criteria matters more than one brilliant feature.
* Getting onto the shortlist is the first gate. Completeness and a working hosted demo are what get you there.

## What judges have rewarded and punished in writing

Taken from the July and March results posts and the July winner interview.

Rewarded

* "A level of completeness that stood out", "a single closed loop" that is "complete, demonstrable, and verifiable" (Clasp, overall winner in July).
* Hiding complexity. CKB KeyWay won second because "wallet, node, and channel complexity is largely hidden".
* "Refined a specific idea very well and fully achieved what they set out to build" (fiber-forge). A narrow scope finished beats a wide scope half done (Lightr was praised because the single workflow "was implemented cleanly rather than left partial").
* Testing around pending, failed and unknown payment states, deployment docs and runbooks (FiberNuts).
* "A UI fully optimised for average users" and a "live hosted product, public repository, screenshots, and video all delivered together" (PactAgent, winner in March).
* A "thoughtful safety posture" and a "credible operational model" (PactAgent).
* Showing that Fiber has "genuine applications outside of financial tooling" (FiberQuest).
* Being "a genuine bridge between two ecosystems rather than a Fiber feature grafted on" (FiberNuts).

Punished or criticised

* Leaning on AI without human judgment. The July results said such entries "lacked the uniqueness and character it takes to impress judges", and the July rules warned that "purely AI generated projects are likely to score poorly".
* Demos that are hard to verify. The fiber-forge winner said judges marked it down because verifying needed Docker, because the demo stayed on the happy path, and because they wanted more Fiber specific depth.
* Crowded, look alike ideas. In July about 20 of 66 entries were near identical "can this payment succeed" diagnostic tools, and none of them won except the cleanest one.

## Sources

1. Announcement, https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371
2. July announcement and rules, https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-announcement/10418
3. July results, https://talk.nervos.org/t/gone-in-60ms-fiber-network-infrastructure-hackathon-results/10671
4. March results, https://talk.nervos.org/t/claw-order-ckb-ai-agent-hackathon-results/10173
5. fiber-forge winner interview, https://talk.nervos.org/t/question-time-with-the-fiber-forge-hackathon-winner-gone-in-60s/11163
6. CKBoost testing report, https://talk.nervos.org/t/dis-ckboost-gamified-community-engagement-platform-proposal/8832/31
7. Research notes `docs/_research/notes/A-current-hackathon-sources.md`
