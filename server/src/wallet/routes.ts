import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { and, eq, desc, lt, inArray } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { walletEvents } from './schema.ts'
import { config } from '../config.ts'
import { AppError } from '../shared/errors.ts'
import { idSchema } from '../shared/ids.ts'
import { shannonsSchema } from '../shared/money.ts'
import { requireUser } from '../auth/http.ts'
import { accountRow, getBalance, getReadiness } from './service.ts'
import { startTopup, startWithdrawal } from './flows.ts'
import { ckb } from './rates.ts'

const idemKey = z.string().min(8).max(100)

function eventView(e: typeof walletEvents.$inferSelect) {
  const failure = e.status === 'failed' ? { code: e.failureCode, message: e.kind === 'topup' ? 'We could not add money right now. Nothing was charged. Please try again.' : 'We could not complete this withdrawal. Your balance is unchanged.' } : null
  return {
    id: e.id, kind: e.kind, amount: e.amount, currency: e.currency, status: e.status, stage: e.stage, mock: e.mock,
    payment_reference: e.kind === 'withdrawal' && e.status === 'done' ? e.paymentHash : null, phone_masked: e.phoneMasked,
    rate_snapshot: e.rateSnapshot, created_at: e.createdAt, completed_at: e.completedAt, failure,
  }
}

export async function walletRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>()

  r.get('/app/money/rates', async (_req, reply) => {
    const c = config()
    reply.header('cache-control', 'public, max-age=60')
    return { network: c.DAKIKA_ENV === 'mainnet' ? 'mainnet' : 'testnet', base_currency: 'CKB', usd_per_ckb: c.DEMO_USD_PER_CKB, kes_per_usd: c.DEMO_KES_PER_USD, label: 'Demo rate', learn_more_url: '/demo-status', rusd_enabled: c.RUSD_ENABLED }
  })

  r.get('/app/payment-account', async (req) => {
    const u = await requireUser(req)
    const row = await accountRow(u.id)
    const readiness = u.role === 'tutor' ? await getReadiness(u.id) : null
    return { id: row?.id ?? null, role: u.role, status: row?.status ?? 'provisioning', readiness }
  })

  r.get('/app/wallet', async (req) => {
    const u = await requireUser(req, ['tutor', 'student'])
    const c = config()
    const b = await getBalance(u.id)
    const [pending] = await db().select().from(walletEvents).where(and(eq(walletEvents.userId, u.id), eq(walletEvents.status, 'pending'), inArray(walletEvents.kind, ['topup', 'withdrawal']))).limit(1)
    const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0)
    const todays = u.role === 'student' ? (await db().select({ id: walletEvents.id, status: walletEvents.status, at: walletEvents.createdAt }).from(walletEvents).where(and(eq(walletEvents.userId, u.id), eq(walletEvents.kind, 'topup')))).filter((x) => x.at >= dayStart && x.status !== 'failed').length : 0
    return {
      role: u.role, available: b.available, held: u.role === 'student' ? b.held : 0n, currency: b.currency, as_of: b.asOf, live: b.live, testnet: true,
      limits: u.role === 'student' ? { topup_min: ckb(c.MIN_CHANNEL_CKB), topup_max: ckb(c.TOPUP_MAX_CKB), topups_left_today: Math.max(0, c.TOPUP_MAX_PER_DAY - todays) } : null,
      pending: pending ? { id: pending.id, kind: pending.kind, stage: pending.stage } : null,
    }
  })

  r.get('/app/wallet/events', { schema: { querystring: z.object({ limit: z.coerce.number().int().min(1).max(100).default(20), starting_after: idSchema('wev').optional() }) } }, async (req) => {
    const u = await requireUser(req, ['tutor', 'student'])
    let before: Date | undefined
    if (req.query.starting_after) {
      const [cur] = await db().select({ at: walletEvents.createdAt }).from(walletEvents).where(and(eq(walletEvents.id, req.query.starting_after), eq(walletEvents.userId, u.id)))
      before = cur?.at
    }
    const rows = await db().select().from(walletEvents)
      .where(and(eq(walletEvents.userId, u.id), inArray(walletEvents.kind, ['topup', 'withdrawal']), before ? lt(walletEvents.createdAt, before) : undefined))
      .orderBy(desc(walletEvents.createdAt)).limit(req.query.limit + 1)
    const data = rows.slice(0, req.query.limit).map(eventView)
    return { data, has_more: rows.length > req.query.limit, next_cursor: rows.length > req.query.limit ? data.at(-1)!.id : null }
  })

  r.post('/app/wallet/topups', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: { body: z.object({ amount: shannonsSchema }).strict(), headers: z.object({ 'idempotency-key': idemKey }) },
  }, async (req, reply) => {
    const u = await requireUser(req)
    if (u.role !== 'student') throw new AppError('permission', 'wrong_role')
    const ev = await startTopup(u.id, req.body.amount, req.headers['idempotency-key'], u.isDemo)
    return reply.status(202).send({ id: ev.id, status: ev.status, stage: ev.stage })
  })

  r.post('/app/wallet/withdrawals', {
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    schema: { body: z.object({ amount: z.union([z.literal('all'), shannonsSchema]), phone: z.string().max(20) }).strict(), headers: z.object({ 'idempotency-key': idemKey }) },
  }, async (req, reply) => {
    const u = await requireUser(req)
    if (u.role !== 'tutor') throw new AppError('permission', 'wrong_role')
    const ev = await startWithdrawal(u.id, req.body.amount, req.body.phone, req.headers['idempotency-key'])
    return reply.status(202).send({ id: ev.id, status: ev.status, stage: ev.stage })
  })

  for (const kind of ['topups', 'withdrawals'] as const) {
    r.get(`/app/wallet/${kind}/:id`, { schema: { params: z.object({ id: idSchema('wev') }) } }, async (req) => {
      const u = await requireUser(req)
      const [ev] = await db().select().from(walletEvents).where(and(eq(walletEvents.id, req.params.id), eq(walletEvents.userId, u.id)))
      if (!ev || ev.kind !== (kind === 'topups' ? 'topup' : 'withdrawal')) throw new AppError('not_found', 'resource_not_found')
      return eventView(ev)
    })
  }
}
