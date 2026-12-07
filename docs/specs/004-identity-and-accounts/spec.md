# Feature Specification: Identity and accounts

**Feature Branch**: `004-identity-and-accounts`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Passwordless email sign in with 6 digit codes (expiry, rate limits, lockout, resend), role selection at sign up (tutor or student, operator assigned by staff, developer capability on any account), session cookies (HttpOnly, Secure, SameSite), sign out everywhere, account settings (name, email change with re-verification, display currency, time zone, language), parent or guardian accounts paying for a minor student (safeguarding rules), account export and deletion with what must be retained (payment records), demo accounts hook for feature 013, abuse protections, accessibility of auth screens, email deliverability edge cases, users on shared devices, Kenya Data Protection Act 2019 consent capture hand-off to 014."

## Scope at a glance

| Story | Priority | Hackathon scope |
|---|---|---|
| US1 Sign in or sign up with an email code | P1 | MVP |
| US2 Stay signed in safely, sign out and sign out everywhere | P1 | MVP |
| US3 Account settings and email change | P2 | MVP |
| US4 Operator and developer access | P2 | MVP |
| US5 Export my data and delete my account | P3 | MVP (export and deletion are the Data Protection Act baseline for the pilot) |
| US6 Demo accounts sign in for judges (hook for 013) | P2 | MVP |
| US7 A parent or guardian pays for a minor | P3 | Partial. Adult confirmation, the "paying for my child" flag and safeguarding acceptance are MVP. Separate child access and parental reports are Later |

This feature owns User, SignInCode (with its per email throttle state), AuthSession, AccountDeletionRequest and DataExportRequest (see Data ownership in `docs/specs/README.md`). It owns the routes `/signin`, `/signin/verify` and `/account`, and the export and deletion sections of `/account/privacy`. It emits the public event `account.created` and the internal events `account.deletion_scheduled`, `account.deletion_cancelled`, `account.deleted` and `account.suspended`, which are never delivered as webhooks (DR-044).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in or sign up with an email code (Priority: P1)

A tutor taps "I teach" on the home page (or a student opens a tutor's room link and needs to act), types an email address, receives a 6 digit code by email, types or pastes it, and is signed in. A person with no account yet picks whether they teach or learn, confirms they are 18 or over, accepts the terms and privacy notice, and their account is created. Nobody ever sees a password, a key, a wallet or any crypto word.

**Why this priority**: Every journey (J1 to J7) starts with an account. Without sign in no tutor gets a room link and no student can pay. It is F01, the first Must in the build order.

**Independent Test**: On the hosted stack, request a code for a fresh email, read it from the inbox, submit it, choose "I teach", accept the terms, and land on tutor setup signed in. Repeat with the same email and land directly on the tutor home. Can be tested with no other feature built except the email sending of 010.

**Acceptance Scenarios**:

1. **Given** a valid email address, **When** the person asks for a code, **Then** a 6 digit code is emailed that stops working `SIGNIN_CODE_TTL_MINUTES` after it was issued, and the screen says "Check your email" with the address shown and a way to change it.
2. **Given** a correct unexpired code for an existing account, **When** it is submitted, **Then** the person is signed in, the session cookie `__Secure-dakika_session` marked `HttpOnly`, `Secure` and `SameSite=Lax` is set for `dakika.codewitheugene.top`, and they land where they were going (the room or booking link they came from, otherwise their home).
3. **Given** a correct unexpired code for an email with no account, **When** it is submitted, **Then** the person sees "Welcome to Dakika" with a choice of "I teach" or "I'm a student" (preselected from where they came from), a display name field, and 014's "Before you start" agreement (18 or over, Terms, optional choices), and the account is created only when they confirm.
4. **Given** `SIGNIN_MAX_FAILED_ATTEMPTS` wrong codes for one email, **When** another code is submitted or requested for that email, **Then** it is refused for `SIGNIN_LOCKOUT_MINUTES` with a plain message saying when to try again, and every live code for that email stops working.
5. **Given** `SIGNIN_CODE_MAX_REQUESTS` code requests for one email inside `SIGNIN_CODE_REQUEST_WINDOW_MINUTES`, **When** another is requested, **Then** no email is sent and the screen says how long to wait.
6. **Given** a code was sent less than `SIGNIN_RESEND_COOLDOWN_SECONDS` ago, **When** the person looks at the verify screen, **Then** the "Send a new code" button shows a countdown and becomes active when the cooldown ends.
7. **Given** two codes were sent because the first was slow to arrive, **When** the person enters either one while both are unexpired, **Then** it is accepted and every other code for that email stops working.
8. **Given** any email address, registered or not, **When** a code is requested, **Then** the response and the screen are identical, so nobody can learn whether an address has an account.
9. **Given** any screen in the flow, **When** it is read by a copy review against the glossary word list, **Then** it contains no mention of keys, wallets, seeds, nodes, channels or CKB.

---

### User Story 2 - Stay signed in safely, sign out and sign out everywhere (Priority: P1)

A tutor signs in on their phone and stays signed in for days without re-entering codes. A student using a cyber cafe computer or a family laptop ticks "This is a shared device" and is signed out when the browser closes or after a few hours. Anyone can sign out of the current device, or of every device at once if they lost a phone.

**Why this priority**: Tutors and parents use phones (F20), and in Kenya many people use shared and borrowed devices. A session that lives too long on a shared device is an account takeover risk (threat T8). Without sign out the product is unsafe for the pilot.

**Independent Test**: Sign in on two browsers. Sign out everywhere from one. Within seconds both are signed out and any API call with the old cookie returns `authentication`. Sign in with "This is a shared device" ticked, close the browser, reopen and find you are signed out.

**Acceptance Scenarios**:

1. **Given** a signed in person on a personal device, **When** they return within `AUTH_SESSION_IDLE_DAYS` of their last activity, **Then** they are still signed in, and they are asked to sign in again at most `AUTH_SESSION_MAX_DAYS` after the original sign in whatever their activity.
2. **Given** "This is a shared device" was ticked at sign in, **When** the browser is closed or `SHARED_DEVICE_SESSION_HOURS` pass, **Then** the session ends and the next visit asks for a code.
3. **Given** a signed in person, **When** they tap "Sign out", **Then** the session is revoked on the server, the cookie is cleared, cached personal data is cleared from the page, and they land on the home page.
4. **Given** a person signed in on several devices, **When** they tap "Sign out everywhere" and confirm, **Then** every session including the current one is revoked, the next request from any of those devices is refused as not signed in, and they are asked to sign in again on this device.
5. **Given** a session is revoked while a live session page is open, **When** the page next talks to the server, **Then** it shows "You have been signed out" and offers to sign in again, and the money and presence rules of 007 decide what happens to a running lesson (a pause by presence timeout, never a charge).
6. **Given** a request that changes data arrives from a page on another site, **When** it reaches the App API, **Then** it is refused with `permission`, even if the browser attached the cookie.

---

### User Story 3 - Account settings and email change (Priority: P2)

A tutor changes their display name, chooses to see amounts in KES instead of USD, sets their time zone to Africa/Nairobi and picks a language. A student who changed jobs moves their account to a new email address after proving they own it.

**Why this priority**: Display currency is F07 and time zone drives every booking time shown in 008 and 010. Email change is the only recovery path in a passwordless product, so it must be safe. It can ship after sign in works.

**Independent Test**: Change the display currency and see a balance in 006 re-render in KES. Change time zone and see a booking time in 008 shift. Change email, enter the code from the new inbox, and receive a notice at the old inbox.

**Acceptance Scenarios**:

1. **Given** a signed in person on `/account`, **When** they change display name, display currency, time zone or language and save, **Then** the change is stored, confirmed on screen in words, and every screen uses it on its next render.
2. **Given** a new account, **When** it is created, **Then** time zone defaults to the browser's reported time zone (Africa/Nairobi if none is reported), display currency defaults to KES for a tutor and USD for a student (DR-010), and language defaults to English.
3. **Given** a request to change email, **When** the person enters a new address, **Then** a code is sent to the new address, the old address keeps working until the code is confirmed, and nothing tells the person whether the new address already has an account.
4. **Given** the correct code from the new address, **When** it is submitted, **Then** the email changes, every other session for the account is revoked, the old address receives "Your Dakika email was changed" with a way to contact support, and the current session stays signed in.
5. **Given** the new address already belongs to another account, **When** the change is requested, **Then** the new address receives an email explaining it already has an account instead of a code, and the screen looks the same as for any other address.
6. **Given** an invalid value (a name longer than 60 characters, an unknown time zone, an unsupported currency or language), **When** it is saved, **Then** the field shows a plain message next to it and nothing is stored.

---

### User Story 4 - Operator and developer access (Priority: P2)

A Dakika team member is made an operator by another team member running a staff command on the server, never through the web, and can then open `/ops`. Any tutor, student or operator can turn on developer access from the developer portal to create API keys (011). Team accounts are marked internal so the pilot numbers in 015 do not count them.

**Why this priority**: The operator page (F18) is evidence for judges and must be protected. Developer access is how 011 grants API keys without a separate role. Both depend on US1.

**Independent Test**: Run the grant command for a team email, sign in, open `/ops` and see the console. Sign in as a student, open `/ops` and get "You do not have access". Turn on developer access as a tutor and see it on `/app/me`.

**Acceptance Scenarios**:

1. **Given** a team member's email, **When** a staff member runs the operator grant command on the server, **Then** the account has role operator, all its existing sessions are revoked, the change is written to the audit log of 012 with who ran it, and the account is marked internal.
2. **Given** a tutor or student, **When** they request any `/ops` route or Ops API call, **Then** they get `permission` and a plain "You do not have access" page with a link home.
3. **Given** an operator session, **When** `OPERATOR_SESSION_HOURS` pass, **Then** the operator is asked to sign in again, whatever device setting they chose.
4. **Given** any signed in account, **When** the person turns on developer access and accepts 014's API Terms (`api_terms`) in the same step, **Then** 014 records the acceptance, the account gains the developer capability with a timestamp, and 011 can now let them create keys. Without the acceptance the capability stays off (DR-034).
5. **Given** a suspended account (set by an operator through 012), **When** it tries to sign in or use an existing session, **Then** it is refused with a plain message to contact support, and all its sessions are already revoked.

---

### User Story 5 - Export my data and delete my account (Priority: P3)

A pilot tutor asks what Dakika holds about them and downloads it as a file. A student who no longer wants an account deletes it. Dakika removes their personal data but keeps the payment records it is required to keep, without their name or email on them.

**Why this priority**: Kenya's Data Protection Act 2019 gives every person rights to access and to deletion, and `docs/5. solution/06-security-trust-and-compliance.md` commits to "deletion on request". Pilot users are real people, so both must work before the pilot, but they are used rarely.

**Independent Test**: As a tutor with one past session, download the export and find the profile, settings, sessions and receipts in it. Request deletion, confirm with a code, wait out the grace period (shortened in a test environment), and check that the email and name are gone while the receipt for the past session still totals the same with "Deleted user" as the name.

**Acceptance Scenarios**:

1. **Given** a signed in person, **When** they tap "Download my data", **Then** a single machine readable file downloads within 10 seconds containing their account record, settings, policy acceptances and consents (from 014), tutor profile (005), payment account summary (006), sessions and receipts (007, 009), bookings (008), notifications preferences (010) and API key metadata without secrets (011).
2. **Given** an export was made less than `DATA_EXPORT_MIN_INTERVAL_HOURS` ago, **When** another is requested, **Then** it is refused with the time the next one is available.
3. **Given** a person with no running session, no booking with a held deposit and no withdrawal in progress, **When** they request deletion and confirm with a code sent to their email, **Then** deletion is scheduled for `ACCOUNT_DELETION_GRACE_DAYS` later, they are signed out everywhere, and they receive an email saying how to cancel. A student with a testnet balance above zero is warned before confirming that the testnet money in the balance is forfeited (DR-036).
4. **Given** a scheduled deletion, **When** the person signs in again before it runs and taps "Keep my account", **Then** the deletion is cancelled and the account works as before.
5. **Given** a person with a running session, a held deposit, a pending withdrawal or (for a tutor) a balance above zero, **When** they request deletion, **Then** it is refused with a plain list of what to finish first, for example "Withdraw your balance of KES 1,250 first".
6. **Given** a scheduled deletion whose grace period has ended, **When** the deletion job runs, **Then** email, display name, learner name and settings are erased or replaced, sessions are revoked, other features are told to erase what they hold, and payment records (sessions, ticks, deposits, receipts, statements, withdrawals and the audit log) are kept for `RECORD_RETENTION_YEARS` with the person shown as "Deleted user".
7. **Given** a deleted account's former email, **When** someone signs up with it later, **Then** a brand new account is created with no link to the old records.

---

### User Story 6 - Demo accounts sign in for judges (Priority: P2)

A hackathon judge opens the demo status page from 013, reads the demo tutor's email and the fixed demo code, and signs in on the normal sign in screen without waiting for an email. The demo account only holds testnet money and cannot be taken over or broken for the next judge.

**Why this priority**: F27 and the judge guide depend on it, and the critical path for the demo includes 004 and 013. Judges must not wait for email or be locked out by each other.

**Independent Test**: With demo mode enabled, sign in as the demo tutor with the published fixed code on two browsers at once. Both work. Try to change the demo account's email, delete it or sign out everywhere, and see each refused with a demo explanation. With demo mode disabled the fixed code is rejected.

**Acceptance Scenarios**:

1. **Given** demo mode is enabled and 013 marks an account as a demo account, **When** its published fixed code is entered, **Then** the person is signed in without an email being sent, and the sign in screen shows no difference from a normal sign in apart from the existing testnet banner.
2. **Given** a demo account, **When** someone tries to change its email, export or delete it, turn on "Sign out everywhere", or use its fixed code when demo mode is disabled, **Then** the action is refused with "This is a shared demo account. This action is turned off".
3. **Given** many judges signing in to the same demo account, **When** wrong codes are entered for it, **Then** the per email lockout does not apply to the fixed code, while per network address limits still do.
4. **Given** a non demo account, **When** the fixed demo code is entered for it, **Then** it is treated as a wrong code.

---

### User Story 7 - A parent or guardian pays for a minor (Priority: P3)

A parent in Nairobi pays for their 15 year old's maths lessons. The parent holds the student account, says they are paying for their child and gives the child's first name only (DR-035). The tutor sees that the learner is a minor and that the parent must be present or reachable, under the Safeguarding policy every user agreed to at sign up. The child never has an account of their own.

**Why this priority**: Many Kenyan tutoring students are school pupils, and the pilot plan interviews "students and parents". Minors cannot consent to data processing under the Data Protection Act, so the account holder must be an adult. The full parental feature set is roadmap (threat T14), so only the safe minimum ships now.

**Independent Test**: Sign up as a student, tick "I'm paying for my child's lessons", enter a first name, and check the tutor sees the learner's first name with "Learner is under 18. Parent present or reachable" in the room and on the booking.

**Acceptance Scenarios**:

1. **Given** any new account, **When** it is created, **Then** the person must confirm they are 18 or over in 014's agreement step (the pilot is for adult account holders only, DR-035), and 014 stores the attestation with the account. Without it no account is created and the screen explains that learners under 18 take part through a parent's account.
2. **Given** a student account, **When** the holder turns on "I'm paying for my child's lessons" and enters the child's first name only (no surname, age, birth date or school), **Then** the account is marked as paying for a minor and shows the child's name on bookings and receipts as the learner.
3. **Given** a tutor whose student account is marked as paying for a minor, **When** the tutor opens the room or a booking for that student, **Then** they see "Learner is under 18. Parent present or reachable" (014's safeguarding copy), and an operator can record the parent's written pilot consent through 014.
4. **Given** an account paying for a minor, **When** the parent turns the flag off, **Then** the child's name is erased immediately.
5. **Given** a person says they are under 18, **When** they try to continue, **Then** no account is created, no personal data from the attempt is kept, and they are told to ask a parent or guardian to sign up for them.

---

### Edge Cases

**Codes and sign in**

- Email typed with capitals, spaces or a trailing dot. It is trimmed and lowercased before use. Plus addressing (`amina+tutor@gmail.com`) is kept as typed because it is a separate inbox. Gmail dots are not removed.
- Likely typo of a common domain (`gmial.com`, `yaho.com`). The screen offers "Did you mean amina@gmail.com?" before sending and never auto corrects.
- Internationalised email addresses with non Latin characters. Accepted when the email provider accepts them, otherwise a plain "We cannot send to this address" message.
- A code arrives after it expired because the email provider was slow. The person sees "This code has expired" and a "Send a new code" button.
- The email went to spam or Promotions. The verify screen says to check those folders and offers "Send a new code" after the cooldown.
- The email bounced or the provider rejected it (010 reports this). The verify screen shows "We could not deliver to this address. Check it and try again" on the next check, without revealing anything about accounts.
- The email provider is down or its daily sending budget is used up. Code requests fail with "We cannot send codes right now. Please try again in a few minutes", no code is stored, and the operator alert from 012 fires.
- A code is pasted with spaces or dashes, or autofilled from the mail app. Non digits are stripped before checking. Codes beginning with zero are valid.
- The code is entered in a different browser or device from where it was requested. It works, because a code proves inbox ownership. The shared device choice is taken from the browser where the code is entered.
- Two tabs request codes at once. Both codes are valid until one is used. Rate limits count both.
- A code is reused after a successful sign in. It is refused as used.
- Code requests from many emails from one network address (enumeration or email bombing). Refused after `SIGNIN_IP_MAX_REQUESTS_PER_HOUR`, with the same plain wait message.
- A bot submits the email form with no JavaScript or at high speed. Server side limits apply regardless of the browser.
- Code guessing spread across many network addresses against one email. The per email lockout applies regardless of address.
- The person closes the tab between verifying the code and choosing a role. The signup step expires after `SIGNUP_TOKEN_TTL_MINUTES` and they request a fresh code, and no partial account exists.
- Two signup submissions race for the same new email. Exactly one account is created and the other submission signs in to it.
- The person arrived from `/r/{slug}` or `/b/{slug}`. After sign in they return to that page. Return addresses outside the app's own routes are ignored to prevent open redirects.

**Sessions and devices**

- Cookies blocked in the browser. Sign in shows "Your browser is blocking the cookie Dakika needs to keep you signed in" with help, rather than failing silently.
- The device clock is wrong. Expiry is decided on the server only.
- The person is signed in as a tutor and opens a student's booking link. They see the tutor card with a note that they are signed in as a tutor, and a choice to sign out and continue as a student. One account has one role in the MVP.
- A stolen cookie is used from another country. The MVP does not bind sessions to network addresses because mobile networks change addresses often. Sign out everywhere is the remedy, and new sign in notices are Later.
- A shared device where the previous person did not sign out. The shared device session ends when the browser closes or after `SHARED_DEVICE_SESSION_HOURS`, and the sign in screen reminds people to tick the box on borrowed devices.
- Revoking sessions while a lesson is running. The session WebSocket of 007 closes, presence times out, and the lesson pauses without charging. Signing in again resumes through preflight.
- Slow networks. Every auth action shows a busy state on the button, disables double submits, and is safe to retry, because start and verify are idempotent from the person's point of view.

**Settings, roles and lifecycle**

- Display currency changed during a running session. Counters re-render in the new currency, and the money values from the server do not change.
- Time zone changed after bookings exist. Booking times stay the same instant in UTC and are shown in the new zone.
- A language other than English is chosen before translations exist. Only English is selectable in the MVP. Kiswahili and Bahasa Indonesia appear when 001's i18n framework has them.
- Email change to the same address. Refused as "This is already your email".
- Email change requested twice. Only the newest pending change is valid.
- An operator tries to make themselves something else, or a person tries to set their own role through the API. Role is not writable through any API. It changes only through the staff command.
- A tutor wants to also book lessons as a student. Not supported in the MVP. They use a second email. Dual roles are Later.
- Deletion requested while a booking is in the future with a held deposit. Refused until the booking is completed or cancelled under 008's policy.
- Deletion of a tutor with past students. The students' receipts keep their lines and totals, and the tutor name shows as "Deleted tutor".
- Deletion when the student still has a testnet balance. The screen warns that testnet money left in the balance is forfeited because it is demo money, and the person must confirm after reading the warning (DR-036). In production the balance must be refunded first through the partner.
- An export for an account with hundreds of sessions. The file stays under a few megabytes and still downloads within the time limit.
- The deletion job fails halfway (another feature's erase step errors). The request stays `processing`, the job retries, and the operator alert fires after repeated failures. No personal data is left half erased without a retry.

**Accessibility and mobile**

- Screen reader users hear the error next to the field that caused it, and hear "Code sent to amina@example.com" when the code is sent.
- Keyboard only users can complete the whole flow with Tab, Enter and Space, with focus moving to the code field after sending and to the first error after a failed submit.
- People with dyslexia or memory difficulties can paste the code or use autofill, and are never asked to transcribe a code character by character into split boxes.
- At 360 px wide with the on screen keyboard open, the email field, code field and primary button stay visible without horizontal scrolling.
- Text zoomed to 200 percent does not hide the resend countdown or error messages.
- The 10 minute code expiry is not a hidden time limit, because a fresh code can always be requested and the expiry is stated on screen.

## Requirements *(mandatory)*

### Functional Requirements

**Sign in codes**

- **FR-001**: The system MUST let anyone request a sign in code by entering an email address, and MUST send a numeric code of `SIGNIN_CODE_LENGTH` digits to that address through a direct call to 010's `sendCode`. Code emails have no domain event, so the direct call is allowed by DR-030.
- **FR-002**: The system MUST normalise email addresses by trimming whitespace and lowercasing before storing, comparing or rate limiting, and MUST NOT alter the local part in any other way.
- **FR-003**: A code MUST expire `SIGNIN_CODE_TTL_MINUTES` after it was issued and MUST be single use.
- **FR-004**: The system MUST store only a keyed hash of each code, never the code itself, and MUST compare codes in constant time.
- **FR-005**: The system MUST accept any unexpired unused code issued to the email for the same purpose, and MUST invalidate all other live codes for that email once one is accepted.
- **FR-006**: The system MUST allow at most `SIGNIN_CODE_MAX_REQUESTS` code requests per email per `SIGNIN_CODE_REQUEST_WINDOW_MINUTES`, and at most `SIGNIN_IP_MAX_REQUESTS_PER_HOUR` per network address.
- **FR-007**: The system MUST enforce a resend cooldown of `SIGNIN_RESEND_COOLDOWN_SECONDS` between code requests for the same email and MUST tell the client when the next request is allowed.
- **FR-008**: After `SIGNIN_MAX_FAILED_ATTEMPTS` wrong codes for an email, the system MUST refuse all verification and code requests for that email for `SIGNIN_LOCKOUT_MINUTES` and MUST invalidate its live codes.
- **FR-009**: Responses to code requests MUST be identical in body, status and timing class for registered and unregistered emails.
- **FR-010**: When 010 reports that a code could not be sent, the system MUST NOT store a usable code, MUST return an `internal` error with a plain message, and MUST report the failure to 012's alerting.
- **FR-011**: The client MUST offer a "Did you mean" suggestion for a short list of common misspelt email domains and MUST NOT change the address without the person's tap.

**Sign up and roles**

- **FR-012**: When a correct code is submitted for an email with no account, the system MUST return a short lived signup step valid for `SIGNUP_TOKEN_TTL_MINUTES` instead of creating an account.
- **FR-013**: The signup step MUST collect the role (`tutor` or `student`), a display name and 014's sign up agreement (age attestation, Terms agreement with the policy versions in force, and the optional consents 014 offers).
- **FR-014**: The system MUST create the account, record the agreement through 014's service, carry over a matching waitlist signup's consent through 014 (looked up through 015), and create the first session in one transaction, so no account exists without its acceptances.
- **FR-015**: The system MUST emit `account.created` with the user id and role once the account exists, so 006 can provision the payment account and 010, 012 and 015 can react. `account.created` is internal like every `account.*` event (DR-044). It MUST also emit the internal events `account.deletion_scheduled`, `account.deletion_cancelled`, `account.deleted` and `account.suspended` in the transaction that makes each change. Internal events are never delivered as webhooks (DR-044).
- **FR-016**: Roles MUST be one of `tutor`, `student` or `operator`, one per account in the MVP, and MUST NOT be writable through any API.
- **FR-017**: The client MUST preselect the role from the person's entry point ("I teach" selects tutor, a room or booking link or "I'm a student" selects student) and MUST let them change it before confirming.
- **FR-018**: The system MUST refuse to create an account when 014 rejects the agreement (missing age attestation, missing Terms agreement or stale versions), and MUST pass 014's error code to the client unchanged.

**Sessions**

- **FR-019**: A successful sign in MUST create a server side session identified by a random token of at least 256 bits, of which only a hash is stored.
- **FR-020**: The session cookie MUST be named `__Secure-dakika_session`, MUST be set by the API with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` and `Domain=dakika.codewitheugene.top` so both the client's server components and the API receive it (DR-006), and MUST carry only the opaque token. The embed uses a separate partitioned cookie owned by 011.
- **FR-021**: Sessions on personal devices MUST expire after `AUTH_SESSION_IDLE_DAYS` without activity and at most `AUTH_SESSION_MAX_DAYS` after sign in. Sessions marked shared device MUST use a cookie without a lifetime and MUST expire after `SHARED_DEVICE_SESSION_HOURS`. Operator sessions MUST expire after `OPERATOR_SESSION_HOURS`.
- **FR-022**: The system MUST check session validity on the server for every App API, Ops API and session WebSocket request, and MUST answer an invalid or expired session with `authentication`.
- **FR-023**: "Sign out" MUST revoke the current session on the server and clear the cookie. "Sign out everywhere" MUST revoke every session of the account, effective for the next request on every device.
- **FR-024**: The system MUST revoke all sessions of an account when its email changes (except the session that confirmed the change), its role changes, it is suspended, or its deletion is scheduled.
- **FR-025**: The App API and Ops API MUST refuse every state changing request whose `Origin` is not one of the app's allowed origins (001's `APP_ORIGINS` allow list), with `permission`. The only exemption is 010's one click unsubscribe `POST /app/unsubscribe`, which carries a signed token and can only withdraw (DR-033).
- **FR-026**: After sign in the client MUST return the person to the in app path they came from, and MUST ignore any return path that is not a relative path within the app.
- **FR-027**: The client MUST detect when the session cookie was not stored and show a plain message about blocked cookies.

**Account settings**

- **FR-028**: Signed in people MUST be able to view and change display name (1 to 60 characters, any script, no control characters), display currency (`USD` or `KES`), time zone (any IANA zone) and language (from the languages 001 has enabled, English in the MVP).
- **FR-029**: The system MUST default time zone, display currency and language at account creation as described in US3 scenario 2.
- **FR-030**: The system MUST expose the signed in person's account through `GET /app/me`, including role, capabilities, settings, status and demo marker, for every client screen to use.
- **FR-031**: Email change MUST require a code sent to the new address, MUST keep the old address active until confirmed, MUST notify the old address after the change with 010's `email_changed` security notice, and MUST NOT reveal whether the new address is registered (a taken address receives 010's `email_change_address_taken` notice instead of a code). These notices have no domain event, so 004 calls 010's `sendSecurityNotice` directly (DR-030, DR-031).
- **FR-032**: Display names and learner names MUST be stored as plain text and escaped wherever shown (threat T13).

**Operators, developers and suspension**

- **FR-033**: The operator role MUST be granted and removed only by a server side staff command that records who ran it in 012's audit log.
- **FR-034**: Every `/ops` route and Ops API call MUST require an operator session, and the client MUST show a plain "You do not have access" page to anyone else.
- **FR-035**: Any account MUST be able to turn on the developer capability. Turning it on MUST require accepting the current version of 014's `api_terms` policy in the same request, recorded through 014's service in the same transaction, and MUST be refused with 014's error code when the acceptance is missing or stale (DR-034). The capability MUST be stored with a timestamp and exposed to 011.
- **FR-036**: The system MUST support marking accounts as internal (team accounts) so analytics in 015 can exclude them. Operators MUST be internal.
- **FR-037**: The system MUST provide suspend and unsuspend operations for 012's support actions. A suspended account MUST be refused at sign in and its sessions revoked.

**Export and deletion**

- **FR-038**: Signed in people MUST be able to download a machine readable export of their personal data, assembled from this feature and from each owning feature's export function, with no secrets (no keys, preimages, token hashes or code hashes).
- **FR-039**: The system MUST record every export in DataExportRequest and MUST allow at most one export per `DATA_EXPORT_MIN_INTERVAL_HOURS`.
- **FR-040**: Deletion MUST be confirmed with a fresh code sent to the account's email, and MUST be refused with a plain list of blockers when a session is running, a deposit is held, a withdrawal is pending or a tutor balance is above zero.
- **FR-041**: Deletion MUST be scheduled `ACCOUNT_DELETION_GRACE_DAYS` ahead, MUST sign the person out everywhere, MUST be cancellable by signing in and choosing "Keep my account", and MUST show a student with a testnet balance above zero a clear warning that the balance is forfeited before the code step (DR-036). The email saying how to cancel is 010's `account_deletion` notice, sent by 010 when it consumes `account.deletion_scheduled` (DR-030, DR-031).
- **FR-042**: When deletion runs, the system MUST erase or irreversibly replace the email, display name, learner name, settings and session records, MUST call each owning feature's erase function, and MUST keep payment records (sessions, ticks, deposits, receipts, statements, withdrawals, audit log) for `RECORD_RETENTION_YEARS` (owned by 009) with the person shown as "Deleted user".
- **FR-043**: The deletion job MUST be idempotent and retried on failure, and MUST alert 012 after repeated failures.

**Demo accounts (hook for 013)**

- **FR-044**: When demo mode is enabled, the verification step MUST ask 013's demo account service whether the email belongs to a demo account and, if so, accept the fixed demo code from 013 without sending an email.
- **FR-045**: Demo accounts MUST NOT be able to change email, export, delete, or sign out everywhere, and the fixed demo code MUST be rejected when demo mode is disabled or for non demo accounts.
- **FR-046**: The per email lockout MUST NOT block the fixed demo code, while per network address limits MUST still apply.

**Minors and guardians**

- **FR-047**: A student account MUST be able to turn on "paying for my child's lessons" with the child's first name only (`learner_name`, 1 to 40 characters, one given name without surname), and MUST NOT be asked for the child's surname, age, birth date, school or photo. Age bands and child profiles are Later and owned by 014 (DR-035).
- **FR-048**: The system MUST expose whether a student pays for a minor and the learner name to 005, 007, 008 and 009 for display, and MUST erase the learner name when the flag is turned off.
- **FR-049**: Wherever a tutor sees a student who pays for a minor (room, waiting room, booking, receipt), the screen MUST show the learner's first name and 014's minor notice. Child profiles with age bands, tutor code of conduct acceptance and in room safeguarding controls are 014 US8 (Later).

**Consent hand-off, abuse, accessibility and copy**

- **FR-050**: The sign up screen MUST render 014's `SignupAgreement` component and pass its `agreement` object to 014 unchanged. The sign in flow MUST NOT set any non essential cookie.
- **FR-051**: Every auth and account endpoint MUST be rate limited, MUST log security events (code requested, code failed, lockout, sign in, sign out everywhere, email changed, role changed, suspension, deletion) to 012's audit log without codes, tokens or full email addresses in plain logs.
- **FR-052**: All auth and account screens MUST meet WCAG 2.2 AA, work at 360 px wide with touch targets of at least 44 px, use a single code field that accepts paste and one time code autofill, announce errors and status changes to screen readers, and never rely on colour alone.
- **FR-053**: All user facing copy MUST come from `client/messages/en.json` (next-intl, DR-055) and use glossary vocabulary only.
- **FR-054**: Sign in inside 011's embeddable room (`/embed/[sln_id]`) MUST use the same email code flow with `context` set to `embed` and the session link id. It MUST create an embed AuthSession bound to that session link and set a separate cookie `__Host-dakika_embed` with `Secure`, `HttpOnly`, `SameSite=None`, `Partitioned` and `Path=/`, set by the API host only, never the normal session cookie. The embed session MUST expire when the link completes or expires, MUST be accepted only after 011's `isEmbedAllowed(sln_id, origin)` returns true, and MUST grant nothing outside that link (DR-006, 011/FR-063).

### Key Entities *(include if feature involves data)*

- **User**: A person's account. Email, role, display name, display currency (KES or USD, DR-010), time zone, language, developer capability time, paying for a minor flag and learner name, internal flag, status (active, suspended, deletion scheduled, deleted) and timestamps. Payment account details live in 006 and the age attestation and policy acceptances in 014, not here.
- **SignInCode**: A one time code sent to an email for sign in, email change or deletion confirmation. Holds a keyed hash, purpose, target email, expiry and use time. A per email throttle record holds failed attempts and lockout time.
- **AuthSession**: A signed in device. Token hash, user, created, last seen, idle and absolute expiry, shared device flag, a short device description and revocation time and reason.
- **AccountDeletionRequest**: A scheduled or completed deletion with its schedule, status, blockers seen and completion record.
- **DataExportRequest**: A record that an export was made, when and how large, used for the rate limit and as evidence of the request.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A returning person signs in from entering their email to being signed in in under 60 seconds at the median, including email delivery, during the pilot.
- **SC-002**: A new tutor completes sign up (email, code, role, name, acceptances) in under 45 seconds of their own time at the median, keeping the whole J1 onboarding under 2 minutes.
- **SC-003**: 95 percent of sign in codes arrive in the inbox within 60 seconds of the request during the pilot.
- **SC-004**: After "Sign out everywhere", 100 percent of the account's other devices are refused on their next request.
- **SC-005**: A test that requests codes for registered and unregistered emails cannot tell them apart from the responses.
- **SC-006**: An automated guessing test of 1,000 codes against one email gets no more than `SIGNIN_MAX_FAILED_ATTEMPTS` guesses per `SIGNIN_LOCKOUT_MINUTES`.
- **SC-007**: Every auth and account screen passes an automated accessibility check with zero serious issues and a manual keyboard only and screen reader pass.
- **SC-008**: A data export for a pilot account downloads in under 10 seconds and contains every category listed in US5.
- **SC-009**: After a deletion completes, a search of the database for the deleted email or display name returns nothing, and every receipt involving the account still totals the same as before.
- **SC-010**: Judges sign in to a demo account in under 20 seconds with no email, and no judge action can lock out the next judge.
- **SC-011**: Zero user facing auth or account screens contain crypto vocabulary in the copy review.

## Assumptions

- Values for the named auth constants come from F01 in `docs/6. features/02-must-feature-specs.md` where it sets them (6 digits, 10 minute expiry, 3 requests per 10 minutes, 5 wrong codes then 15 minutes blocked). Every value is registered under 004 in `docs/specs/constants.md` (DR-014), which is the single source.
- `SameSite=Lax` follows threat T8. The client (`https://dakika.codewitheugene.top` on Vercel) and the API (`https://api.dakika.codewitheugene.top` through Cloudflare Tunnel) share a registrable domain, so they are the same site. The cookie carries `Domain=dakika.codewitheugene.top` so it reaches both hosts (DR-006). Because a `Domain` cookie can be set by any host under that name, the Origin allow list check and the server side opaque token are the protections against forgery, not the cookie prefix.
- The App API base is `/app/*` as in the master map. The shorter `/auth/start` and `/auth/verify` paths in `docs/5. solution/05-data-model-and-api.md` are the same endpoints under that base.
- Identifiers follow the master map and DR-001. Every primary key is a prefixed `text` id (`usr_` for users, and `sic_`, `aus_`, `adr_`, `dxr_` for the other owned entities, pending registration in `docs/specs/README.md`). The `uuid` user id and the node fields on `users` in `docs/5. solution/05-data-model-and-api.md` are superseded by the master map's ownership, so node fields live on 006's PaymentAccount.
- One role per account in the MVP, as `docs/5. solution/05-data-model-and-api.md` states. Dual role accounts are Later.
- Account holders must be 18 or over. Minors take part only through a parent's or guardian's student account. This is the safe reading of section 33 of the Data Protection Act on processing children's data and of threat T14. The parent is the "student" of the glossary ("the person or parent paying").
- Payment record retention of five years follows the record keeping duty in Kenya's Tax Procedures Act 2015 and is held in `RECORD_RETENTION_YEARS`, owned by 009 and pending advocate review (DR-036). Legal review in 014 may change the value, not the mechanism.
- Testnet balances are demo money, so forfeiting a student's testnet balance on deletion is acceptable and stated on screen. Production requires a refund through the licensed partner first.
- Email delivery is owned by 010 (Resend with a verified sending domain). This feature depends on 010 for sending, bounce reports and the daily budget signal.
- New sign in notification emails, a list of signed in devices, passkeys and dual roles are Later and out of scope.
- The fixed demo code and demo markers are owned by 013. This feature only provides the hook and the restrictions.
