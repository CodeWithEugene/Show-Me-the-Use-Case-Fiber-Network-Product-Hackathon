// Demo mode (013). Shared demo pairs, one tap sign in, and public proof of demo payments.
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { users } from '../auth/schema.ts'
import { tutorProfiles } from '../tutors/schema.ts'
import { sessions, ticks } from '../sessions/schema.ts'
import { config } from '../config.ts'
import { AppError } from '../shared/errors.ts'
import { newId } from '../shared/ids.ts'
import { audit } from '../ops/audit.ts'
import { publish } from '../events/bus.ts'
import { gateway, hubAccount, type Hex32 } from '../fiber/index.ts'
import { accountRow } from '../wallet/service.ts'
import { usdToShannons } from '../wallet/rates.ts'
import { createSession } from '../auth/service.ts'
import { DEFAULT_AVAILABILITY } from '../tutors/validate.ts'

export const SEED = [
  { tutor: 'Amina (demo tutor)', slug: 'demo-amina', subjects: ['Mathematics', 'Physics'], bio: 'KCSE maths and physics. This is a shared demo account.', student: 'Brian (demo student)' },
  { tutor: 'Wanjiru (demo tutor)', slug: 'demo-wanjiru', subjects: ['English', 'Literature'], bio: 'Essay writing and set books. This is a shared demo account.', student: 'Kofi (demo student)' },
  { tutor: 'Otieno (demo tutor)', slug: 'demo-otieno', subjects: ['Chemistry'], bio: 'Form 3 and 4 chemistry. This is a shared demo account.', student: 'Zawadi (demo student)' },
]
export const demoEmail = (role: 'tutor' | 'student', n: number) => `${role}${n}@${config().DEMO_EMAIL_DOMAIN}`
const seed = (n: number) => SEED[(n - 1) % SEED.length]!

function assertEnabled() { if (!config().DEMO_MODE_ENABLED) throw new AppError('not_found', 'demo_disabled') }

/** Provisioning only (FR-001). Creates the account with the demo marker, or returns the existing one. */
export async function ensureDemoUser(role: 'tutor' | 'student', n: number): Promise<string> {
  const email = demoEmail(role, n)
  const [u] = await db().select().from(users).where(eq(users.email, email))
  if (u) return u.id
  return db().transaction(async (tx) => {
    const [created] = await tx.insert(users).values({
      id: newId('usr'), email, emailVerifiedAt: new Date(), role, displayName: role === 'tutor' ? seed(n).tutor : seed(n).student, displayCurrency: 'KES', isDemo: true,
    }).returning()
    await audit(tx, { actorType: 'system', action: 'demo.account_created', subjectId: created!.id })
    await publish(tx, { type: 'account.created', data: { user_id: created!.id, role } })
    return created!.id
  })
}

/** 005 upsertDemoProfile: a published demo profile at the demo rate, bypassing the demo edit lock for this system caller only. */
export async function upsertDemoProfile(userId: string, n: number): Promise<void> {
  const s = seed(n)
  const values = {
    status: 'published' as const, displayName: s.tutor, subjects: s.subjects, ratePerMinute: usdToShannons(config().DEMO_TUTOR_RATE_USD_PER_MINUTE), bio: s.bio,
    languages: ['English', 'Kiswahili'], timeZone: 'Africa/Nairobi', slug: s.slug, bookingsOpen: true, availability: DEFAULT_AVAILABILITY_ALL_DAY, isDemo: true, wizardStep: 4, updatedAt: new Date(),
  }
  const [p] = await db().select().from(tutorProfiles).where(eq(tutorProfiles.userId, userId))
  if (p) await db().update(tutorProfiles).set({ ...values, version: p.version + 1 }).where(eq(tutorProfiles.id, p.id))
  else await db().insert(tutorProfiles).values({ id: newId('tut'), userId, publishedAt: new Date(), ...values })
}
// Demo tutors take bookings around the clock so judges in any time zone can try the booking path.
const DEFAULT_AVAILABILITY_ALL_DAY = { days: Object.fromEntries(Object.keys(DEFAULT_AVAILABILITY.days).map((d) => [d, [['00:00', '24:00']]])) }

const lastAssigned = new Map<number, number>()

export async function demoAccounts() {
  assertEnabled()
  const c = config()
  const pairs = []
  for (let n = 1; n <= c.DEMO_PAIRS; n++) {
    const [t] = await db().select().from(users).where(eq(users.email, demoEmail('tutor', n)))
    const [s] = await db().select().from(users).where(eq(users.email, demoEmail('student', n)))
    if (!t || !s) continue
    const [p] = await db().select().from(tutorProfiles).where(eq(tutorProfiles.userId, t.id))
    const [busy] = await db().select({ at: sessions.startedAt }).from(sessions).where(and(eq(sessions.tutorId, t.id), inArray(sessions.state, ['preflight', 'running', 'paused'])))
    pairs.push({
      pair: n, tutor: { id: t.id, display_name: t.displayName, email: t.email, subject: p?.subjects[0] ?? '', room_url: `${c.APP_URL}/r/${p?.slug}`, booking_url: `${c.APP_URL}/b/${p?.slug}`, rate: { amount: p?.ratePerMinute ?? 0n, currency: 'CKB' } },
      student: { id: s.id, display_name: s.displayName, email: s.email }, available: !busy, busy_since: busy?.at ?? null, suggested: false,
    })
  }
  const free = pairs.filter((p) => p.available).sort((a, b) => (lastAssigned.get(a.pair) ?? 0) - (lastAssigned.get(b.pair) ?? 0))[0]
  if (free) free.suggested = true
  return { pairs, signin_code: c.DEMO_SIGNIN_CODE, tick_seconds: c.DEMO_TICK_SECONDS, no_show_grace_minutes: c.DEMO_NO_SHOW_GRACE_MINUTES, earliest_booking_lead_minutes: 2 }
}

export async function demoSignin(pair: number, role: 'tutor' | 'student', requestId: string) {
  assertEnabled()
  if (pair < 1 || pair > config().DEMO_PAIRS) throw new AppError('invalid_request', 'parameter_invalid', undefined, { param: 'pair' })
  const [u] = await db().select().from(users).where(and(eq(users.email, demoEmail(role, pair)), eq(users.isDemo, true)))
  if (!u) throw new AppError('invalid_request', 'parameter_invalid', undefined, { param: 'pair' })
  lastAssigned.set(pair, Date.now())
  await audit(db(), { actorType: 'user', actorId: u.id, action: 'demo.signin', subjectId: u.id, requestId })
  const session = await createSession(u, true)
  const slug = seed(pair).slug
  return { session, body: { user: { id: u.id, role: u.role, display_name: u.displayName }, redirect: role === 'tutor' ? '/tutor' : `/r/${slug}` } }
}

/** The most recent paid minutes whose tutor is a demo account. Pilot references never appear (DR-048). */
export async function demoPayments(limit: number) {
  const rows = await db().select({ hash: ticks.paymentHash, amount: ticks.amount, fee: ticks.fee, seq: ticks.seq, paidAt: ticks.paidAt }).from(ticks)
    .innerJoin(sessions, eq(sessions.id, ticks.sessionId)).innerJoin(users, eq(users.id, sessions.tutorId))
    .where(and(eq(ticks.status, 'paid'), eq(users.isDemo, true))).orderBy(desc(ticks.paidAt)).limit(limit + 1)
  return { object: 'list', data: rows.slice(0, limit).map((r) => ({ payment_reference: r.hash, amount: r.amount, fee: r.fee, currency: 'CKB', minute: r.seq, paid_at: r.paidAt, source: 'demo' })), has_more: rows.length > limit }
}

const checks = new Map<string, { at: number; body: Record<string, unknown> }>()
export async function checkDemoPayment(ref: string) {
  if (!/^0x[0-9a-f]{64}$/.test(ref)) throw new AppError('invalid_request', 'payment_reference_invalid')
  const hit = checks.get(ref)
  if (hit && Date.now() - hit.at < 30_000) return hit.body
  const [row] = await db().select({ amount: ticks.amount, tutorId: sessions.tutorId }).from(ticks).innerJoin(sessions, eq(sessions.id, ticks.sessionId)).innerJoin(users, eq(users.id, sessions.tutorId))
    .where(and(eq(ticks.paymentHash, ref), eq(users.isDemo, true)))
  if (!row) throw new AppError('not_found', 'payment_reference_not_in_demo')
  const acct = await accountRow(row.tutorId)
  const st = await gateway.invoiceStatus(acct!.id, ref as Hex32).catch(() => { throw new AppError('fiber_unavailable', 'unreachable') })
  const body = { payment_reference: ref, status: st === 'Paid' ? 'paid' : st === 'Cancelled' ? 'cancelled' : st === 'Expired' ? 'expired' : 'pending', amount: row.amount, currency: 'CKB', checked_at: new Date(), checked_with: 'tutor_payment_account' }
  checks.set(ref, { at: Date.now(), body })
  return body
}

let snap: { at: number; body: Record<string, unknown> } | null = null
export async function snapshot() {
  if (snap && Date.now() - snap.at < 60_000) return snap.body
  const c = config()
  const hub = await hubAccount().catch(() => null)
  const info = hub ? await gateway.nodeInfo(hub.id).catch(() => null) : null
  const stats = async (demo: boolean) => {
    const r = await db().execute<{ paid: string; failed: string; p50: number | null; sessions: string }>(sql`
      select count(*) filter (where t.status = 'paid')::text paid, count(*) filter (where t.status = 'failed')::text failed,
        percentile_cont(0.5) within group (order by t.latency_ms) filter (where t.status = 'paid') p50, count(distinct s.id)::text sessions
      from ticks t join sessions s on s.id = t.session_id where s.demo = ${demo} and t.created_at > now() - interval '7 days'`)
    const x = r.rows[0]!, paid = Number(x.paid), failed = Number(x.failed)
    return { paid_session_minutes: paid, tick_success_rate: paid + failed ? paid / (paid + failed) : null, payment_latency_seconds_p50: x.p50 === null ? null : Number(x.p50) / 1000, sessions: Number(x.sessions) }
  }
  const body = {
    computed_at: new Date(), network: c.DAKIKA_ENV === 'mainnet' ? 'mainnet' : 'testnet',
    fiber: { expected_version: c.FIBER_VERSION, hub_version: info?.version ?? null, hub_pubkey: hub?.pubkey ?? null },
    last_7d: { pilot: await stats(false), demo: await stats(true) },
  }
  snap = { at: Date.now(), body }
  return body
}
