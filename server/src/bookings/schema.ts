import { pgTable, text, timestamp, boolean, integer, bigint, uniqueIndex, index, pgEnum } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { users, bytea } from '../auth/schema.ts'
import { lateCancelPolicy } from '../tutors/schema.ts'

const big = (n: string) => bigint(n, { mode: 'bigint' })
export const OUTCOMES = ['minute_10', 'student_no_show', 'tutor_no_show', 'neither_present', 'not_started', 'cancelled_in_time', 'cancelled_late', 'ended_early', 'tutor_cancelled', 'hold_lost', 'safety_release', 'hold_not_confirmed'] as const
export const bookingStatus = pgEnum('booking_status', ['requested', 'confirmed', 'completed', 'student_no_show', 'tutor_no_show', 'missed', 'cancelled', 'failed'])
export const depositStatus = pgEnum('deposit_status', ['pending', 'held', 'settling', 'settled', 'releasing', 'released', 'failed'])
export const outcome = pgEnum('deposit_outcome', OUTCOMES)

export const bookings = pgTable('bookings', {
  id: text('id').primaryKey(),
  tutorId: text('tutor_id').notNull().references(() => users.id),
  studentId: text('student_id').notNull().references(() => users.id),
  startAt: timestamp('start_at', { withTimezone: true }).notNull(),
  endAt: timestamp('end_at', { withTimezone: true }).notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  ratePerMinute: big('rate_per_minute').notNull(),
  lateCancelPolicy: lateCancelPolicy('late_cancel_policy').notNull(),
  lateCancelAt: timestamp('late_cancel_at', { withTimezone: true }).notNull(),
  graceMinutes: integer('grace_minutes').notNull(),
  resolutionAt: timestamp('resolution_at', { withTimezone: true }).notNull(),
  status: bookingStatus('status').notNull().default('requested'),
  outcome: outcome('outcome'),
  cancelledBy: text('cancelled_by', { enum: ['student', 'tutor'] }),
  cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  sessionId: text('session_id').unique(),
  needsReview: boolean('needs_review').notNull().default(false),
  isDemo: boolean('is_demo').notNull(),
  tutorTimeZone: text('tutor_time_zone').notNull(),
  studentTimeZone: text('student_time_zone').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('bookings_one_open_per_slot').on(t.studentId, t.tutorId, t.startAt).where(sql`status in ('requested','confirmed')`),
  index('bookings_due').on(t.status, t.resolutionAt),
  index('bookings_tutor_start').on(t.tutorId, t.startAt),
  index('bookings_student_start').on(t.studentId, t.startAt),
])

export const deposits = pgTable('deposits', {
  id: text('id').primaryKey(),
  bookingId: text('booking_id').notNull().unique().references(() => bookings.id),
  amount: big('amount').notNull(),
  currency: text('currency').notNull().default('CKB'),
  paymentHash: text('payment_hash').notNull().unique(),
  preimageEnc: bytea('preimage_enc').notNull(),
  invoiceAddress: text('invoice_address').notNull(),
  payeePubkey: text('payee_pubkey').notNull(),
  // 'account' when the student's Dakika node pays, 'own_node' when the student pays the hold invoice from a Fiber node Dakika does not run.
  payer: text('payer', { enum: ['account', 'own_node'] }).notNull().default('account'),
  status: depositStatus('status').notNull().default('pending'),
  outcome: outcome('outcome'),
  expectedFee: big('expected_fee').notNull().default(sql`0`),
  fee: big('fee'),
  paymentSentAt: timestamp('payment_sent_at', { withTimezone: true }),
  heldAt: timestamp('held_at', { withTimezone: true }),
  holdExpiresAt: timestamp('hold_expires_at', { withTimezone: true }),
  safetyReleaseAt: timestamp('safety_release_at', { withTimezone: true }),
  confirmDeadlineAt: timestamp('confirm_deadline_at', { withTimezone: true }),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  attempts: integer('attempts').notNull().default(0),
  lastError: text('last_error'),
  nodeInvoiceStatus: text('node_invoice_status'),
  nodePaymentStatus: text('node_payment_status'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('deposits_open').on(t.status).where(sql`status in ('pending','held','settling','releasing')`)])
