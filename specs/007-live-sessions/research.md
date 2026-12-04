# Research: Live Sessions

Phase 0 decisions for 007. Each records the decision, the rationale and the alternatives considered. Fiber facts were checked against `docs/5. solution/04-fiber-integration-design.md` and the fnn v0.10.1 RPC reference (`crates/fiber-lib/src/rpc/README.md` at tag v0.10.1). Front end patterns were checked with Modern Web Guidance (`npx -y modern-web-guidance@latest`) on 4 December 2026.

## R1. Where ticks run and how boundaries are timed

**Decision**: Ticks run in the API process in `server/src/sessions/engine.ts`. Each running stretch stores `segment_started_at`. Boundary `k` of the stretch is due at `segment_started_at + k * tick_seconds`, and one `setTimeout` per running session is armed for the next due time, recomputed from the stored anchor after each tick. A Postgres advisory lock (`pg_try_advisory_lock`) taken at startup ensures only one engine instance processes ticks. Abandon and waiting timers are also derived from stored times (`paused_at`, `student_absent_since`).

**Rationale**: Computing from an anchor removes cumulative drift from `setInterval`. Timers derived from stored times survive restarts. The advisory lock prevents a second container started during a deploy from double processing, and the unique `(session_id, seq)` key is the last barrier. The tech stack note says pg-boss cron is minute granular and must not drive ticks.

**Alternatives considered**: pg-boss jobs per tick (minute granular, adds queue latency). A global one second loop over all running sessions (simpler to reason about but wakes constantly and still needs anchors). Redis based scheduling (no Redis in the stack).

## R2. State machine shape

**Decision**: A pure function `transition(session, event, now) -> { next, effects }` in `state-machine.ts`, with events `start_requested`, `preflight_passed`, `preflight_failed`, `presence_lost`, `presence_restored`, `cap_reached`, `cap_raised`, `low_balance`, `balance_restored`, `payment_failed`, `resume_requested`, `service_interrupted`, `end_requested`, `abandon_due`, `waiting_expired`, `cap_declined`, `operator_end`, `fatal_error`. Effects are data (`emit`, `schedule`, `cancelTimers`, `runPreflight`, `finalizeEnd`), executed by `service.ts` inside the same database transaction that updates the row under `SELECT ... FOR UPDATE`. A failed first preflight returns to `created` instead of `paused`.

**Rationale**: A pure function is exhaustively testable (every state by every event) as the testing plan requires. Returning to `created` avoids emitting `session.paused` and webhooks for a session that never ran, and the waiting room is the natural place to show "not ready" with Try again. It refines the diagram in `docs/5. solution/05-data-model-and-api.md`, which this folder supersedes (DR-001).

**Alternatives considered**: XState (a dependency for a five state machine). Following the doc literally (`preflight --fail--> paused` for first start), which makes a never started session look paused to 009, 010 and 011.

## R3. Never paying a minute twice

**Decision**: At a boundary, inside the session row lock, the engine inserts the tick row `(session_id, seq)` with status `created` using `INSERT ... ON CONFLICT DO NOTHING` before any RPC. The invoice's payment hash is written before `send_payment` is called. A retry reuses the stored invoice while `get_invoice` says `Open`. A fresh invoice is created only when the previous one is `Expired` or `Cancelled` and its payment is `Failed` or was never sent, and the old hash moves to `superseded_payment_hashes`. No payment is started while an earlier payment for the tick is `Created` or `Inflight`.

**Rationale**: The unique key claims the minute before money can move, so a crash after the claim is resolved by reading the stored payment hash (R11). Fiber also refuses a second payment session for the same payment hash, which is a second barrier when the same invoice is retried. Keeping superseded hashes lets 009 prove they were never paid.

**Alternatives considered**: Creating the invoice first and inserting after (a crash between the two leaves an orphan invoice and no claim). A separate attempts table (more rows and joins for no extra safety in the MVP, attempts are counted on the tick and logged in the audit log).

## R4. Retry ladder, stuck payments and the next boundary

**Decision**: Attempts follow `TICK_RETRY_DELAYS_SECONDS` (one first attempt then three retries). `send_payment` uses `timeout` = `TICK_PAYMENT_TIMEOUT_SECONDS` and `max_fee_rate` = `STUDENT_MAX_FEE_RATE`. Polling `get_payment` (student) and `get_invoice` (tutor) every 500 ms until `Success` and `Paid`, or `Failed`. Error handling follows the failure matrix. `Failed to build route` retries. Insufficient balance pauses with `low_balance` without further retries. `IncorrectOrUnknownPaymentDetails` creates one fresh invoice. HTTP 429 backs off on that node and counts as a retry. A payment still `Inflight` past the attempt timeout is shown as failed and watched in the background. If minute `n` is unresolved when boundary `n+1` arrives, the session pauses with `payment_failed` and minute `n+1` is not started. A later `Success` is recorded as paid and counted.

**Rationale**: Matches F16 and the failure matrix exactly. Cutting at the next boundary keeps the tutor's unpaid exposure to the failed minute plus less than one tick, visible as "Retrying" throughout. At demo speed the ladder is usually cut by the boundary, which is acceptable and still shows retrying then paused.

**Alternatives considered**: Letting retries run past the boundary while the next minute accrues (tutor exposure grows past two minutes). Pausing on the first failure (too eager on testnet, where route errors right after a channel opens are common).

## R5. Preflight dry run

**Decision**: Preflight creates a real invoice on the tutor node for one tick amount with description `dakika:<ses_id>:preflight`, calls `send_payment` with `dry_run: true` from the student node, records the returned `fee`, then withdraws the invoice with `cancel_invoice` (006 gateway `cancelInvoice`, which works on any `Open` invoice). The first tick after start or after a failure dry runs its own invoice before paying, as the Fiber design requires.

**Rationale**: Uses the exact path and amount the ticks will use, uses only methods already in the gateway interface, and leaves no open invoice behind. The RPC reference confirms `dry_run` returns `fee` without paying.

**Alternatives considered**: A keysend style dry run with `target_pubkey` and `amount` (no invoice, but the gateway interface takes an invoice and keysend is deliberately unused). Creating the invoice for the next tick during preflight and reusing it (ties preflight to a tick row and needs a void state when the session ends first).

## R6. Payee guard

**Decision**: Before paying, the gateway (006) runs `parse_invoice` on the student node and compares the `payee_public_key` attribute with the session's frozen `tutor_payee_pubkey`, the `amount` with `tick_amount`, and `currency` with `FIBER_CURRENCY`, and checks the invoice has not expired. 007 passes payee, amount and `remainingCap` in the `PaymentGuard`, and session running plus both present as `precondition`. Because the invoice was created by the gateway on the tutor node in the same tick, the gateway also confirms `get_invoice(payment_hash)` on the tutor node returns this invoice as `Open`, which proves the tutor node issued it even if the payee attribute were absent.

**Rationale**: The v0.10.1 `Attribute` type lists `payee_public_key`, but whether `new_invoice` always sets it is not documented. The second check makes the guard hold either way. Spike work on day 3 confirms the attribute is present.

**Alternatives considered**: Trusting the invoice because our own code created it (no defence against a bug that routes to the wrong node).

## R7. Cap arithmetic

**Decision**. All amounts are `bigint` shannons.

* Fee estimate for an amount `a` is `ceil(a * HUB_FEE_PPM / 1_000_000)`.
* Expected fee per tick is `max(preflight_fee, last_real_fee, estimate(tick_amount))`.
* Default cap is `m * tick_amount + estimate(m * tick_amount)`, with `m` the booked duration or `DEFAULT_CAP_MINUTES`.
* Minimum cap is `tick_amount + estimate(tick_amount)` for walk-in, and `deposit_amount + deposit_fee + tick_amount + estimate(tick_amount)` for booked.
* Headroom check before a payment of `x` is `total_spent + x + expected_fee(x) <= cap_amount`.
* Warning fires when `total_spent * 100 >= cap_amount * CAP_WARNING_PERCENT` for the first time at the current cap.
* Minutes left is `min(floor((cap - spent) / (tick + fee)), floor(spendable / (tick + fee)))`.
* The cap is checked right after each paid tick and after the deposit settles, and the session pauses immediately if the next tick cannot fit.

**Rationale**: Integer math avoids float errors. Pausing right after the last affordable tick means the tutor never teaches a minute that the cap forbids paying (G1 and G2 together). The client converts the student's display currency input to shannons in `client/lib/money.ts`, rounding down so the cap is never higher than what the student typed.

**Alternatives considered**: Checking only at the boundary (the tutor would teach a full minute that is then refused). Percent based fee estimates in floating point.

## R8. Presence detection

**Decision**: A participant is present while any of their connections produced a sign of life within `PRESENCE_TIMEOUT_SECONDS`. Signs of life are the app `heartbeat` message every `PRESENCE_HEARTBEAT_SECONDS` and the WebSocket protocol `pong` to a server `ping` sent every `PRESENCE_HEARTBEAT_SECONDS`. A per session sweep every second pauses a running session as soon as either participant is absent, without waiting for the boundary. A socket close alone does not pause, the timeout does, so a short network blip with a quick reconnect does not interrupt the lesson.

**Rationale**: Desktop browsers throttle timers in hidden tabs (aligned to as slow as once a minute after a few minutes in Chrome), which can delay app heartbeats past the timeout, but protocol pongs are answered by the browser's network stack and keep working. Mobile browsers suspend hidden pages and close sockets, which correctly ends presence. Pausing at the timeout rather than the boundary keeps "pause within one tick" with margin.

**Alternatives considered**: App heartbeats only (false pauses for desktop users who switch to their call tab). Page Visibility based pausing (would pause own call users who keep the Dakika tab in the background, contrary to the glossary definition of presence).

## R9. Partial minutes around pauses

**Decision**: Each running stretch starts a fresh full minute. Partial time before a pause is free, the same as the partial final minute.

**Rationale**: Simplest rule that keeps G2 strictly true and matches "billed at the end of each minute". The abuse it enables (leaving just before each boundary) costs the abuser at least `PRESENCE_TIMEOUT_SECONDS` of absence per cycle, is visible to the tutor as repeated pauses (`pause_count` shown in the summary), and is bounded by the tutor ending the session.

**Alternatives considered**: Carrying partial seconds across pauses (harder to explain, and bills time that may include the disconnect).

## R10. Booked sessions and the deposit

**Decision**: The engine counts running minutes from the start of the session. For minutes 1 to `DEPOSIT_MINUTES` it creates no ticks and the counter shows "Covered by deposit". At the end of minute `DEPOSIT_MINUTES` with both present it calls 008 `settleDepositForSession` and waits for 008 to confirm `Paid` on the tutor node before arming tick `DEPOSIT_MINUTES + 1`. Per minute ticks use `seq` equal to the minute index, so the first is 11. On an earlier end with `k` completed minutes, it creates one tick with `kind = early_end_bundle`, `seq = 1`, `minutes = k` and `amount = k * tick_amount`, pays it while the deposit is still held, then calls 008 `releaseDepositForSession`. If that payment fails after the ladder because the held deposit locks the student's balance, it releases first and retries the payment once.

**Rationale**: Paying while the hold still exists keeps the tutor secured until the completed minutes are paid. Releasing first in the fallback unlocks the student's balance, which is the common reason the payment could fail. Using the minute index as `seq` makes receipts line up with lesson minutes.

**Alternatives considered**: Release then pay (tutor unsecured if the payment fails). Settling the deposit and refunding the difference from the tutor node (needs tutor outbound balance and makes the student wait for a refund, which is the D3 fallback and not needed if D3 passes).

## R11. Server restart mid session

**Decision**: On startup, after taking the advisory lock, the engine (1) finds ticks in `created`, `invoiced` or `paying`, reads `get_payment` and `get_invoice` for the stored hash and records them as `paid` or `failed`, waiting on any still `Inflight`, and never sends a payment for a tick whose payment status is unknown, (2) moves every `running` and `preflight` session to `paused` with `service_interrupted` and emits `session.paused`, (3) rebuilds abandon timers from `paused_at`, (4) for booked sessions whose deposit settle was in progress, asks 008 for the deposit status before anything else. When both participants are present again, preflight runs automatically, as for `presence_lost`, because a restart is not the users' fault and asking them to tap Resume adds friction. If that preflight fails, the session stays paused with `preflight_failed` and Resume appears.

**Rationale**: Presence lives in memory and is lost on restart, so no minute can be proven, which makes pausing the only honest choice. Money truth is read from the nodes first.

**Alternatives considered**: Resuming running sessions blindly after restart (bills time without presence evidence). Persisting presence to the database every heartbeat (a write per participant every few seconds for no benefit, since a restart breaks the sockets anyway).


## R12. Late boundaries

**Decision**: If a boundary is handled more than `PRESENCE_TIMEOUT_SECONDS` after it was due (event loop stall, VM pause), the engine does not bill it, pauses with `service_interrupted`, and raises a `late_boundary` alert. Within that tolerance it bills normally and re-anchors nothing, since the next due time comes from the anchor.

**Rationale**: Presence evidence older than the timeout cannot prove the minute was received (G2). An alert makes the rare stall visible.

**Alternatives considered**: Catching up by billing missed boundaries (bills unproven minutes). Ignoring lateness (silent drift).

## R13. WebSocket protocol

**Decision**: JSON text frames with a `type` field, documented in `contracts/websocket.md`. The client sends only `hello` and `heartbeat`. All actions (start, cap, resume, end) go through REST with idempotency keys. The server sends `snapshot` on connect and after any reconnect, then incremental `state`, `presence`, `tick`, `retrying`, `cap_warning`, `ended` and `error`. Every message carries the session `version`, and clients drop older versions. Payloads are filtered by role. Auth is the session cookie or 004's partitioned embed cookie, checked in `preValidation` on the upgrade. The `Origin` header must match the app origin, which prevents cross site WebSocket hijacking, and embedded connections must also pass 011's `isEmbedAllowed(session_link_id, embed_origin)`. Close codes are in the 4000 range and documented.

**Rationale**: REST for actions gives idempotency, status codes and the shared error envelope for free and keeps one write path. Snapshots on connect make reconnects trivial and avoid replay buffers. Version ordering handles out of order delivery between REST responses and socket pushes.

**Alternatives considered**: Server Sent Events plus REST (no protocol ping for presence, and the master map names a WebSocket). Socket.IO (a dependency and its own protocol). Actions over the socket (duplicates validation and loses idempotency keys).

## R14. Accessible live updates (Modern Web Guidance `accessibility`, section 8 Live Regions)

**Decision**: One polite region and one assertive region per page, in `components/session/announcer.tsx`. Paid minutes are summarised politely at most once every 60 seconds ("3 minutes paid. Earned $0.75."), which also covers demo speed. Retrying and cap warnings are polite. Pauses, resumes and the end are assertive because they change what the user is being charged. The visual counter itself is not a live region. Announcements are not queued into inert content while a dialog is open, the dialog's own text is read instead.

**Rationale**: The guide says to centralise one polite and one assertive region, debounce frequently changing regions, reserve assertive for time sensitive changes, and not add live updates to inert DOM. The copy doc requires counter announcements at most once a minute.

**Alternatives considered**: `aria-live` on the counter (announces every change and spams at demo speed). Toasts for paid minutes (the `persistent-toast-notifications` guide requires the information to be available by other means, and paid lines are already persistent in the ticker, so toasts add nothing).

## R15. Cap and end dialogs (Modern Web Guidance `dialog`)

**Decision**: Native `<dialog>` opened with `showModal()`, no `role="dialog"` or `aria-modal`. Cap dialog uses `closedby="closerequest"` so `Esc` and the back gesture close it but a stray tap outside does not, and closing it without choosing leaves the session paused at the cap. End confirmation uses `closedby="any"`. Cancel buttons use `requestClose()`. Scroll containment rules from the guide are applied.

**Rationale**: The guide's mandatory items. A native modal gives focus trapping, inert background and back gesture handling on Android.

**Alternatives considered**: shadcn AlertDialog on radix (works, but the constitution prefers native features where supported).

## R16. Motion (Modern Web Guidance `motion`)

**Decision**: Per DR-056 there are no animation loops. The i dot pulses once per confirmed paid minute and a new paid line enters once, both declared inside `@media (prefers-reduced-motion: no-preference)` and animating only `transform` and `opacity`. Under reduced motion the pulse becomes a colour change. No flashing, and no spinning icons.

**Rationale**: The guide says to opt in to motion under `no-preference` and keep non spatial transitions.

**Alternatives considered**: A global `animation-duration: 0.01ms` override (the guide says not to).

## R17. Mobile layout (Modern Web Guidance `form-factor-adaptation`)

**Decision**: 44 px minimum targets on touch screens, a bottom action bar with End padded by `env(safe-area-inset-bottom)`, `scroll-padding-bottom` equal to the bar height so focused items are not hidden, `viewport-fit=cover` handled by 002's layout, counter digits with `font-variant-numeric: tabular-nums`, call area stacked above the counter below 768 px.

**Rationale**: The guide's touch target and safe area rules, and WCAG 2.4.11 focus not obscured.

**Alternatives considered**: A floating End button (can cover content and collide with the call controls).

## R18. Embedding a call safely (Modern Web Guidance `security`)

**Decision**: `<iframe allow="camera; microphone; fullscreen; display-capture">` for the provider origin only. The session page's `Content-Security-Policy` adds the provider origin to `frame-src` only on `/s/[ses_id]`. `Permissions-Policy` delegates `camera`, `microphone`, `fullscreen` and `display-capture` to `self` and the provider origin only. In own call mode no iframe is rendered and nothing is requested.

**Rationale**: The guide says to disable unused features with `Permissions-Policy` and to use the iframe `allow` attribute in addition to the header when delegating. No cross origin isolation is needed because the MVP has no browser node.

**Alternatives considered**: A global `frame-src` for all pages (widens the attack surface of every page).

## R19. Backgrounded tabs and phones

**Decision**: Keep the WebSocket open and responsive in hidden tabs (protocol pongs, R8). Request a Screen Wake Lock (`navigator.wakeLock.request('screen')`) while the live screen is visible and the session is `running` or `paused`, re-request on `visibilitychange` back to visible, release on end. Update `document.title` on pause and end while hidden. Show a one line tip to phone users in own call mode. Phone browsers suspend hidden pages, so the session pauses by the presence rule (DR-028). The client sends a `visibility` message on `visibilitychange` and `pagehide`, and the server uses it only to choose the pause copy that explains why. Do not apply the `efficient-background-processing` guide's pausing of socket traffic, because the socket is the presence signal and must stay live.

**Rationale**: Phones sleeping their screen during a lesson is the most common accidental pause. Wake Lock is a widely supported standard browser API (no Modern Web Guidance guide covers it, MDN is the reference). Title changes are cheap and help users who switch tabs.

**Alternatives considered**: Video tricks to keep phones awake (fragile, battery heavy). Service worker keep alive (does not prevent suspension on iOS).

## R20. In room call provider (spike D4)

**Decision**: Own call mode is the default and always available. Spike D4 on day 9 tests, in this order, (1) Daily Prebuilt in an iframe with a private room created per session by the server through Daily's REST API with an expiry and per participant meeting tokens, then (2) Jitsi as a Service (8x8 JaaS) with signed JWTs. The public meet.jit.si service is not used, because it requires the meeting creator to sign in with an external account, which breaks the one tap flow. Pass criteria are D4's (works on mobile browsers in under half a day) plus no camera prompt in own call mode and private rooms that only the two participants can join. The provider key lives in the server environment, tokens are minted per participant and expire at most a few hours after creation and are invalidated when the session ends by deleting the room.

**Rationale**: Daily rooms and tokens are created with plain HTTPS calls, so no SDK is needed. A private room per session with participant tokens satisfies FR-097. The meet.jit.si sign in requirement and free tier limits of providers change over time and are verified during D4, not assumed.

**Alternatives considered**: Building WebRTC directly (out of scope). A shared public meeting link per tutor (anyone with the link could join, and calls would leak across sessions).

## R21. Demo speed

**Decision**: At creation 007 calls 013's `demoPolicy(tutorId, studentId)`, refuses `demo_student_real_tutor`, and freezes `tickSeconds` as `tick_seconds` and `demo` on the session. Demo speed applies when the tutor is a demo account (DR-029). The tick amount stays one minute's price.

**Rationale**: F19 says demo mode never applies to pilot users. A judge playing both roles uses two demo accounts.

**Alternatives considered**: Either participant being a demo account (a pilot tutor would be paid at demo speed by a judge's demo student, which F19 forbids).

## R22. Self dealing and abuse signals

**Decision**: Refuse same account sessions. On each connection store an HMAC SHA-256 keyed with `PSEUDONYM_KEY` (014) of the client IP (as resolved by 001's trusted proxy settings behind the Cloudflare Tunnel) and of the user agent on the presence event. When both participants share both hashes during a session, add `same_network` to `risk_flags`. Count sessions per pair per UTC day that end before the first minute completes and add `short_sessions` once the count exceeds `SHORT_SESSION_FLAG_COUNT`. The key comes from the environment and is never logged. Hashes are nulled after 30 days by a cleanup in the same module. Flags never block.

**Rationale**: Judges legitimately run both roles from one machine, so blocking would break the judge guide. Flags let 015 exclude fake sessions from pilot metrics and 012 and 014 review. Hashes avoid storing raw IP addresses.

**Alternatives considered**: Blocking same network sessions (breaks judges and households where a parent and tutor share Wi-Fi rarely, but families do). Device fingerprinting libraries (privacy cost and a dependency).

## R23. Emitting events

**Decision**: Events are written to 001's transactional outbox in the same transaction as the state change, then delivered to in process consumers (009, 010, 012, 015) and to 011 for webhooks. `session.minute_paid` is written in the transaction that marks the tick `paid`.

**Rationale**: A webhook or notification must never describe a change that rolled back.

**Alternatives considered**: An in memory event emitter (events lost on crash and fired before commit).

## R24. Live presence state in memory

**Decision**: Last seen times per connection are kept in a `Map` in `presence.ts`. Only transitions (joined, left, timed out, returned) are written to `presence_events`.

**Rationale**: Heartbeats every few seconds per participant would be needless writes. A restart breaks sockets anyway (R11).

**Alternatives considered**: Writing `last_seen_at` to the session row on every heartbeat.

## R25. Money on the wire and in the client

**Decision**: All amounts are decimal strings of shannons in REST and WebSocket payloads, parsed to `bigint` only in `client/lib/money.ts`. The cap dialog's +$5 and +$10 are converted to shannons by that module using the labelled demo rate, rounded down.

**Rationale**: Constitution II and the master map's money rules.

**Alternatives considered**: Sending display amounts from the server (duplicates the money module and couples the server to display rates).

## Modern Web Guidance used

`accessibility` (live regions), `dialog`, `motion`, `form-factor-adaptation`, `security` (Permissions-Policy and iframe `allow`), `persistent-toast-notifications` (reviewed and not used for paid minutes), `efficient-background-processing` and `detect-initial-visibility-state` (reviewed and not applied, see R19).
