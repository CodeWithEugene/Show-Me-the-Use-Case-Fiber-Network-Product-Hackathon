import { pgTable, text, timestamp, integer, jsonb, index } from 'drizzle-orm/pg-core'

export const reconciliationRuns = pgTable('reconciliation_runs', {
  id: text('id').primaryKey(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  checked: integer('checked').notNull().default(0),
  matched: integer('matched').notNull().default(0),
  issues: integer('issues').notNull().default(0),
  status: text('status', { enum: ['running', 'done', 'failed'] }).notNull(),
})

export const reconciliationIssues = pgTable('reconciliation_issues', {
  id: text('id').primaryKey(),
  runId: text('run_id').notNull().references(() => reconciliationRuns.id),
  sessionId: text('session_id'),
  bookingId: text('booking_id'),
  lineRef: text('line_ref').notNull(),
  kind: text('kind').notNull(),
  detail: jsonb('detail').notNull(),
  status: text('status', { enum: ['open', 'resolved'] }).notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (t) => [index('reconciliation_issues_open').on(t.status, t.createdAt)])
