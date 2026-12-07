# Contract: UI routes, screens, states and copy

Routes from the client route map in `docs/specs/README.md`. Screen ids from `docs/6. features/03-screens-and-copy.md`. All strings live in `client/messages/en.json` under the `session.*` keys below (next-intl, DR-055). `{amount}` values come from `client/lib/money.ts`, the wrapper over 006's shared formatter (DR-010). Words never used on these screens are channel, node, invoice, wallet, token, hash, tick, inflight, failed route.

## Route `/r/[slug]` Room page (S5, plus the tutor's waiting list)

| Viewer | Shows | Primary action |
|---|---|---|
| Signed out | Tutor card, promise line "You only pay for the minutes you get. If the call drops, the meter stops.", rate in the viewer's currency | "Sign in to join" (004, returns here) |
| Student, can join | Card, readiness | "Join {tutor}'s room" |
| Student, open session with this tutor | Card | "Back to your session" (goes to `/s/[ses_id]`) |
| Student, open booking with this tutor | Card plus "Your booked session at {time}" | "Join your booked session" |
| Student, balance below one minute plus fee | Card plus "Add money to start" link to `/wallet/add` | Join still allowed |
| Demo student, tutor not a demo account | `session.demoStudentRealTutor` "Demo accounts can only join demo tutors." | Join refused |
| Previous slug | Permanent redirect to the canonical slug from 005 | none |
| Tutor not ready | `session.room.tutorNotReady` | Join allowed, Start disabled later |
| Tutor busy | `session.room.tutorBusy` | Join allowed |
| Room owner (tutor) | List of waiting students with present or away status, refreshed every `PRESENCE_HEARTBEAT_SECONDS` through TanStack Query, call mode setting | "Join" per waiting student |

Server component for the signed out card (fast LCP), client component for the signed in parts.

## Route `/s/[ses_id]` Session screen (S8, S9, S10)

One client component tree driven by `client/lib/session-store.ts`, which applies `snapshot` and versioned messages from `client/lib/socket.ts`. The page renders by state.

### Layout (mobile first)

1. Header with the other participant's name, the state chip (icon plus word) and "Demo speed" when applicable.
2. Call area. Embedded iframe or the own call note.
3. Counter. Large tabular numerals. Tutor and student variants.
4. Receipt ticker. Latest paid lines, newest first, "See full receipt" link to `/receipts/[ses_id]` (009).
5. Bottom action bar, safe area padded. End, and Resume when allowed.

At 768 px and wider, call area left, counter and ticker right.

### States and copy

| State | Student sees | Tutor sees | Announced |
|---|---|---|---|
| created, other absent | `session.waiting.forTutor` "Waiting for {tutor}" | `session.waiting.forStudent` "Waiting for your student" | polite on arrival |
| created, both present | Cap field `session.cap.label` "Stop me at {amount}, including fees. You can extend during the lesson.", fee line `session.fee.line` "{rate} a minute, plus Dakika's fee of {feePerHour} an hour", Start session | "{student} is here. They will start the session." | polite |
| created, booked | Same, plus `session.cap.bookedNote` "Your deposit of {deposit} counts toward this limit." | Same | |
| created, preflight failed | `session.preflight.failed.{code}` plus Try again | Same reason in the tutor's terms | assertive |
| preflight | `session.preflight.checking` "Checking the connection to {tutor}'s payment account" with a `<progress>` | "Getting ready to start" | none (progress element, per the accessibility guide) |
| running | `session.counter.student` "{n} minutes, {spent} of {cap}" | `session.counter.tutor` "Earned {amount}. {n} minutes paid." | polite summary at most once per 60 s |
| running, deposit window | `session.counter.deposit` "Covered by deposit. {n} of {depositMinutes} minutes." | Same | polite at most once per 60 s |
| running, retrying | `session.retrying` "Retrying this minute's payment" | Same | polite |
| running, cap warning | `session.cap.warning` "About {n} minutes left of your {cap} limit" or `session.balance.warning` "About {n} minutes left on your balance" | nothing | polite |
| paused presence_lost | `session.paused.presence` "Paused. Waiting for {name} to reconnect. Nobody is charged while paused." | Same | assertive |
| paused cap_reached | Cap dialog `session.cap.reached` "You reached your limit. Continue for another $5?" with +$5, +$10, Custom, End | `session.paused.capTutor` "Paused, waiting for your student" | assertive |
| paused low_balance | `session.paused.lowBalance` "Paused. Your balance is too low for the next minute. You are not being charged." plus Add money | `session.paused.lowBalanceTutor` "Paused, waiting for your student" | assertive |
| paused payment_failed | `session.paused.failure` "Paused. We could not complete this minute's payment. You are not being charged. We will try again when you tap Resume." plus who could not be reached, for example "We could not reach {tutor}'s payment account." | Same, with "Your lesson time is not being charged" replaced by "This minute was not paid" | assertive |
| paused preflight_failed | `session.preflight.failed.{code}` plus Resume | Same | assertive |
| paused service_interrupted | `session.paused.service` "Paused. We lost touch for a moment. We will continue when you are both back." | Same | assertive |
| paused presence_lost, `phone_hint` true | `session.paused.backgrounded` "Paused. {name}'s phone put this page to sleep. Nobody is charged while paused. Keep this page open, or use the call in this page or another device." | Same | assertive |
| paused operator | `session.paused.operator` "Paused by Dakika support. Nobody is charged while paused." plus Resume | Same | assertive |
| ended, not finalized | `session.ending` "Finishing the last payment" | Same | polite |
| ended | Redirect to the summary | Same | assertive "Session ended" |

Preflight failure copy (`session.preflight.failed.*`).

| Code | Student copy | Tutor copy |
|---|---|---|
| tutor_not_present | {tutor} has not joined yet. | (not shown) |
| student_not_present | (not shown) | Your student has not joined yet. |
| tutor_not_ready | We are still setting up {tutor}'s payment account. Sessions will start once it is ready. | We are still setting up your payment account. |
| student_not_ready | We are still setting up your payment account. | We are still setting up your student's payment account. |
| tutor_unreachable | We could not reach {tutor}'s payment account. Try again in a moment. | We could not reach your payment account. Try again in a moment. |
| student_unreachable | We could not reach your payment account. Try again in a moment. | We could not reach your student's payment account. |
| student_balance_low | Add money to start. Your balance does not cover one minute. | Your student needs to add money first. |
| tutor_cannot_receive | {tutor} cannot receive payments right now. We are fixing it. | Your payment account cannot receive right now. We are fixing it. |
| route_not_found | The payment path is still getting ready. Try again in a moment. | Same |
| deposit_not_held | We could not find your deposit for this booking. | We could not find your student's deposit. |
| cap_too_low | Your limit must cover at least {min}. | (not shown) |
| timeout | This is taking longer than usual. Try again. | Same |

Other copy.

* End dialog `session.end.confirm` "End the session? You will only pay for completed minutes." Buttons "End session" and "Keep going".
* Two tabs note `session.tabs` "This session is also open in another tab." (polite, once).
* Phone tip `session.tip.keepOpen` "Keep this page open during your lesson so your minutes are counted. On a phone, use the call in this page or on another device."
* Embedded call failure `session.call.failed` "The video call did not load." plus "Use your own call instead".
* Own call note `session.call.own` "Use your own call. Keep this page open so your minutes are counted."
* Private session `session.private` "This session is private."
* Self session `session.self` "You cannot join your own room as a student."
* Busy student `session.studentBusy` "Finish your other session first."
* Room tutor not ready `session.room.tutorNotReady` "We are still setting up {tutor}'s payment account. Sessions will start once it is ready."
* Room tutor busy `session.room.tutorBusy` "{tutor} is in another session right now. You can wait here."
* Reconnecting `session.reconnecting` "Reconnecting".

### Interaction contracts

* Cap dialog and end dialog are native `<dialog>` opened with `showModal()` (research R15). Cap dialog `closedby="closerequest"`, end dialog `closedby="any"`. Focus moves to the first action. Closing the cap dialog without a choice leaves the session paused and shows a "Choose" button in the banner to reopen it.
* Every action button shows a pending state and is disabled while its request is in flight. Requests carry an `Idempotency-Key` generated per click.
* End and Resume are at least 44 by 44 px, reachable by keyboard in a logical order, and visible at 360 px and 200 percent text without horizontal scrolling.
* State chips use an icon plus a word. Paid uses a check icon, retrying a static arrows icon, paused a pause icon, ended a stop icon. No icon spins or loops (DR-056).
* Paid minute motion. The i dot of the wordmark in the header pulses once per confirmed paid minute (one `tick` message, never on a timer) and a new ticker line enters once. Under `prefers-reduced-motion: reduce` the pulse becomes a colour change. No animation loops anywhere (DR-056).
* The counter is not a live region. `components/session/announcer.tsx` owns one `aria-live="polite"` and one `aria-live="assertive"` region (research R14).
* `document.title` becomes "Paused · Dakika" or "Session ended · Dakika" while hidden (FR-085), and returns to "Live session · Dakika".
* Screen Wake Lock requested while visible in `running` or `paused`, re-requested on return to visible, released on end (FR-084).
* The page never decides payment state. Counters show only values from `snapshot` and `tick` messages.

### Call area

* Embedded. `<iframe src={url} allow="camera; microphone; fullscreen; display-capture" title="Video call with {name}">` loaded after `GET /app/sessions/{id}/call`. A load timeout of 15 s shows `session.call.failed`.
* Own call. A note and the phone tip. No permission prompts.

## Route `/s/[ses_id]/summary` Summary (S11)

| Field | Student | Tutor |
|---|---|---|
| Date and start time (viewer time zone) | yes | yes |
| Duration (start to end) | yes | yes |
| Minutes paid, deposit minutes | yes | yes |
| Total paid including fees | yes | no |
| Dakika's fee | yes | no |
| Amount received | no | yes |
| End reason in words | yes | yes |
| Pauses | count | count |
| Demo speed label | when applicable | when applicable |
| Deposit outcome (booked) | Settled for the first 10 minutes, or Released | Same |
| Link | "See receipt" to `/receipts/[ses_id]` | Same |

End reason copy (`session.endReason.*`). ended_by_student "{student} ended the session", ended_by_tutor "{tutor} ended the session", abandoned "The session ended after a long pause", cap_declined "You chose not to extend your limit" (student) or "Your student chose not to extend" (tutor), not_started "The session did not start. Nobody was charged.", ended_by_operator "Dakika support ended the session", safety_report "The session ended after a safety report. You were only charged for completed minutes." (Later), error "The session ended because of a problem on our side. You were only charged for completed minutes."

While `finalized_at` is null the summary shows `session.ending` and refreshes from the WebSocket `ended` message with `finalized: true`.

## Pause reasons for 002's LiveCounter

The values of `Session.pause_reason` and the strings 002's `LiveCounter` (`pauseReason`, `phoneHint`, `counterpartName` props) renders. Keys live in `client/messages/en.json`. `{name}` is the absent or unreachable participant.

| `pause_reason` | Key | Student and tutor string |
|---|---|---|
| `presence_lost` | `session.paused.presence` | Paused. Waiting for {name} to reconnect. Nobody is charged while paused. |
| `presence_lost` with `phoneHint` | `session.paused.backgrounded` | Paused. {name}'s phone put this page to sleep. Nobody is charged while paused. Keep this page open, or use the call in this page or another device. |
| `cap_reached` | `session.cap.reached` (student), `session.paused.capTutor` (tutor) | You reached your limit. Continue for another $5? / Paused, waiting for your student |
| `low_balance` | `session.paused.lowBalance` (student), `session.paused.lowBalanceTutor` (tutor) | Paused. Your balance is too low for the next minute. You are not being charged. / Paused, waiting for your student |
| `payment_failed` | `session.paused.failure` | Paused. We could not complete this minute's payment. You are not being charged. We will try again when you tap Resume. |
| `preflight_failed` | `session.preflight.failed.{code}` | The preflight failure copy above, plus Resume |
| `service_interrupted` | `session.paused.service` | Paused. We lost touch for a moment. We will continue when you are both back. |
| `operator` | `session.paused.operator` | Paused by Dakika support. Nobody is charged while paused. |

`operator` is the seventh value, required by 012's `pauseByOperator`. 002's `LiveCounter.pauseReason` union lists six values and needs `operator` added (requested in the analysis).
