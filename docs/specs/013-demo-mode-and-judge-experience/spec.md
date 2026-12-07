# Feature Specification: Demo mode and judge experience

**Feature Branch**: `013-demo-mode-and-judge-experience`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Everything that lets a hackathon judge evaluate Dakika in 2 minutes with zero setup. Demo accounts with fixed sign in code, pre-funded demo tutor and student, demo speed (DEMO_TICK_SECONDS bills one minute's price every 15 seconds, labelled), demo no-show grace, the public /demo-status page (what is real vs mocked, judge guide, live health, example payment references), /demo entry, nightly reset and liquidity refill, protections so demo mode never touches pilot users, and judge-facing evidence (health JSON, operator read-only snapshot)."

## User Scenarios & Testing *(mandatory)*

Actors are the **judge** (a protocol engineer with a few minutes, no account and no wallet), the **visitor** who lands on the demo pages, the **operator** who keeps demo accounts working, and **pilot participants**, who must never be affected. All stories are hackathon scope (**MVP**) except User Story 8, which is **Later**. This feature implements F19, F21 (the public real versus mocked page) and F27.

### User Story 1 - A judge sees money move in two minutes (Priority: P1)

A judge opens the demo entry page, taps "Open as the demo tutor", then opens the same page in a private window (or on a phone) and taps "Open as the demo student". Both are signed in with no email or code. The student opens the tutor's room, keeps the suggested cap and starts. Every 15 seconds one minute's price moves from student to tutor, both counters change, receipt lines appear with payment references, and the screen says "Demo speed". The judge closes the student window and sees the session pause within 15 seconds with no further charge.

**Why this priority**: This is the single most important judging path. It is how a judge experiences guarantees G1 and G2 without setup, as the judge guide in `docs/8. submission/submission/04-hosted-product-and-access.md` promises.

**Independent Test**: On a fresh browser profile plus a private window, follow only the instructions on the demo entry page and time it. The first paid minute must appear in under 2 minutes from opening the page.

**Acceptance Scenarios**:

1. **Given** a free demo pair, **When** the judge taps "Open as the demo tutor", **Then** they are signed in as that pair's tutor, land on the tutor home showing "Ready to get paid", and see a banner saying this is a shared demo account that resets every night.
2. **Given** the judge is already signed in as the demo tutor in this browser, **When** they tap "Open as the demo student", **Then** the page explains that the student must be opened in a private window or another device and offers to continue only after an explicit choice to switch this window.
3. **Given** the demo student is signed in, **When** they open the tutor's room from the link on the demo page and start with the suggested cap, **Then** the first minute is paid within 20 seconds of start and both screens show "Demo speed" with the plain explanation that one minute's price is billed every 15 seconds.
4. **Given** a running demo session, **When** the student window is closed, **Then** the tutor sees "Paused, waiting for the student to reconnect" within `PRESENCE_TIMEOUT_SECONDS` and no further minute is paid.
5. **Given** every demo pair is in a live session, **When** a judge opens the demo entry page, **Then** it says all demo pairs are busy, shows when each became busy, and offers creating their own accounts as an alternative.

---

### User Story 2 - A judge understands what is real and sees the evidence (Priority: P1)

A judge opens the public demo status page and reads, in plain language, what is real (Fiber payments on testnet through Dakika's own hub) and what is simulated (top ups, withdrawals, exchange rate, custody), follows the two minute guide, sees live health (release, ready channels, last paid minute), sees example payment references from demo accounts only, and reads a read only snapshot of the operator figures. The page links to the health JSON, the repository and the video.

**Why this priority**: The rules require saying what is fully working and what is mocked (F21), and judges reward a visible, honest safety model. This page is linked from every footer.

**Independent Test**: Open the demo status page on a fresh profile on a phone and a desktop. Compare the table with the real versus mocked document, check that the live sections update and that every link works.

**Acceptance Scenarios**:

1. **Given** any visitor, **When** they open the demo status page, **Then** they see the testnet banner, the honesty statement, the real versus mocked table rendered from `client/content/demo/real-vs-mocked.ts` and identical in content to `docs/5. solution/08-real-vs-mocked-and-assumptions.md` (DR-047), the two minute guide with demo sign in emails, the fixed code and the instruction to use one normal and one private window or two devices (DR-049), and links to the demo entry page, the health JSON, the repository and the video.
2. **Given** the system is healthy, **When** the live status section loads, **Then** it shows overall status in words and icon, the Fiber release on the hub, ready channel counts, time since the last paid minute and minutes paid in the last 24 hours, and refreshes every 30 seconds while visible.
3. **Given** the health service is unreachable, **When** the page loads, **Then** every static section still renders and the live section says status is unavailable and when it last succeeded.
4. **Given** demo sessions have run, **When** the examples section loads, **Then** it lists the 10 most recent payment references from demo accounts with amount and time, with no names or account details, and never a pilot reference (DR-048).
5. **Given** the snapshot section, **When** it loads, **Then** it shows the hub's public key with a copy button, the Fiber release, tick success rate and median payment time for the last 7 days, and paid minutes split into pilot and demo, matching the operator console for the same window.

---

### User Story 3 - Demo speed and demo rules never touch pilot users (Priority: P1)

Sessions and bookings that involve a demo tutor use demo speed and the demo no-show grace period, chosen once when the session or booking is created and labelled on screen. Sessions and bookings between real (non demo) users are never affected. Demo students cannot pay real tutors, demo accounts cannot change their profile, email or money settings, and every demo maintenance job acts only on demo accounts.

**Why this priority**: F19 criterion 3 requires that demo mode never applies to pilot users. A demo rule leaking to a pilot lesson would bill a real tutor's student four times too fast.

**Independent Test**: Run sessions and bookings for each pair type (demo tutor with demo student, demo tutor with a real student, real tutor with a demo student, real with real) and check the tick length, grace period, label and refusals.

**Acceptance Scenarios**:

1. **Given** a session whose tutor is a demo account, **When** it is created, **Then** its billed minute length is `DEMO_TICK_SECONDS`, each billed minute charges one full minute's price, and both participants see "Demo speed".
2. **Given** a session between two non demo accounts, **When** it is created, **Then** its billed minute length is `TICK_SECONDS` and no demo label appears, whatever the demo settings are.
3. **Given** a demo student, **When** they try to start a session or book with a non demo tutor, **Then** they are refused with a plain message and no deposit, invoice or payment is created.
4. **Given** a booking with a demo tutor, **When** it is created, **Then** its no-show grace period is `DEMO_NO_SHOW_GRACE_MINUTES`, and a booking between non demo accounts keeps `NO_SHOW_GRACE_MINUTES`.
5. **Given** demo settings change while a session or booking is in progress, **When** it continues, **Then** it keeps the values frozen at creation.
6. **Given** a demo account, **When** someone tries to change its email, profile, rate, slug, or delete or export it, or add money through the simulated top up, **Then** the change is refused with an explanation that demo accounts reset every night.

---

### User Story 4 - Demo accounts are ready before any judge arrives (Priority: P1)

The operator runs one provisioning command. It creates a fixed number of demo pairs, each a demo tutor with a ready payment account and generous inbound liquidity and a demo student with a pre funded balance, marks them as demo accounts, and is safe to run again.

**Why this priority**: Pre opened, pre funded demo channels days before judging avoid known channel opening delays (risk R3) and make User Story 1 possible.

**Independent Test**: On a clean testnet deployment run the provisioning command, then run it again. Check that the expected pairs exist once, each tutor is "Ready to get paid", each student has the target balance, and a dry run payment route exists from each student to their tutor.

**Acceptance Scenarios**:

1. **Given** a deployment without demo accounts, **When** the operator runs provisioning, **Then** `DEMO_PAIRS` pairs exist, each tutor's inbound liquidity is `DEMO_TUTOR_INBOUND_CKB`, each student's balance is `DEMO_STUDENT_BALANCE_CKB`, each tutor's rate equals `DEMO_TUTOR_RATE_USD_PER_MINUTE` at the demo exchange rate, and every account is marked demo.
2. **Given** provisioning has already run, **When** it runs again, **Then** nothing is duplicated and missing pieces (for example a channel that failed to open) are retried.
3. **Given** the mainnet profile or demo mode switched off, **When** provisioning runs, **Then** it refuses.
4. **Given** a demo email address, **When** any feature tries to send it an email, **Then** no email is sent, and in app messages are used instead.

---

### User Story 5 - Demo accounts keep working unattended through February 2027 (Priority: P2)

Every night the system resets every idle demo pair (profile back to seed values, tutor earnings returned to the hub, student balance restored) and every hour it tops up any demo tutor or student running low. Results are recorded, the operator is alerted on failure, and the uptime monitor notices if the nightly reset does not run.

**Why this priority**: Judging runs through January and the submitted deployment is frozen, so demo accounts must heal themselves. Each 20 minute judge trial moves about 500 CKB, so without refills the demo tutor would drain within days.

**Independent Test**: Run a long demo session to lower liquidity, then trigger the hourly check and the nightly reset manually. Confirm balances return to their targets, no on chain transaction was needed, a pair in a live session is skipped and retried, and a reset record exists.

**Acceptance Scenarios**:

1. **Given** a demo tutor whose remaining inbound liquidity covers fewer than `DEMO_TUTOR_REFILL_BELOW_MINUTES` minutes at the demo rate, **When** the hourly check runs and the tutor is idle, **Then** the tutor's earnings are paid back to the hub so liquidity is restored, and the result is recorded.
2. **Given** a demo student whose balance is below what that many minutes would cost, **When** the hourly check runs, **Then** the hub pays the student back up to `DEMO_STUDENT_BALANCE_CKB` over the existing account, without opening a new one.
3. **Given** a demo pair in a live or paused session at reset time, **When** the nightly reset runs, **Then** that pair is skipped, retried every 10 minutes for 2 hours, and reported as skipped if still busy.
4. **Given** the nightly reset finishes, **When** the operator looks, **Then** a reset record lists each account with what was done, and the uptime heartbeat was pinged. A failure raises an operator alert.
5. **Given** the reset, **When** it completes, **Then** past demo sessions, receipts and payment references are kept, because they are evidence.

---

### User Story 6 - A judge checks a payment reference live (Priority: P2)

From the examples on the demo status page, a judge taps "Check this payment" and Dakika asks the tutor's payment account, at that moment, for the status and amount of that payment, and shows the answer with the time it was checked.

**Why this priority**: It turns the claim "every receipt line is a payment you can verify" into something a judge can do in one tap.

**Independent Test**: Pick a recent demo payment reference, check it, and compare with the tutor's node record. Try an unknown reference and a malformed one.

**Acceptance Scenarios**:

1. **Given** a payment reference from a demo account, **When** a judge checks it, **Then** they see "Paid", the amount and the time of the check, obtained from the tutor's payment account at that moment.
2. **Given** a reference that is not a demo account payment, pilot references included, **When** it is checked, **Then** the answer is "Not found in the demo", without revealing whether it exists elsewhere.
3. **Given** a malformed reference or too many checks from one address, **When** it is checked, **Then** the request is refused with a plain message and no payment account is contacted.

---

### User Story 7 - A judge sees a no-show deposit resolve in minutes (Priority: P2)

A judge, as the demo student, books a session with the demo tutor starting a few minutes from now, then does not join. After the demo grace period the deposit goes to the tutor, and both see the no-show message. Booking as the tutor and not joining shows the deposit released back to the student instead.

**Why this priority**: Guarantee G3 is otherwise impossible to see in a judging window, because the normal grace period is 10 minutes after a start time.

**Independent Test**: Book with the demo pair for the earliest start time, join only as the tutor, and confirm the deposit settles to the tutor within `DEMO_NO_SHOW_GRACE_MINUTES` plus one minute after the start.

**Acceptance Scenarios**:

1. **Given** a booking with a demo tutor, **When** the booking page offers start times, **Then** the earliest offered time is 2 minutes from now (DR-025).
2. **Given** the tutor is present and the student is not, **When** `DEMO_NO_SHOW_GRACE_MINUTES` have passed after the start, **Then** the deposit is settled to the tutor and both see the no-show messages from the copy document.
3. **Given** the student is present and the tutor is not, **When** the grace period passes, **Then** the deposit is released to the student.

---

### User Story 8 - A private demo pair for each judge (Priority: P3, Later)

A judge can ask for a private, temporary demo pair that nobody else can use, expiring after 24 hours.

**Why this priority**: Shared demo pairs can collide when many judges try at once. Three pairs are enough for the hackathon, so private pairs are Later.

**Independent Test**: Request a private pair, use it, and confirm it disappears after 24 hours and its liquidity returns to the hub.

**Acceptance Scenarios**:

1. **Given** a judge requests a private pair, **When** it is created, **Then** only that browser can sign in to it and it expires after 24 hours.

---

### Edge Cases

- **Two judges pick the same pair.** The entry page assigns the free pair that was handed out least recently. If both still land on one pair, the session rules in 007 allow one live session per tutor, and the second judge sees "This demo tutor is in a session. Try another pair."
- **Same browser for tutor and student.** Cookies are shared between windows of one browser profile. The entry page detects an existing demo sign in and tells the judge to use a private window or another device before switching.
- **Phone path.** The entry page and the guide work at 360 px, and the guide includes typing the demo email and fixed code for judges who prefer signing in on a phone.
- **Judge leaves a session running.** The cap ends spending (default cap is 60 minutes at the rate plus fee, which at demo speed lasts 15 real minutes), the session pauses at the cap and then ends after `ABANDON_AFTER_MINUTES`. Hourly refills restore liquidity.
- **Judge raises the cap repeatedly.** Bounded by the demo student's balance, which the hourly refill restores.
- **Judge creates their own accounts.** Sessions between two judge created accounts are normal accounts at normal speed. The guide says so. A judge created student may pay a demo tutor, which runs at demo speed and is labelled.
- **Demo student tries a pilot tutor's room or booking link.** Refused with "Demo accounts can only book demo tutors" and no money moves.
- **Pilot participant opens a demo tutor's room.** Allowed, labelled "Demo speed", and their own balance is charged at the demo tutor's rate. The demo tutor's card says it is a demo tutor before they start.
- **Fixed code misuse.** The fixed code is accepted only for demo emails, only while demo mode is on and never on mainnet. Typing it for any other email gives the normal wrong code response and counts toward lockout.
- **Demo sign in abuse.** One tap demo sign in is rate limited per address, and creates a normal signed in session that can only reach demo accounts.
- **Profile defacement.** Demo tutor profiles cannot be edited, so names and bios stay as seeded. The nightly reset reapplies them anyway.
- **Developer platform on demo accounts.** Demo accounts cannot register webhook endpoints, so a shared account cannot be used to send requests to arbitrary addresses. API key policy is decided by 011.
- **Refill while a session runs.** Never. Refills and resets skip pairs with a running or paused session.
- **Refill fails (route not found, node down).** Recorded as failed for that account, retried next hour, and an operator alert is raised if a demo tutor stays below threshold for two consecutive checks.
- **Treasury empty.** Refills use money already circulating between the hub and the demo accounts, so they do not need the treasury. Only first time provisioning or a reopened channel needs it, and the treasury alert in 012 covers that.
- **Health or snapshot slow.** The demo status page is static first, live sections load after and fail independently.
- **Clock and time zones.** Times on the demo pages show relative time ("2 minutes ago") with the absolute UTC time on hover, so judges in any zone read them correctly. The nightly reset runs at 00:00 UTC (03:00 Nairobi) when traffic is lowest.
- **Real versus mocked drift.** A check fails if the page's table differs from the document.
- **Accessibility.** Copy buttons announce "Copied". Live status changes are announced politely only when the overall status changes. Every action is keyboard reachable.
- **Freeze.** Feature freeze is 12:00 Nairobi on 17 December. After submission the deployment is frozen at the tag `v1.0.0-hackathon` and the demo keeps running on scheduled jobs with no deploys. Changing demo settings counts as a change to the frozen deployment and is avoided. Later work goes to the separate `dakika` repository and its `next` deployment (DR-050).
- **Testnet problems.** If testnet or the hub is down, the entry page shows the live status and says demo payments are paused, nobody is charged, and the video shows the full flow.

## Requirements *(mandatory)*

### Functional Requirements

#### Demo accounts

- **FR-001**: The system MUST mark specific accounts as demo accounts through a server command only. No web or API route MAY create, remove or change the demo marker.
- **FR-002**: Provisioning MUST create `DEMO_PAIRS` pairs, each with a demo tutor (seeded display name labelled as a demo, subject, rate equal to `DEMO_TUTOR_RATE_USD_PER_MINUTE` at the demo exchange rate, inbound liquidity `DEMO_TUTOR_INBOUND_CKB`) and a demo student (balance `DEMO_STUDENT_BALANCE_CKB`), using emails at `DEMO_EMAIL_DOMAIN`. It MUST be idempotent, MUST retry missing pieces, and MUST refuse when demo mode is off or on mainnet.
- **FR-003**: Demo accounts MUST sign in either with the fixed code `DEMO_SIGNIN_CODE` through the normal sign in screen or with one tap from the demo entry page. The fixed code MUST be accepted only for demo emails, only while `DEMO_MODE_ENABLED` is true and never on mainnet. No email MUST be sent to a demo address.
- **FR-004**: One tap demo sign in MUST be limited to 10 per minute per client address, MUST create a normal signed in session for the chosen demo account, and MUST be audited.
- **FR-005**: Demo accounts MUST NOT be able to change email, profile, rate or slug, delete or export the account, use the simulated top up, or register webhook endpoints. Each refusal MUST say that demo accounts are shared and reset every night.
- **FR-006**: Every signed in screen of a demo account MUST show a banner saying it is a shared demo account that others may use and that resets every night.

#### Demo rules (speed and grace)

- **FR-007**: The system MUST provide one demo policy decision used by 007 and 008. A session or booking is a demo when its tutor is a demo account. Demo sessions MUST use `DEMO_TICK_SECONDS` per billed minute, each billing one full minute's price. Demo bookings MUST use `DEMO_NO_SHOW_GRACE_MINUTES`. All other sessions and bookings MUST use `TICK_SECONDS` and `NO_SHOW_GRACE_MINUTES`.
- **FR-008**: Demo students MUST NOT start sessions with or book non demo tutors. The attempt MUST be refused before any money moves.
- **FR-009**: The values chosen by the demo policy MUST be frozen on the session or booking at creation and MUST NOT change if settings change afterwards.
- **FR-010**: Every demo session screen MUST show "Demo speed" with a plain explanation that one minute's price is billed every `DEMO_TICK_SECONDS` seconds, and demo tutor cards MUST say the tutor is a demo before anyone starts or books.
- **FR-011**: For bookings with a demo tutor, the earliest offered start time MUST be 2 minutes after now (`earliestBookingLeadMinutes`, DR-025), with later slots on 008's `BOOKING_SLOT_MINUTES` grid, so the no-show path can be seen in one sitting.

#### Demo entry page

- **FR-012**: The public demo entry page MUST list each demo pair with its availability (free, or in a session since a given time) and offer "Open as the demo tutor" and "Open as the demo student" for a free pair, assigning by default the free pair handed out least recently.
- **FR-013**: When the browser is already signed in as any account, the entry page MUST say which account, explain that the second person needs a private window or another device, and switch accounts only after an explicit choice.
- **FR-014**: The entry page MUST show the steps of the two minute path, the tutor's room link for the chosen pair, the booking link, and what demo speed means.
- **FR-015**: When every pair is busy, the entry page MUST say so and offer creating one's own accounts.

#### Demo status page

- **FR-016**: The public demo status page MUST show the testnet banner, the honesty statement, the real versus mocked table, the two minute guide (demo emails with copy buttons, the fixed code, the instruction to use one normal and one private window or two devices because two normal windows share cookies (DR-049), the optional no-show booking step, creating one's own accounts), and links to the demo entry page, the health JSON, the repository and the video.
- **FR-017**: The real versus mocked rows MUST have one source, `client/content/demo/real-vs-mocked.ts`, owned by this feature and rendered on `/demo-status` and on 003's `/security` (DR-047). A test MUST fail when the rows differ from the table in `docs/5. solution/08-real-vs-mocked-and-assumptions.md`.
- **FR-018**: A live status section MUST read the public health address every 30 seconds while visible and show overall status (words and icon), hub Fiber release, ready channels, time since the last paid minute and minutes paid in 24 hours. If health cannot be read, it MUST say so with the time of the last success, and the rest of the page MUST still work.
- **FR-019**: A public read only snapshot MUST provide the hub's public key, Fiber release, ready channel count, tick success rate and median payment time for the last 7 days, and paid minutes for pilot and demo populations, with tick success, latency and sessions from 012's `operationalMetrics` and health, and paid session minutes and activated tutors from 015's `productMetrics` (DR-042, demo minutes as 012's raw count because 015 excludes demo accounts), never computed in this feature, with no personal data, refreshed at most once a minute.
- **FR-020**: An examples section MUST list the 10 most recent payment references from demo accounts with amount, minute number and time, without names, emails or account ids. Pilot payment references MUST never be published (DR-048).
- **FR-021**: The demo status page and the judge guide on it MUST be linked from the footer of every page, MUST work at 360 px (DR-049), and MUST render its static content without client side scripts.
- **FR-022**: Plain language on the demo pages MUST follow the glossary. A clearly labelled "For engineers" section MAY use technical Fiber terms (hub, node, channel, payment hash, fnn), because its audience is judges.

#### Payment check

- **FR-023**: A judge MUST be able to check a payment reference from a demo account, and the system MUST then ask the tutor's payment account for that payment's current status and amount and return them with the check time.
- **FR-024**: References that are not demo account payments MUST return "Not found in the demo" without contacting any payment account. Malformed references MUST be refused before any lookup. Checks MUST be limited to 20 per minute per client address and cached for 30 seconds per reference.

#### Maintenance

- **FR-025**: An hourly liquidity check MUST, for each idle demo tutor whose remaining inbound liquidity covers fewer than `DEMO_TUTOR_REFILL_BELOW_MINUTES` minutes at the tutor's rate, return the tutor's earnings to the hub, and for each idle demo student whose balance covers fewer than that many minutes including the fee, have the hub pay the student back up to `DEMO_STUDENT_BALANCE_CKB` over the existing account, using 006's `hub_refill` payment, which 006 allows only toward demo accounts (DR-046).
- **FR-026**: A nightly reset at `DEMO_RESET_CRON` MUST, for each idle pair, call 011's `developers.closeAccount` for both demo accounts so no API key, webhook endpoint or session link survives (DR-045), reapply the seed profile, run the same refills regardless of threshold, and confirm a payment route from student to tutor with a dry run. Busy pairs MUST be retried every 10 minutes for up to 2 hours and then reported as skipped.
- **FR-027**: Resets and refills MUST select accounts only through the demo marker and MUST check each target is a demo account immediately before acting. They MUST NOT touch any non demo account, session, booking, receipt or balance.
- **FR-028**: Resets and refills MUST NOT delete demo sessions, bookings, receipts, payment references or audit entries, so every reference listed on `/demo-status` or in 016's submission keeps a receipt in 009 (009/FR-044, DR-048).
- **FR-029**: Every reset and refill run MUST be recorded with trigger, start and finish times, status and per account results, MUST write audit entries, MUST ping 012's `demo_reset` heartbeat after the nightly reset, and MUST let the operator console raise an alert when a run fails or a demo tutor stays below threshold for two consecutive checks.
- **FR-030**: The operator MUST be able to start a reset and refill one demo tutor from the console (012), with the same safety rules.
- **FR-031**: Demo mode MUST be switched on and off with `DEMO_MODE_ENABLED`. When off, the entry page MUST say demo accounts are unavailable, the fixed code and one tap sign in MUST be refused, maintenance MUST not run, and the demo status page MUST still show the honesty content. Demo settings MUST be rejected on mainnet.
- **FR-032**: Every nightly or manual reset MUST check, before and after it acts, that each payment reference listed on `/demo-status` or in 016's submission evidence still resolves to the same unchanged demo receipt, and MUST mark the run failed (raising 012's `demo_reset_failed` alert) if any does not (DR-048).

### Key Entities *(include if feature involves data)*

- **Demo account marker**: Marks a user account as a demo account, with role, pair number, the seed profile to restore, and when it was last handed out on the entry page. Owned by this feature, keyed by the user id owned by 004.
- **Demo reset**: One maintenance run (nightly reset, hourly liquidity check, or operator triggered), with trigger, who started it, times, status (running, succeeded, partial, failed) and a result per demo account (what was done, amounts moved, skipped or failed and why).
- **Demo policy decision (not stored)**: For a tutor and student, whether the session or booking is a demo, whether it is allowed, the billed minute length, the no-show grace and the label. The chosen values are stored by 007 and 008 on their own records.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first time judge on a fresh browser profile sees the first paid minute within 2 minutes of opening the demo entry page, in 9 of 10 timed trials by people who did not build the product.
- **SC-002**: In tests of every pair combination, 100 percent of sessions and bookings between non demo accounts use normal speed and grace, and 0 demo maintenance actions touch a non demo account.
- **SC-003**: Demo pairs are usable (tutor ready, student balance at or above the refill threshold, route confirmed) at least 99 percent of hourly checks from 13 December 2026 to 28 February 2027.
- **SC-004**: The demo status page's largest content appears in under 2.5 seconds on a mid range phone over 4G and passes WCAG 2.2 AA.
- **SC-005**: The real versus mocked table on the page matches the document at every merge.
- **SC-006**: A judge can verify a listed payment reference in one tap, with an answer in under 3 seconds.
- **SC-007**: The no-show path is visible in under 10 minutes from booking with the demo pair.

## Assumptions

- Demo pairs default to 3 (`DEMO_PAIRS`), matching the three demo tutors in the liquidity budget of `docs/5. solution/04-fiber-integration-design.md`.
- Demo tutors charge `DEMO_TUTOR_RATE_USD_PER_MINUTE` of 0.25, the worked example rate in the integration design (25 CKB a minute at the demo exchange rate). Demo students hold `DEMO_STUDENT_BALANCE_CKB` of 2,000, the student channel size in the liquidity budget. `DEMO_TUTOR_REFILL_BELOW_MINUTES` is 60. `DEMO_RESET_CRON` is `0 0 * * *` (00:00 UTC, 03:00 Nairobi). `DEMO_EMAIL_DOMAIN` is `demo.dakika.codewitheugene.top`, which has no mail records. All are in [`docs/specs/constants.md`](../constants.md) under 013 (DR-014), with `DEMO_MODE_ENABLED` and `DEMO_SIGNIN_CODE` in its environment table.
- `DEMO_SIGNIN_CODE` is a six digit code published on the demo status page by design (F27). It is a setting rather than hard coded so it can be changed if abused.
- Demo mode is decided by the tutor because the tutor's room sets the terms, and because judge created students paying a demo tutor should also see demo speed. This interprets F19 criterion 3 ("only to sessions involving demo accounts, never to pilot users") together with the refusal in FR-008.
- Refills move money in a loop that already exists (student to hub to tutor, then tutor to hub and hub to student) over existing accounts, so they need no new on chain transaction and no treasury funds. 006 provides the operations `money.demoReturnTutorBalance` (tutor pays a hub invoice) and `money.demoRefillStudent` (hub pays a student invoice with the `hub_refill` kind, allowed only toward demo accounts, DR-046). Demo fees collected by the hub are returned to the student in the refill and are excluded from pilot revenue figures.
- Session and booking rules (one live session per tutor, cap, presence, deposit resolution) are owned by 007 and 008. This feature only supplies policy values and refusals.
- The payment check reads the tutor node's record through 006's gateway read operation. It never pays or changes anything.
- Pilot payment references are never published on `/demo-status` or in the submission, even with consent (DR-048). Evidence of the pilot is aggregate figures only.
- The repository and video links on the demo status page come from 016's submission content.
- Emails to demo accounts are suppressed by 010 based on `DEMO_EMAIL_DOMAIN`. In app notifications still appear.
- Bookings follow 008. 008 calls `demoPolicy` before any hold, freezes the grace as `Booking.grace_minutes` and the flag as `Booking.is_demo` (DR-029).
- The judge guide says one normal and one private window, or two devices, because two normal windows share cookies (DR-049). The copy in `docs/8. submission/submission/04-hosted-product-and-access.md` follows the same rule through 016.
- Demo accounts never receive email (010 suppresses `DEMO_EMAIL_DOMAIN`) and cannot register webhooks (011) (DR-045).
