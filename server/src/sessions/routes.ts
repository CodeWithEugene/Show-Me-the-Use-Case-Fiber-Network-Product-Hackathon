import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { rooms } from './schema.ts'
import { AppError } from '../shared/errors.ts'
import { idSchema } from '../shared/ids.ts'
import { shannonsSchema } from '../shared/money.ts'
import { requireUser, currentUser } from '../auth/http.ts'
import * as s from './service.ts'
import { listSessionsForUser } from './service.ts'

const sid = { params: z.object({ id: idSchema('ses') }) }

export async function sessionRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>()

  r.get('/app/rooms/:slug', { schema: { params: z.object({ slug: z.string().max(60) }) } }, async (req) => s.roomView(req.params.slug, await currentUser(req)))

  r.put('/app/rooms/me', { schema: { body: z.object({ call_mode: z.enum(['own_call', 'embedded']) }).strict() } }, async (req) => {
    const u = await requireUser(req, ['tutor'])
    if (req.body.call_mode === 'embedded') throw new AppError('invalid_request', 'call_mode_unavailable')
    const [room] = await db().update(rooms).set({ callMode: 'own_call', updatedAt: new Date() }).where(eq(rooms.tutorId, u.id)).returning()
    if (!room) throw new AppError('not_found', 'room_not_found')
    return { room_id: room.id, call_mode: room.callMode }
  })

  r.get('/app/sessions', { schema: { querystring: z.object({ limit: z.coerce.number().int().min(1).max(50).default(20), starting_after: idSchema('ses').optional(), state: z.enum(['ended', 'live']).optional() }) } }, async (req) => {
    const u = await requireUser(req, ['tutor', 'student'])
    const data = await listSessionsForUser(u.id, { limit: req.query.limit + 1, startingAfter: req.query.starting_after, state: req.query.state })
    return { data: data.slice(0, req.query.limit), has_more: data.length > req.query.limit }
  })

  r.post('/app/sessions', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: { body: z.union([z.object({ room_slug: z.string().max(60), session_link: z.string().max(40).optional() }).strict(), z.object({ booking_id: idSchema('bkg') }).strict()]) },
  }, async (req, reply) => {
    const u = await requireUser(req)
    const res = await s.createSession(u, req.body as { room_slug?: string; booking_id?: string })
    return reply.status(res.created ? 201 : 200).send(res.view)
  })

  r.get('/app/sessions/:id', { schema: sid }, async (req) => s.getSession(req.params.id, await requireUser(req)))

  r.post('/app/sessions/:id/start', { config: { rateLimit: { max: 6, timeWindow: '1 minute' } }, schema: { ...sid, body: z.object({ cap_amount: shannonsSchema }).strict() } }, async (req, reply) => {
    const res = await s.startSession(req.params.id, await requireUser(req), req.body.cap_amount)
    return reply.status(res.status).send(res.view)
  })
  r.post('/app/sessions/:id/cap', { schema: { ...sid, body: z.object({ cap_amount: shannonsSchema }).strict() } }, async (req) => s.raiseCap(req.params.id, await requireUser(req), req.body.cap_amount))
  r.post('/app/sessions/:id/resume', { schema: sid }, async (req, reply) => reply.status(202).send(await s.resumeSession(req.params.id, await requireUser(req))))
  r.post('/app/sessions/:id/cap-decline', { schema: sid }, async (req) => s.capDecline(req.params.id, await requireUser(req)))
  r.post('/app/sessions/:id/end', { schema: sid }, async (req) => s.endSession(req.params.id, await requireUser(req)))
  r.get('/app/sessions/:id/call', { schema: sid }, async () => { throw new AppError('conflict', 'call_not_embedded') })
}
