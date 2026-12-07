import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { idSchema } from '../shared/ids.ts'
import { shannonsSchema } from '../shared/money.ts'
import { requireUser, currentUser } from '../auth/http.ts'
import * as b from './service.ts'

const bid = { params: z.object({ id: idSchema('bkg') }) }

export async function bookingRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>()

  r.get('/app/booking-pages/:slug', {
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
    schema: { params: z.object({ slug: z.string().max(60) }), querystring: z.object({ duration_minutes: z.coerce.number().int().default(45) }) },
  }, async (req, reply) => {
    reply.header('cache-control', 'private, max-age=0')
    return b.bookingPage(req.params.slug, req.query.duration_minutes, await currentUser(req))
  })

  r.post('/app/bookings', {
    config: { rateLimit: { max: 10, timeWindow: '10 minutes' } },
    schema: { body: z.object({ tutor_slug: z.string().max(60), start_at: z.string().max(40), duration_minutes: z.number().int(), expected_deposit: shannonsSchema, pay_from: z.enum(['dakika', 'own_node']).optional() }).strict() },
  }, async (req, reply) => {
    const res = await b.createBooking(await requireUser(req), req.body)
    return reply.status(res.created ? 202 : 200).send(res.view)
  })

  r.get('/app/bookings', { schema: { querystring: z.object({ scope: z.enum(['upcoming', 'past']).default('upcoming'), limit: z.coerce.number().int().min(1).max(50).default(20), starting_after: idSchema('bkg').optional() }) } },
    async (req) => b.listBookings(await requireUser(req, ['tutor', 'student']), req.query.scope, req.query.limit, req.query.starting_after))

  r.get('/app/bookings/:id', { schema: bid }, async (req) => b.bookingView(req.params.id, (await requireUser(req)).id))

  r.post('/app/bookings/:id/cancel', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } }, schema: { ...bid, body: z.object({ expected_outcome: z.enum(['returned', 'paid_to_tutor']) }).strict() } },
    async (req) => b.cancelBooking(await requireUser(req), req.params.id, req.body.expected_outcome))

  r.get('/app/bookings/:id/calendar.ics', { schema: bid }, async (req, reply) => {
    const v = await b.bookingView(req.params.id, (await requireUser(req)).id)
    reply.header('content-type', 'text/calendar; charset=utf-8').header('content-disposition', `attachment; filename="dakika-lesson-${new Date(v.start_at).toISOString().slice(0, 10)}.ics"`)
    return b.calendarIcs(v)
  })
}
