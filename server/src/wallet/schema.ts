import { pgTable, text, timestamp, boolean, smallint, bigint, numeric, integer, jsonb, pgEnum, uniqueIndex, index } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { users } from '../auth/schema.ts'

const big = (name: string) => numeric(name, { precision: 39, scale: 0, mode: 'bigint' })

export const accountRole = pgEnum('payment_account_role', ['hub', 'tutor', 'student'])
export const accountStatus = pgEnum('payment_account_status', ['pooled', 'provisioning', 'ready', 'error', 'closing', 'closed'])
export const readiness = pgEnum('tutor_readiness', ['not_started', 'provisioning', 'activating', 'ready', 'low_capacity', 'delayed', 'action_needed'])

export const paymentAccounts = pgTable('payment_accounts', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id),
  role: accountRole('role'),
  provider: text('provider', { enum: ['docker', 'keyway', 'forge'] }).notNull(),
  nodeRef: text('node_ref').notNull().unique(),
  rpcUrl: text('rpc_url').notNull(),
  pubkey: text('pubkey').notNull().unique(),
  p2pAddress: text('p2p_address'),
  fnnVersion: text('fnn_version'),
  status: accountStatus('status').notNull(),
  statusReason: text('status_reason'),
  readiness: readiness('readiness').notNull().default('not_started'),
  readinessSince: timestamp('readiness_since', { withTimezone: true }).notNull().defaultNow(),
  activationStep: text('activation_step', { enum: ['reserve', 'channel', 'route_check', 'done'] }),
  activationAttempt: smallint('activation_attempt').notNull().default(0),
  activationRequestedAt: timestamp('activation_requested_at', { withTimezone: true }),
  activatedAt: timestamp('activated_at', { withTimezone: true }),
  isDemo: boolean('is_demo').notNull().default(false),
  assignedAt: timestamp('assigned_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('payment_accounts_user').on(t.userId).where(sql`user_id is not null`),
  index('payment_accounts_pooled').on(t.status).where(sql`status = 'pooled'`),
])

export const channels = pgTable('channels', {
  id: bigint('id', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
  accountId: text('account_id').notNull().references(() => paymentAccounts.id),
  purpose: text('purpose', { enum: ['tutor_inbound', 'student_funding', 'hub_public'] }).notNull(),
  counterpartyPubkey: text('counterparty_pubkey').notNull(),
  temporaryChannelId: text('temporary_channel_id').unique(),
  channelId: text('channel_id').unique(),
  funder: text('funder', { enum: ['hub', 'user'] }).notNull(),
  fundingAmount: big('funding_amount').notNull(),
  isPublic: boolean('is_public').notNull(),
  feePpm: integer('fee_ppm'),
  state: text('state').notNull().default('requested'),
  localBalance: big('local_balance'),
  remoteBalance: big('remote_balance'),
  offeredTlcBalance: big('offered_tlc_balance'),
  receivedTlcBalance: big('received_tlc_balance'),
  walletEventId: text('wallet_event_id'),
  failureDetail: text('failure_detail'),
  openedAt: timestamp('opened_at', { withTimezone: true }).notNull().defaultNow(),
  readyAt: timestamp('ready_at', { withTimezone: true }),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
}, (t) => [index('channels_account_state').on(t.accountId, t.state)])

export const walletEvents = pgTable('wallet_events', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  accountId: text('account_id').notNull().references(() => paymentAccounts.id),
  kind: text('kind', { enum: ['topup', 'withdrawal', 'refill', 'demo_refill'] }).notNull(),
  amount: bigint('amount', { mode: 'bigint' }).notNull(),
  currency: text('currency', { enum: ['CKB', 'RUSD'] }).notNull().default('CKB'),
  status: text('status', { enum: ['pending', 'done', 'failed'] }).notNull(),
  stage: text('stage', { enum: ['sending', 'confirming', 'opening', 'paying', 'done', 'failed'] }).notNull(),
  mock: boolean('mock').notNull().default(true),
  rateSnapshot: jsonb('rate_snapshot'),
  phoneMasked: text('phone_masked'),
  paymentHash: text('payment_hash'),
  failureCode: text('failure_code'),
  idempotencyKey: text('idempotency_key'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (t) => [
  index('wallet_events_user').on(t.userId, t.createdAt),
  uniqueIndex('wallet_events_idem').on(t.userId, t.idempotencyKey).where(sql`idempotency_key is not null`),
  uniqueIndex('wallet_events_one_topup').on(t.userId).where(sql`kind = 'topup' and status = 'pending'`),
])

export const balanceSnapshots = pgTable('balance_snapshots', {
  id: bigint('id', { mode: 'bigint' }).primaryKey().generatedAlwaysAsIdentity(),
  accountId: text('account_id').notNull().references(() => paymentAccounts.id),
  spendable: big('spendable').notNull(),
  held: big('held').notNull(),
  inboundRemaining: big('inbound_remaining'),
  readyChannels: smallint('ready_channels').notNull(),
  source: text('source', { enum: ['sync', 'operation', 'on_demand'] }).notNull(),
  causeRef: text('cause_ref'),
  takenAt: timestamp('taken_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('balance_snapshots_account').on(t.accountId, t.takenAt)])
