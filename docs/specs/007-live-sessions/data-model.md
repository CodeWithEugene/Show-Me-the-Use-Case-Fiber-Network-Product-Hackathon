# Data Model: Live Sessions

Entities owned by 007 per Data ownership in `docs/specs/README.md`. Room, Session, Tick, PresenceEvent. Other features read them only through `server/src/sessions/service.ts` (see `contracts/service-interfaces.md`).

Conventions from `docs/specs/README.md` and 001. Primary keys are prefixed public ids stored as `text`, prefix plus 22 random URL safe characters from 001's `newId` (`room_`, `ses_`, `tick_`, `pev_`, all registered in `docs/specs/README.md`, DR-001, DR-004). Amounts are `bigint` shannons (Drizzle `bigint` with `mode: 'bigint'`, driver returns `int8` as strings). Times are `timestamptz` in UTC. Foreign keys to `users` (004) and `bookings` (008) are by id, never written by 007.

Schema file `server/src/db/schema/sessions.ts`, migrations in `server/src/db/migrations/`.

## Room

A tutor's reusable meeting place. The public address is the tutor's slug from 005's TutorProfile, so a slug edit moves the room with it.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `room_` | |
| tutor_id | text | not null, unique, FK users.id | One room per tutor (FR-001) |
| call_mode | enum `own_call`, `embedded` | not null, default `own_call` | FR-008. `embedded` selectable only when the D4 provider is configured |
| created_at | timestamptz | not null, default now | |
| updated_at | timestamptz | not null | |

Indexes. Unique `(tutor_id)`.

Relationships. One Room has many Sessions.

Lifecycle. Created by `ensureRoom(tutorId)` when 005 creates the tutor profile. Never deleted while the tutor account exists. Deleted with the account through 004's deletion flow (sessions are kept per 009's retention, with the tutor anonymised by 004).

## Session

One live meeting between one tutor and one student.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `ses_` | |
| room_id | text | not null, FK rooms.id | |
| tutor_id | text | not null, FK users.id | |
| student_id | text | not null, FK users.id, check `student_id <> tutor_id` | FR-116 |
| booking_id | text | null, FK bookings.id, unique where not null | Set at creation when 008 attaches (FR-010, DR-023). Unique so a booking has one session |
| session_link_id | text | null, FK 011 session_links.id | Set when the session was opened from a session link and 011's `redeemSessionLink` succeeded (FR-126). Used for the embed origin check (FR-074) |
| tutor_payee_pubkey | text | not null | Frozen at creation from 006's PaymentAccount (FR-012) |
| rate_per_minute | bigint | not null, > 0 | Frozen at creation, from the booking's frozen rate when attached (008 `findAttachableBooking().ratePerMinute`), else from 005 (DR-011) |
| tick_seconds | integer | not null, in (`TICK_SECONDS`, `DEMO_TICK_SECONDS`) | Frozen from 013's `demoPolicy().tickSeconds` (R21, DR-029) |
| demo | boolean | not null, default false | Frozen from 013's `demoPolicy().demo`. Read by 012 and 013 |
| tick_amount | bigint | not null, = rate_per_minute | One minute's price whatever the tick length |
| demo_speed | boolean | not null | true when tick_seconds is `DEMO_TICK_SECONDS` |
| cap_amount | bigint | null until first start, then > 0 | Only increases (FR-028). Checked against FR-027 minimum |
| cap_warned_for | bigint | null | The cap value for which the warning was sent. Re-armed when cap changes (FR-032) |
| expected_fee | bigint | not null, default 0 | Per tick, max of preflight fee and last real fee (FR-030, FR-041) |
| state | enum `created`, `preflight`, `running`, `paused`, `ended` | not null, default `created` | See state machine |
| pause_reason | enum `presence_lost`, `cap_reached`, `low_balance`, `payment_failed`, `preflight_failed`, `service_interrupted`, `operator` | not null iff state = `paused` | One reason at a time. `operator` from 012's `pauseByOperator` |
| pause_detail | text | null | `backgrounded` when `presence_lost` followed a phone page hidden report (FR-127, exposed as `phone_hint` true), the operator action id for `operator`. Never shown raw |
| preflight_failure | text | null | Code of the last failed check, shown in the waiting room or paused screen (see `contracts/rest-api.md` codes) |
| end_reason | enum `ended_by_student`, `ended_by_tutor`, `abandoned`, `cap_declined`, `not_started`, `ended_by_operator`, `safety_report`, `error` | not null iff state = `ended` | `safety_report` from 014's Report and end (Later) |
| ended_by | text | null, FK users.id | Actor for `ended_by_*` |
| segment_started_at | timestamptz | null | Start of the current running stretch. Boundaries are `segment_started_at + k * tick_seconds` (FR-105) |
| running_minutes | integer | not null, default 0, >= 0 | Whole minutes completed while running, including deposit minutes. Drives the deposit window and early end bundle |
| next_seq | integer | not null, default 1 | Next per minute tick index. Set to `DEPOSIT_MINUTES + 1` when the deposit settles |
| deposit_minutes | integer | not null, default 0, in (0, `DEPOSIT_MINUTES`) | `DEPOSIT_MINUTES` once settled (FR-062) |
| deposit_state | enum `none`, `held`, `settling`, `settled`, `releasing`, `released` | not null, default `none` | 007's view of 008's deposit for this session, refreshed from 008's `getDeposit().state`. Terminal states are `settled` and `released` (DR-021) |
| minutes_paid | integer | not null, default 0 | Minutes paid by ticks, bundle minutes included, deposit minutes excluded |
| total_spent | bigint | not null, default 0, <= cap_amount | Deposit and its fee once settled, plus every paid tick and its fee (FR-029). DB check enforces the cap invariant |
| total_paid | bigint | not null, default 0 | To the tutor, without fees |
| total_fees | bigint | not null, default 0 | Fees the student paid |
| pause_count | integer | not null, default 0 | Shown in the summary (R9) |
| risk_flags | text[] | not null, default `{}` | Values `same_network`, `short_sessions` (FR-117, FR-118) |
| started_at | timestamptz | null | First transition to `running` |
| paused_at | timestamptz | null | Start of the current pause, drives abandonment (FR-019) |
| student_absent_since | timestamptz | null | Drives `not_started` expiry in `created` (FR-021) |
| ended_at | timestamptz | null | |
| finalized_at | timestamptz | null | Set when the last payment resolved after end, then `session.ended` is emitted (FR-112) |
| version | integer | not null, default 0 | Incremented on every change, sent with every live update (FR-108) |
| created_at, updated_at | timestamptz | not null | |

Invariants (checked by tests and, where marked, by the database).

* `total_spent = total_paid + total_fees` (DB check).
* `total_spent <= cap_amount` whenever `cap_amount` is not null (DB check).
* `total_paid = deposit amount if settled + sum(ticks.amount where status = paid)`, and the same for fees (reconciled by 009).
* `minutes_paid = sum(ticks.minutes where status = paid)`.
* Rate, payee, tick fields never change after insert (enforced by the service having no update path for them, and by a trigger that raises on change).

Indexes.

* Unique partial `(tutor_id, student_id) where state <> 'ended'` (FR-004).
* Unique partial `(tutor_id) where state in ('preflight','running','paused')` (FR-007).
* Unique partial `(student_id) where state in ('preflight','running','paused')` (FR-007).
* `(state)` for recovery scans, `(room_id, state)` for the waiting list, `(booking_id)` unique where not null.

## Tick

One billed payment. Normally one minute. For a booked session that ends before the deposit settles, one bundle covering the completed minutes.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `tick_` | |
| session_id | text | not null, FK sessions.id | |
| seq | integer | not null, >= 1 | Minute index within the session. Bundle uses 1 |
| kind | enum `minute`, `early_end_bundle` | not null, default `minute` | |
| minutes | integer | not null, default 1, between 1 and `DEPOSIT_MINUTES - 1` for bundles | |
| amount | bigint | not null, = minutes * session.tick_amount | Guard input (FR-046) |
| fee | bigint | null until paid | From the payment result (FR-058) |
| invoice_address | text | null until invoiced | Never sent to browsers |
| payment_hash | text | null until invoiced, unique where not null | The payment reference shown on receipts |
| superseded_payment_hashes | text[] | not null, default `{}` | Replaced invoices, never paid (FR-051) |
| status | enum `created`, `invoiced`, `paying`, `paid`, `failed` | not null, default `created` | See transitions |
| attempts | integer | not null, default 0, <= 1 + count of `TICK_RETRY_DELAYS_SECONDS` plus the bundle fallback attempt | |
| error_code | text | null | `route_not_found`, `insufficient_balance`, `invoice_expired`, `node_unreachable`, `rate_limited`, `guard_rejected`, `timeout`, `unknown` |
| error | text | null | Plain reason, no secrets |
| due_at | timestamptz | not null | Boundary time |
| payment_started_at | timestamptz | null | When the first payment request for this minute was created (FR-125, read by 012) |
| paid_at | timestamptz | null | When both sides confirmed |
| latency_ms | integer | null | `paid_at - due_at` (FR-123) |
| created_at, updated_at | timestamptz | not null | |

Indexes. Unique `(session_id, seq)` (FR-047, the double payment barrier). Unique `(payment_hash)` where not null. `(status)` for recovery. `(session_id, paid_at)` for the ticker and receipts.

Transitions.

```text
created --invoice created--> invoiced --payment sent--> paying --Success and Paid--> paid
invoiced | paying --attempt failed, retries left--> invoiced (same or fresh invoice) --> paying ...
invoiced | paying --ladder exhausted or boundary cut, payment Failed or never sent--> failed
paying (Inflight past TICK_PAYMENT_TIMEOUT_SECONDS) stays paying, watched in background, then paid or failed
failed --late Success found by watcher or recovery--> paid   (only when the stored payment later reports Success)
```

`paid` is final. `failed` is final unless the watcher finds the stored payment succeeded, which the money truth rule requires to be recorded.

## PresenceEvent

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | PK, prefix `pev_` | Prefix to be added to the master map |
| session_id | text | not null, FK sessions.id | |
| user_id | text | not null, FK users.id | |
| role | enum `tutor`, `student` | not null | Derived server side |
| kind | enum `joined`, `left`, `timed_out`, `returned` | not null | `left` is a clean close of the last connection, `timed_out` is the presence timeout |
| at | timestamptz | not null | Server time |
| ip_hash | text | null | HMAC SHA-256 keyed with `PSEUDONYM_KEY` (014), only on `joined` and `returned`, nulled after 30 days (R22) |
| ua_hash | text | null | Same |

Indexes. `(session_id, at)`. `(at)` where `ip_hash is not null` for the cleanup.

Attendance for 008 is derived as the first `joined` per role and the current in memory presence.

## Session state machine

States `created`, `preflight`, `running`, `paused`, `ended`. Only `running` issues ticks. Every transition takes the session row lock, increments `version`, writes the audit entry through 012 and, where marked, an event through 001's outbox.

| # | From | Event | Guard | To | Effects |
|---|---|---|---|---|---|
| 0 | (none) | create (student) | not the same account, 013 `demoPolicy` allowed, session link redeemed when present | created | freeze rate, payee, tick fields and `demo`, attach booking |
| 1 | created | start_requested (student) | valid cap (FR-027), both present, tutor and student have no other live session, tutor and student accounts ready | preflight | save cap, run preflight |
| 2 | preflight | preflight_passed | session never started | running | set `started_at`, `segment_started_at`, arm boundary, emit `session.started` |
| 3 | preflight | preflight_passed | session started before | running | set `segment_started_at`, clear pause fields, arm boundary, emit `session.resumed` |
| 4 | preflight | preflight_failed | never started | created | record `preflight_failure` |
| 5 | preflight | preflight_failed | started before | paused (`preflight_failed`) | record failure, set `paused_at` if not set, emit `session.paused` if the previous state was not already paused |
| 6 | running | boundary_due | minute proven (FR-043), not in deposit window | running | run tick `next_seq` |
| 7 | running | boundary_due | in deposit window and minute = `DEPOSIT_MINUTES` | running | settle deposit through 008 |
| 8 | running | presence_lost | a participant absent for `PRESENCE_TIMEOUT_SECONDS` | paused (`presence_lost`) | cancel boundary, `paused_at`, `pause_count++`, emit `session.paused` |
| 9 | running | cap_reached | headroom below next tick plus fee after a paid tick or deposit settle | paused (`cap_reached`) | same, plus cap dialog for the student |
| 10 | running | low_balance | spendable below next tick plus fee, or payment failed for insufficient balance | paused (`low_balance`) | same, plus add money prompt |
| 11 | running | payment_failed | ladder exhausted, boundary cut, settle failed, or guard rejected | paused (`payment_failed`) | same, alert on guard rejection |
| 12 | running or preflight | service_interrupted | startup recovery or late boundary | paused (`service_interrupted`) | same, error row `late_boundary` |
| 12a | running or preflight | operator_pause | 012 `pauseByOperator` | paused (`operator`) | same, store the action id in `pause_detail`. Already paused is a no op |
| 13 | paused (`presence_lost` or `service_interrupted`) | presence_restored | both present | preflight | run preflight |
| 14 | paused (`cap_reached`) | cap_raised (student) | new cap > old and valid | preflight | save cap, clear `cap_warned_for`, run preflight |
| 15 | paused (`low_balance`) | balance_restored | 006 emits `topup.completed` for the student and spendable now covers next tick plus fee | preflight | run preflight |
| 16 | paused (`payment_failed`, `preflight_failed` or `operator`) | resume_requested (either) | both present | preflight | run preflight |
| 17 | paused (`cap_reached`) | cap_declined (student) | | ended (`cap_declined`) | finalize end |
| 18 | paused | abandon_due | `paused_at + ABANDON_AFTER_MINUTES` reached | ended (`abandoned`) | finalize end |
| 19 | created | waiting_expired | `student_absent_since + ABANDON_AFTER_MINUTES` reached | ended (`not_started`) | finalize end |
| 20 | any but ended | end_requested (participant) | | ended (`ended_by_student` or `ended_by_tutor`) | finalize end |
| 20a | any but ended | safety_end (participant, 014, Later) | | ended (`safety_report`) | finalize end |
| 21 | any but ended | operator_end | operator | ended (`ended_by_operator`) | finalize end |
| 22 | any but ended | fatal_error | unrecoverable (for example the tutor account deleted) | ended (`error`) | finalize end, alert |
| 23 | ended | any | | ended | no change, idempotent response (FR-024) |

Any other pair is rejected with `invalid_state` and leaves the session unchanged.

Finalize end, in order.

1. Cancel timers and stop new ticks. Abort a running preflight and withdraw its invoice.
2. If a tick is `invoiced` or `paying`, let its current attempt and remaining ladder finish (bounded by R4), with `finalized_at` null meanwhile.
3. Booked session with the deposit not settled. If `running_minutes >= 1`, run the early end bundle (R10), then release through 008. If 0, release through 008.
4. Set `finalized_at`, emit `session.ended` with final totals, broadcast `ended`.

## Relationships with other features' entities

| Other entity | Owner | Use |
|---|---|---|
| User | 004 | tutor_id, student_id, ended_by. Demo policy read from 013 |
| SessionLink | 011 | session_link_id, redeemed in the join transaction |
| TutorProfile | 005 | slug lookup, rate at creation for walk in sessions, display name for copy |
| PaymentAccount, Channel | 006 | payee pubkey, readiness, spendable balance, gateway calls |
| Booking, Deposit | 008 | attach, frozen booking rate, deposit amount and fee, settle, release |
| Receipt | 009 | derived from Session, Tick and 008's Deposit |
| AuditLogEntry, Alert | 012 | written through 012's service |
