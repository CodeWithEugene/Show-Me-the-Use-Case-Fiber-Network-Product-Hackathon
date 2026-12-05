// Domain events through a transactional outbox (001 contracts/domain-events.md).
// publish() writes the event and one delivery row per subscriber inside the caller's transaction,
// so a rollback publishes nothing. The dispatcher runs each handler in its own transaction together
// with marking the delivery done, so a handler's writes and its delivery commit together.
import { and, eq, lte, sql, inArray } from 'drizzle-orm'
import { db, type Tx } from '../db/client.ts'
import { domainEvents, eventDeliveries } from './schema.ts'
import { newId } from '../shared/ids.ts'
import { INTERNAL_EVENT_TYPES, type DomainEventEnvelope, type EventType } from '../shared/events.ts'
import { log } from '../platform/logger.ts'

type Handler = (event: DomainEventEnvelope, tx: Tx) => Promise<void>
interface Subscription { subscriber: string; types: EventType[] | '*'; handler: Handler; retryLimit: number }

const subs = new Map<string, Subscription>()
let started = false
const BACKOFF_MS = [5_000, 30_000, 120_000, 600_000, 3_600_000]
const internal = new Set<string>(INTERNAL_EVENT_TYPES)

export function subscribe(subscriber: string, types: EventType[] | '*', handler: Handler, options: { retryLimit?: number } = {}): void {
  if (started) throw new Error('subscribe after start')
  if (!/^[a-z][a-z0-9_]{1,40}$/.test(subscriber) || subs.has(subscriber)) throw new Error(`bad subscriber ${subscriber}`)
  if (subscriber === 'webhooks' && (types === '*' || types.some((t) => internal.has(t)))) throw new Error('webhooks cannot subscribe to internal events')
  subs.set(subscriber, { subscriber, types, handler, retryLimit: options.retryLimit ?? 5 })
}

const SUBJECT_FIELDS = ['session_id', 'booking_id', 'user_id', 'report_id', 'endpoint_id'] as const

// Amounts are bigint in code and decimal strings on the wire (DR-010).
const jsonSafe = (v: Record<string, unknown>): Record<string, unknown> => JSON.parse(JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x)))

export async function publish(tx: Tx, event: { type: EventType; data: Record<string, unknown>; occurredAt?: Date; correlationId?: string }): Promise<string> {
  const subjectField = SUBJECT_FIELDS.find((f) => typeof event.data[f] === 'string')
  if (!subjectField) throw new Error(`event ${event.type} has no subject id`)
  const id = newId('evt')
  await tx.insert(domainEvents).values({
    id, type: event.type, occurredAt: event.occurredAt ?? new Date(), data: jsonSafe(event.data),
    subjectId: event.data[subjectField] as string, correlationId: event.correlationId ?? null,
  })
  const targets = [...subs.values()].filter((s) => s.types === '*' || s.types.includes(event.type))
  if (targets.length) await tx.insert(eventDeliveries).values(targets.map((s) => ({ eventId: id, subscriber: s.subscriber })))
  return id
}

function envelope(row: typeof domainEvents.$inferSelect): DomainEventEnvelope {
  return { id: row.id, type: row.type as EventType, version: row.version, occurred_at: row.occurredAt.toISOString(), livemode: row.livemode, data: row.data as Record<string, unknown>, correlation_id: row.correlationId }
}

/** Deliver due events once. Returns the number handled. */
export async function dispatchOnce(limit = 50): Promise<number> {
  const due = await db().select({ eventId: eventDeliveries.eventId, subscriber: eventDeliveries.subscriber })
    .from(eventDeliveries).where(and(eq(eventDeliveries.status, 'pending'), lte(eventDeliveries.nextAttemptAt, new Date())))
    .orderBy(eventDeliveries.nextAttemptAt).limit(limit)
  let handled = 0
  for (const d of due) {
    const sub = subs.get(d.subscriber)
    if (!sub) continue
    try {
      await db().transaction(async (tx) => {
        const locked = await tx.execute(sql`select 1 from event_deliveries where event_id = ${d.eventId} and subscriber = ${d.subscriber} and status = 'pending' for update skip locked`)
        if (!locked.rows.length) return
        const [row] = await tx.select().from(domainEvents).where(eq(domainEvents.id, d.eventId))
        if (row) await sub.handler(envelope(row), tx)
        await tx.update(eventDeliveries).set({ status: 'done', deliveredAt: new Date() })
          .where(and(eq(eventDeliveries.eventId, d.eventId), eq(eventDeliveries.subscriber, d.subscriber)))
      })
      handled++
    } catch (err) {
      const [cur] = await db().select({ attempts: eventDeliveries.attempts }).from(eventDeliveries)
        .where(and(eq(eventDeliveries.eventId, d.eventId), eq(eventDeliveries.subscriber, d.subscriber)))
      const attempts = (cur?.attempts ?? 0) + 1
      const failed = attempts >= sub.retryLimit
      log().error({ err, event_id: d.eventId, subscriber: d.subscriber, attempts }, 'event handler failed')
      await db().update(eventDeliveries).set({
        attempts, lastError: String((err as Error).message).slice(0, 500), status: failed ? 'failed' : 'pending',
        nextAttemptAt: new Date(Date.now() + BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)]!),
      }).where(and(eq(eventDeliveries.eventId, d.eventId), eq(eventDeliveries.subscriber, d.subscriber)))
    }
  }
  return handled
}

let timer: NodeJS.Timeout | undefined
export function startDispatcher(intervalMs = 300): void {
  started = true
  let busy = false
  timer = setInterval(() => {
    if (busy) return
    busy = true
    dispatchOnce().catch((err) => log().error({ err }, 'dispatcher failed')).finally(() => { busy = false })
  }, intervalMs)
}
export function stopDispatcher(): void { if (timer) clearInterval(timer); timer = undefined }
export function markStarted(): void { started = true }

export async function listEvents(q: { subjectId?: string; types?: EventType[]; limit: number }): Promise<DomainEventEnvelope[]> {
  const conds = [q.subjectId ? eq(domainEvents.subjectId, q.subjectId) : undefined, q.types?.length ? inArray(domainEvents.type, q.types) : undefined].filter(Boolean)
  const rows = await db().select().from(domainEvents).where(conds.length ? and(...conds) : undefined).orderBy(sql`created_at desc`).limit(q.limit)
  return rows.map(envelope)
}
