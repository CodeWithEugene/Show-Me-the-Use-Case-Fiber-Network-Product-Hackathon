# Submission requirements

Everything the Show Me the Use Case hackathon requires us to submit, where each item lives, and its status. Sources are the official announcement (https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371), the CKBoost campaign page, and the July submission quests as a model for the fields. Our drafts are in the [`submission`](submission/) folder next to this file.

## Hard rules

| Rule | What it means for us |
|---|---|
| Submit through CKBoost only | Campaign https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450 |
| Deadline Friday 18 December 2026, 23:59 UTC, no extensions | 02:59 Saturday in Nairobi. Our target is 18:00 Nairobi time on Friday 18 December |
| Only new projects. Pre-existing or repurposed projects are not eligible | Repository created on or after 4 December, clean history |
| Must be a viable user-facing product. Infrastructure is not eligible | Dakika is a consumer product for tutors and students |
| Code need not be open source but must be privately available to judges | Our licence is MIT. Give judges access either way and test it |
| Plagiarism means disqualification | Attribute every library and pattern we build on (KeyWay, fiber-forge, Clasp style gateway) |
| Functional demo required, proposals alone do not qualify | Hosted app plus video |
| Explain what is fully working and what is mocked or simulated | `submission/08-real-vs-mocked.md` |
| Do not edit the submitted project during judging (July precedent) | Freeze and fork after submitting |
| Registration on CKBoost is required to submit | Register every member with Telegram handle and email |

## Required deliverables

| # | Deliverable (announcement wording) | Our draft | Status |
|---|---|---|---|
| 1 | Project summary | [01-project-summary.md](submission/01-project-summary.md) | Drafted |
| 2 | Target audience, market research, product-market fit and user acquisition strategy | [02-audience-market-pmf-acquisition.md](submission/02-audience-market-pmf-acquisition.md) | Drafted, needs pilot data |
| 3 | Team name and members | [03-team.md](submission/03-team.md) | Needs names |
| 4 | Hosted product interface | [04-hosted-product-and-access.md](submission/04-hosted-product-and-access.md) | Needs URL |
| 5 | Video demonstration | [05-video.md](submission/05-video.md) | Script ready, needs recording |
| 6 | Technical breakdown, including an explanation of how the project uses Fiber | [06-technical-breakdown-and-fiber.md](submission/06-technical-breakdown-and-fiber.md) | Drafted |
| 7 | Future roadmap and go-to-market strategy | [07-roadmap-and-go-to-market.md](submission/07-roadmap-and-go-to-market.md) | Drafted |
| 8 | AI allowance claim, if applicable | [09-ai-allowance-claim.md](submission/09-ai-allowance-claim.md) | Collect receipts |
| extra | Statement of what is working and what is mocked | [08-real-vs-mocked.md](submission/08-real-vs-mocked.md) | Drafted |
| extra | Code access for judges | [04-hosted-product-and-access.md](submission/04-hosted-product-and-access.md) | To do |
| extra | Screenshots (compressed under 80 KB each) | [screenshots/](submission/screenshots/) | To capture |

## Expected CKBoost fields

The submission quest is not yet published. In July it opened at the half way point. Based on the July quests and the December deliverables, expect these fields. Paste ready answers are in [10-ckboost-field-answers.md](submission/10-ckboost-field-answers.md).

| Expected field | Source of our answer |
|---|---|
| Project name and team name | 03 |
| Team members and contacts | 03 |
| Project overview (what it does and who it is for) | 01 |
| What problem does it solve | 01, 02 |
| Target audience and market research | 02 |
| Product market fit evidence | 02 |
| User acquisition strategy | 02, 07 |
| System design (key user and developer flows) | 06 |
| Setup environment (local environment and stack) | 06 |
| Tooling (CKB and Fiber tools, SDKs, scripts used) | 06 |
| Current functionality in detail | 06, 08 |
| What is mocked or simulated | 08 |
| Future functionality, roadmap, go to market | 07 |
| Repository link | 04 |
| Video link | 05 |
| Hosted demo link (must stay live after the hackathon) | 04 |
| Screenshots | screenshots |
| AI allowance claim | 09 |

Check the real quest fields on day 8 (11 December) and update this table and the answers file.

## Judging criteria and where we prove each

| Criterion | Proof in the submission |
|---|---|
| Functional completeness | Hosted app, video scenes 2 to 6, receipts with payment references |
| User flow and experience | Video scenes 2 to 4, screenshots of onboarding and live session |
| Relevance to Fiber Network and CKB | 06 technical breakdown, video scene 7 |
| Technical soundness | 06, tests, failure handling in video scene 5, health endpoint |
| User friendliness | No crypto words, local currency, pilot quotes |
| Market viability | 02 with interviews and pilot data, 07 revenue model |
| Documentation quality | README and the docs folder |
| Practical usefulness | Pilot sessions with real tutors and students |
| Potential for further development | 07 roadmap and funding path |

## CKBoost practicalities

* Draft every answer offline in this folder, then paste. Quest fields have auto filled with old data and lost progress on refresh in the past.
* Images over about 80 KB may fail because data is stored on Nostr relays. Compress, or link to images hosted in the repository.
* Each quest action costs a little testnet CKB. Keep the submitting wallet funded from https://faucet.nervos.org/.
* Answers are exported to a spreadsheet for judges, so use plain, well structured text.
* Queries go to neon@nervos.community or the Build on CKB Telegram group.

## Final checklist (tick on 17 and 18 December)

- [ ] Evidence snapshot taken at freeze, and every number in the README and answers comes from it (spec 016)
- [ ] Scoring map against the nine criteria reviewed (spec 016 contracts)
- [ ] Privacy check, no pilot participant's personal data or payment reference is published
- [ ] `server/scripts/submission-check.sh` passes

- [ ] All members registered on CKBoost
- [ ] Hosted app live and tested from a fresh browser profile
- [ ] Judge demo accounts working
- [ ] Video uploaded, plays logged out, under 5 minutes, captions on
- [ ] Repository access tested from an outside account
- [ ] README evidence block complete (live URL, video, health URL, network and version, example payment references, what is mocked)
- [ ] Every answer pasted from the drafts, re-read on the platform
- [ ] Screenshots under 80 KB each
- [ ] AI allowance receipts attached
- [ ] Submitted before 18:00 Nairobi time on 18 December, confirmation screenshotted
- [ ] Repository tagged `v1.0.0-hackathon` and frozen, work continues in a fork
- [ ] VPS, domain and hosting paid through February 2027
