# Contract: Domain events

## Envelope

What subscribers receive and what 011 serialises as the webhook body.

```json
{
  "id": "evt_8Hq2LmN4pR6sT8vX0zB2cD",
  "type": "session.minute_paid",
  "version": 1,
  "occurred_at": "2026-12-10T07:31:00.412Z",
  "livemode": false,
  "data": { "session_id": "ses_...", "tick_id": "tick_...", "seq": 3, "amount": "2500000000", "fee": "62500000", "currency": "CKB" },
  "correlation_id": "req_..."
}
```

Rules.

* `data` holds ids, amounts (decimal strings with `currency`), states, reasons and instants only. Never email addresses, display names, payment preimages, keys or sign in codes.
* `data` always contains the primary id of the subject under a field named for it (`session_id`, `booking_id`, `user_id` ...). That id is also stored as `subject_id`.
* Booking times are named `start_at` in every payload. Deposit events carry `reason` from the fixed list in DR-022 plus `amount`, `currency` and `fee`, and `booking.cancelled` carries `cancelled_by`. The owning features define the exact schemas.
* A breaking change to a payload bumps `version`. The bus can publish only the latest version of each type. Consumers that need the old shape convert.

## Catalogue

`server/src/events/catalog.ts` maps each `type` to `{ owner, version, schema, visibility }` where `visibility` is `public` or `internal`. The owning feature defines the payload schema in its own contract and registers it in the same pull request as the code that publishes it. The initial catalogue is exactly the master map's domain events table (public) plus its list of internal events (DR-044).

Public events, deliverable as webhooks by 011.

| Type | Owner | Subject field |
|---|---|---|
| `account.created` | 004 | `user_id` |
| `tutor.ready` | 006 | `user_id` |
| `topup.completed` | 006 | `user_id` |
| `withdrawal.completed` | 006 | `user_id` |
| `session.started` | 007 | `session_id` |
| `session.minute_paid` | 007 | `session_id` |
| `session.paused` | 007 | `session_id` |
| `session.resumed` | 007 | `session_id` |
| `session.ended` | 007 | `session_id` |
| `booking.created` | 008 | `booking_id` |
| `booking.cancelled` | 008 | `booking_id` |
| `deposit.held` | 008 | `booking_id` |
| `deposit.settled` | 008 | `booking_id` |
| `deposit.released` | 008 | `booking_id` |
| `receipt.ready` | 009 | `session_id` |
| `reconciliation.issue` | 009 | `session_id` |

Internal events, consumed inside Dakika and never delivered as webhooks (DR-044).

| Type | Owner | Subject field |
|---|---|---|
| `account.deletion_scheduled` | 004 | `user_id` |
| `account.deletion_cancelled` | 004 | `user_id` |
| `account.deleted` | 004 | `user_id` |
| `account.suspended` | 004 | `user_id` |
| `report.created` | 014 | `report_id` |
| `endpoint.test` | 011 | `endpoint_id` (test sends only) |
| `money.*` alert signals | 006 | per 006's contract |

New types require a row in the master map (domain events table or internal list) in the same pull request. A unit test compares the catalogue, including each type's visibility, with the master map.

## Publish interface

```ts
// server/src/events/bus.ts
import type { Tx } from '../db/client.ts'

export async function publish<T extends EventType>(
  tx: Tx,                       // the caller's open transaction, required
  event: { type: T; data: EventData<T>; occurredAt?: Date; correlationId?: string },
): Promise<Id<'evt'>>
```

* Validates `data` against the catalogue schema and throws `AppError('internal', 'internal_error')` with the zod issues in the log on failure, before any insert.
* Inserts into `domain_events` and enqueues one pg-boss job per subscriber of the type on `events.<subscriber>` with `singletonKey = <event id>`, all inside `tx`.
* If `tx` rolls back, nothing is visible and no job runs.

## Subscribe interface

```ts
export function subscribe(
  subscriber: string,                         // ^[a-z][a-z0-9_]{1,40}$, unique
  types: EventType[] | '*',
  handler: (event: DomainEventEnvelope, tx: Tx) => Promise<void>,
  options?: { retryLimit?: number },          // default 5
): void
```

* Subscriptions are registered at module load, before the job runner starts. Subscribing after start throws.
* The runner opens a transaction, inserts `(event_id, subscriber)` into `event_deliveries` with `ON CONFLICT DO NOTHING`, and calls the handler only if the row was inserted. Handler and delivery row commit together.
* Handlers that call external systems (email, webhooks, Telegram) must make the external call idempotent on the event id, because the external call can succeed and the commit can still fail.
* Backoff for failures is 5 seconds, 30 seconds, 2 minutes, 10 minutes, then 1 hour. After the last attempt the job is `failed`, reported to Sentry, and listed by the job status read service.

Known subscribers.

| Subscriber | Owner | Types |
|---|---|---|
| `audit` | 012 | `*` |
| `notifications` | 010 | per 010's contract |
| `analytics` | 015 | per 015's contract |
| `webhooks` | 011 | Public types only. `subscribe` refuses an `internal` type for this subscriber, and 011 filters per endpoint. `endpoint.test` is sent directly by 011's test send, not through this subscription |
| `ops_alerts` | 012 | `reconciliation.issue`, `session.paused` |

## Read interface

```ts
export function listEvents(q: { types?: EventType[]; subjectId?: string; after?: Date; limit: number; startingAfter?: Id<'evt'> }): Promise<Page<DomainEventEnvelope>>
export function getEvent(id: Id<'evt'>): Promise<DomainEventEnvelope | null>
export function retryFailedDelivery(eventId: Id<'evt'>, subscriber: string): Promise<void> // used by 012
```

## Retention

`events.prune` runs daily at 02:00 UTC and deletes events (and their deliveries by cascade) whose `created_at` is older than 90 days.
