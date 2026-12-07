# Feature Specification: Hackathon submission and demo video

**Feature Branch**: `016-hackathon-submission-and-demo-video`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "The complete hackathon submission package for Dakika, built to win first place at the Show Me the Use Case Fiber Network Product Hackathon (deadline 23:59 UTC on Friday 18 December 2026). Covers the demo video under 5 minutes (shot list, voice over, captions, music licensing, recording setup, fallback, upload checks), screenshots under 80 KB with alt text, the README evidence block, the CKBoost submission (fields, paste ready answers, image limits, wallet funding, submission by 18:00 Nairobi on 18 December), judge access (repository, demo accounts, judge guide), a 10 slide pitch deck for the VC advice session and judges, the AI allowance claim, Best Team evidence, the scoring map against the 9 judging criteria, freeze, tag and fork, post submission communication, results period operations through January 2027, and the Spark and Community Fund DAO follow up."

## User Scenarios & Testing *(mandatory)*

Feature 016 owns the package judges see, not the product itself. Every other feature produces something that works. This feature makes sure judges find it, believe it and can verify it in minutes, and that nothing true is left unsaid and nothing untrue is said. Its acceptance criteria are written as a judge would apply them, because the judges (expected to be Fiber and CKB core engineers, see `docs/2. previous-ckboost-hackathon-winners/05-judges-and-likely-competitors.md`) score every entry on a standard sheet built from nine published criteria, shortlist on completeness first, and then pick winners by tally.

Times are given in UTC and in Nairobi time (UTC+3). The hard deadline is 23:59 UTC on Friday 18 December 2026, which is 02:59 on Saturday 19 December in Nairobi. Our target is 18:00 Nairobi (15:00 UTC) on Friday 18 December.

Constants such as `DEMO_TICK_SECONDS`, `DEMO_NO_SHOW_GRACE_MINUTES`, `DEPOSIT_MINUTES`, `PRESENCE_TIMEOUT_SECONDS` and `HUB_FEE_PPM` are referenced by name from the constants registry [`docs/specs/constants.md`](../constants.md) (DR-014) and never restated with other values.

The actors are the **judge** (scores the entry), the **organiser** (checks completeness, exports answers, runs comms), the **VC advisor** (BRI Ventures and MDI Ventures, meets prizewinners), and the **submitter** (the team member who owns the CKBoost submission, role P in `docs/7. build-steps/03-day-by-day-plan.md`). Roles F (Fiber and backend), W (web) and D (design and video) produce and verify assets. Until PD-01 in `docs/specs/decisions.md` is decided, the entry is solo by CodeWithEugene, who holds every role, and the roles stay documented so a later teammate can take one over. Wherever this feature asks for a second person to review, a solo entry uses an outside reviewer who did not author the asset and is named in the inventory.

Hackathon scope. Stories 1 to 12 are in hackathon scope (MVP), because they are done by 18 December or are the obligations that follow it directly. Story 13 is Later (January to June 2027), specified now so the follow through is planned.

### User Story 1 - Complete CKBoost submission, on time (Priority: P1)

The submitter pastes every answer from the offline drafts into the CKBoost submission quests, attaches links and images that load, and confirms the submission by 18:00 Nairobi on 18 December, with a funded wallet and a screenshot of the confirmation. The organiser's completeness check finds every required deliverable present, and the exported spreadsheet reads cleanly.

**Why this priority**: Without a complete, confirmed submission nothing else scores. Missing deliverables cost points by rule, and completeness is the first gate to the shortlist.

**Independent Test**: A teammate who did not draft the answers opens the confirmed submission on CKBoost from a fresh browser profile and ticks every required deliverable from `docs/8. submission/submission-requirements.md` against what is visible on the platform.

**Acceptance Scenarios**:

1. **Given** the submission quest is published, **When** the submitter compares its fields with the field contract, **Then** every published field is mapped to one draft answer and any unmapped field is drafted and reviewed before 17 December 12:00 Nairobi.
2. **Given** all drafts are final, **When** the submitter pastes each answer, **Then** the text on the platform matches the draft exactly, with no placeholder tokens, no markdown tables and absolute links only.
3. **Given** the submitting wallet, **When** it is checked on 16 December, **Then** it holds at least the funding threshold in the field contract and the backup wallet named under PD-01 is funded as well.
4. **Given** a screenshot upload is rejected or stalls, **When** the submitter retries once and it fails again, **Then** the submitter pastes the repository hosted link to the same image instead and moves on.
5. **Given** the submission is sent, **When** CKBoost shows the confirmation, **Then** the submitter screenshots it with the visible clock, saves it in the continuation repository, and the time is no later than 18:00 Nairobi (15:00 UTC) on 18 December.
6. **Given** CKBoost is unavailable at the target time, **When** it is still unavailable at 21:00 UTC, **Then** the submitter emails the organiser all links and answers with a timestamp and keeps retrying the platform until 23:30 UTC.

---

### User Story 2 - Demo video a judge can trust in under five minutes (Priority: P1)

A judge watches one unlisted video, with or without sound, and sees a real tutor get paid every minute by a real student over Fiber, a student leave and payments stop, a tutor no-show release the deposit, a payment failure recover, and what runs under the hood, including what is mocked, then the pilot evidence, the business and the team.

**Why this priority**: The rules require a video and accept a hosted interface plus video as sufficient. The video is the only place judges see Fiber activity that the hosted site does not expose, and it is what they remember when they tally picks.

**Independent Test**: Three people outside the team watch the video once with sound off. Each can then state who the user is, what problem is solved, why Fiber is needed, and one thing that is mocked.

**Acceptance Scenarios**:

1. **Given** the final cut, **When** its length is measured, **Then** it runs no longer than 4 minutes 45 seconds, and every scene in the video scene contract appears in order.
2. **Given** a viewer with sound off, **When** they watch any scene, **Then** burned in captions show every spoken line and on screen labels explain each money moment.
3. **Given** the live session scene, **When** it plays, **Then** the minute counter visibly advances at demo speed, the "Demo speed" label is on screen, and at least three receipt lines with payment references appear.
4. **Given** the guarantees scenes, **When** they play, **Then** the student leaving pauses payments within one tick and the tutor keeps every paid minute (G1, G2), the tutor no-show releases the deposit (G3), and the tutor sees the full rate (G4).
5. **Given** the under the hood scene, **When** it plays, **Then** it names fnn 0.10.1, the hub, one invoice per minute, hold invoice deposits and the hub routing fee, and states in one sentence what is mocked.
6. **Given** the uploaded video, **When** it is opened from a logged out private window on a laptop and on a phone, **Then** it plays, shows as unlisted, carries no copyright claim that blocks playback, and the backup copy attached to the release also plays for a judge account with read access to the repository.
7. **Given** the final recording fails or is not ready by 17 December 18:00 Nairobi, **When** the team decides, **Then** the fallback video recorded on 13 December is uploaded and linked instead, with no other change to the package.

---

### User Story 3 - Evidence first README (Priority: P1)

A judge opening the repository sees, on the first screen, the live app, the judge guide, the video, the health endpoint, the network and version, the hub identity, real payment references and what is mocked, each one clickable and each one checkable.

**Why this priority**: Documentation quality is a scored criterion, the July quest stated that documentation quality factors into scoring, and evidence first READMEs were a shared pattern among winners.

**Independent Test**: A reviewer outside the team follows every link in the evidence block from a fresh browser profile within 10 minutes and confirms each row against the README evidence block contract.

**Acceptance Scenarios**:

1. **Given** the README on the submission tag, **When** it renders on GitHub, **Then** the evidence block is the first section after the tagline and contains every required row of the evidence block contract.
2. **Given** each listed payment reference, **When** a judge signs in as the demo tutor or opens the demo status page, **Then** the same reference appears on a receipt there. Only references from demo account sessions are listed, never a pilot reference (DR-048).
3. **Given** the hub channel funding transaction listed, **When** a judge opens its testnet explorer link, **Then** the transaction exists on CKB testnet.
4. **Given** the pilot headline numbers, **When** a judge compares them with the evidence snapshot saved at freeze, **Then** they match exactly.
5. **Given** the README, **When** it is searched for placeholder tokens or "coming soon", **Then** none are found.

---

### User Story 4 - Judges get in without help (Priority: P1)

A judge can read the code, sign in to the hosted product as a demo tutor and a demo student, and complete the two minute judge guide without installing anything or asking us.

**Why this priority**: Hard to verify demos were marked down in July. Code must be available to judges, and the hosted app is a required deliverable that must stay live after the hackathon.

**Independent Test**: On 17 December a reviewer on a fresh browser profile, signed in to GitHub only as a test account invited read only the way judges are, follows only the links in the submission, reads the repository, opens both demo accounts in one normal and one private window, and completes the judge guide in under 5 minutes.

**Acceptance Scenarios**:

1. **Given** the repository is private (PD-02), **When** each judge handle the organiser names is invited as a read only collaborator, **Then** every invitation is accepted or chased with the organiser before submission, a test account invited the same way confirms read access, and the secret scan (gitleaks) in CI is green on the submission tag.
2. **Given** the submission's hosted demo field, **When** a judge follows it, **Then** it lands on the judge guide with the demo accounts and how to sign in, as defined by 013.
3. **Given** the judge guide, **When** it is followed step by step, **Then** the judge opens the demo tutor in one normal window and the demo student in one private window or on a second device (DR-049), a session starts, at least two minutes are paid at demo speed, a pause is seen after closing the student window, and a receipt with payment references opens.
4. **Given** a judge on a phone, **When** they open the hosted demo, **Then** the judge guide is readable and the demo student flow works at 360 px wide.

---

### User Story 5 - Screenshots that upload and explain (Priority: P1)

The submission carries a set of screenshots, each under 80 KB, each with alt text, that tell the product story without the video.

**Why this priority**: Screenshots are a field of the submission quest. Images over about 80 KB have failed on CKBoost because data lives on Nostr relays.

**Independent Test**: The screenshot check reports every file under 80 KB, and a reviewer reading only the screenshots and their alt text can describe the session flow and the deposit.

**Acceptance Scenarios**:

1. **Given** the screenshot folder, **When** the size check runs, **Then** every file is under 80 KB (81,920 bytes) and at least 1,200 px wide.
2. **Given** each screenshot, **When** its alt text is read, **Then** it describes what the screen shows and the state, in plain words, in 125 characters or fewer.
3. **Given** user facing screenshots, **When** they are reviewed, **Then** no crypto vocabulary, real personal data, secrets or browser extensions are visible.
4. **Given** every screenshot, **When** it is opened from its repository URL, **Then** it loads, so it can replace an upload that fails.

---

### User Story 6 - Freeze, tag and continue in a new repository (Priority: P1)

After submission the submitted repository and deployment stay exactly as judged, and the team keeps building elsewhere without risking a points reduction.

**Why this priority**: The organiser warned in July that edits during judging "may result in a points reduction or ineligibility". The constitution requires the freeze.

**Independent Test**: On 19 December, `main` of the submitted repository points at the submission tag, the ruleset rejects a test push, and the continuation repository `dakika` and its separate `next` deployment exist.

**Acceptance Scenarios**:

1. **Given** the feature freeze at 12:00 Nairobi on 17 December, **When** a pull request adds a feature after it, **Then** it is not merged. Only bug fixes found in the rehearsal are merged.
2. **Given** the final checks pass on 18 December, **When** the freeze procedure runs before pasting, **Then** the tag `v1.0.0-hackathon` points at the commit deployed and judged and a release with the backup video exists, and once the submission is confirmed a ruleset blocks pushes and tag changes on the submitted repository.
3. **Given** the continuation repository, **When** the team builds after submission, **Then** commits go only to the new repository `dakika` and deploy only to the separate `next` deployment (DR-050).
4. **Given** an outage of the submitted deployment during judging, **When** it is fixed, **Then** the fix restores service without changing submitted code where possible, and the outage log records start, end, cause and fix with UTC times.

---

### User Story 7 - Scoring map, every criterion proven (Priority: P2)

Before the freeze, the team checks each of the nine judging criteria against concrete, linked evidence in the submission, and fixes any criterion that is weak.

**Why this priority**: Judges tally picks, so consistency across criteria wins first place. The map turns a vague "looks good" into a gate.

**Independent Test**: The scoring map lists, for each criterion, at least two pieces of evidence with links, and a reviewer can open each one.

**Acceptance Scenarios**:

1. **Given** the scoring map, **When** it is reviewed on 16 December, **Then** every criterion has at least two linked evidence items and a self score from 1 to 5 with a reason.
2. **Given** a criterion scored 3 or lower, **When** the review ends, **Then** an action with an owner and a time before the freeze is recorded, or the gap is accepted in writing with the reason.

---

### User Story 8 - Hosted product stays live and watched through judging (Priority: P2)

From submission until the end of February 2027 the hosted product, the demo accounts, the health endpoint and the video stay available, and organiser messages are answered.

**Why this priority**: The hosted demo must remain live after the hackathon. Results came 19 and 46 days after previous deadlines, so judging may run to late January. A demo that dies in January loses points.

**Independent Test**: The weekly judging check for any week between 21 December 2026 and 28 February 2027 shows the app up, the smoke test passing, the judge guide working, and any organiser message answered within 24 hours.

**Acceptance Scenarios**:

1. **Given** the uptime monitor, **When** the app or health endpoint is down for more than 10 minutes, **Then** two team members are alerted and the outage is logged.
2. **Given** each Monday in the judging period, **When** the weekly check runs, **Then** the smoke test passes against the submitted deployment, the demo accounts have enough testnet balance for at least five judge sessions, and hosting renewals are confirmed through February 2027.
3. **Given** an organiser or judge message by email, Telegram or Nervos Talk, **When** it arrives, **Then** a reply is sent within 24 hours with no change to the submitted assets.

---

### User Story 9 - Pitch deck for the VC advice session and judges (Priority: P2)

A 10 slide deck tells the Dakika story in the advisors' language (customer, use case, distribution, compliance, path to profitability) and in the judges' language (closed loop, Fiber depth, honesty), and is linked from the README.

**Why this priority**: Market viability and potential for further development are scored, the organiser's stated gap is business viability, and prizewinners meet BRI Ventures and MDI Ventures afterwards.

**Independent Test**: A reader with no blockchain background reads the deck in 5 minutes and can state the customer, the problem, the revenue model, the first market and the next funding step.

**Acceptance Scenarios**:

1. **Given** the deck, **When** it is opened, **Then** it has exactly 10 content slides in the order of the pitch deck outline, plus an optional appendix.
2. **Given** each claim in the deck, **When** it is traced, **Then** it links to a source in `docs/` or the evidence snapshot, and no partner, licence, customer or traction is claimed that does not exist.
3. **Given** the deck file, **When** it is exported, **Then** it is a PDF under 5 MB, readable on a phone, with text contrast meeting WCAG AA and alt text on every image.

---

### User Story 10 - AI allowance claim (Priority: P2)

The team claims the AI tooling allowance of up to $20 with a receipt that proves it, without exposing payment details.

**Why this priority**: It is a listed deliverable ("if applicable"), it is money owed to the team, and it shows AI was used openly with human judgment.

**Independent Test**: The claim names the tool, the period, the amount at most $20, and attaches a redacted receipt dated within or overlapping 4 to 18 December 2026.

**Acceptance Scenarios**:

1. **Given** AI tooling receipts, **When** the claim is prepared, **Then** the amount claimed is the lesser of the receipt total and $20, converted at the receipt date if not in USD, with the rate stated.
2. **Given** the receipt image, **When** it is attached, **Then** card numbers, billing address and account identifiers are redacted, and it is not committed to the repository.
3. **Given** the claim statement, **When** it is read, **Then** it says how AI was used and that every AI assisted change was reviewed by a person and Fiber behaviour was verified on real nodes.

---

### User Story 11 - Best Team evidence (Priority: P2)

The submission shows a real team with named roles, how the work was shared and reviewed, and how decisions were made, so the Best Team prize can be judged on evidence.

**Why this priority**: Best Team is a $1,000 prize, teams are needed for post hackathon support, and teams of three or more are rare in this field.

**Independent Test**: A judge can verify each named member's contribution from the repository (commits, reviews, decision records) and the team statement.

**Acceptance Scenarios**:

1. **Given** the team section, **When** it is read, **Then** every member has a name, role, responsibilities and a link, and the team name matches CKBoost registration.
2. **Given** the "how we worked" statement, **When** each claim is checked, **Then** it is backed by repository evidence (pull request reviews by a teammate, the decisions log, the day plan ticks) with counts taken from the repository at freeze.
3. **Given** a team of one or two, **When** the statement is written, **Then** it claims nothing it cannot prove and the Best Team field is answered honestly.

---

### User Story 12 - Post submission communication (Priority: P3)

After the submission is confirmed, the team tells the ecosystem in a Nervos Talk post and a short Build on CKB message, approved by the team lead before posting, and answers questions there.

**Why this priority**: Follow through is visibly valued by the organiser, posts draw early users for the pilot, and they create a public record before results. It is lower priority because it does not affect completeness.

**Independent Test**: Within 24 hours of the confirmation, both posts are live, link only to frozen assets, and contain no claims beyond the submission.

**Acceptance Scenarios**:

1. **Given** the confirmation, **When** the Talk post is drafted, **Then** it contains the summary, the video, the live app, how judges get repository access, the real versus mocked statement and a call for tutors, and the team lead approves it before it is posted.
2. **Given** the Build on CKB message, **When** it is posted, **Then** it is five lines or fewer with three links.
3. **Given** replies or questions on either post during judging, **When** they arrive, **Then** they are answered within 48 hours without promising features or changing submitted assets.

---

### User Story 13 - Spark grant, Community Fund DAO and advice session follow up (Priority: P3, Later)

After results, the team turns the hackathon into funded next steps. A Spark micro grant application for a scoped pilot milestone, a Community Fund DAO discussion post for mainnet, and, if Dakika places, a prepared advice session with the BRI Ventures and MDI Ventures advisors.

**Why this priority**: Potential for further development is scored now, and follow on funding is the real prize. The work itself happens after judging.

**Independent Test**: By 15 January 2027 a Spark draft and a DAO outline exist in the continuation repository, each tied to a roadmap phase with milestones and a budget, and the advice session pack is ready within 7 days of results.

**Acceptance Scenarios**:

1. **Given** the results are published, **When** 14 days have passed, **Then** the Spark application is posted, scoped to one milestone of roadmap phase 1, asking no more than the programme maximum.
2. **Given** a prize, **When** the advice session is scheduled, **Then** the deck is updated with January pilot numbers and three questions for each advisor are prepared.
3. **Given** the Q2 2027 mainnet phase, **When** the DAO discussion post is written, **Then** it cites hackathon evidence and pilot metrics, and states custody and licensing honestly.

### Edge Cases

- **Quest fields differ from the draft.** The quest unlocks later than 11 December or with different fields. The field contract is updated the day it unlocks, and every new field gets a draft reviewed by a second teammate before 17 December 12:00 Nairobi.
- **Quest never unlocks before 18 December.** The submitter asks the organiser on 15 December by email and in Build on CKB, and keeps all answers ready to paste.
- **Field length limits.** A field rejects long text. Each long answer has a short variant of 600 characters or fewer that links to the full draft in the repository.
- **Autofill and lost progress.** CKBoost auto fills old values or loses progress on refresh. The submitter pastes one field at a time from the drafts, re-reads each field on the platform before sending, and never types answers directly into the platform.
- **Wallet underfunded or faucet down.** The faucet fails on 18 December. The wallet is funded by 16 December with margin, and the backup member's wallet is funded too.
- **Submitter unavailable on 18 December.** The backup submitter named under PD-01, already registered and funded, submits and emails the organiser to link the submission to the team. While the entry is solo this risk is accepted and recorded in the inventory, and the submission is targeted nine hours early to absorb it.
- **Image upload fails.** Upload is retried once, then the repository hosted image URL is pasted instead.
- **CKBoost outage near the deadline.** Email the organiser with every link and the answers before 23:59 UTC, keep retrying, and record the attempts with timestamps.
- **Video over 5 minutes.** The cut list drops scene inserts in a fixed order (embed insert, failure clip, roadmap detail) until the runtime is at most 4 minutes 45 seconds.
- **Music copyright claim.** A claim appears after upload. The track is replaced with a silent bed or another licensed track and re-uploaded, and the link is updated everywhere before submission.
- **YouTube processing or restriction.** The video is stuck processing, age restricted or blocked. The backup copy on the release is linked as primary.
- **Pilot participant withdraws consent.** Their face, voice, name and quotes are removed, the scene is re-cut with the persona voice over, and the team says the problem framing is a persona.
- **No real pilot footage.** Scene 1 uses the persona with a clear "Persona" label and real interview quotes only with consent.
- **Testnet or hub problems on recording day.** Recording moves to the next working window, and if none exists before 17 December 18:00 Nairobi, the fallback video is used.
- **Payment references no longer visible.** A demo reset or a database restore removes receipts. The references listed in the README and the submission come from demo account receipts that resets never delete, and the evidence snapshot keeps the raw records.
- **Pilot references on camera or in a screenshot.** A frame from a pilot session shows a payment reference. The reference is blurred, because pilot references are never published (DR-048).
- **Judge opens two normal windows.** Both windows share one sign in. The judge guide and the README tell judges to use one normal and one private window, or two devices (DR-049).
- **Judge cannot open the repository.** The repository is private (PD-02) and the judge's invitation is pending or the handle is unknown. The submission names a contact address, the team re-sends the invitation within 24 hours, and the hosted demo and video stay usable without repository access.
- **Secrets or personal data in assets.** A screenshot, video frame or README shows an email of a real person, an API key, a node key or a preimage. Every asset is reviewed against the privacy checklist before upload, and any leaked secret is rotated before submission.
- **Crypto words visible on user screens.** A user facing screenshot or video frame shows channel, node, invoice, wallet, token or hash. The frame is re-shot after the copy is fixed. The operator page and the under the hood scene are exempt because they are for judges.
- **Accidental push after the freeze.** The ruleset blocks it. If one lands anyway, it is reverted at once and recorded with a timestamp in the outage log, and the organiser is told.
- **Hosted demo down during judging.** The incident runbook restores service, the outage log records it, and the demo status page shows a short notice.
- **Results later than January.** Operations continue unchanged through 28 February 2027, and the review of hosting renewals happens again on 1 February.
- **Judge in another time zone or on a slow network.** The video is available at 720p, the judge guide works on a phone at 360 px, and all times in the package are stated in UTC.
- **Accessibility.** Captions on the video, alt text on every screenshot and deck image, deck contrast at WCAG AA, and the README readable with a screen reader (tables have header rows, links have descriptive text).
- **Team of one.** This is the default under PD-01. The Best Team field says so, the roles are documented as held by one person, and no team claims are made.
- **Prize money and allowance.** If the AI receipt is in another currency, the claim converts at the receipt date and states the rate. If no AI tooling was paid for, the claim is answered "Not claimed".

## Requirements *(mandatory)*

### Functional Requirements

**Submission package and CKBoost (US1)**

- **FR-001**: The team MUST keep one draft per required deliverable in `docs/8. submission/submission/`, and every CKBoost field MUST be answered by pasting from those drafts, never by typing into the platform.
- **FR-002**: The CKBoost field contract MUST map every published quest field to exactly one draft answer, and MUST be updated within one working day of the submission quest unlocking.
- **FR-003**: Every pasted answer MUST be plain text that survives a spreadsheet export (no markdown tables, no emoji, no placeholder tokens), with absolute https links.
- **FR-004**: Every long answer MUST also have a short variant of 600 characters or fewer for fields with length limits.
- **FR-005**: The submitting wallet and the backup wallet named under PD-01 MUST each be funded to at least the threshold in the field contract by 16 December, and checked again at 12:00 Nairobi on 18 December.
- **FR-006**: The submission MUST be sent and confirmed by 18:00 Nairobi (15:00 UTC) on 18 December 2026, and the confirmation screenshot MUST be saved with its time visible.
- **FR-007**: If CKBoost is unavailable at 21:00 UTC on 18 December, the submitter MUST email the organiser every link and answer before 23:59 UTC and record each attempt with a timestamp.
- **FR-008**: The submission MUST include every deliverable in the announcement (summary, audience and market, team, hosted interface, video, technical breakdown with Fiber explanation, roadmap and go to market, AI allowance claim if applicable) plus the statement of what is real and what is mocked.

**Demo video (US2)**

- **FR-009**: The final video MUST run no longer than 4 minutes 45 seconds and MUST contain every scene of the video scene contract in order.
- **FR-010**: The video MUST show real Fiber testnet payments in demo mode with the "Demo speed" label visible whenever ticks are faster than `TICK_SECONDS`. Every payment reference visible in the video or screenshots MUST come from a demo account session, and any pilot reference in a frame MUST be blurred (DR-048).
- **FR-011**: The video MUST show each guarantee on screen, G1 and G2 by a student leaving and payments pausing within one tick, G3 by a tutor no-show releasing the deposit, and G4 by the tutor receiving the full rate.
- **FR-012**: The video MUST show at least one payment failure and its recovery in plain words.
- **FR-013**: The video MUST state what is mocked in one sentence and show the testnet banner with its exact wording from DR-037, "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value."
- **FR-014**: The video MUST carry burned in English captions for every spoken line, and a corrected caption file MUST be uploaded with it.
- **FR-015**: Any music MUST have a licence that allows use in an online video without a content claim, and the track, source, licence and download date MUST be recorded in the asset inventory. Without such a licence, no music is used.
- **FR-016**: Every person who appears or is quoted by name MUST have given recorded consent for the video, and that consent MUST be traceable to 015's research participant records. Without such consent, scene 1 uses the persona Amina with a visible "Persona" label (PD-03).
- **FR-017**: The video MUST be uploaded as unlisted, verified to play logged out on a laptop and a phone, and a backup copy MUST be attached to the submission release, where judges with read access can play it.
- **FR-018**: A complete fallback video MUST be recorded and uploaded unlisted on 13 December 2026 and kept until the end of judging.

**README evidence block (US3)**

- **FR-019**: The root README on the submission tag MUST open with the evidence block defined in the README evidence block contract, directly after the tagline.
- **FR-020**: Every payment reference listed in the README or the submission MUST be a real Fiber testnet payment from a demo account session that judges can find on a demo account receipt or the demo status page. Pilot payment references MUST never be published (DR-048).
- **FR-021**: Every number in the README, the submission and the deck MUST match the evidence snapshot captured at the freeze, which records the health output, operator metrics and pilot counts with a UTC timestamp.
- **FR-022**: The README MUST contain no placeholder tokens and no "coming soon" text on the submission tag.

**Judge access (US4)**

- **FR-023**: The repository stays private under MIT (PD-02). Every judge handle the organiser names MUST be invited as a read only collaborator before submission, access MUST be confirmed with a test account, and the gitleaks secret scan in CI MUST pass on the submission tag. If PD-02 is changed to public, the same secret scan gates the change.
- **FR-024**: The hosted demo link in the submission MUST open the judge guide owned by 013, which lists the demo tutor and demo student, how to sign in, and the instruction to use one normal and one private window, or two devices (DR-049).
- **FR-025**: The judge guide MUST be completed end to end by a reviewer on a fresh browser profile, not signed in to any team account, using one normal and one private window (DR-049), on 17 December, in under 5 minutes, on both a laptop and a 360 px wide phone.

**Screenshots (US5)**

- **FR-026**: The submission MUST include the screenshots listed in the screenshot spec, each under 81,920 bytes, at least 1,200 px wide, with alt text of 125 characters or fewer.
- **FR-027**: User facing screenshots MUST show no crypto vocabulary, no real personal data, no secrets and no browser extensions.
- **FR-028**: Every screenshot MUST also be reachable at a public URL on the hosted site, under `https://dakika.codewitheugene.top/submission/`, so it can replace a failed upload, because raw URLs of a private repository need a sign in.

**Freeze, tag and fork (US6)**

- **FR-029**: Feature freeze MUST start at 12:00 Nairobi on 17 December 2026 (DR-050 step one), after the constitution's freeze gates have run. After it, only fixes for bugs found in the rehearsal are merged.
- **FR-030**: On 18 December, before any answer is pasted, the commit that is deployed and judged MUST be tagged `v1.0.0-hackathon` and a release MUST be published from that tag with the backup video. Once the submission is confirmed, a repository ruleset MUST block pushes and tag changes. This is the full freeze (DR-050 step two).
- **FR-031**: All work after submission MUST happen in the new repository `dakika` with its own `next` deployment (DR-050), never on the submitted repository or deployment.
- **FR-032**: Any change to the submitted deployment during judging MUST be limited to restoring service, and MUST be logged with UTC start, end, cause and fix in the continuation repository.

**Scoring map (US7)**

- **FR-033**: The team MUST keep a scoring map that links each of the nine judging criteria to at least two evidence items in the package, with a self score and reason.
- **FR-034**: Any criterion self scored 3 or lower MUST get an owned action due before the freeze, or a written acceptance of the gap.

**Results period operations (US8)**

- **FR-035**: The hosted app, health endpoint, judge guide, demo accounts and video MUST stay available from submission to 28 February 2027, with hosting and domain paid through that date.
- **FR-036**: An uptime monitor MUST check the app and the health endpoint and alert two team members after 10 minutes of failure.
- **FR-037**: A weekly judging check MUST run every Monday from 21 December 2026 to 22 February 2027 covering uptime, the smoke test, demo balances, renewals and organiser messages, and its result MUST be recorded in the continuation repository.
- **FR-038**: Organiser and judge messages MUST be answered within 24 hours during the judging period.

**Pitch deck (US9)**

- **FR-039**: The team MUST produce a 10 slide deck following the pitch deck outline, exported as a PDF under 5 MB and linked from the README.
- **FR-040**: Every claim in the deck MUST be traceable to `docs/` or the evidence snapshot, and the deck MUST NOT claim partners, licences, customers or traction that do not exist.
- **FR-041**: The deck MUST meet WCAG AA text contrast and carry alt text for every image in its exported PDF.

**AI allowance (US10)**

- **FR-042**: The AI allowance claim MUST state the tool, period, amount (the lesser of the receipt total and $20, converted at the receipt date with the rate stated if needed) and how AI was used with human review.
- **FR-043**: The receipt MUST be redacted of card numbers, billing address and account identifiers, and MUST NOT be committed to the repository.

**Best Team (US11)**

- **FR-044**: The team section MUST name every member with role, responsibilities and a link, matching CKBoost registration.
- **FR-045**: Each claim in the "how we worked" statement MUST be backed by repository evidence with counts taken at the freeze.

**Communication (US12)**

- **FR-046**: Within 24 hours of confirmation the team MUST publish a Nervos Talk post and a Build on CKB message, each approved by the team lead before posting and linking only to frozen assets.
- **FR-047**: Replies to the posts during judging MUST be answered within 48 hours without promising features or changing submitted assets.

**Funding follow up (US13, Later)**

- **FR-048**: Within 14 days of the results, the team MUST post a Spark application scoped to one milestone of roadmap phase 1 and within the programme maximum.
- **FR-049**: If Dakika wins a prize, the advice session pack (updated deck and three questions per advisor) MUST be ready within 7 days of the results.
- **FR-050**: A Community Fund DAO discussion post for roadmap phase 2 MUST be drafted in the continuation repository by 31 March 2027, citing hackathon and pilot evidence and stating custody and licensing honestly.

**Honesty and privacy across all assets**

- **FR-051**: Every asset MUST agree with the real versus mocked table at the freeze, whose single source is `client/content/demo/real-vs-mocked.ts` owned by 013 and rendered on `/security` and `/demo-status` (DR-047), and MUST NOT claim traction, partners, licences or features that do not exist.
- **FR-052**: Every asset MUST be checked against the privacy checklist before it leaves the team (no secrets, no personal data without consent).
- **FR-053**: Assets, commits, release notes and posts MUST NOT carry AI or tool attribution, in line with the constitution.

### Key Entities *(include if feature involves data)*

- **Submission asset**: Any item the package delivers (answer, video, screenshot, deck, README block, post). Has an owner, a status (draft, ready, verified, submitted, frozen), a location and a verification note.
- **CKBoost field**: One quest field, mapped to a draft answer, with a short variant and a pasted check.
- **Video cut**: A recorded version (fallback or final), with runtime, scenes, caption file, music licence and upload links.
- **Screenshot**: An image with route, state, size, width and alt text.
- **Evidence item**: A row in the README evidence block or the evidence snapshot, with a value and how a judge verifies it.
- **Criterion evidence**: One of the nine judging criteria with its linked evidence and self score.
- **Freeze record**: The feature freeze time, the tag, release, ruleset, continuation repository `dakika` and its `next` deployment, with times.
- **Judging check and outage entry**: The weekly check result and any incident during judging.
- **Funding application**: Spark, DAO or advice session preparation with milestone, budget and status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The submission is confirmed on CKBoost by 15:00 UTC (18:00 Nairobi) on 18 December 2026, nine hours before the deadline.
- **SC-002**: 100 percent of required deliverables are present on the platform when checked by a teammate who did not draft them.
- **SC-003**: Zero placeholder tokens remain across the drafts, the README and the pasted answers at the moment of submission.
- **SC-004**: The final video runs no longer than 4 minutes 45 seconds, and three of three outside viewers, watching once without sound, correctly name the user, the problem, why Fiber is needed and one mocked part.
- **SC-005**: 100 percent of screenshots are under 80 KB and carry alt text.
- **SC-006**: A first time visitor completes the judge guide in under 5 minutes on a laptop and on a phone, with no help.
- **SC-007**: 100 percent of payment references and numbers in the package can be matched to a receipt or the evidence snapshot.
- **SC-008**: Every one of the nine judging criteria has at least two linked evidence items and a self score of 4 or higher at the freeze, or a written acceptance of the gap.
- **SC-009**: Zero commits land on the submitted repository after the tag, and zero unlogged changes are made to the submitted deployment during judging.
- **SC-010**: The hosted app is available at least 99 percent of the time between 19 December 2026 and 28 February 2027, measured by the uptime monitor.
- **SC-011**: Every organiser or judge message during judging receives a reply within 24 hours.
- **SC-012**: Both community posts are live within 24 hours of confirmation.
- **SC-013**: A reader with no blockchain background can state the customer, problem, revenue model, first market and next funding step after 5 minutes with the deck.
- **SC-014**: The Spark application is posted within 14 days of the results.

## Assumptions

- The submission quest will look like the July quests ("Share project details" and "Project submission") with extra fields for market, PMF, acquisition, team, roadmap and AI claim, and will unlock around 11 December. This is an inference from `docs/1. all-hackathon-info/02-rules-deliverables-and-judging.md`. The field contract is the place that absorbs any difference.
- CKBoost submissions are treated as final once sent. We do not plan a placeholder submission to edit later, because editing behaviour is unknown and a placeholder could be judged as is.
- The funding threshold for the submitting wallet is 1,000 testnet CKB, chosen as a wide margin over the small cost of each quest action. The real cost is unknown.
- The repository stays private under MIT for the hackathon and judging period (PD-02 default). Judges get read only access by invitation, and gitleaks in CI guards against committed secrets. If the product owner makes it public, the same secret scan runs first and the invitation steps become unnecessary.
- The judge guide, demo accounts, demo speed and demo status page are built by 013. This feature verifies them and links to them, and does not duplicate them.
- Pilot participants and their consent are recorded by 015. This feature only uses footage and quotes that 015 marks as consented.
- The burned in captions plus a sidecar caption file follow the tooling choice in `docs/_research/notes/H-tech-stack-2026-12.md` (Screen Studio or OBS, Descript).
- Brand colours and fonts for the video overlays, screenshots and deck come from 002 (jacaranda purple, Bricolage Grotesque, Inter, JetBrains Mono, all SIL Open Font Licence).
- The VC advisors are advisory partners and not judges, so the deck serves the advice session first and judges second. The judges are expected to be Fiber and CKB core engineers.
- "Freeze" means two steps (DR-050). Feature freeze at 12:00 Nairobi on 17 December, from the constitution's quality gates, and the full repository and deployment freeze from the moment of submission, with the tag `v1.0.0-hackathon`.
- The continuation repository is a new repository named `dakika`, created from the tag, because GitHub cannot fork a repository into the same owner account. Its deployment is the `next` deployment (DR-050).
- The hosted product stays live through 28 February 2027 to match the constitution, even though results are expected in mid to late January. The API stays reachable through the Cloudflare Tunnel on the VPS and the client on Vercel, as the master map's hosting table states.
- The Spark programme gives micro grants up to $2,000 and the Community Fund DAO funds larger work, as listed in `docs/1. all-hackathon-info/05-resources-and-links.md`. The exact application format is checked when the work starts.
- Posting to Nervos Talk and Build on CKB is a public action on behalf of the team and always needs the team lead's approval of the final text.
