// The double payment paths found in review, each against a fake gateway and a real database.
// Needs the dev Postgres (pnpm db:up). Uses its own database, dakika_test.
import { beforeAll, afterAll, beforeEach, describe, it, expect, vi } from 'vitest'
import pg from 'pg'
import { eq } from 'drizzle-orm'

const fake = vi.hoisted(() => ({
  createInvoice: vi.fn(), payInvoice: vi.fn(), invoiceStatus: vi.fn(), paymentStatus: vi.fn(), findPayment: vi.fn(),
  cancelInvoice: vi.fn(), resyncWithHub: vi.fn(), dryRun: vi.fn(), cancelHold: vi.fn(), settleHold: vi.fn(),
}))
vi.mock('../../src/fiber/index.ts', async (original) => ({
  ...(await original<typeof import('../../src/fiber/index.ts')>()),
  gateway: fake,
  hubAccount: async () => ({ id: 'pac_hub', role: 'hub', nodeRef: 'hub', rpcUrl: '', pubkey: 'hub', isDemo: false, status: 'ready', userId: null }),
  listChannels: async () => [{ state: { state_name: 'ChannelReady' }, local_balance: 10n ** 12n, remote_balance: 10n ** 12n, offered_tlc_balance: 0n, received_tlc_balance: 0n }],
}))

import { parseConfig, setConfig } from '../../src/config.ts'
import { connect, disconnect, db } from '../../src/db/client.ts'
import { runMigrations } from '../../src/db/migrate.ts'
import { createLogger } from '../../src/platform/logger.ts'
import { newId } from '../../src/shared/ids.ts'
import { users } from '../../src/auth/schema.ts'
import { paymentAccounts } from '../../src/wallet/schema.ts'
import { rooms, sessions, ticks } from '../../src/sessions/schema.ts'
import { bookings, deposits } from '../../src/bookings/schema.ts'
import { payTick } from '../../src/sessions/ticks.ts'
import { payBundle } from '../../src/sessions/deposit.ts'
import { releaseDepositForSession } from '../../src/bookings/service.ts'

const ADMIN = process.env.DATABASE_URL ?? 'postgres://dakika:dakika@127.0.0.1:5433/dakika'
const URL_ = ADMIN.replace(/\/[^/]+$/, '/dakika_test')
const hash = (n: number) => `0x${n.toString(16).padStart(64, '0')}`
let n = 1000

beforeAll(async () => {
  const admin = new pg.Client({ connectionString: ADMIN })
  await admin.connect()
  await admin.query('drop database if exists dakika_test')
  await admin.query('create database dakika_test')
  await admin.end()
  setConfig(parseConfig({ DAKIKA_ENV: 'test', DATABASE_URL: URL_, SESSION_SECRET: 'a'.repeat(64), APP_ENCRYPTION_KEY: 'b'.repeat(64), TICK_RETRY_DELAYS_SECONDS: '1,1', TICK_PAYMENT_TIMEOUT_SECONDS: '1' }).config!)
  createLogger('silent', false)
  await runMigrations(connect(URL_))
})
afterAll(() => disconnect())
beforeEach(() => { for (const f of Object.values(fake)) f.mockReset(); fake.cancelInvoice.mockResolvedValue({ status: 'Open' }) })

async function running(extra: Partial<typeof sessions.$inferInsert> = {}) {
  const tutor = newId('usr'), student = newId('usr'), room = newId('room'), id = newId('ses')
  for (const [uid, role] of [[tutor, 'tutor'], [student, 'student']] as const) {
    await db().insert(users).values({ id: uid, email: `${uid}@t.test`, emailVerifiedAt: new Date(), role, displayName: role, displayCurrency: 'USD' })
    await db().insert(paymentAccounts).values({ id: newId('pac'), userId: uid, role, provider: 'docker', nodeRef: uid, rpcUrl: 'http://x', pubkey: uid, status: 'ready', readiness: 'ready' })
  }
  await db().insert(rooms).values({ id: room, tutorId: tutor })
  await db().insert(sessions).values({ id, roomId: room, tutorId: tutor, studentId: student, tutorPayeePubkey: tutor, ratePerMinute: 100n, tickSeconds: 60, tickAmount: 100n, demoSpeed: false, capAmount: 100_000n, state: 'running', startedAt: new Date(), segmentStartedAt: new Date(), ...extra })
  return { id, tutor, student }
}
const tick = async (sessionId: string, extra: Partial<typeof ticks.$inferInsert> = {}) => {
  const id = newId('tick')
  await db().insert(ticks).values({ id, sessionId, seq: 1, amount: 100n, dueAt: new Date(), ...extra })
  return id
}
const row = async (id: string) => (await db().select().from(ticks).where(eq(ticks.id, id)))[0]!

describe('minute payments', () => {
  it('retries a failed invoice lookup without making a second request', async () => {
    const s = await running(), h = hash(++n)
    const t = await tick(s.id, { invoiceAddress: 'inv1', paymentHash: h, status: 'paying' })
    fake.invoiceStatus.mockRejectedValueOnce(new Error('node unreachable')).mockResolvedValueOnce('Open').mockResolvedValue('Paid')
    fake.payInvoice.mockResolvedValue({ paymentHash: h, status: 'Success', fee: 3n, reused: false })
    await payTick(t, s.id)
    expect(fake.createInvoice).not.toHaveBeenCalled()
    expect(fake.payInvoice).toHaveBeenCalledTimes(1)
    expect(await row(t)).toMatchObject({ status: 'paid', paymentHash: h, fee: 3n, supersededPaymentHashes: [] })
  })

  it('never replaces an expired request while its payment can still land', async () => {
    const s = await running(), h = hash(++n)
    const t = await tick(s.id, { invoiceAddress: 'inv1', paymentHash: h, status: 'paying' })
    fake.invoiceStatus.mockResolvedValueOnce('Expired').mockResolvedValue('Paid')
    fake.findPayment.mockResolvedValue({ status: 'Inflight', fee: 0n })
    fake.paymentStatus.mockResolvedValue({ status: 'Success', fee: 3n })
    await payTick(t, s.id)
    expect(fake.createInvoice).not.toHaveBeenCalled()
    expect(fake.payInvoice).not.toHaveBeenCalled()
    expect(await row(t)).toMatchObject({ status: 'paid', paymentHash: h })
  })

  it('makes a fresh request once the old payment has failed', async () => {
    const s = await running(), h = hash(++n), h2 = hash(++n)
    const t = await tick(s.id, { invoiceAddress: 'inv1', paymentHash: h, status: 'paying' })
    fake.invoiceStatus.mockResolvedValueOnce('Expired').mockResolvedValue('Paid')
    fake.findPayment.mockResolvedValue({ status: 'Failed', fee: 0n })
    fake.createInvoice.mockResolvedValue({ invoiceAddress: 'inv2', paymentHash: h2 })
    fake.payInvoice.mockResolvedValue({ paymentHash: h2, status: 'Success', fee: 3n, reused: false })
    await payTick(t, s.id)
    expect(fake.createInvoice).toHaveBeenCalledTimes(1)
    expect(await row(t)).toMatchObject({ status: 'paid', paymentHash: h2, supersededPaymentHashes: [h] })
  })
})

describe('early end bundle', () => {
  it('pays once when the first attempt is slow', async () => {
    const s = await running({ state: 'ended', runningMinutes: 3 }), h = hash(++n)
    fake.createInvoice.mockResolvedValue({ invoiceAddress: 'bundle1', paymentHash: h })
    fake.payInvoice.mockResolvedValue({ paymentHash: h, status: 'Inflight', fee: 0n, reused: false })
    // In flight for the whole first attempt and the second, then it lands.
    let asked = 0
    fake.findPayment.mockImplementation(async () => (++asked <= 4 ? { status: 'Inflight', fee: 0n } : { status: 'Success', fee: 8n }))
    expect(await payBundle(s.id, 3)).toBe(true)
    expect(fake.createInvoice).toHaveBeenCalledTimes(1)
    expect(fake.payInvoice).toHaveBeenCalledTimes(1)
    const [t] = await db().select().from(ticks).where(eq(ticks.sessionId, s.id))
    expect(t).toMatchObject({ kind: 'early_end_bundle', status: 'paid', minutes: 3, amount: 300n, fee: 8n, paymentHash: h })
  })
})

describe('deposit release', () => {
  it('reports the real state when the deposit is already settling', async () => {
    const s = await running(), bookingId = newId('bkg'), at = new Date()
    await db().insert(bookings).values({ id: bookingId, tutorId: s.tutor, studentId: s.student, startAt: at, endAt: at, durationMinutes: 30, ratePerMinute: 100n, lateCancelPolicy: 'refund', lateCancelAt: at, graceMinutes: 10, resolutionAt: at, status: 'completed', sessionId: s.id, isDemo: false, tutorTimeZone: 'UTC', studentTimeZone: 'UTC' })
    await db().insert(deposits).values({ id: newId('dep'), bookingId, amount: 1000n, paymentHash: hash(++n), preimageEnc: Buffer.alloc(1), invoiceAddress: 'hold', payeePubkey: s.tutor, status: 'settling', outcome: 'minute_10' })
    expect(await releaseDepositForSession(bookingId, s.id, 'ended_early')).toEqual({ state: 'settling' })
  })
})

describe('deposit paid from the student own node', () => {
  async function ownNodeBooking(status: 'pending' | 'releasing', deadline = new Date(Date.now() + 60_000)) {
    const s = await running(), bookingId = newId('bkg'), id = newId('dep'), at = new Date(Date.now() + 3_600_000), h = hash(++n)
    await db().insert(bookings).values({ id: bookingId, tutorId: s.tutor, studentId: s.student, startAt: at, endAt: at, durationMinutes: 30, ratePerMinute: 100n, lateCancelPolicy: 'refund', lateCancelAt: at, graceMinutes: 10, resolutionAt: at, status: status === 'pending' ? 'requested' : 'cancelled', cancelledBy: status === 'pending' ? null : 'student', isDemo: false, tutorTimeZone: 'UTC', studentTimeZone: 'UTC' })
    await db().insert(deposits).values({ id, bookingId, amount: 1000n, expectedFee: 25n, paymentHash: h, preimageEnc: Buffer.alloc(1), invoiceAddress: 'hold', payeePubkey: s.tutor, payer: 'own_node', status, outcome: status === 'releasing' ? 'cancelled_in_time' : null, confirmDeadlineAt: deadline })
    return { id, bookingId }
  }

  it('confirms the booking from the tutor invoice alone and never asks the student node', async () => {
    const { checkHold } = await import('../../src/bookings/deposits.ts')
    const d = await ownNodeBooking('pending')
    fake.invoiceStatus.mockResolvedValue('Received')
    expect(await checkHold(d.id)).toBe('held')
    expect(fake.paymentStatus).not.toHaveBeenCalled()
    const [row] = await db().select().from(deposits).where(eq(deposits.id, d.id))
    expect(row!.status).toBe('held')
    expect(row!.safetyReleaseAt!.getTime()).toBeLessThan(row!.holdExpiresAt!.getTime())
  })

  it('fails the booking and cancels the invoice when nobody pays in time', async () => {
    const { checkHold } = await import('../../src/bookings/deposits.ts')
    const d = await ownNodeBooking('pending', new Date(Date.now() - 1000))
    fake.invoiceStatus.mockResolvedValue('Open')
    expect(await checkHold(d.id)).toBe('failed')
    expect(fake.cancelInvoice).toHaveBeenCalled()
    expect((await db().select().from(bookings).where(eq(bookings.id, d.bookingId)))[0]!.status).toBe('failed')
  })

  it('finishes a release once the tutor invoice is cancelled', async () => {
    const { complete } = await import('../../src/bookings/deposits.ts')
    const d = await ownNodeBooking('releasing')
    fake.cancelHold.mockResolvedValue(undefined)
    fake.invoiceStatus.mockResolvedValueOnce('Received').mockResolvedValue('Cancelled')
    const done = await complete(d.id, 0)
    expect(done.status).toBe('released')
    expect(fake.cancelHold).toHaveBeenCalledTimes(1)
    expect(fake.paymentStatus).not.toHaveBeenCalled()
  })
})
