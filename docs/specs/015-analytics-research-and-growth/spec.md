# Feature Specification: Analytics, research and growth

**Feature Branch**: `015-analytics-research-and-growth`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Cookieless product analytics (Umami) with a named event taxonomy covering marketing funnel, sign up, activation (first paid session with a returning student), sessions and payments, bookings, developer portal. North star and supporting metrics from docs/5. solution/07-business-model-and-metrics.md. Waitlist signup (owned here, used by marketing 003) with double opt-in. Pilot operations tooling (research participant registry with consent, interview notes kept out of the repo, survey links, pilot session tagging, results write-up flow from docs/4. problem/06-user-research-plan.md and docs/7. build-steps/06-pilot-runbook.md). Referral programme and founding tutor offer (zero fees for three months) as later stories. Metrics dashboard surfaced in 012. Privacy rules (no personal data in analytics)."

## Scope at a glance

| Story | Priority | Hackathon scope |
|---|---|---|
| US1 Privacy safe product analytics with a named event taxonomy | P1 | MVP (the "handful of events" fallback in `docs/specs/README.md` is the marketing funnel and sign up events) |
| US2 Waitlist with double opt-in | P1 | MVP |
| US3 North star and supporting metrics for the operator console and the submission | P2 | MVP |
| US4 Pilot operations (participants, consent, surveys, pilot tagging, results write up) | P2 | MVP |
| US5 Full funnel coverage for bookings, payments and the developer portal | P3 | Partial. Events ship with their owning screens. Funnel reports are Later |
| US6 Founding tutor offer | P4 | Later |
| US7 Referral programme | P4 | Later |

This feature owns AnalyticsEvent, WaitlistSignup, ResearchParticipant and Referral (Data ownership in `docs/specs/README.md`), and OfferEnrollment for US6. It owns the event taxonomy, metric definitions, the waitlist API used by 003's `/waitlist` page and the research registry screen shown inside 012's operator console.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Privacy safe product analytics with a named event taxonomy (Priority: P1)

The team can see how visitors move from the home page to "I teach" to a ready room link, without any cookie, consent banner or personal data. Every event has one agreed name, defined once, so the marketing site, the app and the developer portal count things the same way.

**Why this priority**: The build order says consent and analytics come before marketing goes live. Without the funnel the submission cannot show where people drop off, and adding analytics later means losing the pilot weeks. It must also be honest and lawful from the first visitor.

**Independent Test**: Load the home page in a fresh browser, tap "I teach", start sign in. In the analytics dashboard see a page view for `/`, `cta_clicked` with `cta=i_teach`, and `signin_started` with `intent=tutor`. In the browser confirm no cookies were set by analytics and that no request contains an email, name, slug or id.

**Acceptance Scenarios**:

1. **Given** any visitor on any public or app page, **When** the page loads, **Then** a page view is counted without setting a cookie, without storing anything that identifies the person across sites, and without showing a consent banner.
2. **Given** a page whose address contains a tutor slug, session id, booking id, receipt id, email or query string (for example `/r/amina-math?ref=wa`), **When** it is counted, **Then** the recorded address is the route pattern (`/r/[slug]`) with no query string or fragment.
3. **Given** a defined taxonomy event, **When** the action happens, **Then** exactly one event with the taxonomy name and only its allowed properties is sent, and any property not in the allow list is dropped before sending.
4. **Given** a visitor whose browser sends Do Not Track or Global Privacy Control, or who switched off "Share anonymous usage statistics", **When** they use the site, **Then** no analytics request is made at all.
5. **Given** the analytics service is blocked by an extension or is down, **When** a person uses the site, **Then** every page and action works exactly the same and no error is shown.
6. **Given** a signed in demo, internal or operator account, **When** it uses the app, **Then** its events are marked so dashboards can exclude them, without sending its identity.

---

### User Story 2 - Waitlist with double opt-in (Priority: P1)

A tutor in Mombasa sees Dakika on a WhatsApp group, opens `/waitlist`, enters an email and says she teaches. She receives one email asking her to confirm, taps "Confirm", and is on the list. Nobody can add someone else's email to the list, and she can leave with one tap.

**Why this priority**: 003's marketing site needs the waitlist entry point on launch, and growth after the hackathon starts from this list. Double opt-in is the only way to prove consent for marketing email under the Data Protection Act and keeps the sending domain's reputation, which sign in codes (004) depend on.

**Independent Test**: Submit the form, receive the confirmation email, open the link, tap "Confirm", see "You're on the list". Submit the same email again and see the same "Check your email" screen. Use the unsubscribe link and see the consent withdrawn in 014 and the signup gone after the daily clean up.

**Acceptance Scenarios**:

1. **Given** a visitor on `/waitlist` (or any 003 page with the waitlist form), **When** they submit an email, an interest (tutor, student or parent, developer or organisation, other) and the consent checkbox, **Then** they see "Check your email to confirm" and a confirmation email is sent once.
2. **Given** a confirmation email, **When** the person opens its link, **Then** they see a page with a "Confirm" button, and only pressing it confirms the signup (so link scanning by mail providers never confirms it).
3. **Given** a confirmation link older than `WAITLIST_CONFIRM_TTL_DAYS`, **When** it is opened, **Then** the page says the link expired and offers to sign up again.
4. **Given** an email that is already pending or confirmed, **When** it is submitted again, **Then** the screen is identical to a first signup. A pending signup gets a new confirmation at most once per `WAITLIST_RESEND_MIN_MINUTES`. A confirmed signup gets nothing.
5. **Given** a confirmed signup, **When** the person uses the unsubscribe link in any waitlist email (010's `/unsubscribe` page, backed by 014's consent service, DR-033), **Then** one tap withdraws their consent, they receive no further waitlist email, and the signup is deleted at the next daily clean up.
6. **Given** a pending signup never confirmed, **When** `WAITLIST_PENDING_PURGE_DAYS` pass, **Then** the record is deleted.
7. **Given** a person who joined the waitlist later creates an account with the same email, **When** `account.created` arrives, **Then** the waitlist signup is marked converted and the account's role is recorded for funnel counts.
8. **Given** a bot submitting the form repeatedly, **When** it exceeds `WAITLIST_SIGNUPS_PER_IP_PER_HOUR` or fills the hidden trap field, **Then** the response looks normal but nothing is stored or sent.

---

### User Story 3 - North star and supporting metrics (Priority: P2)

On the operator console the team sees paid session minutes this week, activated tutors, onboarding time, no-show resolution accuracy and student repeat intent, each with its definition and target, split into "Pilot" and "All". The same numbers are exported as a table for the submission.

**Why this priority**: `docs/5. solution/07-business-model-and-metrics.md` says these metrics are instrumented from the database and shown on the operator page so the submission can quote real numbers. Judges score evidence. It depends on sessions and bookings existing, so it follows US1 and US2.

**Independent Test**: After two pilot sessions between one tutor and the same student, the console shows that tutor as activated, the paid minutes equal the receipts' minutes, and the export command prints the same numbers as a markdown table.

**Acceptance Scenarios**:

1. **Given** finished sessions, **When** the metrics are computed for a week, **Then** "Paid session minutes" equals the sum of paid minutes plus deposit minutes from 007 for sessions ended in that week, excluding demo and internal accounts.
2. **Given** a tutor whose second paid session with the same student has ended, **When** metrics are computed, **Then** that tutor counts as activated from that session's end time, and a tutor with paid sessions only with different students does not.
3. **Given** tutors who signed up and created their room link, **When** metrics are computed, **Then** median onboarding time is the time from account creation to room link ready, excluding payment readiness waiting.
4. **Given** resolved bookings, **When** metrics are computed, **Then** no-show resolution accuracy is the share of deposits whose final state matches the rule in the glossary for the presence recorded, as reported by 008 and checked by 009.
5. **Given** pilot debriefs recorded in the registry, **When** metrics are computed, **Then** student repeat intent is the share of debriefed pilot students who answered yes to "Would you use this again".
6. **Given** the "Pilot" filter, **When** chosen, **Then** only sessions where the tutor or student is a linked pilot participant in the pilot window are counted.
7. **Given** no data yet, **When** the console loads, **Then** each metric shows "No data yet" with its definition instead of zero or an error.
8. **Given** tick success rate and median payment latency, **When** the panel is shown, **Then** they come from 012's operational metrics with a link to their source, and are not computed again here.

---

### User Story 4 - Pilot operations (Priority: P2)

The product lead runs 10 to 15 tutor interviews, a survey and the pilot on 13 and 14 December. They keep a registry of participants with what each person consented to, link pilot tutors and students to their accounts so their sessions are tagged, send the survey link with a source tag, record debrief answers that are numbers or choices, and export the pilot metrics into the results file. Interview notes never enter the repository or the database.

**Why this priority**: Real user evidence is the strongest differentiator in the research plan, and the pilot is on day 10 of the build. The registry is what lets metrics separate pilot sessions from team testing, and what proves consent for any quote used in the submission.

**Independent Test**: Add a participant with consent for anonymous quotes only, link them to a tutor account, run a session, and see it counted under "Pilot". Try to mark a quote as named for that participant and see it refused. Run the pilot metrics export and paste its output into `docs/4. problem/07-research-results.md`.

**Acceptance Scenarios**:

1. **Given** an operator on the research screen, **When** they add a participant, **Then** they must record role, recruitment channel, research stage, consent items (interview, notes taken, anonymous quotes, named quotes, screenshots, video clip, follow up contact) with the date, method and consent script version, and the participant gets a pseudonym code such as `P07`.
2. **Given** a participant who has not consented to named quotes, **When** someone marks a quote or clip as attributable to them, **Then** the registry refuses and shows what they did consent to.
3. **Given** a participant, **When** an operator links them to an account by email, **Then** the link is stored by account id, and sessions in the pilot window where that account is the tutor or student are tagged as pilot.
4. **Given** the registry, **When** an operator records interview notes, **Then** the only field available is a reference to where notes are kept in the team drive (a location label, not the notes), and the screen says notes stay in the team drive.
5. **Given** a survey or interview booking link generated from the registry, **When** it is shared, **Then** it carries only a source tag (for example `src=fb-group-1`) and never a participant's email or name.
6. **Given** a pilot debrief, **When** an operator records it, **Then** only structured answers are stored (payment feeling 1 to 5, anything confusing yes or no with the screen id, would use again yes, maybe or no, preferred top up method).
7. **Given** a participant withdraws, **When** an operator marks them withdrawn, **Then** their contact details and consents for future use are cleared, past anonymous aggregates are kept, and any quote attributed to them must be removed from drafts (the screen lists them).
8. **Given** the pilot is finished, **When** an operator runs the pilot results export, **Then** it prints counts by stage, debrief answer distributions and the pilot metrics from US3 as markdown tables ready for `docs/4. problem/07-research-results.md`, with no names or emails.
9. **Given** the research retention date `RESEARCH_CONTACT_RETENTION_UNTIL`, **When** it passes, **Then** contact details of participants are deleted automatically.

---

### User Story 5 - Full funnel coverage for bookings, payments and the developer portal (Priority: P3)

Beyond the marketing and sign up funnel, the team can follow a student from opening a booking link to a held deposit to a finished session, and a developer from the portal to a first API call, using the same taxonomy.

**Why this priority**: Useful for the pilot write up and for growth after the hackathon, but the core metrics in US3 already come from the database. Each event ships with the screen that owns it.

**Independent Test**: Book a session as a student and see `booking_started`, `booking_confirmed`. As a developer create a key and see `api_key_created` and, after a call, the server side `first_api_call` fact.

**Acceptance Scenarios**:

1. **Given** each event listed for bookings, sessions, payments and the developer portal in the taxonomy, **When** its action happens, **Then** it is recorded once with its allowed properties only.
2. **Given** server side domain events from 006, 007, 008, 009 and 011, **When** they are emitted, **Then** the matching analytics fact is recorded in Dakika's own database, keyed only by internal ids, never sent to the analytics service.
3. **Given** a funnel report request (Later), **When** run for a date range, **Then** it shows step counts and conversion between steps for the four funnels defined in the taxonomy.

---

### User Story 6 - Founding tutor offer (Priority: P4, Later)

The first tutors to join get Dakika's fee waived on their sessions for three months, so their students pay only the tutor's rate. The offer is shown honestly with its end date.

**Why this priority**: It is the first 100 tutors offer in the go to market plan and the submission. It only matters with real money on mainnet, so it is specified now and built after the hackathon.

**Independent Test**: Enrol a tutor, run a session, and see the fee line show "Dakika fee waived until 10 March 2027" and a zero fee on the receipt. After the end date the normal fee applies to new sessions.

**Acceptance Scenarios**:

1. **Given** a tutor who joined before `FOUNDING_TUTOR_CUTOFF_DATE` while fewer than `FOUNDING_TUTOR_LIMIT` tutors are enrolled, **When** an operator or the eligibility job enrols them, **Then** their waiver runs for `FOUNDING_TUTOR_WAIVER_MONTHS` from their first paid session.
2. **Given** an enrolled tutor, **When** a student starts a session with them, **Then** the fee line shows the waiver and its end date, and 006 applies a zero fee for that tutor during the waiver.
3. **Given** a waiver that ends during a running session, **When** it ends, **Then** the session keeps the fee it started with, and new sessions use the normal fee.
4. **Given** the offer is full or past its cutoff, **When** a new tutor joins, **Then** the marketing and app copy no longer mention the offer.

---

### User Story 7 - Referral programme (Priority: P4, Later)

A tutor shares a referral link with another tutor. When the new tutor is activated, the referring tutor receives a referral credit, which extends their fee waiver or becomes a credit once real money is live.

**Why this priority**: The 100 to 1,000 tutors plan relies on referral credit, but it needs real fees to be meaningful and fraud controls. Specified now, built later.

**Independent Test**: Tutor A shares a link, tutor B signs up through it and becomes activated, and A's referral shows "Qualified" then "Rewarded".

**Acceptance Scenarios**:

1. **Given** a tutor, **When** they open their referral section, **Then** they see a personal referral link and the rules.
2. **Given** a new tutor who signs up within `REFERRAL_ATTRIBUTION_DAYS` of opening a referral link, **When** the account is created, **Then** a pending referral links the two accounts.
3. **Given** a pending referral, **When** the referred tutor becomes activated (US3 definition), **Then** the referral qualifies and the reward is granted once.
4. **Given** a referral where both accounts share a payment account, email domain pattern flagged by an operator, or the referrer refers themselves, **When** checked, **Then** it is rejected and shown in the operator console for review.
5. **Given** a referrer with `REFERRAL_MAX_REWARDS` rewards, **When** another referral qualifies, **Then** it is recorded but not rewarded.

---

### Edge Cases

**Analytics**

- Route patterns. Every dynamic segment in the master route map (`/r/[slug]`, `/b/[slug]`, `/s/[ses_id]`, `/s/[ses_id]/summary`, `/bookings/[bkg_id]`, `/receipts/[ses_id]`, `/help/[slug]`, `/developers/docs/...`) is reported as its pattern. Help and docs slugs are public content, so their real path is kept because it identifies a page, not a person.
- UTM and referrer. Campaign parameters (`utm_source`, `utm_medium`, `utm_campaign`) are kept as separate properties only for marketing pages and only from a fixed allow list of values, because free text campaign values can carry personal data. The referrer is reduced to its domain.
- Single page navigation. Route changes in the app count as page views exactly once, including back and forward.
- Events fired before the analytics script loads are dropped, never queued with personal data.
- Ad blockers and slow 2G networks. Analytics loads after the page is interactive and never delays rendering. Lost events are acceptable.
- Large numbers. Event properties never carry money amounts. Bucketed sizes (for example minutes `1_10`, `11_30`, `31_60`, `60_plus`) are used instead.
- A visitor opts out on one device. The opt out applies to that browser only, because analytics never knows who the person is. The toggle is offered on the Cookie Notice page (014) and on `/account/privacy`.
- Bots and uptime checks. Known bot user agents and the uptime monitor are excluded by the analytics service.
- Time zones. Weekly metrics use weeks starting Monday 00:00 Africa/Nairobi, stated on the console, because the pilot is Kenyan.
- Demo speed. Demo speed applies only when the tutor is a demo account (DR-029), and demo accounts are always excluded, so demo speed minutes never reach a metric.
- Clock and late events. Metrics use the event's occurrence time from the owning feature, not arrival time.

**Waitlist**

- Typos in email. The same "Did you mean" helper as 004 is offered.
- Confirmation email in spam. The "Check your email" screen says to check spam and Promotions.
- Email provider down or daily budget used up. The signup is stored as pending, the email is retried by 010's queue, and the screen still says "Check your email".
- Role mismatch later. A person who joined as "student" and signs up as a tutor converts normally, the funnel uses the account role.
- Deletion. Deleting an account (004) removes the link from the waitlist and research registry, and a waitlist signup can be deleted on request by email through support.
- Unsubscribe link opened by a scanner. 010's `/unsubscribe` page needs a button press and its one click endpoint is a POST, so scanners cannot unsubscribe people by fetching links.
- Waitlist on demo or staging environments never sends real marketing email.

**Pilot operations**

- Participant without an email (WhatsApp only). Contact may be a note such as "WhatsApp via P lead" and no phone number is stored.
- A participant is both interviewed and later a pilot tutor. One record moves through stages.
- A pilot student is a minor. Their parent is the participant and the account holder (004 US7). Consent is the parent's.
- A pilot session happens outside the pilot window. It is not tagged pilot, and the operator can extend the window for a participant.
- A participant asks to see what is held about them. The registry can export one participant's record without other people's data.
- Two operators edit the same participant. The second save fails with a conflict and shows the newer values.

**Offer and referrals (Later)**

- A founding tutor deletes and recreates their account. The offer does not restart.
- Fee waiver requires 006 to change the hub fee for one tutor. If 006 cannot do this safely on mainnet, the waiver is paid as a refund payment instead, decided in 006's plan.
- Referral fraud with throwaway accounts. Rewards only follow activation, which needs real paid sessions with a returning student.

## Requirements *(mandatory)*

### Functional Requirements

**Analytics collection and privacy**

- **FR-001**: The system MUST record page views and taxonomy events in a cookieless analytics service that does not store cross site identifiers or full network addresses.
- **FR-002**: The system MUST NOT send to the analytics service any email, name, phone number, slug, prefixed id (`usr_`, `ses_`, `bkg_` and others), payment reference, money amount, free text, query string or fragment.
- **FR-003**: The system MUST rewrite every tracked address to its route pattern using the master route map before sending.
- **FR-004**: The client MUST send only events defined in the taxonomy contract, and MUST drop any property not in that event's allow list, enforced by one shared tracking function.
- **FR-005**: The system MUST NOT make any analytics request when Do Not Track or Global Privacy Control is set, or when the visitor switched analytics off in that browser.
- **FR-006**: The analytics script MUST load without blocking rendering, MUST be served from a Dakika domain, and failures MUST NOT affect any product behaviour.
- **FR-007**: Events from demo, internal and operator accounts MUST carry an `audience` property of `demo`, `internal` or `operator` (otherwise `public`) so dashboards can exclude them, without any identity.
- **FR-008**: The system MUST record server side analytics facts in Dakika's own database for the domain events listed in the taxonomy, keyed by internal ids only, and MUST NOT send them to the analytics service.
- **FR-009**: Analytics facts MUST be retained for `ANALYTICS_FACT_RETENTION_DAYS` and then deleted, and MUST be erased for a user when 004 deletes the account.

**Taxonomy**

- **FR-010**: The taxonomy MUST define each event's name (lowercase words joined by underscores, object then past tense action), source (client or server), owning feature, trigger, allowed properties with allowed values, and the funnel it belongs to.
- **FR-011**: The taxonomy MUST cover the marketing funnel, sign up, activation, sessions and payments, bookings, and the developer portal, as listed in the taxonomy contract.
- **FR-012**: Owning features MUST emit their events through 015's tracking function or domain events, and MUST NOT invent event names outside the taxonomy. A new event is added to the taxonomy contract first.

**Waitlist**

- **FR-013**: The system MUST accept waitlist signups with email, interest (`tutor`, `student_or_parent`, `developer_or_organisation`, `other`), optional country from a fixed list, the source page pattern, an allow listed campaign source, and the consent statement version shown.
- **FR-014**: The system MUST respond identically to every valid submission whatever the email's existing state.
- **FR-015**: The system MUST send a confirmation email with a single use link valid for `WAITLIST_CONFIRM_TTL_DAYS`, and MUST confirm only on an explicit POST from the confirmation page.
- **FR-016**: The system MUST limit confirmation emails to one per email per `WAITLIST_RESEND_MIN_MINUTES`, and signups to `WAITLIST_SIGNUPS_PER_IP_PER_HOUR` per network address, and MUST silently drop submissions that fill the hidden trap field.
- **FR-017**: Every waitlist email MUST include the `/unsubscribe` link served by 010 with a token from 014's consent service (DR-033) and the one click unsubscribe headers. Consent for waitlist email MUST be granted through 014's consent service when the signup is confirmed and checked with 014's `isGranted` before every send. A signup whose consent was withdrawn MUST be deleted within one day.
- **FR-018**: The system MUST delete unconfirmed signups after `WAITLIST_PENDING_PURGE_DAYS`.
- **FR-019**: The system MUST mark a waitlist signup converted when `account.created` arrives for the same normalised email, and record the role.
- **FR-020**: The waitlist API MUST be usable by 003's forms on any marketing page, and the confirmation page MUST work without sign in.

**Metrics**

- **FR-021**: The system MUST compute paid session minutes per week as the sum of paid minutes and deposit minutes for sessions ended in the week, as defined in `docs/5. solution/07-business-model-and-metrics.md`.
- **FR-022**: The system MUST compute activated tutors, where a tutor is activated at the end of their first paid session with a student who had already completed at least one earlier paid session with that tutor.
- **FR-023**: The system MUST compute median tutor onboarding time from account creation to room link ready, no-show resolution accuracy, and student repeat intent from pilot debriefs.
- **FR-024**: Every metric MUST exclude demo and internal accounts, and MUST support an "All" and a "Pilot" cohort, where Pilot counts sessions in the pilot window with a linked pilot participant as tutor or student.
- **FR-025**: The system MUST expose metrics through a service that 012 renders on its console and that 013 reads for its public snapshot fields `paid_session_minutes` and `activated_tutors` (DR-042), including each metric's definition, target from the business model doc, value, period and "No data yet" state.
- **FR-026**: Tick success rate and payment latency MUST be taken from 012's operational metrics and shown with their source, not computed separately.
- **FR-027**: The system MUST provide a command that prints the metrics and pilot results as markdown tables for `docs/4. problem/07-research-results.md` and `docs/8. submission`.

**Pilot operations**

- **FR-028**: Operators MUST be able to create, edit, list and withdraw research participants with pseudonym code, role, recruitment channel, stage, consent items with date, method and script version, optional contact, account link, pilot window and structured debrief answers.
- **FR-029**: The registry MUST NOT store interview notes, recordings or survey free text. It MAY store a location label pointing to the team drive.
- **FR-030**: The registry MUST refuse to mark a quote, screenshot or clip as usable unless the matching consent is recorded, and named attribution unless named quote consent is recorded.
- **FR-031**: The system MUST generate survey and interview links carrying only a source tag, from a configured list of survey addresses.
- **FR-032**: Withdrawal MUST clear contact details and future use consents and list attributed items to remove. Contact details MUST be deleted automatically after `RESEARCH_CONTACT_RETENTION_UNTIL`.
- **FR-033**: Only operators MAY access the registry, and every change MUST be written to 012's audit log.
- **FR-034**: The research screen MUST state that interview notes stay in the team drive and only anonymised summaries enter the repository.

**Founding tutor offer (Later)**

- **FR-035**: The system MUST enrol at most `FOUNDING_TUTOR_LIMIT` tutors who joined before `FOUNDING_TUTOR_CUTOFF_DATE`, with a waiver of `FOUNDING_TUTOR_WAIVER_MONTHS` starting at their first paid session.
- **FR-036**: The system MUST tell 006 which tutors have an active waiver so the student's 2.5 percent fee is set to zero for their sessions while the tutor still receives 100 percent of the rate (DR-015), and MUST show the waiver and end date wherever the fee appears.
- **FR-037**: A session MUST keep the fee it started with when a waiver starts or ends mid session.

**Referral programme (Later)**

- **FR-038**: Tutors MUST be able to get a personal referral link. Attribution MUST last `REFERRAL_ATTRIBUTION_DAYS` and be stored without a cookie that tracks across sites.
- **FR-039**: A referral MUST qualify only when the referred tutor is activated, MUST reward at most once, and MUST respect `REFERRAL_MAX_REWARDS` per referrer.
- **FR-040**: Self referrals and referrals flagged as linked accounts MUST be rejected and shown to operators.

**Accessibility, copy and honesty**

- **FR-041**: Waitlist, confirmation and research screens MUST meet WCAG 2.2 AA, work at 360 px, and use glossary vocabulary.
- **FR-042**: Metrics and claims exported for the submission MUST state their cohort, period and that pilot money was testnet money, and MUST NOT present projections as results.

### Key Entities *(include if feature involves data)*

- **AnalyticsEvent**: A server side analytics fact. Event name from the taxonomy, time it happened, internal subject ids, allowed properties, audience and cohort. Never contains emails or names.
- **WaitlistSignup**: A person who asked to hear about Dakika. Email, interest, country, source, consent statement version, state (pending, confirmed), confirmation token hash and conversion to an account. The marketing consent itself is a ConsentRecord in 014 with the signup as its subject.
- **ResearchParticipant**: A person taking part in interviews, the survey or the pilot. Pseudonym code, role, channel, stage, consents, optional contact, optional account link, pilot window and structured debrief answers.
- **Referral**: A link between a referring tutor and a referred tutor with its attribution time, state and reward (Later).
- **OfferEnrollment**: A tutor's enrolment in the founding tutor offer with start and end dates (Later).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An automated scan of one week of analytics requests finds zero emails, names, slugs, prefixed ids, query strings or cookies set by analytics.
- **SC-002**: The marketing to "Ready to get paid" funnel can be read for any week, with every step defined in the taxonomy present.
- **SC-003**: At least 95 percent of waitlist confirmation emails arrive within 2 minutes, and zero signups are confirmed without the person pressing "Confirm".
- **SC-004**: The paid minutes metric matches the sum of receipt minutes for the same sessions exactly, checked on the pilot data.
- **SC-005**: The submission's pilot numbers (tutors onboarded, sessions, paid minutes, onboarding time, repeat intent) are produced by the export command, not by hand, and match the console.
- **SC-006**: 100 percent of quotes, screenshots and clips used in the submission trace to a participant with matching consent.
- **SC-007**: Zero interview notes or participant contact details exist in the repository at submission, checked by a search for participant emails and names.
- **SC-008**: Adding analytics changes the Largest Contentful Paint of public pages by less than 100 milliseconds on a mid range Android phone over 4G.

## Assumptions

- Umami is the analytics service (pinned stack, version 3.5.1), self hosted on the VPS with its own database in the existing Postgres server, so analytics data stays in Dakika's infrastructure. Its cookieless design means no consent banner is needed, and 014's privacy notice describes it as the H tech stack note requires.
- "Returning student" means a student who already had a paid session with that tutor, so a tutor is activated at the second paid session of the same tutor and student pair (DR-043). A paid session is one with at least one paid minute or a settled deposit.
- Metric targets come unchanged from `docs/5. solution/07-business-model-and-metrics.md` and `docs/4. problem/06-user-research-plan.md`.
- The pilot window defaults to 13 to 15 December 2026 (Nairobi time) and can be changed per participant.
- Research contact details are kept until 31 March 2027, the end of roadmap phase 1, as `RESEARCH_CONTACT_RETENTION_UNTIL`.
- Survey answers stay in the survey tool (a Google Form per the research plan). Only aggregate counts are typed into the results file.
- Research consent for interviews, quotes, screenshots and clips is recorded on the participant record here, because many participants never have an account and the consents are about research use. 014's `research_participation` purpose is the separate opt in to be invited, captured at sign up. There is no analytics consent purpose in 014, because analytics is cookieless and anonymous, so the opt out is a browser setting.
- The founding tutor offer's "zero fees" means the student's 2.5 percent fee is waived for that tutor's sessions, so students pay only the rate. Tutors still receive 100 percent of their rate, so guarantee G4 holds and no constitution change is needed (DR-015). This is Later.
- Named constants introduced here (`WAITLIST_CONFIRM_TTL_DAYS`, `WAITLIST_RESEND_MIN_MINUTES`, `WAITLIST_SIGNUPS_PER_IP_PER_HOUR`, `WAITLIST_PENDING_PURGE_DAYS`, `ANALYTICS_FACT_RETENTION_DAYS`, `RESEARCH_CONTACT_RETENTION_UNTIL`, `FOUNDING_TUTOR_LIMIT`, `FOUNDING_TUTOR_CUTOFF_DATE`, `FOUNDING_TUTOR_WAIVER_MONTHS`, `REFERRAL_ATTRIBUTION_DAYS`, `REFERRAL_MAX_REWARDS`) have their values in the constants registry `docs/specs/constants.md` (DR-014). `FOUNDING_TUTOR_WAIVER_MONTHS` is three per the go to market plan, and `FOUNDING_TUTOR_LIMIT` is 100 per "The first 100 tutors".
- Out of scope. Session replay, heatmaps, A/B testing, advertising pixels, cross device tracking and selling or sharing analytics data.
