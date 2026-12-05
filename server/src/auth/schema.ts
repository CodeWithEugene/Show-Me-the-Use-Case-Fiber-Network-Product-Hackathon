import { pgTable, text, timestamp, boolean, integer, customType, index, uniqueIndex, pgEnum } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' })

export const userRole = pgEnum('user_role', ['tutor', 'student', 'operator'])
export const displayCurrency = pgEnum('display_currency', ['USD', 'KES'])
export const userStatus = pgEnum('user_status', ['active', 'suspended', 'deletion_scheduled', 'deleted'])

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }).notNull(),
  role: userRole('role').notNull(),
  displayName: text('display_name').notNull(),
  displayCurrency: displayCurrency('display_currency').notNull(),
  timeZone: text('time_zone').notNull().default('Africa/Nairobi'),
  language: text('language').notNull().default('en'),
  paysForMinor: boolean('pays_for_minor').notNull().default(false),
  learnerName: text('learner_name'),
  isDemo: boolean('is_demo').notNull().default(false),
  internal: boolean('internal').notNull().default(false),
  status: userStatus('status').notNull().default('active'),
  suspendedReason: text('suspended_reason'),
  lastSignedInAt: timestamp('last_signed_in_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('users_role_status').on(t.role, t.status)])

export const signInCodes = pgTable('sign_in_codes', {
  id: text('id').primaryKey(),
  purpose: text('purpose', { enum: ['sign_in'] }).notNull().default('sign_in'),
  email: text('email').notNull(),
  userId: text('user_id').references(() => users.id),
  codeHmac: bytea('code_hmac').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  consumedReason: text('consumed_reason', { enum: ['used', 'superseded', 'locked_out'] }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('sign_in_codes_open').on(t.email, t.purpose).where(sql`consumed_at is null`)])

export const signInThrottles = pgTable('sign_in_throttles', {
  email: text('email').primaryKey(),
  requestTimes: timestamp('request_times', { withTimezone: true }).array().notNull().default(sql`'{}'`),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const authSessions = pgTable('auth_sessions', {
  id: text('id').primaryKey(),
  tokenHash: bytea('token_hash').notNull(),
  userId: text('user_id').notNull().references(() => users.id),
  sharedDevice: boolean('shared_device').notNull().default(false),
  deviceLabel: text('device_label'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  idleExpiresAt: timestamp('idle_expires_at', { withTimezone: true }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  revokeReason: text('revoke_reason'),
}, (t) => [uniqueIndex('auth_sessions_token').on(t.tokenHash), index('auth_sessions_user').on(t.userId).where(sql`revoked_at is null`)])
