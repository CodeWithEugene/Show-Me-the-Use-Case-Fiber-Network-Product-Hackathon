---

description: "Task list for 007 Live Sessions"
---

# Tasks: Live Sessions

**Input**: Design documents from `/specs/007-live-sessions/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (rest-api, websocket, events, service-interfaces, ui-routes), quickstart.md

**Tests**: Required by constitution principle IV for money logic, the session state machine, guards inputs, deposit timing and recovery. Other tests only where they protect a user story (presence, WebSocket contract, two browser flow).

**Organization**: Tasks are grouped by user story so each story can be built, tested and demonstrated on its own. FR numbers in brackets trace every requirement in `spec.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1 to US9)
- Paths are real paths under `server/` and `client/` per `plan.md`

## Path Conventions

- Server code in `server/src/sessions/`, schema in `server/src/db/schema/sessions.ts`, tests in `server/test/sessions/`
- Client code in `client/app/r/[slug]/`, `client/app/s/[ses_id]/`, `client/components/session/`, `client/lib/`, tests in `client/tests/`

## Cross feature prerequisites (not tasks here)

001 config loader, id helper, error envelope (including `origin_not_allowed`), outbox and logger. 004 `requireUser` and `authenticateUpgrade` (session and embed cookies). 005 `getTutorBySlug`, `getPublicCard` and the call to `ensureRoom`. 006 gateway (`cancelInvoice`, per node serialisation), `getAccountForUser`, `getPayerStatus`, `canReceive` and `money.readiness_changed`. 008 `findAttachableBooking`, `attachSession`, `getDeposit`, settle and release for US5. 011 `redeemSessionLink` and `isEmbedAllowed`. 012 `record`. 013 `demoPolicy` for US6. Use fakes from T012 until each lands.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Constants, copy and module skeleton

- [ ] T001 Add the 007 constants from `docs/specs/constants.md` (`DEFAULT_CAP_MINUTES`, `CAP_WARNING_PERCENT`, `TICK_PAYMENT_TIMEOUT_SECONDS`, `PREFLIGHT_TIMEOUT_SECONDS`, `MAX_CONNECTIONS_PER_PARTICIPANT`, `SHORT_SESSION_FLAG_COUNT`, `TICK_SECONDS`, `PRESENCE_HEARTBEAT_SECONDS`, `PRESENCE_TIMEOUT_SECONDS`, `ABANDON_AFTER_MINUTES`, `TICK_RETRY_DELAYS_SECONDS`, `TICK_INVOICE_EXPIRY_SECONDS`), and read `DEMO_TICK_SECONDS`, `DEPOSIT_MINUTES`, `HUB_FEE_PPM`, `STUDENT_MAX_FEE_RATE` and 001's `FIBER_CURRENCY` with zod validation in `server/src/config.ts` and placeholders in `server/.env.example` [FR-026, FR-027, FR-032, FR-040, FR-054, FR-073, FR-118]
- [ ] T002 [P] Create empty modules with exports named in plan.md under `server/src/sessions/` (state-machine.ts, cap.ts, rooms.ts, service.ts, preflight.ts, engine.ts, ticks.ts, booked.ts, presence.ts, events.ts, risk.ts, call.ts, routes.ts) and register `routes.ts` in the Fastify app
- [ ] T003 [P] Add every `session.*` string from `contracts/ui-routes.md` to `client/messages/en.json` (DR-055) [FR-088, FR-089]
- [ ] T004 [P] Add a test that scans `session.*` copy for channel, node, invoice, wallet, token, hash, tick, inflight in `client/tests/copy-words.test.ts` [FR-088]

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, state machine, cap math, transaction wrapper, event builders, client socket and store. Blocks every story.

- [ ] T005 Define `rooms`, `sessions`, `ticks`, `presence_events` in `server/src/db/schema/sessions.ts` exactly as `data-model.md`, including Session.session_link_id, Session.demo, Session.pause_detail, Tick.payment_started_at, enums Session.state, Session.pause_reason (with `operator`), Session.end_reason (with `safety_report`), Session.deposit_state, Tick.status, Tick.kind, PresenceEvent.kind, checks `Session.student_id <> Session.tutor_id`, `Session.total_spent = total_paid + total_fees`, `Session.total_spent <= Session.cap_amount`, `Session.tick_amount = Session.rate_per_minute`, unique Room.tutor_id, unique `(Tick.session_id, Tick.seq)`, unique Tick.payment_hash where not null, unique Session.booking_id where not null, and the three partial unique indexes on Session [FR-001, FR-004, FR-007, FR-011, FR-047, FR-116]
- [ ] T006 Generate the migration with drizzle-kit and add a trigger that rejects updates to Session.rate_per_minute, Session.tick_amount, Session.tick_seconds and Session.tutor_payee_pubkey in `server/src/db/migrations/` [FR-012]
- [ ] T007 [P] Write the exhaustive state machine test (every state by every event, rows 1 to 23 of the data-model table, rejections leave the session unchanged, first preflight failure returns to created) in `server/test/sessions/state-machine.test.ts` [FR-011, FR-013 to FR-022, FR-024]
- [ ] T008 Implement the pure `transition(session, event, now)` returning next state and effect list in `server/src/sessions/state-machine.ts` [FR-011, FR-013 to FR-022]
- [ ] T009 [P] Write cap math tests (fee estimate rounding up, default cap walk-in and booked, minimum caps, headroom, warning threshold, minutes left by cap and by balance, property test with random bigint values) in `server/test/sessions/cap.test.ts` [FR-026 to FR-033]
- [ ] T010 Implement `feeEstimate`, `defaultCap`, `minimumCap`, `hasHeadroom`, `shouldWarn`, `minutesLeft` with bigint only in `server/src/sessions/cap.ts`, using data-model Session.expected_fee and Session.cap_warned_for [FR-026 to FR-033]
- [ ] T011 Implement `applyTransition(sessionId, event)` in `server/src/sessions/service.ts` that runs `SELECT ... FOR UPDATE`, calls `transition`, increments Session.version, writes 012 `audit`, writes outbox events through 001 and executes effects after commit [FR-023, FR-108, FR-110]
- [ ] T012 [P] Create a fake gateway (scriptable statuses, errors, 429, latency), fake 005, 006 (including `money.readiness_changed`), 008, 011, 012 and 013 (`demoPolicy`) services with the signatures in `contracts/service-interfaces.md`, and a fake clock in `server/test/sessions/helpers.ts`
- [ ] T013 [P] Implement event payload builders for `session.started`, `session.minute_paid`, `session.paused`, `session.resumed`, `session.ended` per `contracts/events.md`, ids only, and test their shapes in `server/src/sessions/events.ts` and `server/test/sessions/events.test.ts` [FR-110, FR-113, FR-114]
- [ ] T014 [P] Implement `connectSession(sesId)` with hello, heartbeat every `PRESENCE_HEARTBEAT_SECONDS`, reconnect delays 0.5, 1, 2, 4 s with jitter and close code handling per `contracts/websocket.md` in `client/lib/socket.ts` [FR-067, FR-070]
- [ ] T015 [P] Implement the session store reducer (snapshot replaces, drop lower versions, role filtered fields) and its test in `client/lib/session-store.ts` and `client/tests/session-store.test.ts` [FR-108]
- [ ] T016 Register routes with zod schemas, shared error codes from `contracts/rest-api.md`, `Idempotency-Key` handling through 001 or 011's IdempotencyRecord, and @fastify/rate-limit per user on join and start in `server/src/sessions/routes.ts` [FR-107, FR-121]

**Checkpoint**: Schema migrates, state machine and cap tests pass, client store applies snapshots

---

## Phase 3: User Story 1 - A walk-in session pays the tutor every minute (Priority: P1) MVP

**Goal**: Room, waiting room, cap, preflight, per minute ticks, end and summary for walk-in sessions

**Independent Test**: Quickstart Q1 on fiber-forge, then on the hosted testnet

### Tests for User Story 1

- [ ] T017 [P] [US1] Tick happy path test with the fake gateway (description `dakika:<ses_id>:<seq>`, expiry `TICK_INVOICE_EXPIRY_SECONDS`, guard input has payee, amount, remaining cap and a precondition for state and presence, Tick.payment_started_at set, paid only after Success and Paid, totals and real fee recorded, first tick dry runs, second insert of the same seq is rejected) in `server/test/sessions/ticks.test.ts` [FR-045 to FR-049, FR-058]
- [ ] T018 [P] [US1] Engine boundary test with the fake clock (boundaries from Session.segment_started_at, no billing without presence within `PRESENCE_TIMEOUT_SECONDS` before the boundary, fresh minute per stretch, partial final minute free) in `server/test/sessions/engine.test.ts` [FR-042, FR-043, FR-044, FR-105]
- [ ] T019 [P] [US1] Preflight test (check order, plain failure codes, dry run invoice withdrawn, route not found retried, timeout at `PREFLIGHT_TIMEOUT_SECONDS`, fee stored in Session.expected_fee) in `server/test/sessions/preflight.test.ts` [FR-034, FR-035, FR-036, FR-039, FR-040, FR-041]
- [ ] T020 [P] [US1] Route tests for `GET /app/rooms/{slug}`, `POST /app/sessions` (201, 200 existing, self_session, student_busy, not_student), `POST start` (202, cap_too_low, tutor_busy, not ready, not present), `POST end` (idempotent, first reason wins), `GET session` (not_participant) in `server/test/sessions/routes.test.ts` [FR-003, FR-004, FR-005, FR-007, FR-013, FR-024, FR-115, FR-116]
- [ ] T021 [P] [US1] WebSocket contract test (session and embed cookie auth, Origin refused with `origin_not_allowed`, embed origin refused when `isEmbedAllowed` is false, non participant 4403, snapshot on connect, role filtered tick payloads, version order) in `server/test/sessions/websocket.test.ts` [FR-067, FR-072, FR-074, FR-080, FR-108]

### Implementation for User Story 1

- [ ] T022 [US1] Implement `ensureRoom`, `getRoomView(slug, viewer)` and the tutor's waiting list in `server/src/sessions/rooms.ts` using data-model Room.tutor_id and Room.call_mode [FR-001, FR-002, FR-006, FR-009]
- [ ] T023 [US1] Implement `createSession` freezing Session.tutor_payee_pubkey (006 `getAccountForUser`), Session.rate_per_minute (the booking's frozen rate when attached, else 005, DR-011), Session.tick_amount, Session.tick_seconds and Session.demo (013 `demoPolicy`), returning the pair's open session, refusing self, busy students and `demo_student_real_tutor`, in `server/src/sessions/service.ts` [FR-003, FR-004, FR-005, FR-007, FR-012, FR-116, FR-122]
- [ ] T024 [US1] Implement the ordered preflight (006 `getReadiness`, `getPayerStatus`, `canReceive`) with dry run on an invoice `dakika:<ses_id>:preflight` withdrawn by 006 `cancelInvoice`, and the fee line value, in `server/src/sessions/preflight.ts` [FR-034, FR-035, FR-036, FR-038, FR-039, FR-040, FR-041]
- [ ] T025 [US1] Implement `runTick(sessionId, seq)` for the happy path, claiming the Tick row with `INSERT ... ON CONFLICT DO NOTHING` before any RPC, storing Tick.payment_hash before paying, polling both sides, recording Tick.fee, Tick.paid_at, Tick.latency_ms and session totals in one transaction with the `session.minute_paid` outbox event in `server/src/sessions/ticks.ts` [FR-045 to FR-049, FR-058, FR-111, FR-123]
- [ ] T026 [US1] Implement the boundary scheduler (one timer per running session armed from Session.segment_started_at, presence proof at the boundary, Session.running_minutes and Session.next_seq) in `server/src/sessions/engine.ts` [FR-042, FR-043, FR-044, FR-105]
- [ ] T027 [US1] Implement `startSession` and `endSession` with finalize end (stop timers, abort preflight, wait for an in progress tick, set Session.finalized_at, emit `session.ended` once) in `server/src/sessions/service.ts` [FR-013, FR-014, FR-018, FR-024, FR-094, FR-112]
- [ ] T028 [US1] Implement the WebSocket hub (upgrade auth through 004 `authenticateUpgrade` for the session or embed cookie, Origin equal to the app origin with 001's `origin_not_allowed`, 011 `isEmbedAllowed(session_link_id, embed_origin)` for embedded connections, participant check, hello, heartbeat, protocol ping, snapshot, role filtered broadcast after commit, close codes) in `server/src/sessions/presence.ts` [FR-067, FR-068, FR-072, FR-074, FR-080]
- [ ] T029 [US1] Wire `GET /app/rooms/{slug}`, `PUT /app/rooms/me`, `POST /app/sessions`, `GET /app/sessions/{ses_id}`, `POST start`, `POST end` and `WS /ws/sessions/:id` in `server/src/sessions/routes.ts` per `contracts/rest-api.md` [FR-003, FR-008, FR-013, FR-018, FR-115]
- [ ] T030 [P] [US1] Build the room page with a server rendered tutor card and client parts for join, back to session, readiness and the tutor's waiting list polled every `PRESENCE_HEARTBEAT_SECONDS` in `client/app/r/[slug]/page.tsx` [FR-002, FR-006, FR-009]
- [ ] T031 [P] [US1] Build the waiting room (who is here, cap field prefilled from the server default, fee line, Start session, preflight progress, plain failure with Try again) in `client/components/session/waiting-room.tsx` [FR-009, FR-025, FR-038, FR-039]
- [ ] T032 [P] [US1] Build the tutor and student counters with tabular numerals from server values only in `client/components/session/live-counter.tsx` [FR-076, FR-083]
- [ ] T033 [P] [US1] Build the receipt ticker (latest 10, newest first, link to `/receipts/[ses_id]`, one enter animation per line only under no-preference) and drive 002's `PulseDot` once per `tick` message with a colour change under reduced motion and no loops (DR-056) in `client/components/session/receipt-ticker.tsx` [FR-078, FR-086]
- [ ] T034 [P] [US1] Build the state chip and banners with icon plus word for paid, retrying, paused, ended in `client/components/session/state-banner.tsx` [FR-079, FR-089]
- [ ] T035 [P] [US1] Build the end confirmation as native `<dialog>` with `closedby="any"` and `requestClose()` in `client/components/session/end-dialog.tsx` [FR-092]
- [ ] T036 [US1] Compose the session screen (header, call area placeholder, counter, ticker, bottom bar with safe area padding and scroll padding, 360 px layout, 44 px targets) in `client/app/s/[ses_id]/page.tsx` [FR-083, FR-092]
- [ ] T037 [US1] Build the summary with role specific fields, end reason copy and receipt link, readable by participants only, showing "Finishing the last payment" until finalized in `client/app/s/[ses_id]/summary/page.tsx` [FR-093, FR-094, FR-095, FR-096]
- [ ] T038 [US1] Write the two browser walk-in test (join, start, 3 paid lines at demo speed, end mid minute, summary totals) in `client/tests/e2e/live-session.spec.ts`

**Checkpoint**: Quickstart Q1 passes. Day 4 and day 5 "done when" met

---

## Phase 4: User Story 2 - Payments stop when someone leaves and restart when they return (Priority: P1)

**Goal**: Server side presence, pause within the timeout, automatic resume, abandonment

**Independent Test**: Quickstart Q2 and Q3

### Tests for User Story 2

- [ ] T039 [P] [US2] Presence test (heartbeat or pong keeps presence, absence pauses at `PRESENCE_TIMEOUT_SECONDS` without waiting for a boundary, two connections keep presence, extra connections refused with 4409, flood closes with 4408, presence events written) in `server/test/sessions/presence.test.ts` [FR-068, FR-069, FR-071, FR-073, FR-075]
- [ ] T040 [P] [US2] Abandon and waiting expiry test with the fake clock (Session.paused_at plus `ABANDON_AFTER_MINUTES` ends abandoned, Session.student_absent_since plus `ABANDON_AFTER_MINUTES` ends not started) in `server/test/sessions/timers.test.ts` [FR-019, FR-021]

### Implementation for User Story 2

- [ ] T041 [US2] Add the one second presence sweep that raises `presence_lost`, writes PresenceEvent.kind `timed_out`, `left`, `returned`, `joined`, and raises `presence_restored` when both are back in `server/src/sessions/presence.ts` [FR-016, FR-017, FR-069, FR-071]
- [ ] T042 [US2] Enforce `MAX_CONNECTIONS_PER_PARTICIPANT`, 1 KB frame limit and heartbeat rate limits in `server/src/sessions/presence.ts` [FR-073, FR-075]
- [ ] T043 [US2] Implement abandon and waiting expiry timers derived from Session.paused_at and Session.student_absent_since in `server/src/sessions/engine.ts` [FR-019, FR-021]
- [ ] T044 [US2] Show "Reconnecting", the paused presence banner, the two tabs note, the phone tip, Screen Wake Lock while visible, and title changes while hidden in `client/app/s/[ses_id]/page.tsx` [FR-070, FR-084, FR-085, FR-087, FR-089]

**Checkpoint**: Closing a tab pauses within the target and reopening resumes

---

## Phase 5: User Story 3 - The student sets one spending limit and stays in control (Priority: P1)

**Goal**: Cap enforcement, warning, pause at the cap, extend and decline

**Independent Test**: Quickstart Q4

### Tests for User Story 3

- [ ] T045 [P] [US3] Cap flow test in the tick engine (no payment over the cap, pause right after the last affordable paid minute, one warning per cap value, extend re-arms the warning and resumes, decline ends with cap declined, tutor payload has no cap) in `server/test/sessions/cap-flow.test.ts` [FR-028, FR-030, FR-031, FR-032, FR-033, FR-080]

### Implementation for User Story 3

- [ ] T046 [US3] Add the pre payment headroom check and the post payment cap and balance check with the `cap_warning` message to `runTick` in `server/src/sessions/ticks.ts` using Session.cap_amount, Session.total_spent, Session.expected_fee, Session.cap_warned_for [FR-029, FR-030, FR-031, FR-032, FR-033]
- [ ] T047 [US3] Implement `raiseCap` and `declineCap` and wire `POST /app/sessions/{ses_id}/cap` and `POST /cap-decline` in `server/src/sessions/service.ts` and `server/src/sessions/routes.ts` [FR-017, FR-020, FR-027, FR-028]
- [ ] T048 [P] [US3] Build the cap reached dialog (native `<dialog>`, `closedby="closerequest"`, +$5, +$10, custom converted by `client/lib/money.ts` rounding down, End) in `client/components/session/cap-dialog.tsx` [FR-090]
- [ ] T049 [US3] Show the cap warning and the balance variant, and the default and minimum cap in the waiting room using the server values in `client/components/session/waiting-room.tsx` [FR-025, FR-026, FR-027, FR-032, FR-033]

**Checkpoint**: Total spend never exceeds the cap in tests

---

## Phase 6: User Story 4 - A failed minute is retried, never double charged, and explained plainly (Priority: P1)

**Goal**: Retry ladder, fresh invoice rules, stuck payments, 429 backoff, guard rejection, low balance, Resume

**Independent Test**: Quickstart Q5 and Q6

### Tests for User Story 4

- [ ] T050 [P] [US4] Failure matrix tests (retry after each `TICK_RETRY_DELAYS_SECONDS` delay reusing an open invoice, one fresh invoice on expired or mismatched with the old hash in Tick.superseded_payment_hashes, no new payment while one is in progress, cut at the next boundary, insufficient balance pauses low balance, 429 backs off and counts as a retry, guard rejection pays nothing and alerts, late Success after a pause recorded paid) in `server/test/sessions/tick-failures.test.ts` [FR-050 to FR-057]

### Implementation for User Story 4

- [ ] T051 [US4] Implement the retry ladder, fresh invoice rule, boundary cut, `retrying` broadcasts, and attempt recording on Tick.attempts, Tick.error_code, Tick.error with 012 audit in `server/src/sessions/ticks.ts` [FR-050, FR-051, FR-053, FR-055, FR-057]
- [ ] T052 [US4] Enforce one tick in flight per session and never start a payment while an earlier one for the tick is Created or Inflight in `server/src/sessions/ticks.ts` [FR-052]
- [ ] T053 [US4] Implement the background watcher for payments in progress past `TICK_PAYMENT_TIMEOUT_SECONDS` that records late Success as paid and emits `session.minute_paid` in `server/src/sessions/ticks.ts` [FR-053, FR-054, FR-111]
- [ ] T054 [US4] Pause with `payment_failed` and record an error row with code `guard_rejected` for 012's `recentErrors` on any guard rejection, and pause with `low_balance` on insufficient balance, in `server/src/sessions/ticks.ts` [FR-016, FR-056]
- [ ] T055 [US4] Implement `resumeSession` and wire `POST /app/sessions/{ses_id}/resume` (payment failed and preflight failed only) in `server/src/sessions/service.ts` and `server/src/sessions/routes.ts` [FR-017, FR-091]
- [ ] T056 [US4] Subscribe to 006's `topup.completed` and the internal `money.readiness_changed` to raise `balance_restored`, and fail plainly when a payment connection stops being ready, in `server/src/sessions/engine.ts` [FR-017, FR-109]
- [ ] T057 [P] [US4] Show retrying, the failure pause with the unreachable side, low balance with Add money, and the Resume button in `client/components/session/state-banner.tsx` [FR-079, FR-089, FR-091]

**Checkpoint**: Stopping the tutor node shows retrying then paused, Resume continues, no seq has two paid records

---

## Phase 7: User Story 5 - A booked session is covered by its deposit for the first 10 minutes (Priority: P1)

**Goal**: Attach to bookings, deposit window, settle at minute 10, early end bundle and release

**Independent Test**: Quickstart Q7 and Q8 (needs 008)

### Tests for User Story 5

- [ ] T058 [P] [US5] Booked flow tests with fake 008 (attach by pair from room link or booking, no ticks for minutes 1 to `DEPOSIT_MINUTES` minus one, settle once at `DEPOSIT_MINUTES` with both present, first tick seq is `DEPOSIT_MINUTES` plus one, settle failure retries then pauses, early end bundle of k minutes then release, bundle failure releases then retries once then alerts, zero minutes releases only, cap counts settled deposit and its fee, attendance for the no-show job) in `server/test/sessions/booked.test.ts` [FR-010, FR-059 to FR-066]

### Implementation for User Story 5

- [ ] T059 [US5] Attach to 008's open booking inside `createSession` and default the cap from the booked duration in `server/src/sessions/service.ts`, setting Session.booking_id and Session.deposit_state [FR-010, FR-026]
- [ ] T060 [US5] Implement the deposit window, settle at minute `DEPOSIT_MINUTES` through 008 with the retry ladder, and the totals update on Session.deposit_minutes, Session.total_paid, Session.total_fees, Session.total_spent, Session.next_seq in `server/src/sessions/booked.ts` [FR-059, FR-060, FR-061, FR-062]
- [ ] T061 [US5] Implement the early end bundle (Tick.kind `early_end_bundle`, Tick.seq 1, Tick.minutes k, Tick.amount k times tick amount) paid while held, then release, with the release first fallback and the 012 alert, called from finalize end, in `server/src/sessions/booked.ts` [FR-063, FR-064, FR-065]
- [ ] T062 [US5] Add the deposit held check to preflight and expose `getAttendance` to 008 in `server/src/sessions/preflight.ts` and `server/src/sessions/service.ts` [FR-037, FR-066]
- [ ] T063 [P] [US5] Show "Covered by deposit" counters, the booked cap note, and the deposit outcome on the summary in `client/components/session/live-counter.tsx` and `client/app/s/[ses_id]/summary/page.tsx` [FR-077, FR-093]

**Checkpoint**: Day 6 "done when" for the session side. Deposit resolved exactly once in every booked test

---

## Phase 8: User Story 6 - Demo speed lets a judge see a whole session in a few minutes (Priority: P1)

**Goal**: Demo speed from 013's `demoPolicy` (demo tutors only, demo students refused with real tutors, DR-029), labelled on screen

**Independent Test**: Quickstart Q9

- [ ] T064 [P] [US6] Test that Session.tick_seconds and Session.demo follow 013's `demoPolicy` (demo tutor gives `DEMO_TICK_SECONDS`, pilot pair gives `TICK_SECONDS`, demo student with a pilot tutor is refused), and that Session.tick_amount stays one minute's price, in `server/test/sessions/demo-speed.test.ts` [FR-122]
- [ ] T065 [US6] Set Session.tick_seconds, Session.demo_speed and Session.demo at creation from 013's `demoPolicy` in `server/src/sessions/service.ts` [FR-012, FR-122]
- [ ] T066 [P] [US6] Show "Demo speed" in the header and on the summary in `client/components/session/state-banner.tsx` [FR-082]

**Checkpoint**: Judge flow in 013 can run a full session in a few minutes

---

## Phase 9: User Story 7 - Sessions stay correct through restarts, duplicate tabs and simultaneous actions (Priority: P2)

**Goal**: Single engine, startup recovery, late boundary handling, idempotent writes, consistent tabs

**Independent Test**: Quickstart Q10 and Q11

### Tests for User Story 7

- [ ] T067 [P] [US7] Recovery tests (second engine cannot take the advisory lock, ticks in created, invoiced and paying are resolved from node status before anything, running and preflight sessions become paused service interrupted, timers rebuilt from stored times, automatic resume when both are present, late boundary is not billed and alerts, simultaneous end gives one reason and one event) in `server/test/sessions/recovery.test.ts` [FR-024, FR-102, FR-103, FR-104, FR-106]

### Implementation for User Story 7

- [ ] T068 [US7] Take `pg_try_advisory_lock` for the engine at startup and refuse to process ticks without it in `server/src/sessions/engine.ts` [FR-102]
- [ ] T069 [US7] Implement startup recovery in the order of research R11, including asking 008 for any deposit settle in progress, in `server/src/sessions/engine.ts` [FR-103, FR-104]
- [ ] T070 [US7] Detect boundaries handled later than `PRESENCE_TIMEOUT_SECONDS` after due, pause with `service_interrupted` and record an error row `late_boundary` for 012 in `server/src/sessions/engine.ts` [FR-106]
- [ ] T071 [P] [US7] Send an `Idempotency-Key` per click on join, start, cap, resume and end, and disable buttons while pending, in `client/lib/api.ts` callers within `client/app/s/[ses_id]/page.tsx` [FR-107]
- [ ] T072 [P] [US7] Show the "We lost touch for a moment" pause in `client/components/session/state-banner.tsx` [FR-089]

**Checkpoint**: Restart during a paying tick produces zero double payments

---

## Phase 10: User Story 8 - The call happens inside the room or in the pair's own tool (Priority: P2)

**Goal**: Own call mode always, embedded call if spike D4 passes

**Independent Test**: Quickstart Q12

- [ ] T073 [US8] Run spike D4 per research R20 (Daily Prebuilt first, then JaaS) on desktop and a 360 px phone and record the result in `docs/7. build-steps/04-spikes-and-decisions.md` with the implementation pull request
- [ ] T074 [US8] Implement `createCallRoom(sessionId)` (private room, expiry), per participant tokens, and room deletion on finalize end, with the provider key from the environment and tokens never logged, in `server/src/sessions/call.ts` [FR-097, FR-120]
- [ ] T075 [US8] Wire `GET /app/sessions/{ses_id}/call` with `Cache-Control: no-store` and the `call_mode_unavailable` check on `PUT /app/rooms/me` in `server/src/sessions/routes.ts` [FR-008, FR-097]
- [ ] T076 [P] [US8] Build the call panel (iframe with `allow="camera; microphone; fullscreen; display-capture"` and a title, 15 s load timeout, "Use your own call instead", own call note with no permission request, provider failure never touches session state) in `client/components/session/call-panel.tsx` [FR-098, FR-099, FR-100, FR-101]
- [ ] T077 [US8] Add `frame-src` for the provider origin and `Permissions-Policy` delegation for `/s/:ses_id` only in `client/next.config.ts` (coordinate with 001 and 014 headers) [FR-098]
- [ ] T078 [P] [US8] Add the call mode setting to the tutor's view of their room in `client/app/r/[slug]/page.tsx` [FR-008]

**Checkpoint**: Own call works everywhere. Embedded call works if D4 passed, otherwise it stays hidden

---

## Phase 11: User Story 9 - Abuse is detected without blocking honest use (Priority: P3)

**Goal**: Same network and short session flags, readable by 012, 014 and 015

**Independent Test**: Quickstart Q13

- [ ] T079 [P] [US9] Risk tests (salted hashes only, same network flag when both hashes match, short sessions flag once the count exceeds `SHORT_SESSION_FLAG_COUNT` per pair per UTC day, flags never block, hashes nulled after 30 days) in `server/test/sessions/risk.test.ts` [FR-117, FR-118]
- [ ] T080 [US9] Implement hashing on PresenceEvent.ip_hash and PresenceEvent.ua_hash, Session.risk_flags updates and the 30 day cleanup in `server/src/sessions/risk.ts` [FR-117, FR-118]
- [ ] T081 [US9] Expose `getRiskFlags` and include `risk_flags` in event payloads for 012, 014 and 015 in `server/src/sessions/service.ts` [FR-119]

---

## Phase 12: Polish & Cross-Cutting Concerns

- [ ] T082 [P] Build the announcer with one polite and one assertive region, a 60 s summary throttle for paid minutes, and no updates into inert content while a dialog is open in `client/components/session/announcer.tsx` [FR-081]
- [ ] T083 [P] Implement 012's `sessions.*` read functions `listForOps`, `getForOps`, `countActive`, `recentTicks`, `recentErrors`, `tickStats` (latencies from Tick.latency_ms, population filter through 013) and `activationPairs` in `server/src/sessions/ops.ts` [FR-123, FR-124]
- [ ] T084 [P] Add a test that pino redaction removes invoice addresses, call tokens, cookies and authorization headers, and that payment descriptions hold ids only, in `server/test/sessions/redaction.test.ts` [FR-120]
- [ ] T085 [P] Add an event contract test that each cause emits exactly one event, minute paid never fires for the deposit, ended fires once after finalization, in `server/test/sessions/events-contract.test.ts` [FR-110, FR-111, FR-112, FR-114]
- [ ] T086 Write the fiber-forge integration test (real walk-in session of 3 ticks, tutor node stopped and restarted, hold settle at tick 10 at demo speed) in `server/test/sessions/fiber.integration.test.ts`
- [ ] T087 [P] Add axe checks and a 360 px, 200 percent text and keyboard only pass to `client/tests/e2e/live-session.spec.ts`
- [ ] T088 Regenerate and commit `openapi.json` from the new routes (001's build step)
- [ ] T089 Update `server/.env.example` and `client/README.md` (`/s/[ses_id]`, DR-020) in the implementation pull request, per constitution principle VII. The data model doc is superseded by this folder (DR-001) and constants live in `docs/specs/constants.md`
- [ ] T090 Run quickstart Q1, Q2, Q4, Q5, Q7, Q8, Q9 and Q10 on the hosted testnet and record tick latencies from the operator page

---

## Phase 13: Alignment additions (appended 4 December 2026 after the consistency review)

Appended with new ids so existing ids stay stable. Each lands in the story phase named in brackets.

- [ ] T091 [US1] Redeem a session link through 011's `redeemSessionLink` inside the `createSession` transaction, store Session.session_link_id, prefill the default cap from the link's `suggestedCapMinutes` (FR-026), accept `session_link` on `POST /app/sessions` (the room page passes `?link=`) and map 011's failure codes, with a route test, in `server/src/sessions/service.ts`, `server/src/sessions/routes.ts` and `server/test/sessions/routes.test.ts` [FR-126]
- [ ] T092 [US2] Implement `pauseByOperator(id, { actionId, reason }, tx?)` (transition 12a, before the next boundary, no op when already paused, Session.pause_detail set to the action id) and allow Resume for `operator`, with state machine test rows, in `server/src/sessions/service.ts`, `server/src/sessions/state-machine.ts` and `server/test/sessions/state-machine.test.ts` [FR-016, FR-017, FR-091]
- [ ] T093 [US2] Send `visibility` on `visibilitychange` and `pagehide` from `client/lib/socket.ts`, keep the last report per connection in `server/src/sessions/presence.ts`, set Session.pause_detail `backgrounded` and `phone_hint` on a following `presence_lost`, and render `session.paused.backgrounded` through 002's `LiveCounter` `phoneHint` [FR-127, DR-028]
- [ ] T094 [US1] Record Tick.payment_started_at when the first payment request for a minute is created, and include it in `session.minute_paid` and `recentTicks`, in `server/src/sessions/ticks.ts` [FR-125]
- [ ] T095 [P] [US1] Implement `listSessionsForUser` with the `state` filter for 005 and 009, 013's `activeForTutor`, `hasActiveSession`, `recentPaidTicks`, `findTickByPaymentHash`, and 015's `sessionSummaries` in `server/src/sessions/service.ts` [FR-128]
- [ ] T096 [US1] (Later, with 014) Accept `reason: 'safety_report'` on `endSession` and `POST /app/sessions/{ses_id}/end`, add transition 20a and the end reason copy, in `server/src/sessions/service.ts` and `server/src/sessions/state-machine.ts` [FR-018]
- [ ] T097 [P] [US1] Return `canonical_slug` from `GET /app/rooms/{slug}` using 005's `getTutorBySlug`, redirect permanently on the room page, and show `session.demoStudentRealTutor` when 013 refuses, in `server/src/sessions/rooms.ts` and `client/app/r/[slug]/page.tsx` [FR-002, FR-122]

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup, blocks every story
- **US1 (Phase 3)**: after Foundational. Needs 006's gateway (or the fake for unit tests)
- **US2, US3, US4**: after US1's engine (T025, T026) and hub (T028). Independent of each other
- **US5**: after US1 and 008's service
- **US6**: after T023, needs 013's marker
- **US7**: after US1 and US4 (recovery resolves retries)
- **US8**: after US1 screen (T036). Independent of payments
- **US9**: after US2's presence events
- **Polish**: after the stories in scope

### Story dependency graph

```text
Setup -> Foundational -> US1 -+-> US2 -+
                              +-> US3  +-> US7 -> Polish
                              +-> US4 -+
                              +-> US5 (needs 008)
                              +-> US6 (needs 013)
                              +-> US8 (spike D4)
                              US2 -> US9
```

### Within each story

Tests first and failing, then server modules (schema, service, engine), then routes, then client.

## Parallel Example: User Story 1

```bash
# Tests together
Task: "T017 tick happy path test in server/test/sessions/ticks.test.ts"
Task: "T018 engine boundary test in server/test/sessions/engine.test.ts"
Task: "T019 preflight test in server/test/sessions/preflight.test.ts"
Task: "T020 route tests in server/test/sessions/routes.test.ts"
Task: "T021 WebSocket contract test in server/test/sessions/websocket.test.ts"

# Client components together once the store exists
Task: "T030 room page in client/app/r/[slug]/page.tsx"
Task: "T031 waiting room in client/components/session/waiting-room.tsx"
Task: "T032 counters in client/components/session/live-counter.tsx"
Task: "T033 receipt ticker in client/components/session/receipt-ticker.tsx"
Task: "T034 state banner in client/components/session/state-banner.tsx"
Task: "T035 end dialog in client/components/session/end-dialog.tsx"
```

## Parallel Example: User Stories 2, 3 and 4

```bash
Task: "T039 presence test in server/test/sessions/presence.test.ts"
Task: "T045 cap flow test in server/test/sessions/cap-flow.test.ts"
Task: "T050 failure matrix tests in server/test/sessions/tick-failures.test.ts"
Task: "T048 cap dialog in client/components/session/cap-dialog.tsx"
```

## Implementation Strategy

### MVP first, matched to `docs/7. build-steps/03-day-by-day-plan.md`

| Day | Work | Done when |
|---|---|---|
| Day 4, Mon 7 Dec | Phase 1, Phase 2, US1 server (T017 to T029) | A 10 minute session from the API pays 10 ticks, each `Paid` on the tutor node |
| Day 5, Tue 8 Dec | US1 client (T030 to T038), US3 (T045 to T049), US2 server (T039 to T043) | Two browsers run a full session end to end on the hosted stack |
| Day 6, Wed 9 Dec | US5 with 008 (T058 to T063) | Booked session settles at minute 10, early end bundles and releases |
| Day 8, Fri 11 Dec | US4 (T050 to T057), US2 client (T044) | Failure and recovery visible in the UI on the hosted stack |
| Day 9, Sat 12 Dec | US6 (T064 to T066), US8 spike D4 and call (T073 to T078), T082, T087 | Demo speed works, call decided, accessibility pass |
| Day 11, Mon 14 Dec | US7 (T067 to T072), US9 (T079 to T081), T083 to T086 | Tests green, restart safe |
| Day 12 to 14 | T088 to T090 | Hosted acceptance recorded before the freeze |

### Cut order (from the day plan)

1. US8 embedded call (keep own call mode).
2. US9 short session flag (keep self session refusal and the same network flag).
3. T087 automated axe run (keep the manual pass).

Never cut US1 to US5. They carry G1 to G3 and are on the never cut list.

### Parallel team strategy

F builds Phase 2 server tasks, US1 server, US4, US5, US7. W builds T014, T015, the US1 client, US2 and US3 client tasks, US8 client and T082. P and D review copy (T003) and run quickstart scenarios.
