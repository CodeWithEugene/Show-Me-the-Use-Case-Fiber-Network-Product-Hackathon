# Quickstart: Validating Live Sessions

How to prove 007 works, locally on a fiber-forge network and on the hosted testnet. This is a validation guide. Contracts are in `contracts/`, entities in `data-model.md`.

## Prerequisites

* 001, 004, 005 and 006 running. A tutor with a ready payment account and a student with a balance (006 top up). For booked scenarios, 008's booking flow.
* Local Fiber network and server, as in `server/README.md`.

```bash
npx @truthixify/fiber-forge up trio          # student, hub and tutor nodes on a dev chain
cd server && cp .env.example .env            # point the three node URLs at fiber-forge
pnpm install && pnpm db:migrate && pnpm dev
cd ../client && pnpm install && pnpm dev
```

* For fast runs locally, use a demo tutor from 013, which gives `DEMO_TICK_SECONDS` (DR-029). `TICK_SECONDS` is never overridden.
* Two browser profiles (or one normal and one private window), signed in as the tutor and the student.

## Automated checks

```bash
cd server && pnpm test -- sessions           # state machine, cap, ticks, presence, recovery, booked, routes, websocket
cd server && pnpm test:fiber -- sessions     # real invoices and payments on fiber-forge
cd client && pnpm test -- session            # session store reducer, copy word list
cd client && pnpm test:e2e live-session      # two browser session
```

Expected. All green. The state machine test enumerates every state by every event (data-model table rows 1 to 23 plus rejections).

## Scenarios

Each scenario lists steps and expected outcomes. Record tick latencies from the operator page (012) for SC-002.

### Q1. Walk-in happy path (US1, SC-001, SC-003, SC-005)

1. Student opens `/r/<tutor-slug>`, taps Join. Tutor opens `/r/<tutor-slug>` and taps Join on the waiting student.
2. Student keeps the default cap and taps Start session.
3. Let 5 boundaries pass, then end 40 seconds into the sixth minute.

Expected. Preflight message, then running. Five paid lines appear on both screens within 2 s of each confirmation. The tutor sees "Earned {5 x rate}. 5 minutes paid." The summary shows 5 minutes. On the tutor node, `get_invoice` for each of the 5 receipt payment references returns `Paid`. The database has ticks with seq 1 to 5 only, no sixth.

### Q2. Presence pause, resume and abandon (US2, SC-004)

1. During a running session, close the student's tab.
2. Watch the tutor screen. Reopen the session after 30 s.
3. Repeat, and do not reopen.

Expected. The tutor sees the presence pause within `PRESENCE_TIMEOUT_SECONDS` plus `PRESENCE_HEARTBEAT_SECONDS`. No tick is created after the pause. Reopening runs preflight and resumes with a fresh minute. Without reopening, the session ends as abandoned after `ABANDON_AFTER_MINUTES` and the summary shows only the minutes paid.

### Q3. Background tab stays present (US2)

1. On desktop Chrome, start a session and switch the student's tab to another tab for 6 minutes.

Expected. The session keeps running and billing, because protocol pongs keep presence.

### Q4. Cap warning, reached, extend and decline (US3, SC-006)

1. Start with a cap covering exactly 4 minutes and fees.
2. Watch for the warning, then the pause.
3. Extend by $5. Let it run to the new cap and decline.

Expected. One warning at `CAP_WARNING_PERCENT`. Pause right after minute 4 is paid, no fifth tick row. The tutor sees "Paused, waiting for your student" and never the cap. Extending resumes. Declining ends with `cap_declined`. `total_spent <= cap_amount` throughout.

### Q5. Payment failure and recovery (US4)

1. During a running session, `docker stop` the tutor node (or stop the fiber-forge tutor node).
2. Wait for the ladder to finish. Restart the node. Tap Resume.

Expected. "Retrying this minute's payment" after the first failure, the counter does not move. Pause with `payment_failed` and "We could not reach {tutor}'s payment account". Resume runs preflight and continues with the next seq. No seq has two paid records, superseded hashes are recorded when a fresh invoice was needed.

### Q6. Low balance (US4)

1. Use a student with balance for about 3 minutes and a large cap.

Expected. Pause with `low_balance` right after the last affordable paid minute, with Add money. After a top up (006), the session resumes on its own.

### Q7. Booked session to minute 12 (US5, SC-009)

1. Create a booking (008), deposit held. Start the session from the booking.
2. Run to minute 12.

Expected. "Covered by deposit" for minutes 1 to 9. One settle at minute 10, the tutor's earnings jump by the deposit, 008 emits `deposit.settled`. Ticks with seq 11 and 12 only.

### Q8. Booked session ends early (US5, SC-009)

1. Booked session, end at 6 minutes and 30 seconds.
2. Second run, end before the first minute completes.

Expected. One `early_end_bundle` tick with `minutes = 6` paid, then the deposit released (`deposit.released`), summary shows both. Second run releases the deposit and pays nothing.

### Q9. Demo speed (US6)

1. Session between the demo tutor and demo student. Then a pilot student and a pilot tutor. Then a demo student joining a pilot tutor's room.

Expected. First session ticks every `DEMO_TICK_SECONDS` with one minute's price and shows "Demo speed". Second runs at `TICK_SECONDS`. Third is refused with `demo_student_real_tutor` and no session is created (DR-029).

### Q16. Operator pause and phone backgrounding (FR-016, FR-127, DR-028)

1. Pause a running session from `/ops/sessions`. Expected. No further minute is paid, both see "Paused by Dakika support", Resume runs preflight and continues.
2. On a phone in own call mode, switch to another app for longer than `PRESENCE_TIMEOUT_SECONDS`. Expected. The session pauses and both see the phone sleep message (`phone_hint` true). Returning resumes automatically.
3. Open a session from a session link inside `/embed/[sln_id]` on an allow listed host page, then from a page not on the list. Expected. The first connects, the second WebSocket upgrade is refused with 403.

### Q10. Restart mid session (US7, SC-007)

1. During a running session, restart the API container while a tick is paying (watch the operator page).

Expected. After restart the in progress tick is resolved from node records before anything else. Both screens show "We lost touch for a moment". When both are connected, preflight runs and the session resumes with the next seq. Zero double payments.

### Q11. Two tabs and simultaneous end (US7)

1. Open the student's session in two tabs. Close one.
2. Have both participants tap End within the same second.

Expected. Both tabs mirror each other. Closing one does not pause. One `session.ended` event with the first reason, both requests return 200.

### Q12. Embedded call and own call (US8)

1. Own call room on a 360 px phone. Embedded room on desktop and phone (after D4).

Expected. Own call shows the note, no permission prompts. Embedded call works for both participants, a third account with the URL cannot join, blocking the provider shows "Use your own call instead" and the meter continues.

### Q13. Abuse signals (US9)

1. Join your own room as the tutor account. Then run a session between two accounts from one browser and network.
2. As a student, end 4 sessions with one tutor before the first minute completes.

Expected. Self join refused with `self_session`. The second session runs and has `same_network` in its risk flags. The pair is flagged `short_sessions` on the fourth.

### Q14. Accessibility and mobile (SC-010, SC-011)

1. Screen reader (VoiceOver or TalkBack) on a running demo speed session.
2. Keyboard only through start, extend, resume and end. 360 px and 200 percent text.

Expected. One paid summary at most per 60 s, pauses announced at once. All actions reachable and visible. Axe check passes on `/r/[slug]`, `/s/[ses_id]` and `/s/[ses_id]/summary`.

### Q15. Security checks

1. Open a session URL as a third account. Open the WebSocket from a page on another origin. Search logs for invoice addresses, preimages and call tokens.

Expected. "This session is private" and close code 4403. Upgrade refused with 403. No secrets in logs.

## Hosted testnet acceptance

Run Q1, Q2, Q4, Q5, Q7, Q8, Q9 and Q10 on the hosted deployment before the freeze. Constitution principle IV says a feature is done only when its acceptance criteria pass there.
