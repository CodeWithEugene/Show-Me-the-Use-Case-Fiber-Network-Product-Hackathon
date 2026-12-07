# Research for bookings and deposits

Phase 0 decisions for 008. Each records Decision, Rationale and Alternatives considered. Fiber facts are checked against `docs/5. solution/04-fiber-integration-design.md` section E and the fnn v0.10.1 RPC reference (`crates/fiber-lib/src/rpc/README.md` at tag v0.10.1), plus the v0.10.1 source of `settle_invoice` and `cancel_invoice` in `fiber/network.rs`.

## R1. Shape of the deposit hold invoice

**Decision**. The tutor's node creates the deposit with `new_invoice` and these parameters.

| Param | Value | Why |
|---|---|---|
| `amount` | Deposit in shannons as hex (rate times `DEPOSIT_MINUTES`, frozen on the booking) | Section E |
| `currency` | `Fibt` (`CURRENCY`) | Testnet |
| `description` | `dakika-deposit:<bkg_id>` | Ids only, never names (privacy section of doc 06) |
| `payment_hash` | SHA-256 of our preimage, `0x` hex | Setting the hash without a preimage makes it a hold invoice |
| `hash_algorithm` | `sha256` | Section E. The default is `ckb_hash`, so it must be explicit or settlement fails with a hash mismatch |
| `expiry` | `0xe10` (3,600 seconds) | Section E. Limits only how long the invoice can be paid. It is ignored once the invoice is `Received` |
| `final_expiry_delta` | `HOLD_FINAL_EXPIRY_MS` as hex (`0x36ee800`) | The minimum the RPC accepts (16 hours, maximum 14 days) |

No `payment_preimage` is ever passed to `new_invoice`.

**Rationale**. Exactly section E. The RPC reference states that a set `payment_hash` with an absent preimage "indicates a hold invoice for which the tlc must be accepted and held until the preimage becomes known".

**Alternatives considered**. A normal invoice with a refund payment on release (needs tutor outbound liquidity and turns a release into a second payment, kept only as the D3 fallback). Keysend (not visible to the receiver over RPC, rejected in doc 04).

## R2. Preimage generation and storage

**Decision**. The API generates 32 bytes with `crypto.randomBytes(32)`, computes `sha256` with `node:crypto`, and stores the preimage encrypted with AES-256-GCM under `APP_ENCRYPTION_KEY`. The stored value is `nonce (12 bytes) | ciphertext (32 bytes) | tag (16 bytes)` in `deposits.preimage_enc`, with the deposit id as additional authenticated data so a ciphertext cannot be moved to another deposit. Decryption happens only inside the settle step, immediately before the `settle_invoice` call, and the plaintext is never assigned to a logged object. The pino redaction list includes `preimage`, `payment_preimage`, `preimage_enc` and `*.payment_preimage`. Zod response schemas for every booking endpoint omit the field, and a test asserts it.

**Rationale**. Constitution principle VI, threat T6, F14 criterion 5. The tutor node must not learn the preimage until we decide to settle, because the v0.10.1 `cancel_invoice` refuses a `Received` invoice once a preimage is stored (`PaymentPreimageAlreadyExists`), and because a stored preimage lets the node settle.

**Alternatives considered**. Letting the tutor node generate the preimage (it would then hold it, making release impossible). Deriving preimages from a master secret and the booking id (one leaked key exposes every future preimage). Storing the preimage hashed (cannot settle). If 001 ships a shared secret box helper with the same algorithm, use it instead of the local wrapper.

## R3. Paying the deposit from the student node

**Decision**. Sequence on booking.

1. Before paying, check that the `paymentHash` in the `Invoice` returned by `createHoldInvoice` equals the hash we generated. Then the gateway's own guard (`payInvoice` with kind `deposit`) runs `parse_invoice` on the student node and checks the payee pubkey against the tutor node pubkey stored on the booking, the amount against the frozen deposit, and the currency. Any mismatch aborts before payment.
2. `send_payment` with `invoice`, `"dry_run": true` and `max_fee_rate` of `STUDENT_MAX_FEE_RATE` to learn the route fee (stored as `expected_fee` and used in the balance check).
3. `send_payment` with `invoice`, `max_fee_rate` of `STUDENT_MAX_FEE_RATE`, `tlc_expiry_limit` of `TLC_EXPIRY_LIMIT_MS` as hex (`0xa4cb800`), and **no `timeout`**.

**Rationale**. Section E and server rule 9. `timeout` cancels a payment that has not completed, and a held payment stays `Inflight` until settled, so a timeout would fail every deposit. The RPC reference says each hop uses a default TLC delta of one day and the default `tlc_expiry_limit` is (N minus 1) days. The route is student to hub to tutor, so the total is about `HOLD_FINAL_EXPIRY_MS` (16 hours at the tutor) plus one day at the hub, about 40 hours. The default for two hops (one day) is too small, and `TLC_EXPIRY_LIMIT_MS` (2 days) fits with margin. Spike D3 confirms. The payment hash check is an extra check beyond doc 04's guards, cheap and specific to holds.

**Alternatives considered**. Setting `final_tlc_expiry_delta` on the payment instead (the invoice already fixes it). Paying with `max_fee_amount` (a rate is consistent with ticks).

## R4. Confirming the hold

**Decision**. After `send_payment` the API polls once a second, `get_invoice(payment_hash)` on the tutor node until `Received`, and `get_payment(payment_hash)` on the student node for `Failed`. On `Received` the booking becomes `confirmed` and the deposit `held` in one transaction with the events. If the student payment is `Failed`, or `DEPOSIT_CONFIRM_TIMEOUT_SECONDS` pass without `Received`, the API calls `cancel_invoice` first and only then marks the booking and deposit `failed`. The HTTP request returns `202` immediately after `send_payment` is accepted. The polling continues in the request's background task and the sweep job (R8) finishes any confirmation the API process did not, so a restart never strands a pending deposit.

**Rationale**. F14 criterion 4 requires confirmation only on `Received`. Cancelling before marking failed closes the race where a slow payment arrives after we gave up. An invoice in `Cancelled` rejects incoming TLCs, so nothing can become held after the student was told nothing was taken. A `Received` status already seen before the cancel is honoured, because the cancel on `Received` releases it and the student sees "not made".

**Alternatives considered**. Waiting synchronously in the HTTP request (ties up a request for up to 2 minutes, bad on mobile networks). Pushing the result over a WebSocket (only sessions have a socket, and polling a small JSON endpoint once a second is enough).

## R5. Settling

**Decision**. `settle_invoice({payment_hash, payment_preimage})` on the tutor node, then poll `get_invoice` until `Paid` and `get_payment` on the student node until `Success`, recording `fee` from `get_payment`. Error mapping from the v0.10.1 source.

| Node response | Meaning | Action |
|---|---|---|
| Ok, then `Paid` | Settled | Mark `settled`, emit `deposit.settled` |
| `InvoiceAlreadyPaid` | A previous attempt succeeded | Treat as success |
| `InvoiceStillOpen` | The hold never arrived | Mark for review, alert, never retry blindly |
| `InvoiceAlreadyCancelled` or `InvoiceAlreadyExpired` | Funds went back to the student | Mark `released` with reason `hold_lost`, alert |
| `HashMismatch` | Wrong preimage for this deposit | Critical alert, stop |
| Unreachable node or HTTP 429 | Transient | Keep `settling`, retry on the next sweep |

**Rationale**. Settlement is asynchronous after `settle_invoice` returns (the node schedules `SettleReceivedHoldTlcSet`), so we confirm with `get_invoice`. Treating "already paid" as success makes retries idempotent.

**Alternatives considered**. Trusting the RPC's `Ok` without polling (would mark paid before money moved, breaking G1's "settled before shown").

## R6. Releasing

**Decision**. `cancel_invoice({payment_hash})` on the tutor node, then poll `get_invoice` until `Cancelled` and `get_payment` on the student node until `Failed`. Error mapping.

| Node response | Action |
|---|---|
| Ok, then `Cancelled` and student `Failed` | Mark `released`, emit `deposit.released` |
| `InvoiceAlreadyCancelled` | Treat as success |
| `InvoiceAlreadyPaid` | Should be impossible. Mark `settled`, keep the decided outcome, set `needs_review` so 012's `deposit_needs_review` rule alerts, emit no deposit event |
| `PaymentPreimageAlreadyExists` | Should be impossible, since we store the preimage only when settling. Critical alert, stop |
| Unreachable or 429 | Keep `releasing`, retry next sweep |

**Rationale**. The RPC comment says only `Open` invoices can be cancelled, but the v0.10.1 source allows cancelling a `Received` invoice when no preimage is stored and then fails the held TLC back to the payer. This is assumption A5, tested in spike D3 on day 6. The doc 04 warning ("never store the preimage on the tutor node until we intend to settle") is enforced by R2 and by the one way decision rule in R7.

**Alternatives considered**. Letting the hold time out (locks the student's money and the hub's liquidity for 16 hours or more, and an expiring TLC near a channel's limits risks a force close). D3 fallback if cancel on `Received` fails. Settle, then pay the deposit back from the tutor node to a student invoice. Same user outcome, with a note on the receipt.

## R7. Concurrency, locking and the one way decision

**Decision**. Two step "decide, then act".

1. Transaction A. `SELECT ... FROM bookings JOIN deposits ... FOR UPDATE` on the booking and deposit rows. Check the deposit is `held`. Write the decision (`settling` or `releasing`, `outcome_reason`, `decided_at`), the booking's target status, and commit.
2. Outside any transaction, make the node calls in R5 or R6.
3. Transaction B. `FOR UPDATE` again, move `settling` to `settled` or `releasing` to `released`, publish the events through 001's event bus in the same transaction, commit.

State guards in SQL (`WHERE status = 'held'`) make a second decider a no-op. A deposit in `settling` can only become `settled` (or the documented anomaly outcomes), never `releasing`, and the other way round. The sweep job completes any `settling` or `releasing` deposit it finds, so a crash between steps 1 and 3 is recovered on the next minute.

**Rationale**. `docs/5. solution/05-data-model-and-api.md` requires the booking row to be locked while its deposit state changes. Holding a row lock across a network call to a Fiber node could block the session engine for seconds and deadlock under 429 back off. Recording the decision first is what makes retries safe and makes the outcome final (FR-022).

**Alternatives considered**. Holding the lock for the whole RPC sequence (simple, but slow nodes block ticks). Postgres advisory locks keyed by booking (no persisted decision, so a crash loses intent). An optimistic version column (same effect as the status guard with more code).

## R8. The resolution job

**Decision**. One pg-boss cron job, `deposits-sweep`, every minute (`* * * * *`), with `singletonKey` so only one run is active. Each run selects due deposits with `FOR UPDATE SKIP LOCKED` in `resolution_at` order, in batches of 50, and handles each in its own transaction.

| Selector | Action |
|---|---|
| `pending` and confirmation overdue | Finish R4 (confirm or fail) |
| `held`, `resolution_at <= now()`, no linked session | Apply FR-026 or FR-027 |
| `held`, linked session ended early or not reported | Ask 007 for the session state, release if ended before minute 10 |
| `settling` or `releasing` | Retry R5 or R6, count attempts, report `decision_failing` through `unresolved()` after 3 |
| `held` and `safety_release_at <= now()` | Release with `safety_release`, set `needs_review` |

Alerts are pulled, not pushed. 012's `hold_unresolved` rule reads `unresolved()` every minute with `HOLD_UNRESOLVED_ALERT_MINUTES`, and 012's `deposit_needs_review` rule reads the rows with `needs_review` (anomalies, `hold_lost`, `not_started` and safety releases). The sweep pings the Better Stack heartbeat key `deposits_sweep` (in 012's `BETTERSTACK_HEARTBEAT_URLS`) through 012's `server/src/ops/heartbeat.ts` at the end of each run so a dead job is noticed. Bookings attached to a running session are skipped (DR-023).

**Rationale**. Threat T7 says the job runs every minute. The H tech stack note recommends pg-boss for no-show resolution and warns its cron is minute granular, which fits `NO_SHOW_GRACE_MINUTES` and even `DEMO_NO_SHOW_GRACE_MINUTES`. A single sweep is stateless and self healing. Per booking scheduled jobs would add a second source of truth.

**Alternatives considered**. Per booking delayed jobs with `startAfter` (more state, still needs a sweep for recovery). In process timers (lost on restart). Running resolution inside the session engine only (misses bookings with no session, which are exactly the no-shows).

## R9. Presence for no-show decisions

**Decision**. 008 calls 007's `getAttendance(bookingId)`, which returns `tutorFirstSeenAt`, `studentFirstSeenAt`, `sessionId` and `ownsDeposit`. A participant is present when their first seen time is at or before `resolution_at`. When `ownsDeposit` is true, the sweep leaves the deposit to the session rules.

**Rationale**. Presence is owned by 007 (`PresenceEvent`) and is server side, and 007 already exposes exactly this read for 008. A generous window avoids punishing a person who joined early and waited.

**Alternatives considered**. A booking specific "I'm here" button (extra UI, and people forget). Requiring presence at the exact start (punishes early joiners whose tab slept).

## R10. Preventing overlapping bookings

**Decision**. A Postgres exclusion constraint, `EXCLUDE USING gist (tutor_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&) WHERE (status IN ('requested','confirmed'))`, with the `btree_gist` extension, created in a raw SQL step of the Drizzle migration. A violation maps to `409 conflict`, code `slot_taken`.

**Rationale**. Concurrency safe without application locks, and `[)` ranges allow back to back bookings.

**Alternatives considered**. Checking for overlap in application code under an advisory lock per tutor (works, but more code and easier to get wrong). Serialisable transactions (retry handling everywhere).

## R11. Idempotent booking creation

**Decision**. A unique partial index on `(student_id, tutor_id, start_at) WHERE status IN ('requested','confirmed')`. On a duplicate, the API returns the existing booking with `200` instead of creating one. The client also disables the submit button after a valid submit, as the forms guide advises.

**Rationale**. The natural key already identifies the intent, so no separate idempotency table is needed for the app API (the public API's `Idempotency-Key` handling belongs to 011).

**Alternatives considered**. An `Idempotency-Key` header on the app API (more moving parts for the same effect).

## R12. Time and time zones

**Decision**. Storage and APIs use UTC instants (`timestamptz`, ISO 8601). The server builds candidate slots as UTC instants on the slot interval up to `BOOKING_MAX_LEAD_HOURS`, keeps those for which 005's `checkBookable(tutorId, startAt, durationMinutes)` is true (005 owns availability and converts its windows from the tutor's IANA zone), and removes those overlapping existing bookings. The client formats with `Intl.DateTimeFormat` and the viewer's zone (`resolvedOptions().timeZone`), which works in every browser including Safari. Each user's zone is snapshotted on the booking for emails and the calendar file.

**Rationale**. Modern Web Guidance `coordinate-global-events` says to bind events to an IANA zone and format with locale APIs rather than manual padding. Zone arithmetic for availability lives once, in 005. Temporal is not in Safari, so the client sticks to `Intl` for display, which needs no polyfill.

**Alternatives considered**. Client side slot generation (device clocks are unreliable and the window must be enforced on the server anyway). A date library such as date-fns-tz (a dependency for something the platform does).

## R13. Calendar file

**Decision**. `GET /app/bookings/{bkg_id}/calendar.ics` returns a hand written RFC 5545 `VCALENDAR` with one `VEVENT`. `METHOD:PUBLISH`, `UID:<bkg_id>@<app domain>`, `DTSTAMP`, `DTSTART` and `DTEND` in UTC (`Z` form), `SUMMARY` and `DESCRIPTION` from the copy table, `URL` set to the room link, `STATUS:CONFIRMED` or `STATUS:CANCELLED`, `SEQUENCE` 0 when confirmed and 1 when cancelled. Text values are escaped (backslash, comma, semicolon, newline) and lines folded at 75 octets. `Content-Type: text/calendar; charset=utf-8` and `Content-Disposition: attachment; filename="dakika-lesson-<date>.ics"`. 010 may attach the same bytes to the confirmation email.

**Rationale**. About 30 lines of code. UTC times avoid embedding `VTIMEZONE` blocks.

**Alternatives considered**. An ics library (a dependency for 30 lines). Google Calendar links (vendor specific, and sync is a Tutor Pro feature).

## R14. Client patterns (Modern Web Guidance)

Guides retrieved on 4 December 2026 with `npx -y modern-web-guidance@latest retrieve <id>`.

| Guide | Applied as |
|---|---|
| `forms` | One `<form method="post">` with `<fieldset>` and `<legend>`. Durations (5 options) as visible radio buttons. Start times (dozens of options) as a native `<select>` with one `<optgroup>` per day, per the selection control matrix. Validate on submit, route focus to the first error, disable the submit button only after a valid submit |
| `coordinate-global-events` | Zone aware scheduling on the server, `Intl` formatting on the client (R12) |
| `dialog` | Cancel confirmation as a native modal `<dialog>` opened with `command="show-modal"`, named by `aria-labelledby`, `autofocus` on the safe "Keep booking" button, closed with `<form method="dialog">`, no manual focus trap or `role="dialog"` |
| `copy-button` | "Copy room link" button using the async clipboard API with a visible "Copied" confirmation |
| `accessibility` (live regions) | One polite live region per page announces a deposit state change once. The "Holding your deposit" wait uses a `<progress>` element, not a live region |

shadcn/ui is not needed for any of these. Native elements styled with 002's tokens are enough.

## R15. Gateway operations 008 needs

**Decision**. 008 calls only the gateway in `server/src/fiber` as 006 defines it in `docs/specs/006-money-layer/contracts/gateway.md`. `createHoldInvoice` (which always sets `hash_algorithm` `sha256` and `final_expiry_delta` `HOLD_FINAL_EXPIRY_MS`), `dryRun(payer, invoice, 'deposit')`, `payInvoice(payer, invoice, 'deposit', guard)` (no `timeout`, `tlc_expiry_limit` `TLC_EXPIRY_LIMIT_MS`, reports `Inflight` while held, reuses an existing payment for the same hash), `paymentStatus` (with `fee`), `invoiceStatus`, `settleHold` and `cancelHold` (which returns `cancel_unsupported` if cancel on `Received` is refused). Accounts are resolved with 006's `getAccountForUser`.

**Rationale**. Constitution principle II. 006's gateway already has the deposit kind, so 008 adds nothing to it.

**Alternatives considered**. Calling RPC from `server/src/bookings` (forbidden).

## R16. Events and notifications

**Decision**. Events are published with 001's `publish(tx, event)` in the same transaction as the state change, so an event is never emitted for a change that rolled back and never lost for one that committed. 010 subscribes for every message, 011 for webhooks, 015 for analytics, and 012 for the audit log. Reminders are scheduled with 010's `scheduleBookingReminders({ bookingId, startsAt })`, which uses 010's `BOOKING_REMINDER_OFFSETS_MINUTES` (60 and 10, DR-026), and cancelled with `cancelBookingReminders(bookingId)`. These are the only direct calls to 010, because reminders have no event. Every confirmation, cancellation and deposit outcome message comes from 010's subscriber (DR-030).

**Rationale**. A transactional event table delivered by pg-boss keeps events consistent with state without a message broker.

**Alternatives considered**. Emitting after commit in application code (lost on crash). 008 sending emails itself (010 owns templates and preferences).

## R17. Demo behaviour

**Decision**. 008 calls 013's `demoPolicy(tutorId, studentId)` before any hold. A booking is a demo booking when its tutor is a demo account (DR-029). A demo student booking a real tutor is refused with `demo_student_real_tutor`. For a demo booking the grace is `DEMO_NO_SHOW_GRACE_MINUTES`, the first slot is 2 minutes after now (`earliestBookingLeadMinutes`) with later slots every `BOOKING_SLOT_MINUTES` (DR-025), and the booking page shows the "Demo speed" label. The grace and `is_demo` are frozen on the booking so toggling demo mode never changes an existing booking. Anonymous visitors see demo slots from the tutor alone.

**Rationale**. F19 criterion 3, demo mode applies only to demo accounts, and the tutor's room sets the terms. Judges need to see a no-show resolve in a few minutes. Refusing demo students with real tutors stops test money reaching pilot tutors.

**Alternatives considered**. Demo when either participant is a demo account (superseded by DR-029, a real student could then slow a real tutor's grace). A global demo flag (would affect pilot users). One minute demo slots (DR-025 keeps one slot grid).
