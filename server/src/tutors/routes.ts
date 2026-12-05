import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { AppError } from '../shared/errors.ts'
import { shannonsSchema } from '../shared/money.ts'
import { requireUser } from '../auth/http.ts'
import { getUser } from '../auth/service.ts'
import * as tutors from './service.ts'
import { config } from '../config.ts'
import { getReadiness, getBalance } from '../wallet/service.ts'
import { earnedBetween } from '../receipts/service.ts'
import { listUpcomingForTutor } from '../bookings/service.ts'
import { listSessionsForUser } from '../sessions/service.ts'

/** One failing source never fails the page (FR-037). */
const panel = async <T>(f: () => Promise<T>) => { try { return { status: 'ok' as const, data: await f() } } catch { return { status: 'error' as const, data: null } } }
function startOfLocalDay(tz: string, now = new Date()): Date {
  const local = new Date(now.toLocaleString('en-US', { timeZone: tz }))
  return new Date(now.getTime() - (local.getHours() * 3600 + local.getMinutes() * 60 + local.getSeconds()) * 1000 - local.getMilliseconds())
}

const patchBody = z.object({
  display_name: z.string().max(200), subjects: z.array(z.string().max(100)).max(10), rate_per_minute: shannonsSchema,
  rate_entry_unit: z.enum(['minute', 'hour']), display_currency: z.enum(['USD', 'KES']), bio: z.string().max(2000).nullable(),
  languages: z.array(z.string().max(100)).max(10), time_zone: z.string().max(64), bookings_open: z.boolean(), availability: z.unknown(),
  late_cancel_policy: z.enum(['deposit_to_tutor', 'refund']), wizard_step: z.number().int().min(1).max(4), expected_version: z.number().int(),
}).partial().strict()

export async function tutorRoutes(app: FastifyInstance): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>()
  const owner = async (userId: string) => {
    const p = await tutors.profileForUser(userId)
    if (!p) throw new AppError('not_found', 'no_profile')
    return p
  }

  r.get('/app/tutor/profile', async (req) => {
    const u = await requireUser(req, ['tutor'])
    return tutors.ownerView(await owner(u.id), u)
  })

  r.patch('/app/tutor/profile', { schema: { body: patchBody } }, async (req) => {
    const u = await requireUser(req, ['tutor'])
    const p = await tutors.patchProfile(u, req.body, req.id)
    return tutors.ownerView(p, (await getUser(u.id))!)
  })

  r.post('/app/tutor/profile/publish', async (req) => {
    const u = await requireUser(req, ['tutor'])
    return tutors.ownerView(await tutors.publish(u, req.id), u)
  })

  r.get('/app/tutor/slug-availability', {
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    schema: { querystring: z.object({ slug: z.string().max(60) }) },
  }, async (req) => {
    const u = await requireUser(req, ['tutor'])
    const p = await tutors.profileForUser(u.id)
    return tutors.slugAvailability(req.query.slug, p?.id)
  })

  r.put('/app/tutor/slug', { schema: { body: z.object({ slug: z.string().max(60), expected_version: z.number().int() }).strict() } }, async (req) => {
    const u = await requireUser(req, ['tutor'])
    return tutors.ownerView(await tutors.changeSlug(u, req.body.slug, req.body.expected_version), u)
  })

  r.get('/app/tutor/share-kit', async (req) => {
    const u = await requireUser(req, ['tutor'])
    return tutors.shareKit(await owner(u.id))
  })

  r.get('/app/tutor/home', async (req) => {
    const u = await requireUser(req, ['tutor'])
    const p = await tutors.profileForUser(u.id)
    const now = new Date(), from = startOfLocalDay(p?.timeZone ?? u.timeZone, now)
    const [readiness, balance, earned, upcoming, recent] = await Promise.all([
      panel(async () => { const r = await getReadiness(u.id); return { state: r.state, since: r.since } }),
      panel(async () => ({ withdrawable: (await getBalance(u.id)).available, currency: 'CKB' })),
      panel(async () => ({ amount: await earnedBetween(u.id, from, now), currency: 'CKB', from, to: now })),
      panel(() => listUpcomingForTutor(u.id, new Date(now.getTime() + config().BOOKING_MAX_LEAD_HOURS * 3_600_000))),
      panel(async () => (await listSessionsForUser(u.id, { limit: 5, state: 'ended' })).map((x) => ({ id: x.id, student_display_name: x.other_party, ended_at: x.ended_at, minutes_paid: x.minutes_paid, deposit_minutes: x.deposit_minutes, tutor_received: x.total_paid, receipt_url: `/receipts/${x.id}` }))),
    ])
    const links = p?.status === 'published' ? { room_url: `${config().APP_URL}/r/${p.slug}`, booking_url: `${config().APP_URL}/b/${p.slug}` } : null
    return { readiness, balance, earned_today: earned, upcoming_bookings: upcoming, recent_sessions: recent, links, profile_status: p?.status ?? null }
  })

  r.get('/app/tutors/:slug/public', {
    config: { rateLimit: { max: 120, timeWindow: '1 minute' } },
    schema: { params: z.object({ slug: z.string().max(60) }) },
  }, async (req, reply) => {
    const card = await tutors.getPublicCard(req.params.slug)
    reply.header('cache-control', 'public, max-age=30, stale-while-revalidate=300').header('x-robots-tag', 'noindex')
    return card
  })
}
