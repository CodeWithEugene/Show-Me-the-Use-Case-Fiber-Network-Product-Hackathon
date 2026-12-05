import { pgTable, text, timestamp, boolean, integer, bigint, pgEnum, uniqueIndex, index, check } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { users } from '../auth/schema.ts'

export const sessionState = pgEnum('session_state', ['created', 'preflight', 'running', 'paused', 'ended'])
export const pauseReason = pgEnum('pause_reason', ['presence_lost', 'cap_reached', 'low_balance', 'payment_failed', 'preflight_failed', 'service_interrupted', 'operator'])
export const endReason = pgEnum('end_reason', ['ended_by_student', 'ended_by_tutor', 'abandoned', 'cap_declined', 'not_started', 'ended_by_operator', 'safety_report', 'error'])
export const depositView = pgEnum('session_deposit_state', ['none', 'held', 'settling', 'settled', 'releasing', 'released'])
export const tickStatus = pgEnum('tick_status', ['created', 'invoiced', 'paying', 'paid', 'failed'])

export const rooms = pgTable('rooms', {
  id: text('id').primaryKey(),
  tutorId: text('tutor_id').notNull().unique().references(() => users.id),
  callMode: text('call_mode', { enum: ['own_call', 'embedded'] }).notNull().default('own_call'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

const big = (n: string) => bigint(n, { mode: 'bigint' })

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  roomId: text('room_id').notNull().references(() => rooms.id),
  tutorId: text('tutor_id').notNull().references(() => users.id),
  studentId: text('student_id').notNull().references(() => users.id),
  bookingId: text('booking_id'),
  tutorPayeePubkey: text('tutor_payee_pubkey').notNull(),
  ratePerMinute: big('rate_per_minute').notNull(),
  tickSeconds: integer('tick_seconds').notNull(),
  demo: boolean('demo').notNull().default(false),
  tickAmount: big('tick_amount').notNull(),
  demoSpeed: boolean('demo_speed').notNull(),
  capAmount: big('cap_amount'),
  capWarnedFor: big('cap_warned_for'),
  expectedFee: big('expected_fee').notNull().default(sql`0`),
  state: sessionState('state').notNull().default('created'),
  pauseReason: pauseReason('pause_reason'),
  pauseDetail: text('pause_detail'),
  preflightFailure: text('preflight_failure'),
  endReason: endReason('end_reason'),
  endedBy: text('ended_by'),
  segmentStartedAt: timestamp('segment_started_at', { withTimezone: true }),
  runningMinutes: integer('running_minutes').notNull().default(0),
  nextSeq: integer('next_seq').notNull().default(1),
  depositMinutes: integer('deposit_minutes').notNull().default(0),
  depositState: depositView('deposit_state').notNull().default('none'),
  minutesPaid: integer('minutes_paid').notNull().default(0),
  totalSpent: big('total_spent').notNull().default(sql`0`),
  totalPaid: big('total_paid').notNull().default(sql`0`),
  totalFees: big('total_fees').notNull().default(sql`0`),
  pauseCount: integer('pause_count').notNull().default(0),
  riskFlags: text('risk_flags').array().notNull().default(sql`'{}'`),
  startedAt: timestamp('started_at', { withTimezone: true }),
  pausedAt: timestamp('paused_at', { withTimezone: true }),
  studentAbsentSince: timestamp('student_absent_since', { withTimezone: true }),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  finalizedAt: timestamp('finalized_at', { withTimezone: true }),
  version: integer('version').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check('sessions_not_self', sql`student_id <> tutor_id`),
  check('sessions_spent_sum', sql`total_spent = total_paid + total_fees`),
  check('sessions_cap', sql`cap_amount is null or total_spent <= cap_amount`),
  uniqueIndex('sessions_pair_open').on(t.tutorId, t.studentId).where(sql`state <> 'ended'`),
  uniqueIndex('sessions_tutor_live').on(t.tutorId).where(sql`state in ('preflight','running','paused')`),
  uniqueIndex('sessions_student_live').on(t.studentId).where(sql`state in ('preflight','running','paused')`),
  uniqueIndex('sessions_booking').on(t.bookingId).where(sql`booking_id is not null`),
  index('sessions_state').on(t.state),
])

export const ticks = pgTable('ticks', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull().references(() => sessions.id),
  seq: integer('seq').notNull(),
  kind: text('kind', { enum: ['minute', 'early_end_bundle'] }).notNull().default('minute'),
  minutes: integer('minutes').notNull().default(1),
  amount: big('amount').notNull(),
  fee: big('fee'),
  invoiceAddress: text('invoice_address'),
  paymentHash: text('payment_hash'),
  supersededPaymentHashes: text('superseded_payment_hashes').array().notNull().default(sql`'{}'`),
  status: tickStatus('status').notNull().default('created'),
  attempts: integer('attempts').notNull().default(0),
  errorCode: text('error_code'),
  error: text('error'),
  dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
  paymentStartedAt: timestamp('payment_started_at', { withTimezone: true }),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  latencyMs: integer('latency_ms'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('ticks_session_seq').on(t.sessionId, t.seq),
  uniqueIndex('ticks_payment_hash').on(t.paymentHash).where(sql`payment_hash is not null`),
  index('ticks_status').on(t.status),
  index('ticks_session_paid').on(t.sessionId, t.paidAt),
])

export const presenceEvents = pgTable('presence_events', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull().references(() => sessions.id),
  userId: text('user_id').notNull().references(() => users.id),
  role: text('role', { enum: ['tutor', 'student'] }).notNull(),
  kind: text('kind', { enum: ['joined', 'left', 'timed_out', 'returned'] }).notNull(),
  at: timestamp('at', { withTimezone: true }).notNull(),
}, (t) => [index('presence_events_session').on(t.sessionId, t.at)])
