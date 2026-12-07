# Working agreement

How the team works for the two weeks, so the build stays fast, honest and judge ready.

## Source of truth

1. **Docs folders 4 to 6 define the product.** Folder 5 defines the design, folder 6 the acceptance criteria. If the code needs to differ, update the doc in the same pull request.
2. **Fiber nodes define money.** The database mirrors them for display.
3. **The real versus mocked table** (`docs/5. solution/08-real-vs-mocked-and-assumptions.md`) is updated whenever a capability changes status.

## Spec driven flow

The team's standard is to run every feature through GitHub Spec Kit. For this hackathon the docs in folders 4 to 6 are the input, so the flow is quick.

1. Once, from the repo root, `specify init --here --force --integration claude --script sh`, then set the constitution from `docs/5. solution/01-solution-overview.md` (principles) and `docs/6. features/04-non-functional-requirements.md`.
2. `/speckit-specify` with `docs/6. features/02-must-feature-specs.md` as the source, producing `docs/specs/001-dakika-mvp/spec.md`.
3. `/speckit-plan` using `docs/5. solution` as the design, `/speckit-tasks`, then `/speckit-analyze`.
4. `/speckit-implement` in the build order from `docs/6. features/01-feature-list-and-priorities.md`.
5. `/speckit-converge` before the freeze on 17 December.

If Spec Kit slows a two week build, keep the docs as the spec and skip the tooling. The docs are the contract either way.

## Git

* `main` is always deployable. Work on short lived branches named `feat/F09-live-ticks`, `fix/...`, `docs/...`.
* Small pull requests, reviewed by one teammate within a few hours.
* Commit messages in plain English, present tense, saying what changed and why.
* The repository starts on or after 4 December. A clean, dated history helps prove the project is new.
* Never commit secrets (node keys, `.env`, treasury key, preimages). Use `.env.example` with placeholders.

## Definition of done for a feature

1. Every acceptance criterion in folder 6 passes on the hosted testnet deployment.
2. Non trivial logic has a test (session engine, guards, deposit resolution).
3. No crypto words in new interface copy.
4. Real versus mocked table updated if relevant.
5. A 20 second screen capture of the feature working is saved to the team drive for the video.

## Daily rhythm

| Time (Nairobi) | What |
|---|---|
| 09:00 | 15 minute stand up. Yesterday, today, blockers, and the one risk to watch |
| During the day | Build, review, deploy to the hosted environment at least once a day |
| 18:00 | Demo the day's working slice on the hosted site to each other |
| End of day | Update the day's status in `docs/7. build-steps/03-day-by-day-plan.md` (tick boxes) |

## AI use

AI tools are allowed and expected. The organiser warns that entries leaning on AI without human judgment lack "uniqueness and character". Rules for us.

* Every AI written change is read and understood by the person who merges it.
* Fiber behaviour is verified against a real node, never assumed from AI output.
* Keep receipts for the $20 AI allowance claim.
* The product decisions, research and copy stay ours.

## Communication

* Team chat for daily work. Decisions recorded in `docs/7. build-steps/04-spikes-and-decisions.md`.
* Questions to the organiser and Fiber DevRel go through the Build on CKB Telegram group.
