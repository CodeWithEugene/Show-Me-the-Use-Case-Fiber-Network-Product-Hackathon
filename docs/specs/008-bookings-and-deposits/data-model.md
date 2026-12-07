# Data model for bookings and deposits

008 owns two entities, `Booking` and `Deposit` (see Data ownership in `docs/specs/README.md`). Everything else is read through its owner's service. Amounts are `bigint` shannons, serialised as decimal strings in JSON. Times are `timestamptz` in UTC. Public ids use the prefixes `bkg_` and `dep_` from 001's id helper.

Schema lives in `server/src/db/schema/bookings.ts` (Drizzle) with the migration in `server/src/db/migrations/`.

## Booking (`bookings`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, `bkg_` prefix | |
| `tutor_id` | text | FK `users.id`, not null | The tutor user |
| `student_id` | text | FK `users.id`, not null, `<> tutor_id` | FR-009 |
| `start_at` | timestamptz | not null | Within `BOOKING_MAX_LEAD_HOURS` of `created_at`, on the `BOOKING_SLOT_MINUTES` grid (anchored 2 minutes ahead for demo tutors, DR-025), checked in the service |
| `end_at` | timestamptz | not null, `end_at > start_at` | `start_at` plus `duration_minutes`, written by the service (used by the overlap constraint) |
| `duration_minutes` | integer | not null, `IN (20, 30, 45, 60, 90)` | `BOOKING_DURATIONS_MINUTES`, FR-005 |
| `rate_per_minute` | bigint | not null, `> 0` | Frozen from 005 at booking. The booked session uses it (FR-032) |
| `late_cancel_policy` | enum `late_cancel_policy` (`deposit_to_tutor`, `refund`) | not null | Frozen from 005 at booking |
| `late_cancel_at` | timestamptz | not null | `start_at` minus `LATE_CANCEL_WINDOW_HOURS` |
| `grace_minutes` | integer | not null, `> 0` | 013's `demoPolicy().noShowGraceMinutes`, so `DEMO_NO_SHOW_GRACE_MINUTES` for a demo tutor and `NO_SHOW_GRACE_MINUTES` otherwise, frozen at creation (DR-029) |
| `resolution_at` | timestamptz | not null | `start_at` plus `grace_minutes` |
| `status` | enum `booking_status` | not null, default `requested` | See state machine |
| `outcome` | enum `booking_outcome`, nullable | | Set with the terminal status. Same values as `deposit_outcome` |
| `cancelled_by` | enum `booking_actor` (`student`, `tutor`), nullable | Required when `status = cancelled` | Carried on `booking.cancelled` (DR-022). Operators never cancel or choose an outcome (012/FR-040) |
| `cancelled_at` | timestamptz, nullable | | |
| `session_id` | text, nullable | FK `sessions.id`, unique | At most one linked session (FR-031) |
| `needs_review` | boolean | not null, default false | Set for `not_started` (DR-024), anomalies, `hold_lost` and safety releases. Read by 012's `deposit_needs_review` rule through `unresolved()` |
| `is_demo` | boolean | not null | 013's `demoPolicy().demo`, true when the tutor is a demo account, frozen at creation (DR-029) |
| `tutor_time_zone` | text | not null, IANA name | Snapshot for emails and the calendar file |
| `student_time_zone` | text | not null, IANA name | Snapshot |
| `created_at` | timestamptz | not null, default `now()` | |
| `confirmed_at` | timestamptz, nullable | | When the deposit became held |
| `resolved_at` | timestamptz, nullable | | When the booking reached a terminal status |
| `updated_at` | timestamptz | not null | |

**Enums**

* `booking_status`: `requested`, `confirmed`, `completed`, `student_no_show`, `tutor_no_show`, `missed`, `cancelled`, `failed`.
* `booking_outcome` and `deposit_outcome` share these values. The DR-022 reasons `minute_10`, `student_no_show`, `tutor_no_show`, `neither_present`, `not_started`, `cancelled_in_time`, `cancelled_late`, `ended_early`, `tutor_cancelled`, `hold_lost`, `safety_release`, plus `hold_not_confirmed`, which is used only on `failed` bookings and deposits and never appears in an event. Event `reason` always equals `outcome`. `cancelled_late` settles under `deposit_to_tutor` and releases under `refund`, so the deposit status tells the two apart.

**Indexes and constraints**

* `bookings_no_overlap` exclusion. `EXCLUDE USING gist (tutor_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&) WHERE (status IN ('requested','confirmed'))`. Needs `CREATE EXTENSION IF NOT EXISTS btree_gist` (R10).
* `bookings_one_open_per_slot` unique partial on `(student_id, tutor_id, start_at) WHERE status IN ('requested','confirmed')` (R11).
* `bookings_due` on `(status, resolution_at)` for the sweep.
* `bookings_tutor_start` on `(tutor_id, start_at)` and `bookings_student_start` on `(student_id, start_at)` for lists.
* `bookings_pair_open` on `(tutor_id, student_id, start_at) WHERE status = 'confirmed' AND session_id IS NULL` for linking sessions.
* Check `status <> 'cancelled' OR cancelled_by IS NOT NULL`.
* The open booking limit per student (3) is enforced in the service under the student's row lock, not by a constraint.

**State machine**

```
requested --deposit held--> confirmed
requested --hold failed or not confirmed in time--> failed
confirmed --session linked, minute 10 settled--> completed (minute_10)
confirmed --session linked, ended before minute 10--> completed (ended_early)
confirmed --resolution, tutor present, student absent--> student_no_show
confirmed --resolution, student present, tutor absent--> tutor_no_show
confirmed --resolution, neither present--> missed (neither_present)
confirmed --both present, no session by resolution + ABANDON_AFTER_MINUTES--> missed (not_started), needs_review
confirmed --student cancels, before late_cancel_at--> cancelled (cancelled_in_time)
confirmed --student cancels, at or after late_cancel_at--> cancelled (cancelled_late)
confirmed --tutor cancels--> cancelled (tutor_cancelled)
confirmed --safety point reached--> missed (safety_release), needs_review
```

`completed`, `student_no_show`, `tutor_no_show`, `missed`, `cancelled` and `failed` are terminal. The booking's terminal status is written in the same transaction as the deposit's decision (R7 step 1), so the booking reads as resolved while the node call completes. Its `outcome` equals the deposit's.

## Deposit (`deposits`)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, `dep_` prefix | |
| `booking_id` | text | FK `bookings.id`, not null, unique | One deposit per booking in the MVP. US7 (later) relaxes this to one active deposit per booking |
| `amount` | bigint | not null, `= bookings.rate_per_minute * DEPOSIT_MINUTES` (checked in the service and by a test) | |
| `currency` | text | not null, `CKB` | `RUSD` if F28 lands |
| `payment_hash` | text | not null, unique, `^0x[0-9a-f]{64}$` | The payment reference shown to users |
| `preimage_enc` | bytea | not null | AES-256-GCM `nonce or ciphertext or tag`, AAD is `id` (R2). Never selected outside the settle step |
| `invoice_address` | text | not null | Encoded hold invoice |
| `payee_pubkey` | text | not null | Tutor node pubkey at booking, guarded in R3 |
| `status` | enum `deposit_status` | not null, default `pending` | See state machine |
| `outcome` | enum `deposit_outcome`, nullable | Required when `status` is `settling`, `settled`, `releasing`, `released` or `failed` | |
| `expected_fee` | bigint | not null, `>= 0` | From the dry run |
| `fee` | bigint, nullable | `>= 0` | From `get_payment` once settled. Zero when released |
| `payment_sent_at` | timestamptz, nullable | | When `send_payment` was accepted |
| `held_at` | timestamptz, nullable | | When `Received` was first seen |
| `hold_expires_at` | timestamptz, nullable | | `payment_sent_at` plus `HOLD_FINAL_EXPIRY_MS` |
| `safety_release_at` | timestamptz, nullable | | `hold_expires_at` minus `HOLD_SAFETY_RELEASE_MINUTES` |
| `confirm_deadline_at` | timestamptz, nullable | | `payment_sent_at` plus `DEPOSIT_CONFIRM_TIMEOUT_SECONDS` |
| `decided_at` | timestamptz, nullable | | Step 1 of R7 |
| `completed_at` | timestamptz, nullable | | Step 3 of R7 |
| `attempts` | integer | not null, default 0 | Node action attempts for the current decision |
| `last_error` | text, nullable | | Plain reason, never contains secrets |
| `node_invoice_status` | text, nullable | One of `Open`, `Received`, `Paid`, `Cancelled`, `Expired` | Last seen on the tutor node, for 009 and 012 |
| `node_payment_status` | text, nullable | One of `Created`, `Inflight`, `Success`, `Failed` | Last seen on the student node |
| `created_at`, `updated_at` | timestamptz | not null | |

**Indexes**

* `deposits_payment_hash` unique.
* `deposits_open` on `(status) WHERE status IN ('pending','held','settling','releasing')` for the sweep.
* `deposits_safety` on `(safety_release_at) WHERE status = 'held'`.

**State machine**

```
pending --tutor node reports Received--> held
pending --student payment Failed, or confirm_deadline_at passed (invoice cancelled first)--> failed
held --decide settle (minute 10, student no-show, late cancel to tutor)--> settling
held --decide release (tutor no-show, neither, not started, timely cancel, late cancel refund, tutor cancel, ended early, safety, operator)--> releasing
settling --invoice Paid and payment Success--> settled
settling --invoice Cancelled or Expired (anomaly)--> released (hold_lost), alert
releasing --invoice Cancelled and payment Failed--> released
releasing --invoice Paid (anomaly, impossible while R2 holds)--> settled, outcome unchanged, needs_review, no deposit event, operator follows up
held --hold failed back on its own (invoice Cancelled or payment Failed seen by the sweep)--> released (hold_lost), alert
```

Rules.

* `settling` never becomes `releasing` and `releasing` never becomes `settling` (FR-022).
* Every transition happens under `FOR UPDATE` on the booking row (FR-023), with an SQL status guard.
* `settled` and `released` are terminal (DR-021). `failed` is terminal and never had money held.
* The preimage is decrypted only in the `settling` step.

## Relationships

```
users (004) 1 ──< bookings >── 1 users (004)          tutor_id, student_id
tutor_profiles (005) ── read at booking time: rate, policy, availability, slug
bookings 1 ── 1 deposits                                booking_id
bookings 0..1 ── 0..1 sessions (007)                    bookings.session_id, sessions.booking_id
```

`sessions.booking_id` is owned by 007. 008 sets `bookings.session_id` through `attachSession` in the same transaction in which 007 creates the session (see `contracts/internal-services.md`).

## Read models used by other features

* 009 reads the deposit line (amount, status, outcome, fee, payment reference, times, node statuses) through `bookings.getDepositLine(sessionOrBookingId)`.
* 007 reads `getDeposit(bookingId)` for cap arithmetic.
* 012 reads `deposits.unresolved()` (overdue rows feed `hold_unresolved`, rows with `needs_review` feed `deposit_needs_review`), `deposits.resolutionStats()` for SC-005, and calls `deposits.rerunResolution(bkgId)`.
* 006 computes held money from node state itself (`getBalance().held`), so 008 exposes nothing for balances.

## Validation rules (zod, shared with the client)

* `start_at` is an ISO 8601 UTC instant on the slot interval, at least the earliest slot and at most `BOOKING_MAX_LEAD_HOURS` after server now.
* `duration_minutes` is one of the five values.
* `tutor_slug` matches 005's slug rule.
* The client never sends amounts, policy, grace, payee or times other than `start_at`.
