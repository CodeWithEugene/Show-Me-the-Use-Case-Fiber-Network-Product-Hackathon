import { pgTable, text, timestamp, boolean, integer, bigint, jsonb, smallint, pgEnum, uniqueIndex } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { users } from '../auth/schema.ts'

export const profileStatus = pgEnum('tutor_profile_status', ['draft', 'published', 'deleted'])
export const lateCancelPolicy = pgEnum('late_cancel_policy', ['deposit_to_tutor', 'refund'])

export const tutorProfiles = pgTable('tutor_profiles', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().unique().references(() => users.id),
  status: profileStatus('status').notNull().default('draft'),
  displayName: text('display_name'),
  subjects: text('subjects').array().notNull().default(sql`'{}'`),
  ratePerMinute: bigint('rate_per_minute', { mode: 'bigint' }),
  rateEntryUnit: text('rate_entry_unit', { enum: ['minute', 'hour'] }).notNull().default('minute'),
  bio: text('bio'),
  languages: text('languages').array().notNull().default(sql`'{English}'`),
  timeZone: text('time_zone').notNull().default('Africa/Nairobi'),
  avatarSeed: smallint('avatar_seed').notNull().default(0),
  slug: text('slug'),
  previousSlug: text('previous_slug'),
  slugChangedAt: timestamp('slug_changed_at', { withTimezone: true }),
  bookingsOpen: boolean('bookings_open').notNull().default(true),
  availability: jsonb('availability'),
  lateCancelPolicy: lateCancelPolicy('late_cancel_policy').notNull().default('deposit_to_tutor'),
  wizardStep: smallint('wizard_step').notNull().default(1),
  isDemo: boolean('is_demo').notNull().default(false),
  version: integer('version').notNull().default(1),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('tutor_profiles_slug').on(sql`lower(${t.slug})`),
  uniqueIndex('tutor_profiles_prev_slug').on(sql`lower(${t.previousSlug})`),
])
