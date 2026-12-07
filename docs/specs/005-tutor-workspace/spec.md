# Feature Specification: Tutor workspace

**Feature Branch**: `005-tutor-workspace`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Tutor onboarding wizard (name, subject(s), rate per minute and per hour with testnet limits, display currency, photo or initials avatar, bio, languages, time zone), readiness status hand-off from 006 ("Getting your payments ready" to "Ready to get paid"), room link and booking link with slug rules, share kit (WhatsApp message, QR code, copy link, email signature snippet), tutor home dashboard (readiness, links, upcoming bookings, recent sessions, today's earnings, balance), students list (people they have taught, totals), availability window for bookings, policies (late cancel), public tutor card page content, profile edits and their effect on live sessions (none), empty states, mobile."

## Scope and context

The tutor workspace is everything a tutor sees and sets up outside a live session. It turns a freshly signed in tutor (from 004) into someone with a public room link and booking link they can send to a student within two minutes of their own time, then gives them a home screen that answers three questions at a glance. Am I ready to get paid, how do my students reach me, and what have I earned.

It owns the tutor profile (journey J1 steps 3 and 4, features F02, F04, F26 and F30 in `docs/6. features/01-feature-list-and-priorities.md`, screens S3, S4 and S5 in `docs/6. features/03-screens-and-copy.md`). It does not own money. Readiness, balance and withdrawals come from 006. Bookings come from 008, sessions from 007, earnings figures and receipts from 009. The room page `/r/[slug]` and booking page `/b/[slug]` are owned by 007 and 008, and they render the tutor card this feature defines.

Hackathon scope per story is stated in each story. Feature 005 is **MVP** in `docs/specs/README.md`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Set up my tutor profile and get my links (Priority: P1)

Amina has just signed in for the first time as a tutor. A short wizard asks for her display name, the subjects she teaches, her rate (per minute or per hour, with the other value shown live), and her display currency. Optional extras (bio, languages, time zone, avatar) can be filled now or skipped. A live preview of her tutor card updates as she types. She taps "Create my room" and immediately sees her room link and booking link with share buttons.

**Why this priority**: Without a profile and a link there is no product. This is the start of journey J1 and the onboarding time target (under 2 minutes) is a hackathon success metric.

**Independent Test**: Sign in as a new tutor on a 360 px phone, complete the wizard with only the required fields, and confirm a working `/r/{slug}` and `/b/{slug}` link is shown, with the elapsed time measured.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** a newly signed in tutor with no profile, **When** they open any tutor route, **Then** they are taken to `/tutor/setup` at the first unfinished step.
2. **Given** the rate step, **When** the tutor types 15 into the per hour field with USD selected, **Then** the per minute field shows $0.25 at once and the preview card shows "$0.25 a minute".
3. **Given** the rate step on testnet, **When** the tutor enters a rate above the testnet maximum or below the testnet minimum, **Then** the field explains the allowed range in their display currency and "Continue" does not save the step.
4. **Given** all required fields are valid, **When** the tutor taps "Create my room", **Then** a unique link name is generated from their display name, the room link and booking link are shown with copy, WhatsApp and share buttons, and the payment readiness status appears.
5. **Given** the tutor leaves the wizard after step 2 and returns later on another device, **When** they open `/tutor/setup`, **Then** their saved answers are restored and they continue from step 3.
6. **Given** the optional step, **When** the tutor taps "Skip for now", **Then** the profile is created with an initials avatar, the browser's time zone (or Africa/Nairobi if unknown) and no bio.

---

### User Story 2 - See when I am ready to get paid (Priority: P1)

After creating her room, Amina sees "Getting your payments ready. This usually takes a minute or two." When her payment account can receive, the status changes to "Ready to get paid" without a page reload. If setup is slow she is told she can share links anyway and sessions will start once it is ready.

**Why this priority**: Guarantee G1 and G4 depend on the tutor being able to receive from the first minute. Tutors must never wonder whether a session will pay them.

**Independent Test**: Create a tutor profile against a stubbed 006 readiness service, step the readiness value through each state and confirm the home screen and setup completion screen show the matching words and icon within 10 seconds of each change.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** readiness is `provisioning`, **When** the tutor views the setup completion screen or tutor home, **Then** they see the "Getting your payments ready" status with an in-progress icon and an indeterminate progress indicator.
2. **Given** readiness changes to `ready`, **When** the tutor is on the page, **Then** the status changes to "Ready to get paid" with a success icon within 10 seconds and screen readers hear the change once.
3. **Given** readiness is `delayed` or `action_needed`, **When** the tutor views home, **Then** they see "We are still setting up your payment account. You can share your links now, and sessions will start once it is ready." and no technical detail.
4. **Given** readiness is `low_capacity` (006 says the tutor can receive only a little more before a refill), **When** the tutor views home, **Then** the status still reads ready, with a short note that Dakika is topping up their account in the background.
5. **Given** the tutor is not ready, **When** a student opens the tutor's room link, **Then** the tutor card says the tutor is finishing setup and sessions cannot start yet (enforced by 007 and 008, content supplied by this feature).

---

### User Story 3 - Share my links (Priority: P1)

Amina wants to send her link to an existing student on WhatsApp, put a QR code on a poster at her tuition centre, and add a line to her email signature. The share kit gives her a prefilled WhatsApp message, a copy button, the phone's native share sheet, a QR code she can download, and an email signature snippet.

**Why this priority**: Assumption A2 says tutors will send a link to an existing student. WhatsApp sharing is called out as "first" in F04. Without easy sharing the pilot stalls.

**Independent Test**: From tutor home on a phone, tap each share action and confirm the WhatsApp app opens with the message and link, the copied text pastes correctly, the QR code scans to the right URL, and the signature snippet pastes into an email client with the link working.

**Hackathon scope**: MVP for copy link, WhatsApp and native share. QR code is MVP (P1 for posters in the pilot). Email signature snippet is Should (ships if time allows on day 9).

**Acceptance Scenarios**:

1. **Given** a published profile, **When** the tutor taps "Share on WhatsApp" for the room link, **Then** WhatsApp opens with "Hi, this is my Dakika room. You only pay for the minutes you get. {room link}" in the tutor's chosen message language.
2. **Given** the tutor taps "Copy link", **When** the copy succeeds, **Then** a visible and announced "Copied" confirmation shows for about 2 seconds and the button stays usable. **When** the browser denies clipboard access, **Then** "Copy failed. Press and hold the link to copy it" is shown and the link text is selectable.
3. **Given** a device that supports the native share sheet, **When** the tutor taps "Share", **Then** the share sheet opens with the title, message and link. **Given** a device without it, **Then** the Share button is not shown.
4. **Given** the QR code panel, **When** the tutor taps "Download QR code", **Then** an image file named after their link name downloads, and scanning it opens `/r/{slug}` (or `/b/{slug}` for the booking QR).
5. **Given** the email signature panel, **When** the tutor copies the snippet, **Then** a rich text version with a link and a plain text version are both offered, and neither contains crypto vocabulary.

---

### User Story 4 - Students see a clear tutor card (Priority: P1)

Brian opens Amina's link on his phone. Before signing in he sees her name, avatar or initials, subjects, rate in his currency, languages, a short bio, her readiness and the promise line "You only pay for the minutes you get. If the call drops, the meter stops." The link preview in WhatsApp shows the same name and rate.

**Why this priority**: F04 requires links to work on mobile without sign in until the student must act. The card is the first thing every student sees and carries the trust message.

**Independent Test**: Open `/r/{slug}` and `/b/{slug}` in a fresh browser profile on a 360 px viewport and confirm every card field renders from the public profile endpoint with no sign in prompt, and that a shared link shows a preview card in WhatsApp.

**Hackathon scope**: MVP. The link preview image is Should.

**Acceptance Scenarios**:

1. **Given** a published tutor, **When** an anonymous visitor opens the room link, **Then** the card shows display name, avatar or initials, subjects, rate per minute and per hour in the visitor's currency, languages, bio and the promise line.
2. **Given** an anonymous visitor, **When** the visitor's currency is unknown, **Then** KES is used for visitors whose browser time zone is Africa/Nairobi and USD otherwise, with a toggle to switch and a "Demo rate" label linking to the real versus mocked page.
3. **Given** a slug that does not exist or a draft profile, **When** anyone opens it, **Then** a friendly not found page is shown with a link home, and the response does not reveal whether a draft exists.
4. **Given** a tutor who changed their link name once, **When** someone opens the old link, **Then** they are redirected permanently to the new link.
5. **Given** a tutor who has paused bookings, **When** a visitor opens the booking link, **Then** the card says the tutor is not taking bookings right now and offers the room link if the tutor is ready.

---

### User Story 5 - My home screen at a glance (Priority: P2)

When Amina opens Dakika she lands on tutor home. She sees her readiness, her two links with share buttons, upcoming bookings in the next 12 hours, her last five sessions, what she earned today, her balance in her currency and a "Withdraw to M-Pesa" button. A new tutor sees helpful empty states instead of blank boxes.

**Why this priority**: Screen S4 is the daily landing screen and the place judges see the tutor's side. It depends on data from 006, 007, 008 and 009, so it is built after the P1 stories work.

**Independent Test**: Seed a tutor with one upcoming booking, three completed sessions today and a balance, open `/tutor` and confirm each panel shows the seeded values in the tutor's display currency and time zone. Repeat with an empty tutor and confirm every empty state.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** a tutor with sessions today, **When** they open tutor home, **Then** "Earned today" equals the sum of what the tutor received today (paid minutes plus settled deposits, excluding Dakika's fee), where today is the calendar day in the tutor's time zone.
2. **Given** an upcoming booking, **When** tutor home loads, **Then** the booking shows the student's display name, local start time, planned duration and deposit status in words.
3. **Given** a new tutor with no sessions or bookings, **When** tutor home loads, **Then** each panel shows an empty state with one next action (for example "Share your room link to start your first lesson").
4. **Given** one panel's data source fails, **When** tutor home loads, **Then** that panel alone shows "We could not load this right now" with a retry button and the rest of the page works.
5. **Given** the tutor's balance, **When** it is shown, **Then** it uses 006's balance, is labelled with the demo rate on testnet, and links to `/wallet/withdraw`.

---

### User Story 6 - Edit my profile safely (Priority: P2)

Amina raises her rate, adds a subject and changes her display currency. Nothing she changes affects a lesson that is running or already booked. She may change her link name once, and the old link keeps working.

**Why this priority**: F02 acceptance criterion 4 says rate changes never affect sessions already created, and AC5 says the slug is editable once. Editing must be safe before pilot tutors use it.

**Independent Test**: Start a session at rate A, change the rate to B mid session, and confirm the running session keeps billing rate A, an existing booking keeps its deposit and rate, and a new session started afterwards uses rate B.

**Hackathon scope**: MVP.

**Acceptance Scenarios**:

1. **Given** a running or paused session, **When** the tutor changes their rate, **Then** the session continues at its frozen rate and the tutor sees "Lessons already running or booked keep their rate".
2. **Given** a confirmed booking, **When** the tutor changes their rate, **Then** the booking's deposit and rate are unchanged.
3. **Given** a tutor who has never changed their link name, **When** they choose a new valid, available name and confirm, **Then** the new links work immediately, the old name redirects permanently and can never be used by anyone else, and the option to change it again is no longer offered.
4. **Given** a tutor changes their display name, **When** a student views an existing receipt, **Then** the receipt still shows the name recorded at the time of the session (owned by 009) and new cards show the new name.
5. **Given** two browser tabs editing the same profile, **When** both save, **Then** the second save is rejected with "This profile changed in another tab. Reload to see the latest" instead of silently overwriting.

---

### User Story 7 - Set when I take bookings and my late cancel policy (Priority: P3)

Amina teaches after school. She sets her booking hours to 16:00 to 21:00 on weekdays and 09:00 to 13:00 on Saturdays, in her time zone, and chooses what happens when a student cancels late. She can pause bookings for a holiday without hiding her room link.

**Why this priority**: Bookings work with a sensible default window and the default policy, so this is valuable but not on the critical path. F25 is a Should.

**Independent Test**: Set availability and policy, then ask the bookability check for times inside and outside the window across a day boundary and confirm the answers, and confirm 008 reads the chosen policy.

**Hackathon scope**: Partial. MVP has the late cancel policy choice, a "Taking bookings" switch and one daily window. Per weekday windows are Later.

**Acceptance Scenarios**:

1. **Given** default settings, **When** a student asks to book, **Then** any start time between 07:00 and 22:00 in the tutor's time zone, within the booking lead limit, is accepted.
2. **Given** a window of 16:00 to 21:00, **When** a student asks for a 45 minute lesson starting 20:30, **Then** it is rejected because it ends after the window, with the tutor's next available start shown in the student's time zone.
3. **Given** bookings are paused, **When** a student opens the booking link, **Then** no times are offered and existing bookings are unaffected.
4. **Given** the late cancel policy is "Deposit goes to me" (the default) or "Refund the student", **When** 008 resolves a late cancellation, **Then** it applies the policy that was in force when the booking was made.

---

### User Story 8 - See the students I have taught (Priority: P3)

Amina opens "My students" and sees everyone she has taught or who has booked her, with the number of lessons, total minutes, total received, last lesson date and any upcoming booking. She can open a student's sessions.

**Why this priority**: Useful for retention and the activated tutor metric ("returning student"), but not needed for the core flow.

**Independent Test**: Seed two students with several sessions each and confirm the list totals equal the sum of their sessions, sorted by most recent lesson.

**Hackathon scope**: Should (built on day 9 or 11 if time allows).

**Acceptance Scenarios**:

1. **Given** completed sessions with two students, **When** the tutor opens `/tutor/students`, **Then** each student appears once with lesson count, paid minutes (including deposit minutes), total received and last lesson date in the tutor's time zone.
2. **Given** a student who only booked and never attended, **When** the list loads, **Then** they appear with zero lessons and a "Missed 1" note.
3. **Given** more than 25 students, **When** the tutor scrolls to the end, **Then** the next page loads with a "Show more" button.
4. **Given** the list, **Then** no student email address or other contact detail is shown, only display names.

---

### User Story 9 - Upload a photo (Priority: P4)

Amina replaces her initials with a photo. The photo is cropped to a square, resized and stripped of location data before anyone sees it.

**Why this priority**: Photos build trust but need storage, processing and moderation. Initials meet S5 ("Photo initial") for the hackathon.

**Independent Test**: Upload JPEG, PNG and WebP files under and over the size limit and confirm valid ones appear on the card as a square image with no metadata, and invalid ones are rejected with a plain message.

**Hackathon scope**: Later. The MVP shows initials only.

**Acceptance Scenarios**:

1. **Given** a JPEG, PNG or WebP under 2 MB, **When** uploaded, **Then** the card shows a square image and the stored file contains no location or camera metadata.
2. **Given** another file type, a larger file or an image under 128 px, **When** uploaded, **Then** it is rejected with the reason and the initials remain.
3. **Given** a photo, **When** the tutor taps "Remove photo", **Then** the card shows initials again and the image is deleted.

### Edge Cases

- **Slug collisions**. Two tutors named Amina publish at the same moment. The uniqueness check is enforced by storage, so the second gets a numbered variant and is never shown someone else's link.
- **Display names that make bad slugs**. Names with only emoji, non Latin script or reserved words fall back to a transliterated or `tutor-` plus random suffix slug. Reserved route words (for example `admin`, `ops`, `api`, `demo`, `help`, `signin`, `wallet`) are never issued.
- **Abusive or misleading text**. Names, bios and custom subjects are stripped of markup, length limited, and checked against a short blocklist. Names cannot impersonate Dakika staff (`dakika`, `support`, `admin`, `operator`).
- **Rate rounding**. An hourly rate that does not divide evenly into minutes is rounded to the nearest whole shannon per minute. The hourly figure shown is recomputed from the stored per minute rate so the two always agree after rounding.
- **Demo exchange rate changes**. Rates are stored in shannons. If the operator changes the demo exchange rate, displayed prices move and the tutor sees their rate in the new display value. A tutor whose stored rate now falls outside the testnet range keeps it for existing links, and is asked to adjust on their next edit.
- **Readiness never arrives**. If 006 reports `action_needed`, the tutor keeps the "still setting up" copy and the operator is alerted by 006. The tutor is never shown an error code.
- **Readiness regresses**. A tutor who was ready can become not ready (for example a channel closed). Home shows the "still setting up" message again and rooms refuse new sessions. Running sessions are governed by 007.
- **Role mismatch**. A student account opening `/tutor/setup` sees "This account is set up for learning. Tutor accounts use a separate email for now" (one role per account in the MVP, 004).
- **Wizard interrupted**. Drafts save on every step. Closing the tab, losing network or switching devices never loses more than the current step.
- **Slow networks**. Every save shows a pending state on the button, prevents double submission, and recovers from a timeout with a retry that cannot create duplicates.
- **Time zones**. Times are stored in UTC and shown in the viewer's time zone. Tutor home's "today" uses the tutor's profile time zone. A tutor who travels can change it, which shifts "today" and their availability window from that moment.
- **Clipboard and share APIs missing**. Copy falls back to selectable text. Native share is hidden where unsupported. WhatsApp uses a universal link that works on phones and desktop.
- **Profile deleted**. When 004 deletes the account, the profile is removed, both slugs stay reserved forever, and old links show the not found page.
- **Demo accounts**. Demo tutor profiles (013) are published like any other and carry a "Demo tutor" marker on the card so judges and real students are not confused.
- **Accessibility**. Every wizard field has a visible label and help text, errors appear only after interaction and are announced, readiness changes are announced once, the QR code has a text alternative with the URL, and all actions are keyboard reachable.
- **Large text and small screens**. The wizard, card and home work at 360 px and at 200 percent text size without horizontal scrolling.

## Requirements *(mandatory)*

### Functional Requirements

**Onboarding wizard**

- **FR-001**: System MUST route a signed in tutor without a published profile to `/tutor/setup` at the first unfinished step, from any tutor route.
- **FR-002**: The wizard MUST collect, in this order, (1) display name and subjects, (2) rate and display currency, (3) optional avatar, bio, languages and time zone, (4) review with a live tutor card preview and "Create my room".
- **FR-003**: Display name MUST be 2 to 40 characters after trimming, contain at least one letter, and contain no markup or URLs.
- **FR-004**: Subjects MUST be 1 to 3 entries chosen from a curated list (for example Mathematics, Physics, Chemistry, Biology, English, Kiswahili, French, Computer Science, Music, Exam preparation) or a custom entry of 2 to 40 characters. The first subject is the primary subject shown first on the card.
- **FR-005**: The rate MUST be enterable per minute or per hour in the tutor's display currency, with the other value shown live as the tutor types, and MUST be stored as an integer number of shannons per minute.
- **FR-006**: On testnet the rate MUST be at least `TESTNET_RATE_MIN_USD_PER_MINUTE` and at most `TESTNET_RATE_MAX_USD_PER_MINUTE`, converted to shannons once at startup with `DEMO_USD_PER_CKB`. In production the maximum is the configurable production limit ($5.00 a minute per F02).
- **FR-007**: An hourly entry MUST be converted to a per minute rate rounded to the nearest whole shannon, and every hourly figure shown afterwards MUST be computed from the stored per minute rate.
- **FR-008**: Display currency MUST be USD or KES. It is stored on the User by 004 and written through 004's account service, defaulting to KES for tutors (DR-010). It affects only how amounts are displayed, through 006's shared formatter, and never what is charged.
- **FR-009**: Bio MUST be optional, at most 280 characters, plain text with line breaks preserved and no links.
- **FR-010**: Languages MUST be optional, up to 5 entries from a list of language names, defaulting to English.
- **FR-011**: Time zone MUST be an IANA time zone name, defaulting to the browser's time zone and to Africa/Nairobi when the browser does not report one.
- **FR-012**: System MUST save the wizard as a draft after each completed step and restore it on any device the tutor signs in on.
- **FR-013**: "Create my room" MUST be idempotent. Repeated taps or retries after a timeout produce one published profile and one activation request to 006.
- **FR-014**: When the profile is published, System MUST ask 006 to activate the tutor's payment account so it can receive (006/FR-010) and ask 007 to ensure the tutor's room exists (`ensureRoom`, 007/FR-001), both idempotent, and MUST NOT wait for activation before showing the links.

**Links and slug rules**

- **FR-015**: Each published tutor MUST have one slug used for the room link `/r/{slug}` and the booking link `/b/{slug}`.
- **FR-016**: A slug MUST be 3 to 30 characters of lowercase ASCII letters, digits and single hyphens, start with a letter, not end with a hyphen, and not be a reserved word. Uniqueness is case insensitive and covers current and retired slugs.
- **FR-017**: System MUST generate the slug from the display name (lowercased, accents removed, spaces to hyphens, other characters dropped), adding a short number on collision, and falling back to `tutor-` plus 6 random characters when nothing usable remains.
- **FR-018**: The tutor MUST be able to change their slug exactly once after publishing, with a live availability check and suggestions when taken.
- **FR-019**: A retired slug MUST permanently redirect to the tutor's current slug and MUST never be issued to anyone else, including after account deletion.
- **FR-020**: The reserved word list MUST include every top level client route segment in `docs/specs/README.md` and the words `dakika`, `admin`, `support`, `operator`, `staff`, `official`, `help`, `api`, `www`, `mail`, `demo`, `test`, `null` and `undefined`.

**Readiness hand-off**

- **FR-021**: System MUST show the tutor's payment readiness from 006 (006/FR-012) on the setup completion screen and tutor home, mapping `provisioning` and `activating` to "Getting your payments ready", `ready` and `low_capacity` to "Ready to get paid", and `delayed`, `action_needed` and `not_started` to "We are still setting up your payment account".
- **FR-022**: System MUST refresh readiness at least every 5 seconds while it is not `ready`, stop refreshing once ready, and announce each change once to assistive technology.
- **FR-023**: Every readiness state MUST be shown with words and an icon, never colour alone, and MUST contain no crypto vocabulary.

**Share kit**

- **FR-024**: For each of the room link and booking link the share kit MUST offer copy link, share on WhatsApp, native share where the device supports it, and a QR code.
- **FR-025**: The WhatsApp action MUST open a universal WhatsApp link with a prefilled message that includes the tutor's name, the promise line and the link, in English (Kiswahili when 015's locale work ships).
- **FR-026**: The QR code MUST encode the full public link, be shown with the link as visible text, and be downloadable as an image named `dakika-{slug}-room` or `dakika-{slug}-booking`.
- **FR-027**: The email signature snippet MUST be offered as rich text and plain text containing the tutor's name, primary subject and booking link.
- **FR-028**: Copy actions MUST show and announce success or failure, keep the button enabled, and fall back to selectable text when clipboard access is denied.
- **FR-029**: Share messages MUST NOT contain crypto vocabulary and MUST NOT include the tutor's email address.

**Public tutor card**

- **FR-030**: System MUST provide a public, unauthenticated tutor card for any published slug containing display name, avatar or initials, subjects, rate per minute and per hour, languages, bio, time zone, whether the tutor can take sessions now, whether bookings are open, the promise line and a demo marker for demo tutors.
- **FR-031**: The card MUST show prices in the visitor's display currency (signed in users use their own setting, anonymous visitors use KES for the Africa/Nairobi time zone and USD otherwise, DR-010), formatted by 006's shared formatter, with a currency toggle and a "Demo rate" label on testnet.
- **FR-032**: Unknown, draft and deleted slugs MUST return the same not found response.
- **FR-033**: Tutor pages MUST ask search engines not to index them by default.
- **FR-034**: Room and booking links MUST produce a link preview with the tutor's name, primary subject and rate when pasted into WhatsApp and similar apps.

**Tutor home**

- **FR-035**: Tutor home MUST show readiness, both links with the share kit, upcoming bookings in the next `BOOKING_MAX_LEAD_HOURS` (from 008), the five most recent sessions (from 007 and 009), earned today and the current balance with a withdraw action (from 006).
- **FR-036**: "Earned today" MUST equal the sum of amounts the tutor received from paid minutes and settled deposits between local midnight and now in the tutor's time zone, excluding Dakika's fee, taken from 009's earnings service.
- **FR-037**: Each panel MUST load independently, show a loading state, and on failure show a retry for that panel only.
- **FR-038**: Every panel MUST have an empty state with one clear next action.

**Students list**

- **FR-039**: System MUST list every student who has had a session or booking with the tutor, once each, with display name, lessons completed, paid minutes including deposit minutes, total received, last lesson date, missed bookings and next upcoming booking.
- **FR-040**: The list MUST be sorted by most recent activity and paginated 25 at a time.
- **FR-041**: The list MUST NOT show student email addresses or other contact details.

**Availability and policies**

- **FR-042**: Each tutor MUST have a "Taking bookings" switch (default on) and a daily booking window in their time zone (default 07:00 to 22:00).
- **FR-043**: System MUST answer, for 008, whether a proposed booking start and duration falls entirely inside the window and bookings are on, and the next bookable start if not.
- **FR-044**: Per weekday windows (up to 3 ranges a day) MUST be supported when US7 Later ships, replacing the single window without changing FR-043.
- **FR-045**: Each tutor MUST choose a late cancel policy of "Deposit goes to me" (`deposit_to_tutor`, default) or "Refund the student" (`refund`), shown in one sentence with the late cancel threshold `LATE_CANCEL_WINDOW_HOURS` (DR-013).
- **FR-046**: System MUST give 008 the policy in force at booking time so later edits never change existing bookings.

**Profile edits**

- **FR-047**: Tutors MUST be able to edit every wizard field after publishing, with the same validation.
- **FR-048**: Changes MUST apply only to sessions and bookings created after the change. System MUST NOT change the rate, payee or deposit of any running, paused or booked session.
- **FR-049**: Saving MUST use optimistic concurrency so a stale edit is rejected with a plain message rather than overwriting.
- **FR-050**: System MUST provide 007 and 008 with the current rate, payee user and time zone of a tutor at the moment they create a session or booking, through `getTutorBySlug`, `getTutorByUserId`, `checkBookable` and `getPolicySnapshot` in `contracts/internal-service.md`. 008 freezes the rate and policy on the booking, and 007 uses the booking's rate for attached sessions (DR-011).

**Avatar**

- **FR-051**: Until US9 ships, the avatar MUST be the initials of the display name (up to two letters) on a background chosen deterministically from the slug, meeting contrast requirements.
- **FR-052**: When US9 ships, photo uploads MUST accept JPEG, PNG or WebP up to 2 MB and at least 128 px, be cropped to a square, resized, re-encoded without metadata, and be removable.

**Quality**

- **FR-053**: All workspace screens MUST work at 360 px wide with touch targets of at least 44 px, meet WCAG 2.2 AA, and work with keyboard only.
- **FR-054**: All user text input MUST be validated on the server, stored as plain text and escaped on output.
- **FR-056**: System MUST serve the public tutor card at `GET /app/tutors/{slug}/public` (the path in `docs/specs/README.md`), with the fields 003's link preview needs (`slug`, `display_name`, `subject`, `rate_per_minute`, `currency`, `display_currency`, `ready`, `card_version`) plus the card fields in FR-030.
- **FR-057**: Profile, rate and slug edits by demo accounts MUST be refused through 013's `assertNotDemo` with code `demo_account_locked`, and 013 MUST be able to create or reset demo profiles through `upsertDemoProfile`, which bypasses that lock for the system caller only.
- **FR-058**: System MUST provide 012 with `onboardingDurations({ window, population })`, the seconds from account creation to publish for each tutor.
- **FR-055**: System MUST record audit entries (through 012) for profile publish, rate change, slug change, policy change and availability change, and analytics events (through 015) for each wizard step completed, publish and each share action, without personal data in event names or properties.

### Key Entities *(include if feature involves data)*

- **TutorProfile**: A tutor's public identity and selling terms. Belongs to one tutor user (004). Holds display name, subjects, rate per minute in shannons, how the rate was entered, bio, languages, time zone, avatar, slug and retired slug, availability, late cancel policy, draft or published status and a version for concurrency.
- **ShareKit**: The set of share artifacts for a tutor (links, WhatsApp message, QR payloads, email signature). Derived from TutorProfile on request and not stored separately.
- **Read only from other features**: the user level display currency setting (004), PaymentAccount readiness and balance (006), Booking (008), Session and its totals (007), earnings and receipts (009), User and role (004).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first time tutor goes from first sign in to seeing their room link in under 2 minutes of their own time, measured in timed pilot onboarding for at least 4 of 5 tutors.
- **SC-002**: 100 percent of published profiles have a unique slug that resolves to the right tutor, with no two tutors ever sharing a current or retired slug.
- **SC-003**: Tutors see "Ready to get paid" within 10 seconds of their payment account becoming ready, in at least 95 percent of activations.
- **SC-004**: Changing a rate never changes the amount billed in an already created session or booking, verified across all sessions in the pilot.
- **SC-005**: Every share action (copy, WhatsApp, native share, QR, signature) works on Android Chrome and iOS Safari at 360 px wide in the pre freeze manual check.
- **SC-006**: At least 3 of 5 pilot tutors send their link to a student within 24 hours of setup.
- **SC-007**: Tutor home shows correct "Earned today" totals, matching receipts to the smallest currency unit, for every pilot tutor checked.
- **SC-008**: Zero crypto words appear on any workspace screen or share message in the copy review.

## Assumptions

- One role per account in the MVP (004). A person who both teaches and learns uses two emails.
- Rate bounds are `TESTNET_RATE_MIN_USD_PER_MINUTE` and `TESTNET_RATE_MAX_USD_PER_MINUTE`, owned here in `docs/specs/constants.md`. The KES display rate is 006's `DEMO_KES_PER_USD`, labelled as a demo rate.
- The late cancel threshold is 008's `LATE_CANCEL_WINDOW_HOURS` (DR-013). This feature only stores which policy the tutor chose.
- Booked sessions use the rate frozen on the booking, so a rate change between booking and lesson does not change the price the student agreed to. 008 freezes the rate on the booking and 007 uses it.
- The default booking window of 07:00 to 22:00 is a product choice so new tutors are bookable at sensible hours without setup.
- Payment readiness, balance and activation belong to 006. This feature calls 006's service and never talks to Fiber.
- Photo avatars are Later because the pinned stack has no object storage and photos of people raise safeguarding questions (014). Initials satisfy S5.
- Tutor pages are not indexed by search engines during the pilot to protect tutors' privacy. Public listing is a roadmap item (discovery marketplace W06 is out of scope).
- Link preview images use the built in Open Graph image support in the pinned stack. If WhatsApp's crawler caches an old preview, that is acceptable.
- Copy follows `docs/6. features/03-screens-and-copy.md`. New strings added here are listed in `contracts/ui-routes.md` for the copy review.
