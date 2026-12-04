# Quickstart validation: Tutor workspace

How to prove the feature works. Run locally first, then on the hosted testnet stack (constitution principle IV says done means hosted). Contracts are in [contracts/](contracts/), fields in [data-model.md](data-model.md).

## Prerequisites

- Server and client running per `server/README.md` and `client/README.md`, database migrated (`pnpm db:migrate` in `server/`).
- 004 sign in working (email code). Use a fresh email per scenario.
- 006 available. Locally, either a fiber-forge network (`npx @truthixify/fiber-forge up trio`) with `NODE_PROVIDER=docker`, or the 006 test double that steps readiness on demand (injected by the server test setup).
- A phone or a browser at 360 px wide (Chrome device toolbar is fine locally, a real Android phone for the hosted check).

## Automated checks

```bash
cd server && pnpm test -- tutors        # slug, rate bounds, rounding, availability, no effect on created sessions
cd client && pnpm test:e2e -- tutor-onboarding
```

Expected. All tests pass. The e2e test reports the onboarding time and fails above 120 seconds of scripted interaction.

## Scenario 1. Onboarding under two minutes (US1, SC-001)

1. Sign in as a new tutor at 360 px. Expected. You land on `/tutor/setup`, "Step 1 of 4".
2. Enter "Amina K." and pick Mathematics. Continue.
3. Choose "Per hour", type 15 with USD. Expected. "That is $0.25 a minute, $15.00 an hour" and "Demo rate" label.
4. Type 60 per hour. Expected. After leaving the field, the range message appears with the testnet bounds and Continue does not advance.
5. Set 15 per hour again. Continue. Skip step 3.
6. On step 4 tap "Create my room". Expected. Links `/r/amina-k` and `/b/amina-k`, share buttons, and "Getting your payments ready".
7. Stop the timer. Expected. Under 2 minutes.
8. Check the database row. Expected. `rate_per_minute = 2500000000` at `DEMO_USD_PER_CKB` of 0.01, `status = published`, `version` at least 4.

## Scenario 2. Wizard restore across devices (FR-012)

1. Complete step 2, then close the tab.
2. Sign in with the same email in another browser. Expected. `/tutor/setup#step-3` with steps 1 and 2 filled.

## Scenario 3. Readiness hand-off (US2, SC-003)

1. With the 006 test double, publish a profile. Expected. "Getting your payments ready" with an indeterminate progress bar.
2. Set readiness to `ready`. Expected. Within 10 seconds the text becomes "Ready to get paid", a screen reader (VoiceOver or NVDA) announces it once, and polling stops (no further `GET /app/tutor/profile` in the network panel).
3. Set readiness to `action_needed`. Expected. The "still setting up" copy, no error code.
4. On the hosted stack with a real activation, record the time from publish to "Ready to get paid" for the run log.

## Scenario 4. Share kit (US3, SC-005)

On Android Chrome and iOS Safari.

1. Tap "Copy link" and paste into a notes app. Expected. The exact room URL. "Copied" is shown and announced.
2. Tap "Share on WhatsApp". Expected. WhatsApp opens with the room message and link, no crypto words.
3. Tap "Share". Expected. Native share sheet with title and link.
4. Open "Show QR code", scan it with another phone. Expected. The room page opens. Download produces `dakika-amina-k-room.svg`.
5. Copy the email signature and paste into Gmail compose. Expected. A working "Book a lesson" link.

## Scenario 5. Public card (US4)

1. Open `/r/amina-k` in a private window at 360 px. Expected. Name, subjects, "$0.25 a minute" or the KES equivalent depending on the browser time zone, languages, promise line, no sign in prompt.
2. Change the currency toggle. Expected. Amounts switch, "Demo rate" remains.
3. Open `/r/does-not-exist` and the slug of a draft profile. Expected. Identical not found pages.
4. Paste the link into a WhatsApp chat. Expected. Preview with name, subject and rate (Should scope).
5. Run Lighthouse CI against the card. Expected. Mobile LCP under 2.5 seconds, accessibility score 100 or justified exceptions.

## Scenario 6. Edits never touch live sessions (US6, SC-004)

1. Start a session with the tutor at $0.25 a minute (007), let one minute be paid.
2. Change the rate to $0.40 on `/tutor/profile`. Expected. "Lessons already running or booked keep their rate".
3. Let the next minute be paid. Expected. The receipt line is still the $0.25 amount.
4. End it, start a new session. Expected. The new session uses $0.40.
5. With a confirmed booking (008) made before the change, start the booked session. Expected. Deposit and per minute amount use the old rate.

## Scenario 7. Slug change once (FR-018, FR-019)

1. Change `amina-k` to `amina-maths`. Expected. New links work, a confirmation dialog warned it is one time only.
2. Open `/r/amina-k`. Expected. Permanent redirect to `/r/amina-maths`.
3. Try to change again. Expected. The option is not offered. A direct API call returns `409 slug_change_used`.
4. As another tutor try to take `amina-k`. Expected. `409 slug_taken`.

## Scenario 8. Availability and policy (US7)

1. Set the window to 16:00 to 21:00 and the policy to "Refund the student".
2. As a student, try to book a 45 minute lesson at 20:30 tutor time. Expected. Refused with the next bookable start.
3. Book at 16:30. Then change the policy back to "Deposit goes to me". Cancel late as the student. Expected. 008 refunds, because the booking kept the policy in force at booking time.
4. Switch "Taking bookings" off. Expected. The booking page shows the paused note and existing bookings remain.

## Scenario 9. Home and students (US5, US8, SC-007)

1. After scenarios 6 and 8, open `/tutor`. Expected. "Earned today" equals the sum of the tutor received amounts on today's receipts, to the smallest currency unit.
2. Stop the 009 service in a test build or return an error from its stub. Expected. Only the earnings panel shows "We could not load this right now. Try again".
3. Open `/tutor/students`. Expected. One row per student with totals matching their receipts and no email addresses.

## Scenario 10. Copy, accessibility and mobile (FR-053, SC-008)

1. Grep the rendered pages and the `tutor.*` additions to `client/messages/en.json` for the banned word list in `docs/6. features/03-screens-and-copy.md`. Expected. No matches.
2. Complete onboarding with keyboard only. Expected. Every control reachable, visible focus, errors announced.
3. Zoom text to 200 percent at 360 px. Expected. No horizontal scrolling.
