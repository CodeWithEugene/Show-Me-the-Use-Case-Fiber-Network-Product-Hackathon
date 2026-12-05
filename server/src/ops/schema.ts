import { pgTable, text, timestamp, jsonb, index } from 'drizzle-orm/pg-core'

// Append only (012). Written by every feature through ops/audit.ts.
export const auditLog = pgTable('audit_log', {
  id: text('id').primaryKey(),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  actorType: text('actor_type', { enum: ['user', 'operator', 'system'] }).notNull(),
  actorId: text('actor_id'),
  action: text('action').notNull(),
  subjectId: text('subject_id'),
  detail: jsonb('detail'),
  requestId: text('request_id'),
}, (t) => [index('audit_log_at').on(t.at), index('audit_log_subject').on(t.subjectId)])

export const alerts = pgTable('alerts', {
  id: text('id').primaryKey(),
  rule: text('rule').notNull(),
  severity: text('severity', { enum: ['critical', 'warning', 'info'] }).notNull(),
  subjectId: text('subject_id'),
  message: text('message').notNull(),
  status: text('status', { enum: ['open', 'acknowledged', 'resolved'] }).notNull().default('open'),
  openedAt: timestamp('opened_at', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (t) => [index('alerts_open').on(t.status, t.openedAt)])
