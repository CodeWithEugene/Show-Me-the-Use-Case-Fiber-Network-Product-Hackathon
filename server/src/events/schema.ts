import { pgTable, text, integer, timestamp, jsonb, boolean, primaryKey, index } from 'drizzle-orm/pg-core'

export const domainEvents = pgTable('domain_events', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  version: integer('version').notNull().default(1),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  data: jsonb('data').notNull(),
  subjectId: text('subject_id').notNull(),
  correlationId: text('correlation_id'),
  livemode: boolean('livemode').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('domain_events_subject').on(t.subjectId), index('domain_events_created').on(t.createdAt)])

export const eventDeliveries = pgTable('event_deliveries', {
  eventId: text('event_id').notNull().references(() => domainEvents.id, { onDelete: 'cascade' }),
  subscriber: text('subscriber').notNull(),
  status: text('status', { enum: ['pending', 'done', 'failed'] }).notNull().default('pending'),
  attempts: integer('attempts').notNull().default(0),
  nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
  lastError: text('last_error'),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.eventId, t.subscriber] }), index('event_deliveries_due').on(t.status, t.nextAttemptAt)])
