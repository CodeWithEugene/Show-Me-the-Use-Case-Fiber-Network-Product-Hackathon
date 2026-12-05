import { pgTable, text, timestamp, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core'
import { users } from '../auth/schema.ts'

export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  kind: text('kind').notNull(),
  params: jsonb('params').notNull(),
  link: text('link'),
  sourceEventId: text('source_event_id'),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('notifications_user').on(t.userId, t.createdAt),
  uniqueIndex('notifications_dedupe').on(t.userId, t.kind, t.sourceEventId),
])

export const emailMessages = pgTable('email_messages', {
  id: text('id').primaryKey(),
  toEmail: text('to_email').notNull(),
  template: text('template').notNull(),
  status: text('status', { enum: ['queued', 'sent', 'suppressed', 'failed'] }).notNull(),
  providerId: text('provider_id'),
  error: text('error'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
