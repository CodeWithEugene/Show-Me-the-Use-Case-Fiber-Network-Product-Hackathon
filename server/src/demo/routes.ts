import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { setSessionCookie } from '../auth/http.ts'
import * as d from './service.ts'

export async function demoRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>()
  r.get('/app/demo/accounts', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (_req, reply) => { reply.header('cache-control', 'no-store'); return d.demoAccounts() })
  r.post('/app/demo/signin', { config: { rateLimit: { max: 40, timeWindow: '1 minute' } }, schema: { body: z.object({ pair: z.number().int(), role: z.enum(['tutor', 'student']), frame: z.boolean().optional() }).strict() } }, async (req, reply) => {
    const res = await d.demoSignin(req.body.pair, req.body.role, req.id)
    // frame: the side by side demo keeps the session in the frame, not in the browser's cookie.
    if (req.body.frame) return { ...res.body, demo_session: res.session.token }
    setSessionCookie(reply, res.session.token, null)
    return res.body
  })
  r.get('/app/demo/snapshot', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (_req, reply) => { reply.header('cache-control', 'public, max-age=60'); return d.snapshot() })
  r.get('/app/demo/payments', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } }, schema: { querystring: z.object({ limit: z.coerce.number().int().min(1).max(20).default(10) }) } }, async (req) => d.demoPayments(req.query.limit))
  r.get('/app/demo/payments/:ref', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } }, schema: { params: z.object({ ref: z.string().max(80) }) } }, async (req) => d.checkDemoPayment(req.params.ref))
}
