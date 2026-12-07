# Feature Specification: Bookings and deposits

**Feature Branch**: `008-bookings-and-deposits`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Booking page /b/[slug] (time picker within BOOKING_MAX_LEAD_HOURS, durations, tutor availability from 005, time zones), deposit = DEPOSIT_MINUTES x rate held as a hold invoice (preimage generated and encrypted server side), booking confirmation only when Received, deposit lifecycle (held, settled at minute 10 with both present, settled on student no-show after NO_SHOW_GRACE_MINUTES or DEMO_NO_SHOW_GRACE_MINUTES, released on tutor no-show, neither present, timely cancel, or session ending before minute 10 with completed minutes billed by 007), cancellation policies (late_cancel_policy), attaching a room-link session to an open booking for the same pair, row locking and job idempotency, resolution job and alerting on stuck holds, reminders via 010, calendar file (.ics), rescheduling (later story), deferred deposits for bookings beyond 12 h (later), all user copy for deposit states, events emitted."

**Sources**: `docs/5. solution/02-user-journeys.md` (J3, J5), `docs/5. solution/04-fiber-integration-design.md` (constants, section E), `docs/5. solution/05-data-model-and-api.md`, `docs/5. solution/06-security-trust-and-compliance.md` (T6, T7), `docs/6. features/02-must-feature-specs.md` (F14, F15), `docs/6. features/01-feature-list-and-priorities.md` (F25, F29, W09), `docs/6. features/03-screens-and-copy.md` (S7, no-show messages), `docs/7. build-steps/04-spikes-and-decisions.md` (D3).

## User Scenarios & Testing *(mandatory)*

Guarantee G3 ("No-shows are handled fairly") is the reason this feature exists. A tutor who blocks out time should not lose it to a student who never comes, and a student who books should never lose money to a tutor who never comes. The deposit is the instrument, and its fate in every possible situation is decided by fixed, published rules that run automatically.

Hackathon scope follows the feature index in `docs/specs/README.md` (008 is MVP). US1 to US5 are built for the 18 December submission. US6 is built if time allows (F29 is a Could). US7 and US8 are specified now and built later.

### User Story 1 - Student books a lesson and holds a deposit (Priority: P1)

A student opens a tutor's booking link, picks a start time in the next `BOOKING_MAX_LEAD_HOURS`, picks a duration, reads the price estimate and the one sentence deposit policy, and taps "Book and hold deposit". Dakika holds `DEPOSIT_MINUTES` of the tutor's rate from the student's balance. The booking is confirmed only once the hold is in place, and both people see the confirmation with the time in their own time zone and the room link.

**Why this priority**: Without a held deposit there is no protection against no-shows (G3) and F14 is a Must. It is also the most visible demonstration of Fiber hold payments in the submission.

**Independent Test**: With a ready tutor and a topped up student on testnet, book a slot 30 minutes ahead. The booking shows "Deposit held", the student's spendable balance drops by the deposit plus its expected fee as held money, the tutor sees the booking on their home screen, and the deposit's record on the tutor's payment account shows it as held but not yet received by the tutor.

**Acceptance Scenarios**:

1. **Given** a ready tutor with a rate and a student whose balance covers the deposit and its fee, **When** the student opens `/b/{slug}`, **Then** they see the tutor card, start times on a fixed interval from the earliest allowed slot up to `BOOKING_MAX_LEAD_HOURS` ahead in their own time zone, the duration choices, a price estimate for the chosen duration, the deposit amount and the deposit policy sentence before confirming.
2. **Given** the student picked a slot and a duration, **When** they tap "Book and hold deposit", **Then** the screen shows a holding state and, within the confirmation timeout, changes to "Deposit held. See you at {time}." with the room link, an "Add to calendar" action and the cancellation terms.
3. **Given** the hold has been requested, **When** the tutor's payment account has not yet reported the deposit as held, **Then** the booking is not confirmed, does not appear on the tutor's schedule, and no `booking.created` event is emitted.
4. **Given** the student's balance cannot cover the deposit and its fee, **When** they try to book, **Then** booking is blocked before any hold is attempted, with "You need {amount} in your balance to hold the deposit." and an "Add money" action that returns them to the same slot afterwards.
5. **Given** the hold attempt fails or is not confirmed within the confirmation timeout, **When** the timeout passes, **Then** the hold request is withdrawn, the booking is marked failed, nothing remains held, and the student sees "We could not hold your deposit, so the booking was not made. Nothing was taken from your balance."
6. **Given** a student is not signed in, **When** they open the booking link, **Then** they can browse slots and the estimate without signing in, and are asked to sign in or sign up only when they tap "Book and hold deposit", returning to the same choice afterwards.
7. **Given** the tutor's payment account is not ready, **When** a student opens the booking link, **Then** slots are visible but booking is disabled with "{tutor} is still setting up payments. Booking opens once they are ready."

---

### User Story 2 - The deposit resolves fairly when someone does not show (Priority: P1)

At the booked start time plus the grace period, Dakika decides automatically what happens to every held deposit whose lesson did not get going. A student who never comes forfeits the deposit to the tutor. A tutor who never comes, or a lesson nobody attends, releases the deposit back to the student. Both people get a plain message explaining the outcome. Operators are alerted if any hold is left unresolved.

**Why this priority**: F15 is a Must and a guarantee. An unresolved hold also locks the student's money and the hub's liquidity for up to `HOLD_FINAL_EXPIRY_MS`, so the resolution must never be skipped.

**Independent Test**: Using a demo tutor and demo student (grace `DEMO_NO_SHOW_GRACE_MINUTES`, because the tutor is a demo account), book a slot. Scenario A, only the tutor opens the room, and after the grace period the tutor's balance rises by the deposit and both see the no-show messages. Scenario B, only the student opens the room, and after the grace period the student's spendable balance returns to its pre booking value.

**Acceptance Scenarios**:

1. **Given** a held deposit and the tutor was present in the room while the student was not, **When** the grace period after the start time ends, **Then** the deposit is settled to the tutor, the booking becomes "Student did not attend", the tutor sees "{student} missed the session. You received the {amount} deposit." and the student sees "You missed your session with {tutor}. Your deposit went to {tutor}."
2. **Given** a held deposit and the student was present while the tutor was not, **When** the grace period ends, **Then** the deposit is released, the student's spendable balance goes back up by the full held amount, the booking becomes "Tutor did not attend", the student sees "{tutor} did not join. Your deposit has been released back to you." and the tutor sees "You missed a booked session with {student}. Their deposit was returned."
3. **Given** neither person was present, **When** the grace period ends, **Then** the deposit is released and both are told "Neither of you joined, so the deposit was released back to {student}."
4. **Given** both people were present but no session had started by the grace period end, **When** a further `ABANDON_AFTER_MINUTES` pass without a session starting, **Then** the deposit is released with reason `not_started` and the booking is flagged for operator review (DR-024).
5. **Given** a session for the booking is running with both present at the grace period end, **When** the resolution runs, **Then** it leaves the deposit to the session rules in US3 and changes nothing.
6. **Given** a deposit is still held `HOLD_UNRESOLVED_ALERT_MINUTES` after its resolution time, **When** the resolution job runs, **Then** an operator alert is raised with the booking reference, its state and the last error.
7. **Given** a deposit is still held as its hold approaches expiry, **When** the safety point `HOLD_SAFETY_RELEASE_MINUTES` before expiry is reached, **Then** it is released automatically, both people are told "We released your deposit back to you because the lesson did not go ahead in time.", and an operator alert is raised.
8. **Given** the resolution job runs twice at the same time or crashes half way, **When** it runs again, **Then** each deposit is resolved exactly once, and the outcome already decided is completed rather than reversed.

---

### User Story 3 - A booked lesson uses the deposit for its first minutes (Priority: P1)

When a booked lesson goes ahead, the deposit pays for its first `DEPOSIT_MINUTES` minutes. If both people stay that long, the deposit is settled at that point and per minute payments take over. If the lesson ends sooner, the deposit is released and the student pays only for the whole minutes they had. A session opened from the plain room link by the same tutor and student while their booking is open is attached to the booking automatically, so the deposit is never charged twice and never resolved twice.

**Why this priority**: This is what makes the deposit fair rather than a fee. G1, G2 and G3 must all hold for booked sessions, and the demo shows "Covered by deposit" counting up.

**Independent Test**: Book a demo slot, both join, start the session, and wait past the tenth billed minute. The deposit line on the receipt turns from held to settled and minute 11 is paid as a normal minute. Repeat and end at minute 6. The deposit line shows released and one payment for 6 minutes appears.

**Acceptance Scenarios**:

1. **Given** a confirmed booking with a held deposit, **When** the student starts a session from the booking or from the tutor's room link, **Then** the session is linked to the booking, uses the rate frozen in the booking, and the student's counter shows "Covered by deposit" for the first `DEPOSIT_MINUTES` minutes.
2. **Given** a linked session reaches the end of its tenth billed minute with both present, **When** the session engine asks for settlement, **Then** the deposit is settled exactly once, the booking becomes completed, and per minute payments start from minute 11.
3. **Given** a linked session ends before its tenth billed minute, **When** it ends for any reason, **Then** the deposit is released with reason `ended_early`, the booking becomes completed, and the session feature bills the completed whole minutes as one payment.
4. **Given** a pair has an open booking, **When** a second session is attempted for the same pair while one linked session is active, **Then** no second session is linked and the deposit stays with the first.
5. **Given** a pair has two open bookings, **When** a session starts from the room link, **Then** it is linked to the open booking with the earliest start time.
6. **Given** the settlement request fails on the first attempt, **When** it is retried, **Then** settlement completes without paying twice, and the session's per minute payments do not start until the deposit is confirmed settled.

---

### User Story 4 - Either person cancels under a clear policy (Priority: P2)

A student can cancel a booking. If they cancel at least `LATE_CANCEL_WINDOW_HOURS` before the start, the deposit is released. If they cancel later, the tutor's late cancellation policy applies, either the deposit goes to the tutor (default) or it is released. A tutor can cancel at any time and the deposit is always released. Before confirming a cancellation, the person sees exactly what will happen to the deposit.

**Why this priority**: F25 is a Should and fourth on the cut list. The default policy keeps working even if the policy choice is cut.

**Independent Test**: Book two slots. Cancel the first while outside the late window and see the deposit released. Cancel the second inside the late window with the default policy and see the deposit go to the tutor.

**Acceptance Scenarios**:

1. **Given** a confirmed booking more than `LATE_CANCEL_WINDOW_HOURS` away, **When** the student opens Cancel, **Then** the confirmation says "If you cancel now, your deposit comes back to you." and confirming releases the deposit.
2. **Given** a confirmed booking inside the late window and the tutor's policy is "deposit to tutor", **When** the student opens Cancel, **Then** the confirmation says "If you cancel now, your {amount} deposit goes to {tutor}, as their policy says." and confirming settles the deposit to the tutor.
3. **Given** a confirmed booking inside the late window and the tutor's policy is "refund", **When** the student cancels, **Then** the deposit is released.
4. **Given** a confirmed booking, **When** the tutor cancels at any time before a session starts, **Then** the deposit is released and the student sees "{tutor} cancelled the lesson. Your deposit was released back to you."
5. **Given** a tutor changes their late cancellation policy, **When** an existing booking is cancelled, **Then** the policy that was shown when the booking was made applies.
6. **Given** a session is linked to the booking, **When** either person tries to cancel, **Then** cancellation is refused with "This lesson has started. End the session instead." because the deposit belongs to the session rules.

---

### User Story 5 - Both people see and manage their bookings (Priority: P2)

Tutors and students have a bookings list and a booking detail page. Each booking shows the time in the viewer's time zone (and the other person's time zone where it differs), the duration, the deposit and its current state in words and an icon, the room link, a calendar file to add it to any calendar app, and the actions allowed now.

**Why this priority**: Needed for the tutor home's "upcoming bookings" (S4) and for people to find their room link. Cheap once US1 exists.

**Independent Test**: Make a booking and open `/bookings` as each participant. Both see it with the correct local time, the state "Deposit held" and a working calendar download that imports into a phone calendar at the right time.

**Acceptance Scenarios**:

1. **Given** a signed in tutor or student, **When** they open `/bookings`, **Then** they see upcoming bookings first in start order, then past bookings with their outcome, and each entry states the deposit state in words.
2. **Given** a participant opens `/bookings/{bkg_id}`, **When** the deposit changes state, **Then** the page reflects the new state without a manual reload within a few seconds.
3. **Given** a participant taps "Add to calendar", **When** the file opens in a calendar app, **Then** the event has the correct start and end in absolute time, a title naming the other person, the room link, and no payment or technical vocabulary.
4. **Given** a booking is cancelled after the calendar file was added, **When** the participant downloads the file again, **Then** it marks the same event as cancelled.
5. **Given** someone who is not a participant, **When** they request a booking page or its calendar file, **Then** they get "not found" and learn nothing about the booking.

---

### User Story 6 - Reminders before a booked lesson (Priority: P3)

Both people get a reminder before a booked lesson with the time and the room link, so fewer lessons are missed. Reminders stop if the booking is cancelled.

**Why this priority**: F29 is a Could. Fewer no-shows is good for both sides, but the deposit rules work without it.

**Independent Test**: Book a lesson more than an hour ahead and see a reminder arrive at the reminder points. Cancel another and confirm no reminder arrives for it.

**Acceptance Scenarios**:

1. **Given** a confirmed booking, **When** a reminder point is reached, **Then** both participants receive a reminder through the notification feature, respecting their notification preferences.
2. **Given** a booking is cancelled or resolved, **When** a reminder point for it is later reached, **Then** no reminder is sent.

---

### User Story 7 - Rescheduling a booking (Priority: P4, later)

A student or tutor proposes a new time. The other person accepts or declines. On acceptance the booking moves, and the deposit is kept if its hold still covers the new time, otherwise a fresh deposit is held for the new time and the old one is released.

**Why this priority**: Useful but not needed for the hackathon. Cancel and rebook covers the need for now.

**Independent Test**: Propose a new time 1 hour later, accept as the other person, and see the booking move with the deposit still held.

**Acceptance Scenarios**:

1. **Given** a confirmed booking, **When** one participant proposes a new time and the other accepts, **Then** the booking moves to the new time and both are notified.
2. **Given** the new time's resolution would fall after the current hold's safety point, **When** the change is accepted, **Then** a new deposit is held for the new time before the old one is released, and if the new hold fails the booking stays at its original time.
3. **Given** a proposal is declined or not answered before the original start, **When** the original start arrives, **Then** the booking proceeds at its original time.

---

### User Story 8 - Booking further ahead with a deferred deposit (Priority: P5, later)

A student books up to 14 days ahead. No money is held at booking. Dakika takes the deposit `BOOKING_MAX_LEAD_HOURS` before the lesson, when a hold can safely cover it. If the deposit cannot be held then, the student is asked to add money, and if it still cannot be held the booking is cancelled and the tutor's time is freed.

**Why this priority**: W09 and Phase 1 of the roadmap. Needs dependable reminders and payment retries.

**Independent Test**: Book 3 days ahead and see "Deposit will be held on {date}". At that point the deposit is held and the booking becomes like any US1 booking.

**Acceptance Scenarios**:

1. **Given** a deferred booking, **When** the deposit time arrives and the balance is enough, **Then** the deposit is held and the booking continues as in US1.
2. **Given** the balance is not enough at the deposit time, **When** the student is notified and still has not added money by a cutoff, **Then** the booking is cancelled with no charge and both are told why.

---

### Edge Cases

**Booking creation**

- A student double taps "Book and hold deposit" or retries after a network timeout. Only one booking and one hold exist for that student, tutor and start time.
- Two students pick the same slot at the same moment. One booking succeeds, the other is told "That time was just booked. Please pick another." and nothing is held for them.
- A tutor's own account opens their booking link. Booking is refused with "You cannot book yourself."
- A demo student opens a real tutor's booking link. Booking is refused before any hold with "Demo accounts can only book demo tutors." (DR-029).
- The student's balance is enough for the deposit but not for its fee. Booking is blocked with the full amount needed shown.
- The tutor changes their rate while a student is on the booking page. The estimate and deposit shown on the confirm step are rechecked on submit, and if they changed the student sees the new amounts and confirms again.
- The chosen slot moves into the past or out of the booking window while the page is open. Submit is rejected with "That time is no longer available." and the slot list refreshes.
- The student's payment succeeds slowly and the hold arrives after the confirmation timeout. The withdrawn hold request is refused by the tutor's payment account and nothing stays held, and the operator page records the late attempt.
- A testnet route is not ready right after a channel opened. The hold is retried within the confirmation timeout before failing.
- The tutor's payment account is unreachable at booking time. Booking fails with "We could not reach {tutor}'s payment account. Nothing was taken. Please try again in a few minutes."
- Two bookings for the same tutor overlap in time. The second is refused. Back to back bookings are allowed.
- A student books several tutors at once. Allowed, each with its own deposit.

**Time and time zones**

- The student and tutor are in different time zones. Each sees times in their own zone, the booking page also shows the tutor's local time for the chosen slot, and stored times are absolute.
- A slot falls in a daylight saving change in the student's zone (for example a UK student in March). The slot list is built from absolute instants, so no slot is skipped or doubled, and each is labelled in local time with the correct offset.
- The device clock is wrong. The server's clock decides the window, the earliest slot and the resolution time.
- A booking near midnight shows the correct date for each viewer.

**Resolution**

- Presence flickers, for example the student joins for 20 seconds at minute 3 and leaves. Any presence in the room between booking and resolution counts as present for no-show purposes, and the session rules decide money once a session starts.
- The tutor joins only after the grace period. The resolution has already happened and is final. The booking page explains the outcome.
- The resolution job is down for an hour. When it restarts it resolves every overdue deposit in start order, and the stuck alert fires for any past the alert threshold.
- Settlement or release fails because the tutor's payment account is unreachable. The decision is recorded first, retried every job run, never switched to the opposite outcome, and alerted after the stuck threshold.
- The release attempt reports that the deposit was already released, or the settle attempt reports it was already settled. This is treated as success.
- A deposit's hold is reported in an unexpected state (for example expired or missing). The deposit is marked for operator review and an alert is raised, and no money action is retried blindly.
- The student's hold payment fails back on its own (for example a forced close of a channel). The deposit becomes released with an operator note, and both are told the deposit is no longer held.

**Sessions**

- A walk in session for the pair started before the booking was made. It is not linked to the later booking.
- A linked session pauses before minute 10 and is abandoned. It ended early, so the deposit is released and completed minutes are billed.
- A linked session is still paused at minute 10. Settlement waits until the session's tenth billed minute ends with both present.
- A cap lower than the deposit plus its fee is set for a booked session. The session feature refuses it, because the cap must cover the deposit.

**Abuse and permissions**

- A student books many slots and never comes. Each no-show costs them the deposit. More than `OPEN_BOOKINGS_MAX_PER_STUDENT` open bookings per student is refused.
- A tutor books with a second student account to block their own calendar. Allowed but harmless, they pay their own hub fee only if settled.
- Someone guesses booking ids. Responses for bookings they are not part of are "not found".
- A request tries to set the deposit amount, the policy, the grace period or the tutor's payee. These are always computed on the server and never accepted from the client.

**Clients**

- Slow 3G. The booking page is usable before scripts finish, and the confirm step shows progress rather than freezing.
- A screen reader user picks a slot. Slots are a grouped list of choices with day headings, and state changes are announced once.
- 360 px wide screen. The slot picker, estimate and policy fit without horizontal scrolling, with 44 px targets.

## Requirements *(mandatory)*

### Functional Requirements

**Booking page and slot choice**

- **FR-001**: The booking page `/b/{slug}` MUST show the tutor card (owned by 005), the rate in the visitor's display currency, the promise line, and the booking form, and MUST be viewable without signing in.
- **FR-002**: The system MUST offer start times every `BOOKING_SLOT_MINUTES`, from the earliest allowed slot up to `BOOKING_MAX_LEAD_HOURS` after the current server time, and MUST refuse any start time outside that window.
- **FR-003**: The system MUST offer only start times that 005 confirms as bookable for the chosen duration (availability, bookings open, readiness), and MUST re-check this on submit.
- **FR-004**: The system MUST hide slots that overlap any of the tutor's confirmed or pending bookings for the chosen duration.
- **FR-005**: The system MUST offer exactly the durations in `BOOKING_DURATIONS_MINUTES` (DR-025), each at least `DEPOSIT_MINUTES` long.
- **FR-006**: The system MUST show, before confirmation, the price estimate for the chosen duration including Dakika's fee, the deposit amount, the deposit's expected fee, and the deposit policy sentence from the copy table.
- **FR-007**: The system MUST show slot times in the viewer's time zone with the date, and the tutor's local time for the chosen slot when the zones differ.
- **FR-008**: The system MUST store and exchange start times as absolute UTC instants and compute every time window on the server.

**Creating a booking and holding the deposit**

- **FR-009**: Only a signed in student MAY create a booking, and a user MUST NOT book their own tutor profile.
- **FR-010**: The system MUST refuse a booking when the tutor's payment account is not ready, with the copy in US1 scenario 7.
- **FR-011**: The system MUST compute the deposit on the server as the tutor's current rate times `DEPOSIT_MINUTES`, and MUST freeze on the booking the rate, the deposit amount, the late cancellation policy, the grace period and the resolution time.
- **FR-012**: The system MUST check, before attempting a hold, that the student's spendable balance covers the deposit plus its expected fee, and MUST refuse with the needed amount otherwise.
- **FR-013**: The system MUST generate a fresh random secret for each deposit on the server, store it encrypted at rest, and MUST NOT send it to any browser, write it to any log, return it in any API, or give it to the tutor's payment account before settlement is decided.
- **FR-014**: The system MUST place the deposit as a hold on the tutor's payment account that can be either settled to the tutor or released to the student, with a hold lifetime of at least `HOLD_FINAL_EXPIRY_MS`.
- **FR-015**: The student's payment for the hold MUST pass the same payee, amount and currency guards as any payment, MUST be sent without the short timeout used for per minute payments, and MUST carry an expiry limit of `TLC_EXPIRY_LIMIT_MS`.
- **FR-016**: The system MUST confirm a booking only when the tutor's payment account reports the deposit as held, and MUST NOT show the booking to the tutor or emit `booking.created` before then.
- **FR-017**: If the hold is not confirmed within `DEPOSIT_CONFIRM_TIMEOUT_SECONDS`, or the student's payment fails, the system MUST withdraw the hold request so that no later payment can be held, mark the booking failed, and tell the student nothing was taken.
- **FR-018**: The system MUST make booking creation safe to retry so that a repeated request for the same student, tutor and start time never creates a second booking or a second hold.
- **FR-019**: The system MUST prevent two pending or confirmed bookings for the same tutor from overlapping in time, even under concurrent requests.
- **FR-020**: The system MUST limit a student to `OPEN_BOOKINGS_MAX_PER_STUDENT` open bookings (requested or confirmed) at a time (DR-025).

**Deposit lifecycle and resolution**

- **FR-021**: A deposit MUST move only through the states pending, held, settling, settled, releasing, released and failed, as defined in the data model, and every transition MUST record its reason and time.
- **FR-022**: Once a deposit's outcome is decided as settle or release, that decision MUST be final. Retries MUST only complete the decided outcome and MUST never switch to the other.
- **FR-023**: Every change to a booking's deposit, from the resolution job, the session engine, a cancellation or an operator, MUST be made while holding an exclusive lock on that booking so no two actors can decide its outcome.
- **FR-024**: A resolution job MUST run every minute and act on every deposit whose resolution time has passed, whose decided outcome is not yet complete, whose hold confirmation is overdue, or whose safety point has passed.
- **FR-025**: The resolution time MUST be the booked start plus the grace frozen on the booking at creation, which is `DEMO_NO_SHOW_GRACE_MINUTES` when the tutor is a demo account and `NO_SHOW_GRACE_MINUTES` otherwise, as returned by 013's `demoPolicy` (DR-029). Later changes to demo mode MUST NOT change an existing booking.
- **FR-026**: At the resolution time, if no session is linked, the system MUST decide from room presence recorded by 007 up to the resolution time. Tutor present and student absent settles to the tutor. Student present and tutor absent releases. Neither present releases.
- **FR-027**: If both were present and no session has started by the resolution time, the system MUST wait up to `ABANDON_AFTER_MINUTES` more for a session to start, and then release the deposit with reason `not_started` and flag the booking for operator review (DR-024).
- **FR-028**: If a linked session exists at the resolution time, the resolution job MUST leave the deposit to the session rules (FR-031 to FR-034).
- **FR-029**: The system MUST expose through `deposits.unresolved()` every deposit still not settled or released `HOLD_UNRESOLVED_ALERT_MINUTES` (owned by 012) after its resolution time, every decided outcome that has failed to complete after three job runs, and every booking flagged for review. 012's `hold_unresolved` rule consumes the overdue rows and its `deposit_needs_review` rule consumes the flagged rows. The resolution job MUST ping 012's `deposits_sweep` heartbeat at the end of every completed run.
- **FR-030**: The system MUST release automatically any deposit still held `HOLD_SAFETY_RELEASE_MINUTES` before its hold would expire, and flag it for review so 012 alerts operators.

**Booked sessions**

- **FR-031**: When 007 creates a session for a tutor and student who have an open booking (confirmed, deposit held, unresolved), the system MUST link the session to that booking, choosing the earliest start if there are several, and a booking MUST be linked to at most one session.
- **FR-032**: The system MUST give 007 the booking's frozen rate so a booked session bills at the rate the deposit was calculated with.
- **FR-033**: When 007 reports the end of the tenth billed minute with both present, the system MUST settle the deposit exactly once and report back when settlement is confirmed, together with the routing fee the student paid on the deposit, so that per minute payments start only after that and 007's cap counts the fee (DR-012).
- **FR-034**: When 007 reports that a linked session ended before its tenth billed minute, the system MUST release the deposit with reason `ended_early` and mark the booking completed. Billing the completed minutes is 007's responsibility.

**Cancellation**

- **FR-035**: A student MAY cancel a confirmed booking with no linked session. At least `LATE_CANCEL_WINDOW_HOURS` before the start the deposit MUST be released. Later than that, the frozen policy applies, `deposit_to_tutor` settles and `refund` releases.
- **FR-036**: A tutor MAY cancel a confirmed booking with no linked session at any time, and the deposit MUST be released.
- **FR-037**: Before a cancellation is confirmed, the system MUST show the exact deposit outcome that will apply at that moment, and MUST re-evaluate it on the server at the moment of cancelling.
- **FR-038**: The system MUST refuse cancellation of a booking with a linked session, of a resolved booking, and of a failed booking, with a plain reason.
- **FR-039**: A cancellation after the start time and before the resolution time MUST be treated as a late cancellation by the student, or as a tutor cancellation if the tutor cancels.

**Viewing and calendar**

- **FR-040**: The system MUST provide `/bookings` and `/bookings/{bkg_id}` for both roles, showing time in the viewer's zone, duration, the other person, the deposit amount, the deposit state in words and an icon, the room link, and the actions available now.
- **FR-041**: The booking detail MUST update to show deposit state changes within 5 seconds while open.
- **FR-042**: The system MUST provide a calendar file for each booking that participants can download, with a stable event identity, absolute start and end times, the room link, and a cancelled status once cancelled.
- **FR-043**: Only the two participants and operators MAY read a booking, its deposit state or its calendar file. Anyone else MUST receive "not found".
- **FR-044**: Every user visible deposit state and outcome MUST use the copy in `contracts/ui-booking.md`, which uses the glossary and no crypto vocabulary.
- **FR-045**: A settled or released deposit MUST show its payment reference on the booking detail for both participants, so a no-show outcome is verifiable even without a session receipt.

**Notifications, events and audit**

- **FR-046**: The system MUST emit `booking.created` and `deposit.held` when a booking is confirmed, `booking.cancelled` when cancelled, `deposit.settled` and `deposit.released` when an outcome completes, through the shared domain event mechanism and in the same transaction as the state change. Deposit events MUST carry `reason` from the DR-022 list only, plus `amount`, `currency` and `fee` (zero when released). `booking.cancelled` MUST carry `cancelled_by` and `start_at`. Booking times are named `start_at` in every payload.
- **FR-047**: Every booking and deposit event MUST carry what 010 needs (reason, amounts, both participants) to send the outcome messages in US2 and US4. 008 MUST NOT call 010 directly for any message that has an event, and never sends messages itself (DR-030). 010 owns sending, channels and preferences.
- **FR-048**: Reminders are driven by events only (DR-030). 008 publishes `booking.created` with `start_at` at confirmation, and `booking.cancelled`, `deposit.settled` or `deposit.released` when the booking ends. 010 schedules reminders at `BOOKING_REMINDER_OFFSETS_MINUTES` (DR-026) from `booking.created` and cancels them from the others. 008 makes no direct call to 010.
- **FR-049**: The system MUST record every deposit transition and every payment account call it causes in the audit log (012), without secrets.
- **FR-050**: Operators MUST be able, through 012, to see every unresolved deposit and resolution statistics (due, resolved correctly, overdue and flagged for review), and to re-run the resolution for one overdue booking (`deposits.rerunResolution`). A re-run completes an already decided outcome or applies the normal rules, and the operator never chooses the outcome. Every such action MUST be audited.

**Later stories**

- **FR-051**: (Later, US7) The system MUST let one participant propose a new start time and the other accept or decline, keeping the deposit when its safety point is after the new resolution time and otherwise holding a new deposit before releasing the old one.
- **FR-052**: (Later, US8) The system MUST allow bookings up to 14 days ahead with the deposit taken `BOOKING_MAX_LEAD_HOURS` before the start, notify the student if it cannot be held, and cancel the booking with no charge if it is still not held by a cutoff.

**Demo accounts**

- **FR-053**: Before any hold is attempted, the system MUST ask 013's `demoPolicy(tutorId, studentId)` and refuse a demo student booking a non demo tutor with `demo_student_real_tutor` (DR-029). For a demo tutor it MUST freeze the demo grace and `is_demo` on the booking and start the slot list `earliestBookingLeadMinutes` (2) ahead (DR-025).

### Key Entities *(include if feature involves data)*

- **Booking**: A scheduled lesson between one tutor and one student. Start time (`start_at`), duration, frozen rate, frozen policy and grace, resolution time, status (requested, confirmed, completed, student no-show, tutor no-show, missed, cancelled, failed), who cancelled (student or tutor), the linked session if any, the review flag.
- **Deposit**: The hold for one booking. Amount, payment reference, encrypted secret, state (pending, held, settling, settled, releasing, released, failed, with `settled` and `released` the only money outcomes per DR-021), outcome reason from the DR-022 list, fee once settled, attempt counts and the last error.
- **Read only from other features**: tutor profile, rate, availability and policy (005), payment account readiness and balance (006), sessions and room presence (007), demo account marker (013).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A topped up student completes a booking from opening the link to "Deposit held" in under 60 seconds on a mid range phone, and in under 15 seconds of waiting after tapping the button.
- **SC-002**: 100 percent of held deposits reach settled or released, with none left held past their safety point, over the pilot and judging period.
- **SC-003**: 100 percent of deposit outcomes match the published rule for the situation, checked by automated tests covering every row of the J5 table and every cancellation case.
- **SC-004**: No deposit is ever both settled and released, and no booking has more than one linked session, verified by tests that run resolution concurrently.
- **SC-005**: Deposit outcomes are applied within 2 minutes of the resolution time in 95 percent of cases.
- **SC-006**: A released deposit returns the full held amount to the student's spendable balance in 100 percent of cases, verified on testnet.
- **SC-007**: Zero occurrences of the deposit secret in logs, API responses or browser storage, verified by a log scan and a response schema test.
- **SC-008**: In the pilot, at least 80 percent of students who book can state correctly what happens to their deposit if they miss the lesson.
- **SC-009**: Every booking screen passes WCAG 2.2 AA checks and works at 360 px wide.

## Assumptions

- **Constants.** Every value is referenced by name from [`docs/specs/constants.md`](../constants.md) (DR-014). 008 owns `BOOKING_DURATIONS_MINUTES`, `BOOKING_MAX_LEAD_HOURS`, `BOOKING_SLOT_MINUTES`, `DEPOSIT_CONFIRM_TIMEOUT_SECONDS`, `DEPOSIT_MINUTES`, `HOLD_FINAL_EXPIRY_MS`, `HOLD_SAFETY_RELEASE_MINUTES`, `LATE_CANCEL_WINDOW_HOURS` (DR-013), `NO_SHOW_GRACE_MINUTES`, `OPEN_BOOKINGS_MAX_PER_STUDENT` and `TLC_EXPIRY_LIMIT_MS`. The stuck hold alert threshold is 012's `HOLD_UNRESOLVED_ALERT_MINUTES`, and the demo grace is 013's `DEMO_NO_SHOW_GRACE_MINUTES`.
- **Slots and durations (DR-025).** Slots start every `BOOKING_SLOT_MINUTES`, the earliest at least `BOOKING_SLOT_MINUTES` after now. For a demo tutor the first slot is 2 minutes after now (013's `earliestBookingLeadMinutes`) and later slots follow every `BOOKING_SLOT_MINUTES` from it, labelled "Demo speed", so judges can see a no-show resolve. Durations are `BOOKING_DURATIONS_MINUTES`, default 45.
- **Open booking limit.** `OPEN_BOOKINGS_MAX_PER_STUDENT` (3) limits locked liquidity on testnet (DR-025).
- **Demo is decided by the tutor (DR-029).** A booking is a demo booking when its tutor is a demo account. A demo student cannot book a real tutor.
- **Availability.** 005 owns weekly availability, the tutor's "bookings open" switch and the zone conversion, through its bookable check. 008 asks it per candidate slot and never reads availability directly. A tutor with bookings paused shows "{tutor} is not taking bookings right now."
- **Presence for no-shows.** "Present" means the person had the tutor's room open (waiting room or session) at any time up to the resolution time, as recorded by 007's presence events. This is generous to both sides, and the session rules decide money once a session starts.
- **Both present but not started** releases the deposit with reason `not_started` (DR-024), following "released otherwise" in the constant `DEPOSIT_MINUTES`. A student who sits in the waiting room but never starts avoids the deposit, which is accepted for the MVP and flagged for operator review through 012's `deposit_needs_review` rule.
- **Rate for booked sessions.** The rate frozen at booking applies to the booked session even if the tutor changes their rate later, so the deposit always equals exactly `DEPOSIT_MINUTES` minutes.
- **Fees.** The deposit payment is routed through the hub like any payment, so the student pays Dakika's fee only if the deposit is settled. A released deposit costs the student nothing.
- **Deposit state names.** The terminal states are `settled` and `released` (DR-021). The word `cancelled` is used only for the Fiber `cancel_invoice` call and the node invoice status. The older data model doc is superseded (DR-001).
- **Booking failed status.** A booking whose hold never succeeds is kept with status failed for audit, and is shown to the student only as "not made".
- **Hold cancel while held** relies on assumption A5 and spike D3. If D3 fails, the fallback in `docs/7. build-steps/04-spikes-and-decisions.md` (settle and refund from the tutor's account) replaces release, and this spec's outcomes stay the same from the user's point of view.
- **Notifications** are delivered by 010 from 008's events only (DR-030), and demo accounts never receive email (DR-045). In app messages are the minimum. Email is best effort.
- **Retention.** Bookings and deposits are payment records kept for `RECORD_RETENTION_YEARS` (DR-036), deleted only at 009's request. Account deletion (004) removes names and email but keeps amounts, times and payment references.
- **Calendar sync** with Google or Outlook is later (Tutor Pro). A downloadable calendar file is the MVP.
