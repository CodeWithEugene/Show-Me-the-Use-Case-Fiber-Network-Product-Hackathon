import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { AppError } from '../shared/errors.ts'
import { startSignIn, verifyCode, signup, revokeToken, revokeAll, updateSettings, checkIpLimit, type User } from './service.ts'
import { requireUser, setSessionCookie, clearSessionCookie, SESSION_COOKIE } from './http.ts'

const email = z.string().trim().max(254).refine((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s), { message: 'invalid email' })

export function meView(u: User) {
  return {
    id: u.id, email: u.email, role: u.role, status: u.status, display_name: u.displayName,
    display_currency: u.displayCurrency, time_zone: u.timeZone, language: u.language,
    pays_for_minor: u.paysForMinor, learner_name: u.learnerName, is_demo: u.isDemo, internal: u.internal,
  }
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>()

  r.post('/app/auth/start', { schema: { body: z.object({ email: z.string() }).strict() } }, async (req, reply) => {
    checkIpLimit(req.ip)
    const parsed = email.safeParse(req.body.email)
    if (!parsed.success) throw new AppError('invalid_request', 'invalid_email', undefined, { param: 'email' })
    return reply.status(202).send(await startSignIn(parsed.data))
  })

  r.post('/app/auth/verify', {
    schema: { body: z.object({ email: z.string(), code: z.string().max(20), shared_device: z.boolean().default(false) }).strict() },
  }, async (req, reply) => {
    checkIpLimit(req.ip)
    const res = await verifyCode(req.body.email, req.body.code, req.body.shared_device)
    if (res.status === 'signed_in') {
      setSessionCookie(reply, res.token, req.body.shared_device ? null : res.expiresAt)
      return { status: 'signed_in', user: { id: res.user.id, role: res.user.role, status: res.user.status } }
    }
    return res
  })

  r.post('/app/auth/signup', {
    schema: {
      body: z.object({
        signup_token: z.string().max(500),
        role: z.enum(['tutor', 'student']),
        display_name: z.string().max(200),
        time_zone: z.string().max(64).nullish(),
        pays_for_minor: z.boolean().default(false),
        learner_name: z.string().max(40).nullish(),
        shared_device: z.boolean().default(false),
        agreement: z.object({
          age_attestation: z.literal('adult_18_plus', { message: 'age attestation required' }),
          agree_to_terms: z.literal(true, { message: 'terms required' }),
          versions: z.record(z.string(), z.string()),
        }),
      }).strict(),
    },
  }, async (req, reply) => {
    checkIpLimit(req.ip)
    const res = await signup(req.body, req.id)
    setSessionCookie(reply, res.token, req.body.shared_device ? null : res.expiresAt)
    return reply.status(201).send({ status: 'signed_in', user: { id: res.user.id, role: res.user.role, status: res.user.status } })
  })

  r.post('/app/auth/signout', async (req, reply) => {
    const token = req.cookies[SESSION_COOKIE]
    if (token) await revokeToken(token)
    clearSessionCookie(reply)
    return reply.status(204).send()
  })

  r.post('/app/auth/signout-everywhere', async (req, reply) => {
    const u = await requireUser(req)
    if (u.isDemo) throw new AppError('permission', 'demo_account_restricted')
    await revokeAll(u.id)
    clearSessionCookie(reply)
    return reply.status(204).send()
  })

  r.get('/app/me', async (req) => meView(await requireUser(req)))

  r.patch('/app/me', {
    schema: { body: z.object({ display_name: z.string().max(200).optional(), display_currency: z.enum(['USD', 'KES']).optional(), time_zone: z.string().max(64).optional() }).strict() },
  }, async (req) => meView(await updateSettings((await requireUser(req)).id, req.body)))
}
