# Feature Specification: Live Sessions

**Feature Branch**: `007-live-sessions`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Rooms and sessions for Dakika. Walk-in sessions from the tutor's room link and booked sessions from bookings. Waiting room, a spending cap that covers everything the student pays, cap warning and extend, preflight, the session state machine with exact transition rules, the per minute tick engine with guards, idempotency, retries and a free partial final minute, booked sessions whose first 10 minutes are covered by the deposit, presence over a live connection with pause and abandon, live counters and receipt ticker, pause and resume, end and summary, the in room call, concurrency and recovery, the live message contract, emitted events, latency targets, accessible live updates, mobile and backgrounded tabs, and abuse handling."

**Feature index**: 007 in [`docs/specs/README.md`](../README.md). Hackathon scope **MVP (core)**. Depends on 006 (money layer). Works with 004 (accounts), 005 (tutor profile and rate), 008 (bookings and deposits), 009 (receipts), 010 (notifications), 011 (developer platform), 012 (operator console), 013 (demo mode), 014 (trust and safety), 015 (analytics).

**Product sources**: `docs/5. solution` journeys J4 and J5, architecture, Fiber integration design, data model, security. `docs/6. features` F08, F09, F10, F11, F12, F16, F19, F22, screens S5, S8, S9, S10, S11. `docs/7. build-steps` days 4, 5, 8, 9 and spike D4.

**Guarantees served**: G1 (each billed minute is a settled payment before it is shown as paid, with the two bounded exceptions in constitution v1.1.0 and DR-027, the one minute being retried and the first 10 minutes of a booked session covered by the held deposit), G2 (the student pays only for minutes received), G3 (booked sessions use the deposit fairly, together with 008), G4 (the tutor receives the full rate and the student pays the fee on top).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A walk-in session pays the tutor every minute (Priority: P1)

Brian, a student with money in his balance, opens Amina's room link, joins, waits for Amina, confirms a spending cap, and starts. While they talk, Amina's earnings rise every minute and a paid line appears on both screens. When either of them taps End, both see a summary and a link to the receipt. A partial final minute is never charged.

**Why this priority**: This is the product. Without it there is no demo, no guarantee and no submission. It is the first thing the day plan proves (day 4 and day 5).

**Hackathon scope**: MVP.

**Independent Test**: With a ready tutor and a student with a balance, run a 5 minute session on the hosted testnet from two browsers, then end it at 5 minutes and 40 seconds. Exactly 5 minutes are paid, each is confirmed on the tutor's payment account before it shows as paid, and the summary and totals match.

**Acceptance Scenarios**:

1. **Given** a signed in student on a ready tutor's room page, **When** the student taps Join, **Then** a session is created in the waiting state and both see who is present ("Waiting for Amina" or "Waiting for your student").
2. **Given** both participants are present in the waiting room, **When** the student confirms the cap and taps Start session, **Then** the screen shows "Checking the connection to Amina's payment account", preflight passes, and the session starts with the tutor counter at "Earned $0.00. 0 minutes paid" and the student counter at "0 minutes, $0.00 of $15.00".
3. **Given** a running session, **When** each minute ends with both present, **Then** one payment for exactly one minute's price reaches the tutor, it is confirmed on the tutor's side before the counter moves, and a receipt line "{time}, minute {n}, {amount}, paid" appears on both screens.
4. **Given** a running session 40 seconds into minute 6, **When** either participant taps End and confirms, **Then** the session ends, minute 6 is not charged, and both see a summary with duration, minutes paid, total, the fee (student) or amount received (tutor), and a link to the receipt.
5. **Given** the student and the tutor are the same account, **When** the student taps Join, **Then** joining is refused with a plain message and no session is created.
6. **Given** a tutor whose payment account is not ready, **When** a student opens the room, **Then** the room says "We are still setting up Amina's payment account. Sessions will start once it is ready" and Start session stays disabled.

---

### User Story 2 - Payments stop when someone leaves and restart when they return (Priority: P1)

Brian's connection drops. Within the presence timeout the session pauses, nobody is charged while paused, and Amina sees "Paused. Waiting for Brian to reconnect". When Brian returns, preflight runs again and the session resumes on its own. If the pause lasts too long, the session ends as abandoned and the receipt shows exactly what was paid.

**Why this priority**: G2 depends on it and judges will test it by closing a tab. It is on the "never cut" list.

**Hackathon scope**: MVP.

**Independent Test**: During a running session close the student's tab. Confirm the pause appears for the tutor within the presence timeout plus one heartbeat, no minute is billed after the last full minute, and reopening the session resumes it. Repeat without reopening and confirm the session ends as abandoned after `ABANDON_AFTER_MINUTES`.

**Acceptance Scenarios**:

1. **Given** a running session, **When** the student's connection has sent nothing for `PRESENCE_TIMEOUT_SECONDS`, **Then** the server pauses the session before the next minute ends and the tutor sees "Paused. Waiting for Brian to reconnect. Nobody is charged while paused."
2. **Given** a session paused because a participant left, **When** that participant reconnects, **Then** preflight runs and the session resumes without anyone tapping anything, and a fresh full minute starts.
3. **Given** a session paused for any reason, **When** it has stayed paused for `ABANDON_AFTER_MINUTES`, **Then** the session ends with reason abandoned, both are told, and the receipt shows only the minutes paid.
4. **Given** a running session on a desktop browser, **When** the student's browser tab is in the background but still connected, **Then** the session keeps running, because presence means being connected to the session, not looking at it.
5. **Given** a student who leaves 40 seconds into a minute, **When** the pause takes effect, **Then** that partial minute is never charged.
6. **Given** a running session on a phone, **When** the student switches to another app and the phone suspends the page, **Then** the session pauses with the presence rule and the tutor and student see why ("Brian's phone put the page to sleep, so the session paused. Nobody is charged while paused."), with the tip to use the call in the page or a second device (DR-028).

---

### User Story 3 - The student sets one spending limit and stays in control (Priority: P1)

Before starting, Brian confirms a cap that covers everything he will pay in this session, including Dakika's fee and any deposit. At 80 percent of the cap he sees how many minutes are left. When the next minute would go over the cap, the session pauses and he is asked to extend or end. Only Brian can raise the cap, nobody can change the rate or the payee.

**Why this priority**: Bounded authority is a product principle, G2 depends on it, and F11 is a Must.

**Hackathon scope**: MVP.

**Independent Test**: Start a session with a cap that covers exactly 4 minutes including fees. Confirm the warning appears at 80 percent, the session pauses right after minute 4 is paid without any unpaid minute being delivered, extending by $5 resumes it, and declining ends it with reason cap declined.

**Acceptance Scenarios**:

1. **Given** a walk-in session in the waiting room, **When** the student opens the cap field, **Then** it is prefilled with `DEFAULT_CAP_MINUTES` times the rate plus Dakika's fee, shown as "Stop me at {amount}, including fees. You can extend during the lesson."
2. **Given** a booked session, **When** the student opens the cap field, **Then** it is prefilled with the booked duration times the rate plus Dakika's fee, and it already counts the deposit.
3. **Given** total spend has reached `CAP_WARNING_PERCENT` of the cap, **When** the next paid line arrives, **Then** the student sees "About {n} minutes left of your {cap} limit" once for that cap.
4. **Given** the remaining cap cannot cover the next minute and its fee, **When** the current minute is confirmed paid, **Then** the session pauses at once with reason cap reached, the student sees "You reached your limit. Continue for another $5?" with +$5, +$10, custom and End options, and the tutor sees "Paused, waiting for your student".
5. **Given** a session paused at the cap, **When** the student extends, **Then** the new cap is saved, preflight runs and the session resumes.
6. **Given** a session paused at the cap, **When** the student chooses End, **Then** the session ends with reason cap declined.
7. **Given** any participant, **When** they try to lower the cap, change the rate or change who is paid, **Then** the request is refused and nothing changes.

---

### User Story 4 - A failed minute is retried, never double charged, and explained plainly (Priority: P1)

A minute's payment fails because the tutor's payment account cannot be reached. The counter shows "Retrying this minute's payment" and the minute is not counted. The system retries after the delays in `TICK_RETRY_DELAYS_SECONDS`. If it still fails, the session pauses with a plain reason for both sides, and either participant can tap Resume once the problem is fixed. No minute is ever paid twice.

**Why this priority**: Judges are protocol engineers who test failure states (F16 is a Must and appears in the video). G1 and G2 must hold in every failure.

**Hackathon scope**: MVP.

**Independent Test**: Stop the tutor's payment account during a running session. Confirm retrying is shown, then a pause with "We could not complete this minute's payment. You are not being charged.", no counter movement for the failed minute, and after restarting the account, Resume runs preflight and the session continues with the next minute index. Inspect the records and confirm no minute index has two payments.

**Acceptance Scenarios**:

1. **Given** a minute whose payment attempt fails, **When** the retry delays run, **Then** both screens show "Retrying this minute's payment" and the counter does not move.
2. **Given** all retries for a minute fail, **When** the last attempt fails, **Then** the session pauses with reason payment failed and both sides see a plain reason that names the side that could not be reached, without crypto words.
3. **Given** a session paused for a payment failure, **When** either participant taps Resume, **Then** preflight runs and the session resumes if it passes, or stays paused with the reason if it does not.
4. **Given** a minute whose payment status is unknown because a payment is still in progress, **When** the system decides what to do next, **Then** it never starts a second payment for that minute and waits for the first to finish.
5. **Given** a student whose balance cannot cover the next minute, **When** that is detected after a paid minute or during a payment, **Then** the session pauses with reason low balance and the student sees an Add money prompt.

---

### User Story 5 - A booked session is covered by its deposit for the first 10 minutes (Priority: P1)

Brian booked Amina for 45 minutes and his deposit is held. When the session starts, the first `DEPOSIT_MINUTES` minutes are covered by the deposit, so no per minute payments happen and the counter says "Covered by deposit" while minutes count up. At minute 10, with both present, the deposit is settled once and pays for those minutes, and per minute payments start at minute 11. If the session ends before minute 10, the deposit is released and the completed minutes are paid as one payment.

**Why this priority**: G3 and the booking story depend on it, and the critical path in the day plan reaches it on day 6.

**Hackathon scope**: MVP.

**Independent Test**: Book a session, start it, and run it to minute 12. Confirm no per minute payments before minute 10, one deposit settlement at minute 10, and per minute payments for minutes 11 and 12. In a second run, end at minute 6 and 30 seconds and confirm the deposit is released and exactly 6 minutes are paid as one payment.

**Acceptance Scenarios**:

1. **Given** a student with an open booking with Amina, **When** a session is created from the booking or from Amina's room link, **Then** it is attached to that booking so the deposit is never resolved twice.
2. **Given** a running booked session, **When** minutes 1 to 9 end, **Then** no per minute payment is made and both counters show "Covered by deposit" with the minute count.
3. **Given** a running booked session with both present, **When** minute 10 ends, **Then** the deposit is settled once through the booking service, the tutor's earnings rise by the deposit, and minute 11 is the first per minute payment.
4. **Given** a booked session that ends after 6 full minutes and a partial seventh, **When** the session ends, **Then** exactly 6 minutes are paid as one payment, the deposit is released, and the summary shows both lines.
5. **Given** a booked session that ends before the first minute is complete, **When** it ends, **Then** the deposit is released and nothing is paid.

---

### User Story 6 - Demo speed lets a judge see a whole session in a few minutes (Priority: P1)

A judge using a demo tutor runs a session where each billed minute lasts `DEMO_TICK_SECONDS` instead of `TICK_SECONDS`. Each tick still bills one full minute's price. The screen says "Demo speed". Demo speed depends only on the tutor being a demo account, and a demo student can never pay a real tutor (DR-029).

**Why this priority**: F19 is a Must and the judge experience (013) and the video (016) need it.

**Hackathon scope**: MVP.

**Independent Test**: Run a session between the demo tutor and demo student and confirm ticks arrive every `DEMO_TICK_SECONDS`, each for one minute's price, with the "Demo speed" label visible. Run a session between a pilot tutor and a pilot student and confirm normal speed. Try to join a pilot tutor's room as a demo student and confirm it is refused.

**Acceptance Scenarios**:

1. **Given** the tutor is a demo account, **When** the session is created, **Then** its tick length is frozen at the value 013's `demoPolicy` returns (`DEMO_TICK_SECONDS`), the session is marked demo, and the live screen and summary show "Demo speed".
2. **Given** the tutor is not a demo account and the student is not a demo account, **When** the session is created, **Then** its tick length is `TICK_SECONDS`.
3. **Given** a demo speed booked session, **When** the 10th tick ends, **Then** the deposit is settled exactly as in a normal booked session.
4. **Given** a demo student and a tutor who is not a demo account, **When** the student taps Join, **Then** joining is refused with "Demo accounts can only join demo tutors" and no session is created.

---

### User Story 7 - Sessions stay correct through restarts, duplicate tabs and simultaneous actions (Priority: P2)

The server restarts in the middle of a session, a student opens the session in two tabs, and both participants tap End at the same moment. In every case the money is right. No minute is paid twice, no minute is shown as paid before it is confirmed, and the session ends once.

**Why this priority**: Correctness under concurrency protects G1 and G2 and is what judges probe after the happy path. It is ranked below the core stories because it adds no new user flow.

**Hackathon scope**: MVP.

**Independent Test**: Restart the API process during a running session and confirm the session pauses, any in progress minute is resolved against the payment records, and the session resumes after both reconnect with the next minute index. Open the session in two tabs and confirm both stay in sync. Have both tap End within the same second and confirm one end with a single reason.

**Acceptance Scenarios**:

1. **Given** a running session, **When** the server restarts, **Then** after restart the session is paused with a plain "We lost touch for a moment" reason, any minute that was being paid is resolved by checking its payment status first, and the session resumes once both are present and preflight passes.
2. **Given** a student with the session open in two tabs, **When** a minute is paid or the session pauses, **Then** both tabs show the same state, and closing one tab does not pause the session.
3. **Given** both participants tap End within the same second, **When** the requests arrive, **Then** the session ends once, the first request decides the reason, and the second gets the ended session without an error.
4. **Given** the server is late to process a minute boundary by more than `PRESENCE_TIMEOUT_SECONDS`, **When** it catches up, **Then** it does not bill a minute it cannot prove both were present for, and it pauses instead.

---

### User Story 8 - The call happens inside the room or in the pair's own tool (Priority: P2)

The tutor chooses whether the room uses an embedded call or "Use your own call". With the embedded call, both see each other inside the session screen. With their own call, the session screen shows a short note and the meter, and presence still decides payment.

**Why this priority**: F22 is a Should and the first thing to cut (day plan cut order). The meter works without it.

**Hackathon scope**: MVP if spike D4 passes, otherwise "Use your own call" only, which is always available.

**Independent Test**: With embedded mode, both participants join the call on a desktop and on a 360 px phone browser and the meter runs. With own call mode, the screen shows the note and the meter runs without camera or microphone prompts.

**Acceptance Scenarios**:

1. **Given** a room in embedded mode, **When** the session is running, **Then** the call area shows the embedded call for the two participants only, and nobody else can join with the session link.
2. **Given** a room in own call mode, **When** the session is running, **Then** the call area says "Use your own call. Keep this page open so your minutes are counted." and no camera or microphone permission is requested.
3. **Given** the embedded call fails to load, **When** the participant taps "Use your own call instead", **Then** the meter keeps running and nothing about payments changes.

---

### User Story 9 - Abuse is detected without blocking honest use (Priority: P3)

A person signs in as tutor in one browser and as student with a second email in another, to fake sessions or drain demo money. A student repeatedly ends sessions just before a minute completes. The system refuses sessions where tutor and student are the same account, records risk signals on suspicious sessions, and excludes flagged sessions from pilot metrics, without blocking judges who legitimately play both roles with demo accounts.

**Why this priority**: Testnet money and pilot metrics matter for the submission, but the core payment rules already bound the damage. Review tooling lives in 012 and 014.

**Hackathon scope**: Partial. Same account refusal and risk flags in the MVP, review workflow later.

**Independent Test**: Try to join one's own room and confirm refusal. Run a session between two different accounts from the same browser profile and network and confirm the session works and carries a same network risk flag that the operator console can read.

**Acceptance Scenarios**:

1. **Given** a tutor and a student account used from the same network and the same browser, **When** they run a session, **Then** the session works and is flagged as same network for review.
2. **Given** a student who ends more than `SHORT_SESSION_FLAG_COUNT` sessions with the same tutor in one day before the first minute completes, **When** the next such session ends, **Then** the pair is flagged for review and the tutor sees how many short sessions there were.

---

### Edge Cases

**Joining and waiting room**

* A visitor who is not signed in opens a room link. They see the tutor card and "Sign in to join", and return to the same room after signing in (004).
* The student has no balance or not enough for one minute and its fee. They can join and wait, the Start button is replaced by "Add money to start", and the reason is plain.
* The tutor is in another session. The room says "Amina is in another session right now. You can wait here." The student can join and wait.
* The student opens the room link while already having an open session with that tutor. They are taken back to that session, never a second one.
* The student has a running or paused session with another tutor. Joining is refused with "Finish your other session first."
* Nobody arrives. A waiting session ends as not started once the student has been away for `ABANDON_AFTER_MINUTES`. Nothing is charged.
* The tutor declines a waiting student by tapping End. The student sees "Amina ended the session before it started. You were not charged."
* The tutor changes the rate while a student waits. The session keeps the rate frozen when it was created, and a new session uses the new rate.
* The slug changes (005 allows one edit). Old links redirect permanently to the new slug, as owned by 005, and open sessions are unaffected because they are addressed by session id.

**Preflight**

* Tutor account not ready, student account not ready, a side not responding, no route yet right after setup (common on testnet while the network learns the route), insufficient balance, cap too low. Each gives a plain message naming the side and a Try again button.
* Preflight takes longer than expected. The screen keeps "Checking..." with a progress indicator, and the request times out into a plain failure rather than hanging.

**Ticks and money**

* A minute boundary arrives while the previous minute is still retrying. The next minute is not started until the previous one is resolved. If it is unresolved at the next boundary, the session pauses with reason payment failed.
* A payment stays in progress past its attempt timeout. It is treated as failed for the screen, kept under watch in the background, and recorded as paid if it later succeeds. No second payment is started for that minute while it is in progress.
* The payment request is refused as expired or mismatched. The old request is withdrawn, a fresh one is created once, and the old one is kept on record for reconciliation.
* The payee or amount check fails. Nothing is paid, the session pauses, and the operator is alerted, because this indicates a bug or an attack.
* The fee charged differs from the preflight estimate. The real fee is recorded and counted against the cap, and the next cap check uses the larger of the estimate and the last real fee.
* The student's balance runs out mid session. The session pauses with low balance right after the last affordable paid minute, never after an unpaid one.
* The node rate limits requests. Requests to that side back off and are never sent concurrently, and the screen shows retrying rather than an error.
* A payment connection closes unexpectedly mid session (a known testnet risk). Preflight and ticks fail plainly, the session pauses, and the operator console shows the affected side.
* An ended session still has a minute retrying. The retry finishes, the summary shows "Finishing the last payment" until it does, then shows final totals.

**Booked sessions**

* The session is paused at minute 7 and then abandoned. The deposit is released and the 6 or 7 completed minutes are paid as one payment.
* At minute 10 the deposit settlement fails. It is retried with the same delays, the session pauses with payment failed if it still fails, and per minute payments do not start until the deposit is settled.
* The early end payment for completed minutes fails while the deposit is still held. The deposit is released to free the student's balance and the payment is retried once more. If that fails too, the operator is alerted and the summary says the payment for those minutes is being completed.
* The booked start time has passed and 008's no-show job runs while the session is running. The job sees the session owns the deposit and skips it (008).
* The student opens the room link for a booked tutor more than `NO_SHOW_GRACE_MINUTES` before the booking. The session attaches to the open booking anyway, because attachment is by pair, not by time.

**Presence and devices**

* Two tabs or two devices for the same participant. Presence counts the participant present if any connection is alive. Both receive the same updates.
* A phone locks or the browser moves to the background on a phone. Mobile browsers may suspend the page, which ends presence and pauses the session. The live screen keeps the screen awake while visible and tells phone users to keep the page open.
* Desktop background tabs keep their connection and stay present even when the browser slows timers.
* Clock differences between devices do not matter, because all timing is decided by the server.
* Slow network. Updates may arrive late, but the counter only shows server confirmed values, and on reconnect the screen is rebuilt from a full snapshot.
* Time zones. Times on the live screen and summary are shown in each viewer's time zone, stored in UTC.

**Ending**

* Ending while preflight runs stops preflight and ends the session. Nothing is charged.
* Ending exactly at a minute boundary. If the minute's payment has already started, it completes and counts. If not, the minute is free.
* Network fails when tapping End. The request is safe to repeat and the screen retries it.

**Permissions and security**

* A signed in user who is not a participant opens a session link. They get "This session is private" and no data.
* An operator pauses a running session from 012. It pauses before the next minute with reason `operator`, both see "Paused by Dakika support", and either participant may Resume through preflight.
* A participant uses 014's "Report and end" (Later). The session ends at once with reason `safety_report`, settled minutes stay paid and a held deposit is released through the early end rule.
* A live connection from a page on another site is refused.
* Messages sent by the client that claim a role or a state are ignored. The server decides roles from the signed in account.

**Accessibility**

* Screen reader users hear routine paid minute updates at most once every 60 seconds, including at demo speed, and hear pauses and the end immediately.
* Everything is reachable by keyboard, including End, Resume, Extend and the dialogs.
* At 200 percent text size and at 360 px wide the counter, the state and End stay visible without horizontal scrolling.

## Requirements *(mandatory)*

### Functional Requirements

**Rooms and joining**

- **FR-001**: System MUST give every tutor exactly one room, addressed publicly by the tutor's slug at `/r/[slug]`, created when the tutor profile is created (005).
- **FR-002**: The room page MUST show the tutor card (name, subject, rate in the viewer's display currency, promise line) and the tutor's readiness, and MUST work without sign in until the visitor acts.
- **FR-003**: A signed in student MUST be able to join a room, which creates a session in state `created` and opens the session screen at `/s/[ses_id]`.
- **FR-004**: Joining MUST return the existing non ended session when the same student and tutor already have one, so a pair never has two open sessions.
- **FR-005**: Joining MUST be refused when the student and tutor are the same account, when the student has a session in `preflight`, `running` or `paused` with another tutor, or when the visitor is not signed in.
- **FR-006**: When the tutor opens their own room page, they MUST see the students currently waiting in sessions in state `created` with a Join button for each, refreshed at least every `PRESENCE_HEARTBEAT_SECONDS`.
- **FR-007**: A tutor MUST have at most one session in `preflight`, `running` or `paused` at a time, and a student MUST have at most one.
- **FR-008**: The tutor MUST be able to choose the room's call mode, embedded call or own call, with own call as the default until spike D4 passes.
- **FR-009**: The room and waiting room MUST state plainly when the tutor is not ready, the tutor is busy, or the student needs to add money, and MUST disable Start session in each case.
- **FR-010**: When a student with an open booking with the tutor creates a session, by the booking or by the room link, System MUST attach the session to that booking through 008's service under 008's booking lock.

**Session lifecycle and state machine**

- **FR-011**: A session MUST be in exactly one of the states `created`, `preflight`, `running`, `paused`, `ended`, and `ended` MUST be final.
- **FR-012**: The rate, the payee, the tick amount (one minute's price) and the tick length MUST be frozen when the session is created and MUST never change afterwards. A session attached to a booking MUST use the rate frozen on the booking (008), and a walk in session MUST use the tutor's current rate from 005 at creation (DR-011).
- **FR-013**: `created` MUST move to `preflight` only when the student taps Start session with a valid cap, both participants are present, and neither has another session in `preflight`, `running` or `paused`.
- **FR-014**: `preflight` MUST move to `running` when every preflight check passes. The first such transition sets the start time and emits `session.started`, and later ones emit `session.resumed`.
- **FR-015**: A failed preflight MUST return a session that has never run to `created` with the failure reason shown, and MUST leave a session that has run in `paused` with reason `preflight_failed`.
- **FR-016**: `running` MUST move to `paused` with exactly one reason from `presence_lost`, `cap_reached`, `low_balance`, `payment_failed`, `service_interrupted`, `operator`, and emit `session.paused`. `operator` is set only by 012's `pauseByOperator` and takes effect before the next minute is billed.
- **FR-017**: `paused` MUST move to `preflight` automatically when the cause is resolved for `presence_lost` and `service_interrupted` (both present again), `cap_reached` (cap raised) and `low_balance` (student balance covers the next minute), and when a participant taps Resume for `payment_failed`, `preflight_failed` and `operator` once both are present.
- **FR-018**: Any state other than `ended` MUST move to `ended` when a participant ends the session, with reason `ended_by_student` or `ended_by_tutor`, or `safety_report` when the participant used 014's "Report and end" (Later).
- **FR-019**: A session continuously `paused` for `ABANDON_AFTER_MINUTES` MUST end with reason `abandoned`.
- **FR-020**: A session paused with `cap_reached` MUST end with reason `cap_declined` when the student chooses End in the cap dialog.
- **FR-021**: A session in `created` MUST end with reason `not_started` when the student has been absent for `ABANDON_AFTER_MINUTES`.
- **FR-022**: An operator MUST be able to end any session through 012 with reason `ended_by_operator`, and an unrecoverable fault MUST end it with reason `error`.
- **FR-023**: Every transition MUST be applied under a lock on the session record, MUST be rejected when not allowed from the current state, and MUST be recorded with its actor, reason and time in the audit log through 012's service.
- **FR-024**: Ending MUST be idempotent. A second end request on an ended session returns the ended session without an error and without changing its reason.

**Spending cap**

- **FR-025**: The student MUST confirm a cap before the first start. The cap covers everything the student pays in the session, the deposit, every minute and every fee.
- **FR-026**: The default cap MUST be the planned minutes times the tick amount plus Dakika's fee on that amount, where planned minutes are the booked duration for booked sessions, the link's `suggestedCapMinutes` from 011 for sessions opened from a session link when set, and `DEFAULT_CAP_MINUTES` otherwise, and the fee is computed from `HUB_FEE_PPM` rounded up to a whole shannon.
- **FR-027**: The cap MUST be at least one minute and its fee for walk-in sessions, and at least the deposit, its fee, and one more minute and its fee for booked sessions. Lower caps are refused with code `cap_too_low`.
- **FR-028**: Only the student MUST be able to change the cap, and only upwards. Lower or equal values are refused with code `cap_not_raised`.
- **FR-029**: Total spend MUST be the settled deposit and its routing fee as reported by 008's `getDeposit` (DR-012), plus every paid minute amount and its real fee. Held deposits do not count until settled, but the minimum cap (FR-027) already reserves room for them.
- **FR-030**: Before every payment, System MUST check that total spend plus the payment amount plus its expected fee is at most the cap. The expected fee is the larger of the preflight fee and the last real fee for one minute.
- **FR-031**: Right after each paid minute (and after the deposit settles), if the remaining cap cannot cover the next minute and its expected fee, the session MUST pause with `cap_reached` at once, so no unbillable minute is delivered.
- **FR-032**: When total spend first reaches `CAP_WARNING_PERCENT` of the current cap, System MUST send the student one cap warning with the remaining amount and whole minutes left. Raising the cap re-arms the warning.
- **FR-033**: The minutes left figure MUST be the smaller of what the remaining cap and what the student's balance can pay, and MUST say which limit applies.

**Preflight**

- **FR-034**: Preflight MUST run before the first start and before every resume.
- **FR-035**: Preflight MUST check, in order, both participants present, the tutor's payment account ready and the student's ready (006), both accounts responding on the pinned version, the student's connection to the hub ready with spendable balance for the next minute and its fee, the hub's connection to the tutor ready with room to receive one minute, and the cap headroom.
- **FR-036**: Preflight MUST end with a dry run of one minute's payment that confirms a route exists and returns the fee, without moving money. The dry run request is withdrawn afterwards.
- **FR-037**: For booked sessions whose deposit is not yet settled, preflight MUST also confirm through 008 that the deposit is held.
- **FR-038**: Before the first start, the student MUST see the fee as "{rate} a minute, plus Dakika's fee of {fee per hour} an hour", using the dry run fee times the minutes in an hour.
- **FR-039**: A failed preflight MUST name the side that is not ready in plain language and offer Try again. A route not found failure MUST be retried with the `TICK_RETRY_DELAYS_SECONDS` delays before it is reported.
- **FR-040**: Preflight MUST complete or fail within `PREFLIGHT_TIMEOUT_SECONDS`.
- **FR-041**: The dry run fee MUST be stored on the session as the expected fee for cap checks and estimates.

**Tick engine**

- **FR-042**: Only a session in `running` MUST issue minute payments. Each billed minute is one tick of the frozen tick length, measured by the server from the start of the current running stretch.
- **FR-043**: A minute MUST be billed only at its end, and only if both participants were present for it, meaning each was seen within `PRESENCE_TIMEOUT_SECONDS` before the boundary. A partial minute is never billed.
- **FR-044**: Every running stretch (after start or resume) MUST start a fresh full minute. Time before a pause that did not complete a minute is free.
- **FR-045**: Each billed minute MUST use exactly one payment request created by the tutor's payment account for exactly the tick amount, with the description `dakika:<ses_id>:<seq>` and expiry `TICK_INVOICE_EXPIRY_SECONDS`, paid by the student's payment account through the hub. Keysend is never used.
- **FR-046**: Before paying, System MUST pass every guard in 006's gateway. Allowed operation, payee equals the session's frozen tutor payee, amount equals the frozen tick amount, currency is `FIBER_CURRENCY`, invoice not expired, cap headroom (FR-030), and a precondition evaluated under the payer's send lock that the session is `running` and both are present.
- **FR-047**: Each minute MUST have a sequence number unique within the session, and the store MUST reject a second record for the same session and sequence, so a minute is never paid twice.
- **FR-048**: A minute MUST be shown as paid, counted in totals and emitted as `session.minute_paid` only after the student side reports success and the tutor side reports the request paid.
- **FR-049**: The first minute after a start or a failure MUST be preceded by a dry run of its own payment request.
- **FR-050**: A failed attempt MUST be retried after each delay in `TICK_RETRY_DELAYS_SECONDS`, reusing the same payment request while it is still open, and both screens MUST show retrying during the delays.
- **FR-051**: A fresh payment request for the same minute MUST be created only when the previous one is expired or withdrawn and its payment has failed or was never sent, and an expired or mismatched failure MUST cause at most one fresh request. Replaced requests are kept on the minute's record.
- **FR-052**: System MUST never start a payment for a minute while an earlier payment for that minute is still in progress, and MUST never send two payments for the same session or the same payment account concurrently.
- **FR-053**: After the last retry fails, or when the next boundary arrives while the minute is unresolved, the session MUST pause with `payment_failed` (or `low_balance` when the failure was insufficient balance). A payment that later succeeds is recorded as paid and counted.
- **FR-054**: A payment attempt still in progress after `TICK_PAYMENT_TIMEOUT_SECONDS` MUST be treated as failed for the screen and kept under watch until it reaches a final state.
- **FR-055**: Every attempt MUST be recorded with its time, outcome, plain error and duration on the minute's record and in the audit log, never with secrets.
- **FR-056**: A guard rejection MUST pause the session with `payment_failed`, pay nothing, and record an error row with code `guard_rejected` that 012 reads through `sessions.recentErrors`.
- **FR-057**: When a payment is rate limited by a node, System MUST back off for that node before the next attempt and count it as a retry, not a new minute.
- **FR-058**: The real fee from each paid minute MUST be stored and added to total spend and total fees, and the amount MUST be added to total paid to the tutor.

**Booked sessions**

- **FR-059**: For a session attached to a booking with a held deposit, System MUST NOT bill minutes 1 to `DEPOSIT_MINUTES`.
- **FR-060**: At the end of minute `DEPOSIT_MINUTES` with both present, System MUST ask 008 to settle the deposit exactly once, and MUST start per minute billing at the next minute only after 008 confirms the settlement.
- **FR-061**: A settlement failure MUST be retried with the `TICK_RETRY_DELAYS_SECONDS` delays and then pause the session with `payment_failed`. Resume retries the settlement before any per minute payment.
- **FR-062**: When the deposit settles, the session MUST record `DEPOSIT_MINUTES` deposit minutes and add the deposit amount to total paid, its fee to total fees, and both to total spend.
- **FR-063**: When a booked session ends before the deposit settles, System MUST pay the completed whole minutes as one payment of that many minutes, first while the deposit is still held, then ask 008 to release the deposit.
- **FR-064**: If that single payment fails after its retries, System MUST ask 008 to release the deposit and retry the payment once more. If it still fails, System MUST raise an operator alert and record it as failed for reconciliation (009).
- **FR-065**: A booked session that ends with no completed minute MUST ask 008 to release the deposit and pay nothing.
- **FR-066**: System MUST expose to 008 each participant's first arrival and current presence for a booking's session, so the no-show job can decide and skip deposits the session owns.

**Presence**

- **FR-067**: Each open session screen MUST keep a live connection to `/ws/sessions/{ses_id}` and send a heartbeat every `PRESENCE_HEARTBEAT_SECONDS`.
- **FR-068**: The server MUST also check each connection at the transport level every `PRESENCE_HEARTBEAT_SECONDS`, and a participant counts as present while any of their connections answered either check within `PRESENCE_TIMEOUT_SECONDS`.
- **FR-069**: When a participant of a running session has not been seen for `PRESENCE_TIMEOUT_SECONDS`, the server MUST pause the session with `presence_lost` at once, without waiting for the minute boundary.
- **FR-070**: The client MUST reconnect automatically with increasing delays capped below `PRESENCE_TIMEOUT_SECONDS`, and on every connect the server MUST send a full snapshot.
- **FR-071**: System MUST record presence events (joined, left, timed out, returned) for each participant with server times, for dispute evidence and attendance.
- **FR-072**: Presence MUST be decided only by the server from authenticated connections. A message claiming a role or presence for someone else is ignored.
- **FR-073**: A participant MUST be allowed up to `MAX_CONNECTIONS_PER_PARTICIPANT` live connections per session, and extra connections are refused.
- **FR-074**: A connection MUST be refused when its `Origin` is not the Dakika app origin (`APP_URL`), when the user has neither the 004 session cookie nor 004's partitioned embed cookie, when the user is not a participant, or, for a session with a `session_link_id` opened inside the embed, when 011's `isEmbedAllowed(session_link_id, embed_origin)` returns false.
- **FR-075**: Heartbeats and messages MUST be size limited and rate limited per connection, and abusive connections closed.

**Live screen**

- **FR-076**: The live screen MUST show for the tutor "Earned {amount}. {n} minutes paid." and for the student "{n} minutes, {spent} of {cap}", using only server confirmed values.
- **FR-077**: For booked sessions before the deposit settles, both counters MUST show "Covered by deposit" with the minute count.
- **FR-078**: The receipt ticker MUST show the latest paid lines as "{time}, minute {n}, {amount}, paid", newest first, within 2 seconds of confirmation, and link to the full receipt (009).
- **FR-079**: Paid, retrying, paused and ended states MUST each be shown with words and an icon, never colour alone.
- **FR-080**: The student MUST NOT receive the tutor's balance, and the tutor MUST NOT receive the student's cap, spend, fees or balance. The tutor sees the cap state only as a pause reason.
- **FR-081**: Live updates for screen readers MUST go through one polite region and one assertive region. Paid minutes are announced politely at most once every 60 seconds as a summary, cap warnings and retrying politely, pauses, resumes and the end assertively.
- **FR-082**: The live screen MUST show "Demo speed" whenever the session's tick length is `DEMO_TICK_SECONDS`.
- **FR-083**: The live screen MUST work at 360 px wide with touch targets of at least 44 px, keep End reachable without scrolling, and keep the counter readable at arm's length with digits that do not shift as they change.
- **FR-084**: While the live screen is visible, it MUST ask the browser to keep the screen awake where supported, and release that on end or when hidden.
- **FR-085**: When the page is hidden and the session pauses or ends, the page title MUST reflect the state so the user notices on return.
- **FR-086**: Motion MUST follow DR-056. No animation loops anywhere. The i dot pulses once per confirmed paid minute, paid lines may enter once, both only when the user has not asked for reduced motion, where a colour change replaces the pulse. Nothing flashes.
- **FR-087**: Phone users in own call mode MUST see a one line tip to keep the session page open or use the call on another device.
- **FR-088**: Every user facing string on these screens MUST come from `client/messages/en.json` (DR-055) and MUST NOT use channel, node, invoice, wallet, token or hash.

**Pause, resume, end and summary**

- **FR-089**: Each pause reason MUST have its own plain message for each side, and the paused screen MUST say that nobody is charged while paused.
- **FR-090**: The cap reached dialog MUST be a modal dialog for the student with +$5, +$10, a custom amount and End, converted to shannons by 006's display formatter through `client/lib/money.ts`, rounding down.
- **FR-091**: Resume MUST be available to both participants for `payment_failed`, `preflight_failed` and `operator`, and is not shown for reasons that resolve automatically.
- **FR-092**: End MUST be one tap plus a confirmation dialog, available to both participants in every state except `ended`.
- **FR-093**: On end, both participants MUST be taken to `/s/[ses_id]/summary` showing date, duration, minutes paid, deposit minutes, total, Dakika's fee (student), amount received (tutor), the end reason in words, and a link to the receipt.
- **FR-094**: If a minute is still being paid when the session ends, the summary MUST say "Finishing the last payment" until it resolves and then show final totals.
- **FR-095**: Totals on the summary MUST equal the sum of the paid minute records and the settled deposit exactly.
- **FR-096**: The summary MUST be viewable only by the two participants and operators.

**In room call**

- **FR-097**: In embedded mode, System MUST create a private call room per session that only the two participants can join, with entry credentials issued only to participants and expiring when the session ends.
- **FR-098**: The embedded call MUST be granted camera, microphone and fullscreen only for the call provider's origin, and the page MUST allow framing of that origin only.
- **FR-099**: When the embedded call cannot load, the screen MUST offer "Use your own call instead" without affecting the session.
- **FR-100**: Own call mode MUST request no camera or microphone permission.
- **FR-101**: Call provider failures MUST never pause or end a session. Only presence and payments do.

**Concurrency and recovery**

- **FR-102**: Only one engine instance MUST process minute payments at a time, enforced by a database lock at startup.
- **FR-103**: On startup, the engine MUST resolve every minute record that was being paid by reading its payment status before any new payment, then move every `running` or `preflight` session to `paused` with `service_interrupted`.
- **FR-104**: Timers for minute boundaries, presence and abandonment MUST be rebuilt from stored times after a restart, never from memory alone.
- **FR-105**: Minute boundaries MUST be computed from the start of the running stretch, not by adding delays, so they do not drift.
- **FR-106**: If the engine handles a boundary later than `PRESENCE_TIMEOUT_SECONDS` after it was due, it MUST NOT bill that minute and MUST pause with `service_interrupted`, and an operator alert MUST be raised.
- **FR-107**: Write requests (start, cap, resume, end, join) MUST be safe to repeat, accept an idempotency key, and return the same result for the same key.
- **FR-108**: Every update sent to clients MUST carry the session's state version, and clients MUST ignore updates older than what they have.
- **FR-109**: When a payment connection used by a session stops being ready, the next preflight or minute MUST fail plainly and pause the session, and the session MUST resume only after 006 reports it ready again through the `money.readiness_changed` signal (006/FR-059).

**Events**

- **FR-110**: System MUST emit `session.started`, `session.minute_paid`, `session.paused`, `session.resumed` and `session.ended` with the payloads in `contracts/events.md`, written in the same transaction as the change that caused them.
- **FR-111**: `session.minute_paid` MUST be emitted once per paid minute record, including the early end payment, and never for the deposit (008 emits `deposit.settled`).
- **FR-112**: `session.ended` MUST be emitted once per session with its end reason and final totals, after any final payment has resolved.
- **FR-113**: Events MUST carry ids, never names or emails.
- **FR-114**: Events MUST be consumable by 009 (receipts), 010 (notifications), 011 (webhooks), 012 (audit and metrics) and 015 (analytics) without those features reading 007's tables directly.

**Security and abuse**

- **FR-115**: Only the two participants and operators MUST be able to read a session, and only the student can start, change the cap, and the participants can resume and end.
- **FR-116**: System MUST refuse sessions where the tutor and student are the same account.
- **FR-117**: System MUST flag, without blocking, sessions whose participants connect from the same network and the same browser signature, using salted hashes, never raw addresses in long term storage.
- **FR-118**: System MUST flag a pair for review when the student ends more than `SHORT_SESSION_FLAG_COUNT` sessions with the same tutor in one UTC day before the first minute completes.
- **FR-119**: Risk flags MUST be readable by 012 and 014 and MUST be used by 015 to exclude flagged sessions from pilot metrics.
- **FR-120**: Payment descriptions MUST contain only ids, and logs MUST never contain secrets, preimages, call credentials or cookies.
- **FR-121**: Join and start requests MUST be rate limited per user.
- **FR-122**: Demo speed and the demo flag MUST come from 013's `demoPolicy(tutorId, studentId)` at session creation and be frozen on the session. Demo speed applies only when the tutor is a demo account, and a demo student with a tutor who is not a demo account MUST be refused with `demo_student_real_tutor` (DR-029).

**Observability and targets**

- **FR-123**: System MUST record for each paid minute the time from boundary to confirmed paid, so 012 can show the median and 95th percentile.
- **FR-124**: System MUST expose to 012 the functions in 012's `contracts/owner-read-services.md` (`listForOps`, `getForOps`, `countActive`, `recentTicks`, `recentErrors`, `tickStats`, `activationPairs`, `pauseByOperator`), including error rows with codes `guard_rejected`, `tick_stuck`, `late_boundary`, `early_end_payment_failed` and `deposit_settle_failed` for 012's alert rules.

**Cross feature links**

- **FR-125**: Each minute's record MUST store `payment_started_at`, the time the payment request was created, so 012 can measure payment time.
- **FR-126**: When a session is opened from a session link (`/r/[slug]?link=` or `/embed/[sln_id]`), System MUST redeem the link through 011's `redeemSessionLink` inside the join transaction, store `session_link_id` on the session, and refuse the join with the code 011 returns when redemption fails.
- **FR-127**: When the live page is hidden on a phone, the client MUST report it over the live connection so that, if presence then times out, the pause message explains that the phone suspended the page (DR-028). The report never changes presence itself.
- **FR-128**: System MUST expose the read functions listed in `contracts/service-interfaces.md` for 005 (recent sessions), 008 (attendance), 009 (ticks and sessions), 012, 013 (active sessions, recent paid minutes, minute by payment reference) and 015 (session summaries), so no feature reads 007's tables.

### Key Entities *(include if feature involves data)*

- **Room**: A tutor's reusable meeting place. One per tutor, found by the tutor's slug, holds the call mode.
- **Session**: One live meeting between one tutor and one student, from waiting to end. Holds the frozen rate, payee, tick length and amount, the cap, the state with its pause or end reason, the totals, the optional booking it is attached to, and risk flags.
- **Tick**: One billed payment in a session, normally one minute, or the completed minutes of a booked session that ended early. Holds the sequence number, amount, fee, payment reference, status, attempts and errors.
- **PresenceEvent**: A record that a participant joined, left, timed out or returned, with server time. Evidence for disputes and attendance for 008.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 20 consecutive sessions of 10 minutes on the hosted testnet, every minute shown as paid matches a paid record on the tutor's side, and no minute index has more than one paid record.
- **SC-002**: The median time from a minute's end to its confirmed payment is under 5 seconds and the 95th percentile is under 15 seconds over the pilot.
- **SC-003**: A confirmed minute appears on both screens within 2 seconds in 95 percent of cases.
- **SC-004**: When a participant disappears, the other participant sees the pause within `PRESENCE_TIMEOUT_SECONDS` plus `PRESENCE_HEARTBEAT_SECONDS`, and no minute is billed for time after the last full minute both were present for, in 100 percent of test runs.
- **SC-005**: A student with a balance goes from opening a room link to a running session in under 60 seconds of their own time, once the tutor is present.
- **SC-006**: Across all automated and pilot sessions, total spend never exceeds the cap.
- **SC-007**: After a forced server restart during running sessions, every affected session is resumed or ended with totals that match the payment records, with zero double payments.
- **SC-008**: At least 98 percent of minute payments succeed over the pilot, counting a retry success as a success.
- **SC-009**: In every booked session test, the deposit is either settled once at minute 10 or released once, and the minutes charged equal the whole minutes received.
- **SC-010**: Screen reader users hear at most one routine paid minute announcement per 60 seconds, and hear a pause within 2 seconds of it appearing on screen.
- **SC-011**: The live screen passes WCAG 2.2 AA checks, works at 360 px wide, and the start, extend, resume and end paths can be completed with the keyboard alone.
- **SC-012**: At least 8 of 10 pilot students can say correctly, after their session, what they paid and for how many minutes.
- **SC-013**: Preflight completes in under 5 seconds at the median and under `PREFLIGHT_TIMEOUT_SECONDS` always.

## Assumptions

- Every constant used here is registered in `docs/specs/constants.md` (DR-014). 007 owns `TICK_SECONDS`, `TICK_INVOICE_EXPIRY_SECONDS`, `TICK_PAYMENT_TIMEOUT_SECONDS`, `TICK_RETRY_DELAYS_SECONDS`, `PRESENCE_HEARTBEAT_SECONDS`, `PRESENCE_TIMEOUT_SECONDS`, `ABANDON_AFTER_MINUTES`, `DEFAULT_CAP_MINUTES`, `CAP_WARNING_PERCENT`, `PREFLIGHT_TIMEOUT_SECONDS`, `MAX_CONNECTIONS_PER_PARTICIPANT` and `SHORT_SESSION_FLAG_COUNT`. It reads `DEPOSIT_MINUTES` (008), `HUB_FEE_PPM` and `STUDENT_MAX_FEE_RATE` (006), `DEMO_TICK_SECONDS` (013) and 001's `FIBER_CURRENCY` and `FIBER_VERSION`.
- A tutor's exposure is bounded by one minute plus the retry window, which is the first bounded exception to G1 in constitution v1.1.0 (DR-027) and is disclosed to tutors on the live screen as "Retrying". The session pauses at the latest at the next boundary. For booked sessions the held deposit covers the first `DEPOSIT_MINUTES` instead of per minute payments, the second bounded exception.
- The session is created by the student. Tutors never create sessions, they join them.
- Only one engine process runs on the single VPS in the hackathon. Horizontal scaling is roadmap.
- Presence means being connected to the session page, not being on camera. In own call mode Dakika cannot see the call.
- Mobile browsers suspend background pages, so a student who switches to a call app on the same phone may pause the session. The screen advises using the embedded call or a second device. This is accepted for the hackathon.
- The partial minute before a pause is free, as with the final minute, which favours the student and is consistent with G2.
- A session's first failed preflight returns it to waiting rather than paused, a refinement of the state machine in `docs/5. solution/05-data-model-and-api.md`, which this folder supersedes (DR-001).
- 006 provides the gateway (including `cancelInvoice`, per node serialisation and 429 backoff), payment account readiness, `canReceive`, spendable balance and the `money.readiness_changed` signal. 008 provides `findAttachableBooking`, attach, settle, release and deposit details (DR-023). 013 provides `demoPolicy`. 011 provides session link redemption and the embed origin check. 012 provides the audit service and reads 007's operator functions. 004 provides sign in. 005 provides the slug, profile and rate.
- Demo speed applies only when the tutor is a demo account, and a demo student cannot pay a real tutor, so pilot users never see demo speed (DR-029, 013's `demoPolicy`).
- The embedded call provider is chosen by spike D4. Own call mode is always available.
- Group sessions, tutor initiated sessions, recording, whiteboards and session notes are out of scope.
