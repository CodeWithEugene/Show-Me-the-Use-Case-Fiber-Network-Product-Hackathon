# Implementation Plan: Hackathon submission and demo video

**Branch**: `016-hackathon-submission-and-demo-video` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/016-hackathon-submission-and-demo-video/spec.md`

## Summary

Package Dakika so judges find, believe and verify it in minutes, and keep that package intact through judging. The work is mostly content and verification, not product code. Drafts in `docs/8. submission/submission/` remain the single source for every CKBoost answer, the root `README.md` gains an evidence first block, the video follows an eight scene contract with burned in captions and a fallback cut, screenshots are compressed with the macOS built in `sips` under 80 KB, a 10 slide deck serves the advice session and judges, and a two step freeze (DR-050, feature freeze at 12:00 Nairobi on 17 December, then tag, release and ruleset at submission, with later work in the new repository `dakika` and its `next` deployment) protects the judged artifact. The repository stays private with judges invited read only (PD-02), so screenshots that must load without a sign in are also copied to `client/public/submission/`. The only code is one shell script, `server/scripts/submission-check.sh`, with a small test, so the checks repeat cheaply on every day from 15 to 18 December. Decisions are in [research.md](research.md).

## Technical Context

**Language/Version**: Bash (macOS and Linux) for `server/scripts/submission-check.sh`. TypeScript 6.0.3 on Node.js 26.14.0 for its test, run by Vitest 5.1.2 as pinned in `docs/specs/README.md`. Everything else is Markdown, video and PDF.

**Primary Dependencies**: None added. The script uses `grep`, `curl`, `awk` and macOS `sips` (or `file` for width on Linux). The secret scan is the gitleaks job that 001 runs in CI. Content tools are the pinned ones, Screen Studio or OBS for recording, Descript for voice over and captions, Figma for the deck and diagrams.

**Storage**: Files in the repository. `docs/8. submission/submission/` for drafts, screenshots, evidence snapshot and deck source. Post submission records live in the continuation repository. Receipts for the AI claim live in the team vault, never in git. No database tables (016 owns `SubmissionAsset`, "tracked in docs, not the database", per `docs/specs/README.md`).

**Testing**: `server/test/submission-check.test.ts` runs the script against a passing and a failing package tree built in a temporary folder at test time. Every other deliverable is verified by the human scenarios in [quickstart.md](quickstart.md).

**Target Platform**: Judges on desktop and phone browsers, GitHub, YouTube and CKBoost (CKB testnet plus Nostr relays). The hosted product is Fiber testnet with fnn 0.10.1.

**Project Type**: Submission package for a web application (`client/` and `server/`).

**Performance Goals**: Judge guide completed in under 5 minutes. Evidence block verified in under 10 minutes. Video at most 4 minutes 45 seconds. Submission check finishes in under 60 seconds.

**Constraints**: Hard deadline 23:59 UTC on 18 December 2026, target 15:00 UTC (18:00 Nairobi). Images under 81,920 bytes. Feature freeze 12:00 Nairobi on 17 December. No edits to the submitted repository or deployment during judging. Hosted product live through 28 February 2027 on Vercel and the VPS behind the Cloudflare Tunnel (DR-040). Repository private with judges invited read only (PD-02). Payment references published only from demo accounts (DR-048). Constants by name from `docs/specs/constants.md` (DR-014). No crypto words in user facing frames. No AI attribution anywhere. Prose without dashes, colons or semicolons as punctuation.

**Scale/Scope**: About 11 CKBoost fields across two or three quests, one video, 10 screenshots, one README block, one 10 slide deck, two community posts, about 10 weekly checks during judging.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | How this feature satisfies it |
|---|---|---|
| I. The four guarantees are invariants | Pass | The video contract shows G1 to G4 on screen with the exact copy from `docs/6. features/03-screens-and-copy.md`. The deck and answers state them in the glossary's words and never overstate them (for example "at most one minute owed", not "zero risk"). |
| II. Fiber correctness over cleverness | Pass | No Fiber RPC is called by this feature. Payment references and channel funding transactions shown to judges come from real fnn 0.10.1 nodes and are verified against receipts and the testnet explorer before listing. Version claims come from the health output in the evidence snapshot. |
| III. Honest by default | Pass | Every asset is checked against the real versus mocked table, whose single source is `client/content/demo/real-vs-mocked.ts` owned by 013 (DR-047, FR-051). The testnet banner wording is the DR-037 sentence. Only demo account payment references are published (DR-048). Demo speed and time skips are labelled on screen. Personas are labelled, and scene 1 uses the persona Amina with a "Persona" label unless 015 holds video consent (PD-03). No partner, licence or traction is claimed that does not exist. User facing frames carry no crypto words. The under the hood scene and the operator screenshot use Fiber terms because they are for judges, which the constitution's user facing rule allows. |
| IV. Smallest complete change, tested where it matters | Pass | One script, no new dependency, in the existing `server/scripts/` folder beside 001's smoke test (`pnpm smoke`). One small test because the script gates the submission. No money, state machine, guard, auth or webhook code is added, so no further tests are required. |
| V. Accessible, mobile first, fast | Pass | Burned in captions plus SRT, alt text on every screenshot and deck image, deck text contrast at WCAG AA, judge guide tested at 360 px, video available at 720p for slow networks. |
| VI. Secure and private by design | Pass | Privacy checklist on every asset (no secrets, no personal data without consent), private repository with read only judge invitations and the gitleaks scan in CI (PD-02), consent for anyone on camera traced to 015, AI receipt redacted and kept out of git, leaked secrets rotated before submission, posts approved before publishing. |
| VII. Documentation is the contract | Pass | The drafts and contracts in this folder define every deliverable. The freeze gate in the constitution (converge pass, smoke test, judge guide on a fresh profile) is a task in this plan. Decisions that change behaviour go to `docs/7. build-steps/04-spikes-and-decisions.md`. |

Re-check after Phase 1 design. All seven still pass. The contracts add no new runtime component.

## Project Structure

### Documentation (this feature)

```text
docs/specs/016-hackathon-submission-and-demo-video/
├── plan.md                         this file
├── research.md                     decisions R1 to R28
├── data-model.md                   asset inventory as entities
├── quickstart.md                   validation scenarios
├── contracts/
│   ├── ckboost-fields.md           CKBoost field contract
│   ├── readme-evidence-block.md    README evidence block contract
│   ├── video-scenes.md             video scene contract, shot list, voice over and captions
│   ├── screenshots.md              screenshot spec
│   ├── pitch-deck-outline.md       10 slide deck outline
│   ├── scoring-map.md              nine criteria to evidence map
│   ├── operations-and-comms.md     freeze, judging operations, posts and funding follow up
│   └── submission-check-cli.md     interface of the package check script
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
README.md                                         evidence block (FR-019 to FR-022)
docs/8. submission/
├── submission-requirements.md                    final checklist, criteria table
└── submission/
    ├── 01-project-summary.md ... 10-ckboost-field-answers.md   existing drafts, completed here
    ├── 11-evidence-snapshot.md                   new, captured at the freeze
    ├── 12-pitch-deck.md                          new, deck text source
    ├── 13-scoring-map.md                         new, live copy of the scoring map
    ├── 14-privacy-and-consent-check.md           new, per asset privacy check
    ├── dakika-pitch-deck.pdf                     new, exported deck
    ├── video/dakika-demo.en.srt                  new, caption file
    ├── video/voice-over.md                       new, final voice over script
    └── screenshots/01-home.jpg ... 10-architecture.png, README.md with alt text
client/public/submission/                         new, copies of the screenshots and the deck PDF, served publicly on the hosted site
server/
├── scripts/submission-check.sh                   new, package checks
└── test/
    └── submission-check.test.ts                  new, builds pass and fail trees in a temp folder
```

Continuation repository `dakika` (created at the freeze) holds `ops/judging-log.md`, `ops/outage-log.md`, `funding/spark-application.md`, `funding/dao-discussion.md` and `funding/advice-session-pack.md`.

**Structure Decision**: The deliverables are documents and media, so they live where the submission drafts already are (`docs/8. submission/`) and in the root README, which this feature owns as the package's front page. Code is limited to one script in the existing `server/scripts/` folder and its test in `server/test/`, matching `server/README.md`. The only `client/` change is static copies of the screenshots and deck under `client/public/submission/`, needed because raw URLs of a private repository require a sign in. The judge guide and `/demo-status` page belong to 013 and are verified, not edited. Editing `docs/8. submission/` and `README.md` happens during implementation, not during spec authoring, so the authoring rule against editing `docs/` is respected.

## Cross feature dependencies

| Needs from | What | Used by |
|---|---|---|
| 002 | Brand colours, fonts, logo for overlays and deck | US2, US9 |
| 003 | Marketing pages for screenshot 01 and the video end card | US2, US5 |
| 007, 008, 009 | Working sessions, deposits and receipts on the hosted stack | US2, US3, US4 |
| 012 | Public health endpoint and operator metrics for the evidence snapshot | US3, US8 |
| 013 | Judge guide with the two window instruction (DR-049), demo accounts, demo speed, demo status page, the real versus mocked source `client/content/demo/real-vs-mocked.ts` (DR-047), and a reset that never deletes the demo receipts listed as evidence (DR-048) | US3, US4 |
| 015 | Pilot metrics and consent records for footage and quotes | US2, US3, US9 |
| 001 | `pnpm smoke` (`server/scripts/smoke.ts`), the gitleaks secret scan in CI, the uptime monitor | US4, US6, US8 |
| 003 | Static files under `client/public/submission/` served from the marketing host without a route | US5 |

## Complexity Tracking

No constitution violations. The table records one deliberate choice outside the usual `client/` and `server/` code paths.

| Choice | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Deliverables in `docs/8. submission/` and root `README.md` rather than code folders | The submission package is content, and the drafts already live there | Moving them into `client/` or `server/` would mix judge facing documents with product code |
| Public copies of screenshots and the deck in `client/public/submission/` | The repository is private (PD-02), so raw GitHub URLs need a sign in and cannot replace a failed CKBoost upload | Linking raw repository URLs would fail for the organiser and for Nostr relays, and an image host would add a third party |
