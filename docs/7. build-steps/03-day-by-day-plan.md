# Day by day plan

Fourteen build days from Friday 4 December to Thursday 17 December, plus submission on Friday 18 December. Deadline is 23:59 UTC on 18 December (02:59 Saturday morning in Nairobi). Our own target is to submit by 18:00 Nairobi time on 18 December.

Roles. **P** product and market lead. **F** Fiber and backend engineer. **W** web front end engineer. **D** design and video. If the team is smaller, one person takes P and D, another takes F and W, and the plan holds with longer days.

Tick the boxes as work lands. Feature ids refer to `docs/6. features/01-feature-list-and-priorities.md`.

## Week 1. Make money move

### Day 1, Fri 4 Dec. Foundations

- [ ] P. Register all members on CKBoost, join Build on CKB, ask for extra testnet CKB, RUSD, setup instructions and preparation week recordings
- [ ] P. Start recruiting tutors for interviews (target 15 booked by day 3)
- [ ] F. Provision the VPS, run the hub on fnn 0.10.1, fund it, connect to bottle and bracer (`01-environment-setup.md` sections 3 to 5)
- [ ] F. Treasury wallet funded
- [ ] W. Scaffold the repo (`02-repository-structure.md`), web and API running locally, CI running tests
- [ ] D. Name check (Dakika), logo mark, colour and type choices
- Done when. Hub `ChannelReady` to at least one public node, repo builds, interviews scheduled

### Day 2, Sat 5 Dec. Spike D1 (node model)

- [ ] F. Option B. Two user containers, hub channel toward the tutor, student channel to the hub, one invoice paid through the hub
- [ ] F. Option A. Same flow with CKB KeyWay hosted nodes, check whether our server can drive ticks
- [ ] F and P. Decide D1, record it in `04-spikes-and-decisions.md`
- [ ] W. Email login (F01) and the database schema
- [ ] P. First 3 to 5 interviews
- Done when. One real payment student to hub to tutor on testnet, D1 decided

### Day 3, Sun 6 Dec. Gateway and node provider

- [ ] F. Gateway with allow listed operations, guards, hex conversion, retries (part of F09, F16)
- [ ] F. Node provider (create tutor and student nodes automatically, F03, F05)
- [ ] F. Spike D2 (hub fee via `tlc_fee_proportional_millionths`), record result
- [ ] W. Tutor setup screen and profile (F02)
- [ ] P. Interviews continue. Survey live and shared
- Done when. Signing up as a tutor automatically produces a ready tutor node with inbound

### Day 4, Mon 7 Dec. Session engine

- [ ] F. Session state machine, tick scheduler, presence hub (F09, F10)
- [ ] F. First real 10 minute session on testnet from the API, ticks confirmed on the tutor node
- [ ] W. Room page and waiting room (S5, S8)
- [ ] D. Live session screen design (S9)
- Done when. A 10 minute session pays 10 ticks and every tick is `Paid` on the tutor node

### Day 5, Tue 8 Dec. Live UI

- [ ] W. Live session screen with counter and receipt ticker over WebSocket (F09)
- [ ] F. Cap enforcement, cap warning, extend (F11). End session (F12)
- [ ] F. Mock top up opening a real student channel (F06)
- [ ] P. Interview synthesis v1 (ranked pains, quotes)
- Done when. Two browsers can run a full session end to end on the hosted stack

### Day 6, Wed 9 Dec. Deposits

- [ ] F. Hold invoice deposit at booking (F14). Test settle, and test cancel while `Received` (assumption A5)
- [ ] F. No-show resolution job (F15)
- [ ] W. Booking page (S7) and deposit copy
- [ ] D. Receipt and summary designs
- Done when. Student no-show settles to the tutor and tutor no-show returns the deposit, both on testnet

### Day 7, Thu 10 Dec. Receipts and money display

- [ ] W. Receipts, summary, history (F13, F12, F23)
- [ ] F. Reconciliation job against node records (F13)
- [ ] W. Balances in USD and KES with the demo rate label (F07), mock withdrawal (F17), testnet banners (F21)
- [ ] P. Decide RUSD (if obtained, F28 starts tomorrow, otherwise CKB only)
- Done when. Every receipt line reconciles with the tutor node

## Week 2. Make it real, robust and convincing

### Day 8, Fri 11 Dec. Failure handling and checkpoint

- [ ] F. Retries and pause reasons (F16), preflight with dry run fee (F08)
- [ ] F. Failure scenario tests (stop the tutor node mid session, kill presence, exhaust balance)
- [ ] P. Re-scan competitors on GitHub and Talk, check whether the CKBoost submission quest is published and draft against its fields
- [ ] All. Midpoint review against every Must acceptance criterion
- Done when. Failure and recovery work on the hosted stack and are visible in the UI

### Day 9, Sat 12 Dec. Polish and pilot readiness

- [ ] W. Mobile layout (F20), copy review against the word list, accessibility pass
- [ ] W. Embedded call (F22) or confirm "use your own call" mode
- [ ] F. Health endpoint and operator page with metrics (F18), demo mode (F19)
- [ ] P. Pilot onboarding pack for tutors (one page guide, demo money, schedule)
- [ ] F. Developer platform slice 1, test API keys and read endpoints (spec 011, DR-058)
- Done when. A non technical teammate onboards as a tutor in under 2 minutes on a phone

### Day 10, Sun 13 Dec. Pilot day 1

- [ ] P. 3 to 5 tutors run real sessions with real students (`06-pilot-runbook.md`)
- [ ] F. On call during pilot sessions, watch the operator page
- [ ] D. Record a full fallback demo video
- Done when. At least 3 real sessions completed and logged

### Day 11, Mon 14 Dec. Fix what the pilot found

- [ ] All. Fix the top issues from pilot notes
- [ ] F. Tests for session engine, guards and deposits (`05-testing-plan.md`), integration test on fiber-forge
- [ ] P. Pilot interviews with tutors and students, metrics captured
- [ ] F. Developer platform slice 2, session links and the `session.minute_paid` webhook (spec 011)
- Done when. Pilot issues fixed, tests green

### Day 12, Tue 15 Dec. Documentation

- [ ] F and W. README with evidence block, architecture diagram, run locally and deploy runbook, what is mocked
- [ ] P. Market, PMF and go to market write up with pilot results (`docs/8. submission`)
- [ ] D. Screenshots under 80 KB, diagrams
- [ ] W. Developer platform slice 3, the embed and the developer portal quickstart and reference (spec 011)
- [ ] P. Run `server/scripts/submission-check.sh` daily from today until submission (spec 016)
- Done when. A teammate who did not build it can run it locally from the README

### Day 13, Wed 16 Dec. Video and submission drafts

- [ ] D and P. Final video under 5 minutes (`07-demo-video-runbook.md`)
- [ ] P. All CKBoost answers drafted offline in `docs/8. submission/submission`
- [ ] F. Judge demo accounts and the "try it in 2 minutes" guide (F27)
- [ ] F. Developer platform polish, webhook delivery log and changelog (spec 011)
- Done when. Video uploaded (unlisted), every submission field drafted

### Day 14, Thu 17 Dec. Freeze and rehearse

- [ ] All. Feature freeze at 12:00 Nairobi (DR-050)
- [ ] All. Run `/speckit-converge` for every feature and close the gaps that matter for the demo
- [ ] All. Full rehearsal on the hosted site using the judge guide, fix only bugs
- [ ] F. Give judges repository access, test from an outside account
- [ ] F. Backups, uptime monitor, VPS paid through February
- Done when. Everything in the submission checklist is green

### Day 15, Fri 18 Dec. Submit

- [ ] F. 13:00 Nairobi. Take the evidence snapshot and tag the release `v1.0.0-hackathon` before pasting anything (spec 016)
- [ ] P. From 14:00 Nairobi, paste the answers and submit on CKBoost by 18:00 Nairobi (15:00 UTC), well before 23:59 UTC. If CKBoost still fails at 21:00 UTC, email every link and answer to neon@nervos.community
- [ ] P. Screenshot the confirmation, post a short note in Build on CKB
- [ ] F. Full freeze. Lock the submitted repository and continue in a new repository (`dakika`) with a `next` deployment (DR-050)
- Done when. Submission confirmed on CKBoost

## Cut order if we slip

1. F22 embedded call (use "use your own call" mode).
2. F24 receipt downloads.
3. F23 history beyond the last session.
4. F25 cancellation policies (keep the default).
5. Booking page polish (keep the deposit flow working).

Never cut. Real Fiber payments (F09), presence and pause (F10), cap (F11), receipts (F13), deposits and no-show resolution (F14, F15), failure handling (F16), honesty labels (F21), the pilot.
