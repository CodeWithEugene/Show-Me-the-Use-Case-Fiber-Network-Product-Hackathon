import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { idSchema } from '../shared/ids.ts'
import { requireUser } from '../auth/http.ts'
import * as r from './service.ts'

export async function receiptRoutes(app: FastifyInstance): Promise<void> {
  const a = app.withTypeProvider<ZodTypeProvider>()
  a.get('/app/sessions/:id/receipt', { schema: { params: z.object({ id: idSchema('ses') }) } }, async (req, reply) => {
    const rc = await r.sessionReceipt(req.params.id, await requireUser(req))
    reply.header('cache-control', rc.state === 'final' ? 'private, max-age=60' : 'private, no-store')
    return rc
  })
  a.get('/app/receipts', {
    schema: { querystring: z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), with: idSchema('usr').optional(), outcome: z.enum(['completed', 'ended_early', 'abandoned', 'student_no_show', 'tutor_no_show', 'missed', 'cancelled']).optional(), type: z.enum(['booked', 'walk_in']).optional(), limit: z.coerce.number().int().min(1).max(50).default(20) }) },
  }, async (req) => r.history(await requireUser(req, ['tutor', 'student']), req.query))
  a.post('/app/receipts/:id/verify', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } }, schema: { params: z.object({ id: idSchema('ses') }), body: z.object({ payment_reference: z.string().max(80) }).strict() } },
    async (req) => r.verify(req.params.id, await requireUser(req), req.body.payment_reference))
  a.get('/app/tutor/earnings', { schema: { querystring: z.object({ weeks: z.coerce.number().int().min(1).max(52).default(12) }) } }, async (req) => r.earnings(await requireUser(req), req.query.weeks))
}
