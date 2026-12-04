# Data model and API

> This was the first design sketch. The authoritative data models, contracts and API routes are now in each feature's `data-model.md` and `contracts/` under [`specs/`](../../specs/README.md), with cross feature rules in [`specs/decisions.md`](../../specs/decisions.md). Notably, ids are prefixed text (`ses_`, `usr_`), app routes live under `/app/*`, and the deposit's terminal states are `settled` and `released`.

The shapes of the data (Postgres) and the interfaces between the web app, the API and the gateway. Names follow `00-glossary.md`. Amounts are integers in shannons. Times are UTC.

## Entities

### users

| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| email | text, unique | Lowercased |
| role | enum `tutor`, `student` | One role per account in the MVP |
| display_name | text | |
| display_currency | enum `USD`, `KES` | |
| node_ref | text | Node provider reference (container name or KeyWay id) |
| node_pubkey | text | Fiber node pubkey |
| node_status | enum `provisioning`, `ready`, `error` | |
| created_at | timestamptz | |

### tutor_profiles

| Field | Type | Notes |
|---|---|---|
| user_id | uuid, primary key | |
| slug | text, unique | Used in `/r/{slug}` and `/b/{slug}` |
| subject | text | |
| bio | text | Optional |
| rate_per_minute | bigint (shannons) | |
| late_cancel_policy | enum `deposit_to_tutor`, `refund` | Default `deposit_to_tutor` |
| inbound_channel_id | text | Hub to tutor channel |
| inbound_status | enum `pending`, `ready`, `error` | |

### bookings

| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| tutor_id, student_id | uuid | |
| start_at | timestamptz | Within 12 hours of creation in the MVP |
| duration_minutes | int | Planned, used for the estimate and default cap |
| deposit_amount | bigint | Rate times 10 |
| deposit_payment_hash | text | |
| deposit_preimage_enc | bytea | Encrypted with the app key, never logged |
| deposit_status | enum `pending`, `held`, `settled`, `cancelled`, `failed` | |
| status | enum `requested`, `confirmed`, `completed`, `student_no_show`, `tutor_no_show`, `cancelled` | |
| session_id | uuid, nullable | Set when the session starts |

### sessions

| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| tutor_id, student_id | uuid | |
| booking_id | uuid, nullable | Null for walk in room sessions |
| rate_per_minute | bigint | Frozen at start |
| tick_seconds | int | Frozen at start |
| tick_amount | bigint | Frozen at start |
| cap_amount | bigint | Total the student may spend, including deposit and fees. Can be raised by the student only |
| state | enum, see state machine | |
| deposit_minutes | int | 10 if the booking deposit was settled at minute 10, otherwise 0 |
| minutes_paid | int | Minutes paid by per minute payments (excludes deposit minutes) |
| total_spent | bigint | Everything the student paid in this session (deposit, ticks, fees), compared with the cap |
| total_paid | bigint | To the tutor, excluding fees |
| total_fees | bigint | Routing fees paid by the student |
| started_at, ended_at | timestamptz | |
| end_reason | enum `ended_by_tutor`, `ended_by_student`, `abandoned`, `cap_declined`, `error` | |

### ticks (receipt lines)

| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| session_id | uuid | |
| seq | int | Minute index, unique per session |
| amount | bigint | |
| fee | bigint | From `send_payment` result |
| invoice_address | text | |
| payment_hash | text, unique | The payment reference shown on receipts |
| status | enum `invoiced`, `paying`, `paid`, `failed` | |
| attempts | int | |
| error | text, nullable | Plain reason |
| paid_at | timestamptz | |

Unique constraint on `(session_id, seq)` guarantees a minute is never paid twice.

### wallet_events (mocked money movements on testnet)

| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| user_id | uuid | |
| kind | enum `topup`, `withdrawal` | |
| amount | bigint | |
| display_amount | numeric, display currency | |
| mock | boolean | Always true on testnet |
| tx_hash | text, nullable | On chain treasury transfer for top ups |
| status | enum `pending`, `done`, `failed` | |

### audit_log

Every gateway call (method, node, session or booking, result, duration) and every state transition. Never stores preimages or keys.

## Session state machine

```
created --both present--> preflight --ok--> running
preflight --fail--> paused
running --tick ok--> running
running --presence lost | tick failed after retries | cap reached | low balance--> paused
paused --resolved and preflight ok--> running
running | paused --end tapped--> ended
paused --10 minutes--> ended (abandoned)
```

Rules.

* Only `running` issues ticks.
* A session for a booked pair is attached to the open booking when it is created, whether opened from the booking or the room link.
* For a booked session, no ticks are issued for the first 10 minutes. At minute 10, with both present, the deposit is settled once and ticks start. If the session ends before minute 10, the deposit is cancelled and the completed minutes are paid as one invoice.
* Ticks are billed at the end of each minute. A partial final minute is not billed.
* The booking row is locked while the resolution job or the session engine changes its deposit state.
* Rate, payee and tick amount never change after `created`. Cap can only go up, and only by the student.

## REST API (web app to API)

| Method and path | Who | Purpose |
|---|---|---|
| `POST /auth/start` | anyone | Send a 6 digit code to an email |
| `POST /auth/verify` | anyone | Verify the code, return a session cookie |
| `GET /me` | user | Profile, role, node status, balance |
| `PUT /tutor/profile` | tutor | Name, subject, rate, currency, policy |
| `GET /t/{slug}` | public | Tutor card for room and booking pages |
| `POST /bookings` | student | Create a booking and pay the deposit |
| `POST /bookings/{id}/cancel` | either | Cancel, apply policy |
| `POST /sessions` | student | Create a session from a room or a booking |
| `POST /sessions/{id}/start` | student | Set cap, run preflight, start |
| `POST /sessions/{id}/cap` | student | Raise the cap |
| `POST /sessions/{id}/end` | either | End the session |
| `GET /sessions/{id}` | participants | State and totals |
| `GET /sessions/{id}/receipt` | participants | Receipt with every tick |
| `GET /sessions` | user | History |
| `POST /wallet/topup` | student | Mock top up on testnet |
| `POST /wallet/withdraw` | tutor | Mock M-Pesa withdrawal on testnet |
| `GET /health` | public | Node versions, hub channels ready, last payment time |
| `GET /ops` | operator | Detailed status, protected |

## WebSocket (`/ws/sessions/{id}`)

Client to server.

| Message | Fields |
|---|---|
| `hello` | session id, role |
| `heartbeat` | timestamp |

Server to client.

| Message | Fields |
|---|---|
| `state` | state, reason if paused, participants present |
| `tick` | seq, amount, fee, totals, payment reference |
| `retrying` | seq, attempt |
| `cap_warning` | remaining amount and minutes |
| `ended` | end reason, receipt link |

## Gateway interface (internal, TypeScript)

```ts
interface FiberGateway {
  nodeInfo(node: NodeRef): Promise<{ version: string; pubkey: string }>
  createInvoice(tutor: NodeRef, amount: bigint, description: string, expirySeconds: number): Promise<Invoice>
  createHoldInvoice(tutor: NodeRef, amount: bigint, paymentHash: string, description: string): Promise<Invoice>
  dryRun(student: NodeRef, invoice: string): Promise<{ fee: bigint }>
  payInvoice(student: NodeRef, invoice: string, guard: PaymentGuard): Promise<{ paymentHash: string }>
  paymentStatus(student: NodeRef, paymentHash: string): Promise<'Created' | 'Inflight' | 'Success' | 'Failed'>
  invoiceStatus(tutor: NodeRef, paymentHash: string): Promise<'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired'>
  settleHold(tutor: NodeRef, paymentHash: string, preimage: string): Promise<void>
  cancelHold(tutor: NodeRef, paymentHash: string): Promise<void>
}

interface PaymentGuard {
  expectedPayee: string     // tutor node pubkey
  expectedAmount: bigint    // frozen tick amount
  remainingCap: bigint      // cap minus total paid and fees
}
```

The gateway converts bigint amounts to and from Fiber's hex strings in one place.
