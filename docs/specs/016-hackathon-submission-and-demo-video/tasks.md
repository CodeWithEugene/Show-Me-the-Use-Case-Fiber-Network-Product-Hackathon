---

description: "Task list for 016 hackathon submission and demo video"
---

# Tasks: Hackathon submission and demo video

**Input**: Design documents from `/specs/016-hackathon-submission-and-demo-video/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: One automated test, for the package check script that gates the submission (constitution IV). Every other deliverable is verified by the quickstart scenarios named in its tasks.

**Organization**: Tasks are grouped by user story. Dates are the target day from `docs/7. build-steps/03-day-by-day-plan.md` (all 2026 unless stated). Roles P, F, W, D are the day plan roles. Under the PD-01 default the entry is solo, so one person holds every role and each review is done by a named outside reviewer.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US13)
- Paths are repository paths. `dakika/` means the continuation repository created in T043

## Path Conventions

- Submission drafts and assets in `docs/8. submission/submission/`
- Root `README.md` for the evidence block
- Code only in `server/scripts/` and `server/test/`, consistent with `server/README.md`
- Public copies of screenshots and the deck in `client/public/submission/`, because the repository is private (PD-02)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The inventory and checklists every asset is tracked against

- [ ] T001 Add the asset inventory table to `docs/8. submission/submission/README.md` with columns from data-model.md `SubmissionAsset.id`, `SubmissionAsset.kind`, `SubmissionAsset.title`, `SubmissionAsset.notes`, `SubmissionAsset.owner`, `SubmissionAsset.reviewer`, `SubmissionAsset.status`, `SubmissionAsset.location`, `SubmissionAsset.verify` and `SubmissionAsset.due`, one row per asset in the plan's source tree (P, 10 Dec)
- [ ] T002 [P] Create `docs/8. submission/submission/14-privacy-and-consent-check.md` with the per asset checks (no secrets, no keys or preimages, no real personal data, consent reference for every person shown or named, no crypto words on user facing frames, no AI attribution) (P, 10 Dec)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The package check, the corrected drafts and the snapshot skeleton that every story depends on

**⚠️ CRITICAL**: No story is marked `verified` until T004 and T005 pass

- [ ] T003 Write `server/test/submission-check.test.ts` per `contracts/submission-check-cli.md`, building a passing and a failing package tree in a temporary folder, and confirm it fails before the script exists (F, 11 Dec)
- [ ] T004 Implement `server/scripts/submission-check.sh` with checks C1 to C7, options `--root` and `--offline`, and exit codes 0, 1, 2 per `contracts/submission-check-cli.md`, using only `grep`, `awk`, `curl` and `sips` or `file`. Validates data-model.md `Screenshot.bytes`, `Screenshot.width_px`, `Screenshot.alt_text`, `EvidenceItem.value` (F, 11 Dec)
- [ ] T005 Add a `submission:check` script to `server/package.json` that runs `./scripts/submission-check.sh`, and run T003 until green (F, 11 Dec)
- [ ] T006 [P] Apply the corrections table in `contracts/ckboost-fields.md` to `docs/8. submission/submission/06-technical-breakdown-and-fiber.md` and `docs/8. submission/submission/10-ckboost-field-answers.md` (pinned stack versions, spike outcomes from `docs/7. build-steps/04-spikes-and-decisions.md`, hosting) (F, 11 Dec)
- [ ] T007 [P] Create `docs/8. submission/submission/11-evidence-snapshot.md` with one row per key of `contracts/readme-evidence-block.md` and data-model.md `EvidenceItem.key`, `EvidenceItem.value`, `EvidenceItem.how_to_verify`, `EvidenceItem.captured_at`, values empty until T028 (P, 11 Dec)

**Checkpoint**: The check runs, drafts match the pinned stack, every story can start

---

## Phase 3: User Story 1 - Complete CKBoost submission, on time (Priority: P1) 🎯 MVP

**Goal**: Every answer pasted from drafts and confirmed by 18:00 Nairobi on 18 December

**Independent Test**: Quickstart Q2 and Q11

- [ ] T008 [US1] Check CKBoost for the submission quests and record every published quest and label in a field map at the top of `docs/8. submission/submission/10-ckboost-field-answers.md`, using data-model.md `CkboostField.quest`, `CkboostField.label`, `CkboostField.source`. Repeat daily until published (P, from 11 Dec)
- [ ] T009 [US1] Draft and get a second teammate's review for every published field not covered by `contracts/ckboost-fields.md`, plus the Category answer, in `docs/8. submission/submission/10-ckboost-field-answers.md` (P, within one working day of T008, no later than 12:00 Nairobi 17 Dec)
- [ ] T010 [US1] If the quests are still unpublished on 15 December, email neon@nervos.community and ask in Build on CKB, with the team lead's approval of the message text, and log the answer in `docs/8. submission/submission/README.md` (P, 15 Dec)
- [ ] T011 [P] [US1] Write a short variant of 600 characters or fewer for every answer longer than 600 characters in `docs/8. submission/submission/10-ckboost-field-answers.md` (data-model.md `CkboostField.short_text`) (P, 16 Dec)
- [ ] T012 [US1] Make every answer paste safe per the field rules (plain text, absolute https links, no tables or emoji) in `docs/8. submission/submission/10-ckboost-field-answers.md` (data-model.md `CkboostField.long_text`, `CkboostField.links`) (P, 16 Dec)
- [ ] T013 [US1] Tick every announcement deliverable plus the real versus mocked statement against its draft in `docs/8. submission/submission-requirements.md` (P, 16 Dec)
- [ ] T014 [US1] Fund the submitting wallet and the backup wallet named under PD-01 (a second wallet of the submitter while solo) to the threshold in `contracts/ckboost-fields.md` from the Pudge faucet, record balances and the check time in `docs/8. submission/submission/README.md` (P and F, 16 Dec, recheck 12:00 Nairobi 18 Dec)
- [ ] T015 [US1] Prepare the organiser fallback email with every link and answer in `docs/8. submission/submission/15-organiser-fallback-email.md`, to send only if CKBoost still fails at 21:00 UTC on 18 December (P, 17 Dec)
- [ ] T016 [US1] Paste field by field from the drafts, re-read each on the platform, tick data-model.md `CkboostField.pasted_check`, send, screenshot the confirmation with the clock and record data-model.md `FreezeRecord.submitted_at` in `docs/8. submission/submission/README.md` (P, 18 Dec 14:00 to 18:00 Nairobi)

**Checkpoint**: Submission confirmed on CKBoost

---

## Phase 4: User Story 2 - Demo video a judge can trust (Priority: P1)

**Goal**: A captioned video of at most 4:45 that shows real Fiber payments, the guarantees, failure recovery and honesty

**Independent Test**: Quickstart Q5

- [ ] T017 [P] [US2] Collect the 015 research participant ids with video consent for every person to appear or be named and record them as data-model.md `VideoCut.consent_refs` in `docs/8. submission/submission/05-video.md` (P, 12 Dec)
- [ ] T018 [P] [US2] Write the final voice over in `docs/8. submission/submission/video/voice-over.md` from `contracts/video-scenes.md`, checking each quoted screen line against the built app, each constant against `docs/specs/constants.md`, the end card against the DR-037 banner sentence, and scene 1 against PD-03 (persona Amina labelled "Persona" unless 015 holds consent) (P and D, 12 Dec)
- [ ] T019 [US2] Rehearse the recording setup from `contracts/video-scenes.md` (profiles, demo accounts, a prepared booking for scene 6, demo mode on, `pnpm smoke` passing) and note gaps in `docs/8. submission/submission/05-video.md` (D and F, 12 Dec)
- [ ] T020 [US2] Record the fallback cut on 13 December, upload it unlisted and link it in `docs/8. submission/submission/05-video.md` (data-model.md `VideoCut.id` = `video-fallback`, `VideoCut.primary_url`) (D, 13 Dec)
- [ ] T021 [P] [US2] Choose no music or one licensed track and record data-model.md `VideoCut.music_track`, `VideoCut.music_licence`, `VideoCut.music_downloaded` in `docs/8. submission/submission/05-video.md` (D, 14 Dec)
- [ ] T022 [US2] Record scenes 1 to 8 and the end card for the final cut per `contracts/video-scenes.md`, including the failure clip and labelled time skip (D and F, 16 Dec)
- [ ] T023 [US2] Edit to at most 285 seconds, burn in captions, export `docs/8. submission/submission/video/dakika-demo.en.srt` (data-model.md `VideoCut.runtime_seconds`, `VideoCut.resolution`, `VideoCut.scenes`, `VideoCut.captions_burned_in`, `VideoCut.caption_file`) (D, 16 Dec)
- [ ] T024 [US2] Upload unlisted with title, description and chapters, upload the SRT, run the playback checks and record data-model.md `VideoCut.primary_url` and `VideoCut.playback_checks` in `docs/8. submission/submission/05-video.md` (D, 16 Dec)
- [ ] T025 [US2] Run the three viewer silent comprehension test from quickstart Q5 and record answers in `docs/8. submission/submission/05-video.md`. If any viewer fails, fix captions or overlays and re-upload before 17 Dec 18:00 Nairobi, else switch to the fallback cut (P, 17 Dec)

**Checkpoint**: Final or fallback video linked and verified

---

## Phase 5: User Story 3 - Evidence first README (Priority: P1)

**Goal**: The README opens with 15 verifiable evidence rows

**Independent Test**: Quickstart Q3

- [ ] T026 [US3] Choose three payment references from demo account sessions only, never pilot sessions (DR-048), on demo account receipts, confirm each on the receipt, send the list to 013 for its reset exemption, and record them in `docs/8. submission/submission/11-evidence-snapshot.md` (data-model.md `EvidenceItem.value` as `PaymentRef`) (F, 15 Dec)
- [ ] T027 [P] [US3] Record the hub node public key and two hub channel funding transaction hashes with explorer links in `docs/8. submission/submission/11-evidence-snapshot.md` (data-model.md `EvidenceItem.value` as `TxHash`, `EvidenceItem.link`) (F, 15 Dec)
- [ ] T028 [US3] Capture the evidence snapshot after the last merge on 17 December (health output, operator metrics, pilot counts, test count, UTC time) in `docs/8. submission/submission/11-evidence-snapshot.md` (data-model.md `EvidenceItem.captured_at`) and copy the same numbers into `01-project-summary.md`, `02-audience-market-pmf-acquisition.md` and `10-ckboost-field-answers.md` (F and P, 17 Dec)
- [ ] T029 [US3] Replace the Evidence section of `README.md` with the evidence block per `contracts/readme-evidence-block.md` (F and W, 15 Dec, numbers refreshed after T028)
- [ ] T030 [US3] Update the rest of `README.md` in the contract's section order with pinned versions, the run locally time measured by a teammate, tests and failure handling, real versus mocked, team and acknowledgements (W, 15 Dec)
- [ ] T031 [US3] Run `server/scripts/submission-check.sh` and fix every C1, C5, C6 and C7 failure in `README.md` (F, 17 Dec and 18 Dec)

**Checkpoint**: Evidence block verifiable by an outsider in under 10 minutes

---

## Phase 6: User Story 4 - Judges get in without help (Priority: P1)

**Goal**: Code readable and judge guide completed with no help on laptop and phone

**Independent Test**: Quickstart Q4

- [ ] T032 [P] [US4] Keep the repository private (PD-02), confirm `LICENSE.md` is MIT, confirm 001's gitleaks job in CI is green on `main`, invite every judge handle the organiser names as a read only collaborator, confirm access with an invited test account, and record handles and acceptance status in `docs/8. submission/submission/04-hosted-product-and-access.md` (F, 16 Dec, re-check on the tag 18 Dec)
- [ ] T033 [US4] Update `docs/8. submission/submission/04-hosted-product-and-access.md` so the hosted demo link points at 013's `/demo-status` judge guide, states the one normal and one private window, or two devices, rule (DR-049), lists the demo accounts as 013 defines them, the health URL, hub key and payment references from the snapshot (P, 16 Dec)
- [ ] T034 [US4] Run quickstart Q4 on a fresh profile with one normal and one private window on a laptop, then with the student on a 360 px phone, record times and issues in `docs/8. submission/submission/04-hosted-product-and-access.md`, and raise blocking issues to 013 before the freeze (P and W, 17 Dec)

**Checkpoint**: A stranger completes the judge guide in under 5 minutes

---

## Phase 7: User Story 5 - Screenshots that upload and explain (Priority: P1)

**Goal**: Ten screenshots under 80 KB with alt text

**Independent Test**: Quickstart Q6

- [ ] T035 [US5] Capture the ten screenshots listed in `contracts/screenshots.md` at the stated routes, states and viewports into `docs/8. submission/submission/screenshots/` (data-model.md `Screenshot.file`, `Screenshot.route`, `Screenshot.state`, `Screenshot.viewport`) (D, 15 Dec)
- [ ] T036 [US5] Resize and compress each with `sips` as specified until under the limit (data-model.md `Screenshot.bytes`, `Screenshot.width_px`) in `docs/8. submission/submission/screenshots/` (D, 15 Dec)
- [ ] T037 [P] [US5] Replace the table in `docs/8. submission/submission/screenshots/README.md` with the final file names and alt text (data-model.md `Screenshot.alt_text`) (D, 15 Dec)
- [ ] T038 [US5] Second teammate review of words and privacy for each image, recorded in `docs/8. submission/submission/14-privacy-and-consent-check.md` (data-model.md `Screenshot.user_facing`, `Screenshot.privacy_ok`) (W, 16 Dec)
- [ ] T039 [US5] Right after T041, list the public URL of each image (data-model.md `Screenshot.public_url`) in the submitter's paste sheet `docs/8. submission/submission/15-organiser-fallback-email.md`, open each in a private window, and use them if an upload fails during T016 (P, 18 Dec)

**Checkpoint**: All images pass C2 to C4 and the privacy review

---

## Phase 8: User Story 6 - Freeze, tag and continue in a new repository (Priority: P1)

**Goal**: The judged artifact is locked and work continues elsewhere

**Independent Test**: Quickstart Q7

- [ ] T040 [US6] On the morning of 17 December run the constitution's gates before the feature freeze (converge pass, `pnpm smoke` on the hosted stack, judge guide on a fresh profile), then at 12:00 Nairobi announce the feature freeze (DR-050 step one) and record data-model.md `FreezeRecord.feature_freeze_at` in `docs/8. submission/submission/README.md` (All, 17 Dec)
- [ ] T041 [US6] On 18 December at about 13:00 Nairobi, after T069 and before T016, tag the deployed commit `v1.0.0-hackathon` and publish the release with the final MP4 attached, per `contracts/operations-and-comms.md` section 2 (data-model.md `FreezeRecord.tag`, `FreezeRecord.tag_commit`, `FreezeRecord.release_url`, `VideoCut.backup_url`) (F, 18 Dec)
- [ ] T042 [US6] Right after the T016 confirmation, add the `hackathon-freeze` ruleset on the submitted repository and confirm a test push is rejected (data-model.md `FreezeRecord.ruleset`) (F, 18 Dec)
- [ ] T043 [US6] Create the new repository `dakika` from the tag and its `next` deployment at `next.dakika.codewitheugene.top` with separate data, secrets, Fiber nodes and Cloudflare Tunnel hostname (DR-050), and record data-model.md `FreezeRecord.continuation_repo` and `FreezeRecord.next_deployment` in `dakika/docs/8. submission/submission/README.md` (F, 18 to 19 Dec)
- [ ] T044 [P] [US6] Create `dakika/ops/outage-log.md` with columns from data-model.md `OutageEntry` (start, end, cause, fix) (F, 19 Dec)

**Checkpoint**: Submitted repository locked, continuation live

---

## Phase 9: User Story 7 - Scoring map (Priority: P2)

**Goal**: Each of the nine criteria proven by two linked evidence items

**Independent Test**: Quickstart Q8

- [ ] T045 [P] [US7] Create `docs/8. submission/submission/13-scoring-map.md` from `contracts/scoring-map.md` with data-model.md `CriterionEvidence.criterion`, `CriterionEvidence.evidence`, `CriterionEvidence.self_score`, `CriterionEvidence.reason` (P, 14 Dec)
- [ ] T046 [US7] Review with the whole team on 16 December, set scores, and record an owned action or written acceptance for every score of 3 or lower (data-model.md `CriterionEvidence.action`, `CriterionEvidence.accepted_gap`) in `docs/8. submission/submission/13-scoring-map.md` (All, 16 Dec)

---

## Phase 10: User Story 8 - Live and watched through judging (Priority: P2)

**Goal**: Hosted product available and organiser answered until 28 February 2027

**Independent Test**: Quickstart Q13

- [ ] T047 [P] [US8] Configure Better Stack monitors for the home page and `/health` at 3 minutes with alerts to two members after 10 minutes, and record the monitor names in `docs/8. submission/submission/README.md` (F, 16 Dec)
- [ ] T048 [P] [US8] Confirm VPS, domain and web hosting are paid through 28 February 2027 and record renewal dates in `docs/8. submission/submission/README.md` (F, 17 Dec)
- [ ] T049 [US8] Create `dakika/ops/judging-log.md` with columns from data-model.md `JudgingCheck.week_of`, `JudgingCheck.uptime_percent`, `JudgingCheck.smoke_passed`, `JudgingCheck.demo_balance_ok`, `JudgingCheck.renewals_ok`, `JudgingCheck.messages_answered` and run quickstart Q13 every Monday from 21 December 2026 to 22 February 2027 (F, weekly)
- [ ] T050 [US8] Set a daily message rota (email, Build on CKB, announcement thread) with a 24 hour reply target in `dakika/ops/judging-log.md` (P, 19 Dec)

---

## Phase 11: User Story 9 - Pitch deck (Priority: P2)

**Goal**: A 10 slide PDF for the advisors and judges

**Independent Test**: Quickstart Q9

- [ ] T051 [US9] Write the slide text, sources and speaker notes in `docs/8. submission/submission/12-pitch-deck.md` per `contracts/pitch-deck-outline.md` (data-model.md `PitchSlide.number`, `PitchSlide.title`, `PitchSlide.message`, `PitchSlide.sources`) (P, 15 Dec, numbers after T028)
- [ ] T052 [US9] Design the deck in Figma with 002 tokens, add alt text, check WCAG AA contrast and export `docs/8. submission/submission/dakika-pitch-deck.pdf` under 5 MB (data-model.md `PitchSlide.alt_texts`) (D, 16 Dec)
- [ ] T053 [US9] Run quickstart Q9 with a non technical reader and record results in `docs/8. submission/submission/12-pitch-deck.md` (P, 17 Dec)

---

## Phase 12: User Story 10 - AI allowance claim (Priority: P2)

**Goal**: A correct, redacted claim of at most $20

**Independent Test**: Quickstart Q10 steps 1 and 2

- [ ] T054 [P] [US10] Collect the AI tooling receipt, redact card, billing and account details, and store it in the team vault (data-model.md `AiAllowanceClaim.receipt_location`, `AiAllowanceClaim.redacted`), never under the repository (P, 16 Dec)
- [ ] T055 [US10] Fill `docs/8. submission/submission/09-ai-allowance-claim.md` with the template in `contracts/operations-and-comms.md` section 4 (data-model.md `AiAllowanceClaim.tool`, `AiAllowanceClaim.period`, `AiAllowanceClaim.receipt_total`, `AiAllowanceClaim.currency`, `AiAllowanceClaim.fx_rate`, `AiAllowanceClaim.claimed_usd`) (P, 16 Dec)

---

## Phase 13: User Story 11 - Best Team evidence (Priority: P2)

**Goal**: Team claims a judge can verify from the repository

**Independent Test**: Quickstart Q10 step 3

- [ ] T056 [P] [US11] Fill members in `docs/8. submission/submission/03-team.md`, using the solo entry by CodeWithEugene with every role documented until PD-01 is decided, (data-model.md `TeamMember.name`, `TeamMember.role`, `TeamMember.responsibilities`, `TeamMember.github`), matching CKBoost registration, with no emails or phone numbers (P, 14 Dec)
- [ ] T057 [US11] At the freeze, count merged pull requests, reviews and decisions per member with `gh` and git, and write the "How we worked" statement in `docs/8. submission/submission/03-team.md` from the template in `contracts/operations-and-comms.md` section 5 (data-model.md `TeamMember.merged_prs`, `TeamMember.reviews_given`, `TeamMember.decisions_recorded`) (P, 17 Dec)

---

## Phase 14: User Story 12 - Post submission communication (Priority: P3)

**Goal**: Two approved posts within 24 hours of confirmation

**Independent Test**: Quickstart Q12

- [ ] T058 [P] [US12] Draft the Nervos Talk post in `dakika/comms/nervos-talk-post.md` per `contracts/operations-and-comms.md` section 6 (data-model.md `CommsPost.channel` = `nervos-talk`, `CommsPost.text_source`) (P, 17 Dec)
- [ ] T059 [P] [US12] Draft the Build on CKB message in `dakika/comms/build-on-ckb-message.md`, five lines or fewer (data-model.md `CommsPost.channel` = `build-on-ckb`, `CommsPost.text_source`) (P, 17 Dec)
- [ ] T060 [US12] Get the team lead's written approval, post both, and record data-model.md `CommsPost.approved_by`, `CommsPost.posted_at`, `CommsPost.url` in `dakika/comms/README.md` (P, 18 to 19 Dec)
- [ ] T061 [US12] Answer replies on both posts within 48 hours during judging, logging them in `dakika/ops/judging-log.md` (P, ongoing)

---

## Phase 15: User Story 13 - Spark, DAO and advice session (Priority: P3, Later)

**Goal**: Funded next steps after results

**Independent Test**: Quickstart Q14

- [ ] T062 [US13] Draft the Spark application in `dakika/funding/spark-application.md` scoped to one roadmap phase 1 milestone within the programme maximum (data-model.md `FundingApplication.programme`, `FundingApplication.milestone`, `FundingApplication.budget_usd`, `FundingApplication.draft_due`), and post it within 14 days of results (P, draft by 15 Jan 2027)
- [ ] T063 [US13] If Dakika places, prepare `dakika/funding/advice-session-pack.md` with the updated deck and three questions per advisor within 7 days of results (P)
- [ ] T064 [US13] Draft the Community Fund DAO discussion post for roadmap phase 2 in `dakika/funding/dao-discussion.md` (data-model.md `FundingApplication.status`) (P and F, by 31 Mar 2027)

---

## Phase 16: Polish & Cross-Cutting Concerns

- [ ] T065 Read every asset against the real versus mocked table from its single source `client/content/demo/real-vs-mocked.ts` as rendered on `/demo-status` (DR-047) and the constitution's honesty rules, fix any overclaim, and tick it in `docs/8. submission/submission/14-privacy-and-consent-check.md` (P, 17 Dec)
- [ ] T066 [P] Check that no commit message, pull request, release note, post or asset carries AI or tool attribution (`git log --format=%B | grep -i -E "co-authored-by|generated with"` returns nothing) and record it in `docs/8. submission/submission/14-privacy-and-consent-check.md` (F, 17 Dec)
- [ ] T067 Final privacy pass over video frames, screenshots, deck and README, with any leaked secret rotated before submission, recorded in `docs/8. submission/submission/14-privacy-and-consent-check.md` (W, 17 Dec)
- [ ] T068 Run quickstart Q1 to Q10 and mark each asset `verified` in `docs/8. submission/submission/README.md` (All, 17 Dec)
- [ ] T069 Tick the final checklist in `docs/8. submission/submission-requirements.md` (P, 18 Dec before 14:00 Nairobi)
- [ ] T070 [US5] Copy the final screenshots to `client/public/submission/screenshots/` and the deck to `client/public/submission/dakika-pitch-deck.pdf`, deploy before T041, and confirm each loads signed out under `https://dakika.codewitheugene.top/submission/` (data-model.md `Screenshot.public_url`) (W, 17 Dec, before the feature freeze)
- [ ] T071 Run a decisions conformance pass over the video, screenshots, deck, README and drafts (DR-037 banner sentence, demo account references only per DR-048, the DR-049 two window rule, DR-050 freeze wording and the `dakika` repository, PD-01 solo team wording, PD-02 private repository wording, PD-03 persona label) and record it in `docs/8. submission/submission/14-privacy-and-consent-check.md` (P, 17 Dec)

---

## Dependencies & Execution Order

### Phase dependencies

- Setup (T001, T002) has no dependencies.
- Foundational (T003 to T007) depends on Setup and blocks the `verified` status of every story.
- Stories depend on other features being live on the hosted stack (007, 008, 009, 012, 013, 015). Content drafting can start before then.
- Polish (T065 to T069, T071) runs on 17 December after the feature freeze and before T016. T070 runs before the feature freeze because it deploys client files.

### Story dependencies

```
T001,T002 ─► T003─►T004─►T005 ─┬─► US5 screenshots ─┐
            T006, T007 ────────┤                    ├─► US3 README ─► US4 judge access ─┐
                               ├─► US2 video ───────┘                                    │
                               ├─► US7 map, US9 deck, US10 AI, US11 team ────────────────┤
                               └─► US1 field drafts ────────────────────────────────────►├─► T040 feature freeze ─► Polish ─► T041 tag and release ─► T016 submit ─► T042 ruleset, T043 fork ─► US12 posts ─► US8 operations ─► US13 funding
```

- US3 needs T026 to T028 numbers and the video and screenshot links from US2 and US5.
- US4 needs US3's evidence block and 013's judge guide.
- T041 (tag and release) runs before T016 so links point at the tag. T042 (ruleset) and T043 (continuation) run after T016.
- US12 and US8 need US6, so they link only to frozen assets and log in the continuation repository.
- US13 needs the results.

### Within each story

- Draft, then second teammate review, then the quickstart scenario, then mark `verified`.

## Parallel Example

```bash
# 15 December, after T007
Task: "T026 choose payment references (F)"
Task: "T027 hub key and channel transactions (F)"
Task: "T035 capture screenshots (D)"
Task: "T051 deck text (P)"
Task: "T030 README body (W)"

# 16 December
Task: "T022 to T024 final video (D)"
Task: "T046 scoring map review (All, 30 minutes)"
Task: "T052 deck design (D, after the video)"
Task: "T054, T055 AI claim (P)"
Task: "T047 monitors (F)"
```

## Implementation Strategy

### MVP first, a submittable package by 13 December

1. Setup and Foundational on 10 and 11 December, alongside day 8 of the build plan (quest check, midpoint review).
2. US1 drafts current, US2 fallback cut on 13 December (day 10), README evidence block with whatever is real that day. If everything after this failed, the team could still submit a complete package.
3. Validate with quickstart Q1 and Q2.

### Incremental delivery, matching the day plan

| Day | Date | 016 work |
|---|---|---|
| 8 | Fri 11 Dec | T003 to T008, quest check |
| 9 | Sat 12 Dec | T017 to T019 |
| 10 | Sun 13 Dec | T020 fallback cut during pilot day 1 |
| 11 | Mon 14 Dec | T021, T045, T056 |
| 12 | Tue 15 Dec | T026, T027, T029, T030, T035 to T037, T051, T010 if needed |
| 13 | Wed 16 Dec | T011 to T014, T022 to T024, T032, T033, T038, T046, T047, T052, T054, T055 |
| 14 | Thu 17 Dec | T070 and the freeze gates in the morning, T040 freeze at 12:00 Nairobi, T028 snapshot, T025, T031, T034, T048, T053, T057 to T059, T065 to T068, T071 |
| 15 | Fri 18 Dec | T069, T014 recheck, T041 tag and release, T039, T016 submit by 18:00 Nairobi, T042, T043, T060 |
| After | 19 Dec to Feb 2027 | T044, T049, T050, T061, then T062 to T064 |

### Parallel team strategy

P owns US1, US7, US10, US11, US12, US13. D owns US2, US5 and the deck design. F owns the script, US3 evidence, US6 and US8. W owns the README body, accessibility checks and T070. Every asset has a reviewer who is not its owner. Under the PD-01 solo default one person holds all four roles and the reviewer is a named outside reviewer.

## Notes

- Tasks marked [P] touch different files and have no unmet dependency.
- No task edits the submitted repository after T041. T042 only adds the ruleset in settings. Later tasks write to `dakika/`.
- Every FR in spec.md maps to at least one task. FR-001 T001 T009, FR-002 T008 T009 T010, FR-003 T012, FR-004 T011, FR-005 T014, FR-006 T016, FR-007 T015, FR-008 T013 T069, FR-009 T018 T022 T023, FR-010 T019 T022 T026 T071, FR-011 T018 T022, FR-012 T022, FR-013 T018 T022 T071, FR-014 T023 T024, FR-015 T021, FR-016 T017 T018, FR-017 T024 T041, FR-018 T020, FR-019 T029 T030, FR-020 T026 T071, FR-021 T007 T028, FR-022 T003 T004 T005 T031, FR-023 T032, FR-024 T033 T034, FR-025 T034, FR-026 T035 T036 T037, FR-027 T038, FR-028 T039 T070, FR-029 T040, FR-030 T041 T042, FR-031 T043, FR-032 T044, FR-033 T045, FR-034 T046, FR-035 T048, FR-036 T047, FR-037 T049, FR-038 T050, FR-039 T051 T052, FR-040 T051, FR-041 T052, FR-042 T055, FR-043 T054, FR-044 T056, FR-045 T057, FR-046 T058 T059 T060, FR-047 T061, FR-048 T062, FR-049 T063, FR-050 T064, FR-051 T006 T065 T071, FR-052 T002 T067, FR-053 T066. T068 runs quickstart Q1 to Q10 and so verifies US1 to US7 and US9 to US11 as a whole.
