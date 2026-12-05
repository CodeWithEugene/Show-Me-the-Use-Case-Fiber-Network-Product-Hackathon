// Email code sign in (004). Codes are HMACs at rest, never logged, throttled per email and per network address.
import { and, eq, isNull, gt, desc } from 'drizzle-orm'
import { randomInt, randomBytes } from 'node:crypto'
import { db, type Tx } from '../db/client.ts'
import { users, signInCodes, signInThrottles, authSessions } from './schema.ts'
import { config } from '../config.ts'
import { newId } from '../shared/ids.ts'
import { AppError } from '../shared/errors.ts'
import { defaultDisplayCurrency } from '../shared/money-display.ts'
import { hmac, sha256, safeEqual } from '../platform/crypto.ts'
import { sendEmail } from '../notifications/email.ts'
import { publish } from '../events/bus.ts'
import { audit } from '../ops/audit.ts'

export type User = typeof users.$inferSelect
export type Role = 'tutor' | 'student' | 'operator'

const MIN = 60_000
export const normalizeEmail = (e: string) => e.trim().toLowerCase()
export const isDemoEmail = (email: string) => email.endsWith(`@${config().DEMO_EMAIL_DOMAIN}`)
const codeHmac = (email: string, code: string) => hmac(config().SESSION_SECRET, `sign_in:${email}:${code}`)

// Per network address limit. In memory is enough for one API process (shortcut: move to Postgres if we run two).
const ipHits = new Map<string, number[]>()
export function checkIpLimit(ip: string, now = Date.now()): void {
  const recent = (ipHits.get(ip) ?? []).filter((t) => t > now - 60 * MIN)
  if (recent.length >= config().SIGNIN_IP_MAX_REQUESTS_PER_HOUR) {
    throw new AppError('rate_limited', 'ip_rate_limited', undefined, { retryAfterSeconds: Math.ceil((recent[0]! + 60 * MIN - now) / 1000) })
  }
  recent.push(now)
  ipHits.set(ip, recent)
}

async function lockThrottle(tx: Tx, email: string) {
  await tx.insert(signInThrottles).values({ email }).onConflictDoNothing()
  const [t] = await tx.select().from(signInThrottles).where(eq(signInThrottles.email, email)).for('update')
  return t!
}

export async function startSignIn(rawEmail: string, now = new Date()): Promise<{ email: string; resend_available_at: string; expires_in_seconds: number }> {
  const c = config()
  const email = normalizeEmail(rawEmail)
  const demo = c.DEMO_MODE_ENABLED && isDemoEmail(email)
  const code = demo ? c.DEMO_SIGNIN_CODE! : String(randomInt(0, 1_000_000)).padStart(6, '0')
  const result = await db().transaction(async (tx) => {
    const t = await lockThrottle(tx, email)
    if (t.lockedUntil && t.lockedUntil > now) {
      throw new AppError('rate_limited', 'email_locked', undefined, { retryAfterSeconds: Math.ceil((t.lockedUntil.getTime() - now.getTime()) / 1000) })
    }
    const window = t.requestTimes.filter((d) => d.getTime() > now.getTime() - c.SIGNIN_CODE_REQUEST_WINDOW_MINUTES * MIN)
    const last = window.at(-1)
    if (!demo && last && now.getTime() - last.getTime() < c.SIGNIN_RESEND_COOLDOWN_SECONDS * 1000) {
      throw new AppError('rate_limited', 'resend_too_soon', undefined, { retryAfterSeconds: Math.ceil((last.getTime() + c.SIGNIN_RESEND_COOLDOWN_SECONDS * 1000 - now.getTime()) / 1000) })
    }
    if (!demo && window.length >= c.SIGNIN_CODE_MAX_REQUESTS) {
      throw new AppError('rate_limited', 'code_requests_exceeded', undefined, { retryAfterSeconds: Math.ceil((window[0]!.getTime() + c.SIGNIN_CODE_REQUEST_WINDOW_MINUTES * MIN - now.getTime()) / 1000) })
    }
    await tx.update(signInThrottles).set({ requestTimes: [...window, now].slice(-c.SIGNIN_CODE_MAX_REQUESTS), updatedAt: now }).where(eq(signInThrottles.email, email))
    // A new code supersedes the previous ones.
    await tx.update(signInCodes).set({ consumedAt: now, consumedReason: 'superseded' }).where(and(eq(signInCodes.email, email), isNull(signInCodes.consumedAt)))
    const [u] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email))
    await tx.insert(signInCodes).values({ id: newId('sic'), email, userId: u?.id ?? null, codeHmac: codeHmac(email, code), expiresAt: new Date(now.getTime() + c.SIGNIN_CODE_TTL_MINUTES * MIN) })
    return { email, resend_available_at: new Date(now.getTime() + c.SIGNIN_RESEND_COOLDOWN_SECONDS * 1000).toISOString(), expires_in_seconds: c.SIGNIN_CODE_TTL_MINUTES * 60 }
  })
  if (!demo) {
    await sendEmail({
      to: email, template: 'sign_in_code', subject: `${code} is your Dakika code`,
      text: `Your Dakika sign in code is ${code}.\n\nIt works for ${c.SIGNIN_CODE_TTL_MINUTES} minutes. If you did not ask for it, you can ignore this email.`,
    })
  }
  return result
}

export type VerifyResult =
  | { status: 'signed_in'; user: User; token: string; expiresAt: Date }
  | { status: 'needs_signup'; signup_token: string; expires_in_seconds: number }

export async function verifyCode(rawEmail: string, rawCode: string, sharedDevice: boolean, now = new Date()): Promise<VerifyResult> {
  const c = config()
  const email = normalizeEmail(rawEmail)
  const code = rawCode.replace(/\D/g, '')
  const outcome = await db().transaction(async (tx) => {
    const t = await lockThrottle(tx, email)
    if (t.lockedUntil && t.lockedUntil > now) return { kind: 'locked' as const, until: t.lockedUntil }
    const open = await tx.select().from(signInCodes).where(and(eq(signInCodes.email, email), isNull(signInCodes.consumedAt))).orderBy(desc(signInCodes.createdAt))
    const match = open.find((r) => safeEqual(r.codeHmac, codeHmac(email, code)))
    if (match && match.expiresAt > now) {
      await tx.update(signInCodes).set({ consumedAt: now, consumedReason: 'used' }).where(eq(signInCodes.id, match.id))
      await tx.update(signInThrottles).set({ failedAttempts: 0, lockedUntil: null, updatedAt: now }).where(eq(signInThrottles.email, email))
      return { kind: 'ok' as const }
    }
    const failed = t.failedAttempts + 1
    if (failed >= c.SIGNIN_MAX_FAILED_ATTEMPTS) {
      const until = new Date(now.getTime() + c.SIGNIN_LOCKOUT_MINUTES * MIN)
      await tx.update(signInThrottles).set({ failedAttempts: 0, lockedUntil: until, updatedAt: now }).where(eq(signInThrottles.email, email))
      await tx.update(signInCodes).set({ consumedAt: now, consumedReason: 'locked_out' }).where(and(eq(signInCodes.email, email), isNull(signInCodes.consumedAt)))
      return { kind: 'locked' as const, until }
    }
    await tx.update(signInThrottles).set({ failedAttempts: failed, updatedAt: now }).where(eq(signInThrottles.email, email))
    return { kind: match ? 'expired' as const : 'invalid' as const, remaining: c.SIGNIN_MAX_FAILED_ATTEMPTS - failed }
  })
  if (outcome.kind === 'locked') throw new AppError('rate_limited', 'email_locked', undefined, { retryAfterSeconds: Math.ceil((outcome.until.getTime() - now.getTime()) / 1000) })
  if (outcome.kind === 'expired') throw new AppError('invalid_request', 'code_expired', undefined, { details: { attempts_remaining: outcome.remaining } })
  if (outcome.kind === 'invalid') throw new AppError('invalid_request', 'code_invalid', undefined, { details: { attempts_remaining: outcome.remaining } })

  const [user] = await db().select().from(users).where(eq(users.email, email))
  if (user) {
    if (user.status === 'suspended') throw new AppError('permission', 'account_suspended')
    const s = await createSession(user, sharedDevice, now)
    return { status: 'signed_in', user, ...s }
  }
  return { status: 'needs_signup', signup_token: signSignupToken(email, now), expires_in_seconds: c.SIGNUP_TOKEN_TTL_MINUTES * 60 }
}

// Signup token: base64url(email|expiry) plus an HMAC, so no table is needed for the 15 minute gap.
function signSignupToken(email: string, now: Date): string {
  const body = Buffer.from(`${email}|${now.getTime() + config().SIGNUP_TOKEN_TTL_MINUTES * MIN}`).toString('base64url')
  return `${body}.${hmac(config().SESSION_SECRET, `signup:${body}`).toString('base64url')}`
}
function readSignupToken(token: string, now: Date): string {
  const [body, mac] = token.split('.')
  if (!body || !mac || !safeEqual(Buffer.from(mac, 'base64url'), hmac(config().SESSION_SECRET, `signup:${body}`))) throw new AppError('invalid_request', 'signup_token_invalid')
  const [email, exp] = Buffer.from(body, 'base64url').toString().split('|')
  if (!email || Number(exp) < now.getTime()) throw new AppError('invalid_request', 'signup_token_invalid')
  return email
}

export interface SignupInput {
  signup_token: string
  role: 'tutor' | 'student'
  display_name: string
  time_zone?: string | null
  pays_for_minor?: boolean
  learner_name?: string | null
  shared_device?: boolean
  agreement: { age_attestation: 'adult_18_plus'; agree_to_terms: true; versions: Record<string, string> }
}

const validZone = (z: string | null | undefined) => (z && Intl.supportedValuesOf('timeZone').includes(z) ? z : 'Africa/Nairobi')

export async function signup(input: SignupInput, requestId: string, now = new Date()): Promise<{ user: User; token: string; expiresAt: Date }> {
  const email = readSignupToken(input.signup_token, now)
  const name = input.display_name.trim()
  if (name.length < 1 || name.length > 60 || /[\u0000-\u001f<>]/.test(name)) throw new AppError('invalid_request', 'display_name_invalid', undefined, { param: 'display_name' })
  if (input.role === 'tutor' && (input.pays_for_minor || input.learner_name)) throw new AppError('invalid_request', 'learner_fields_not_allowed')
  const learner = input.pays_for_minor ? (input.learner_name ?? '').trim() : null
  if (learner !== null && !/^\p{L}+(?:['-]\p{L}+)*$/u.test(learner)) throw new AppError('invalid_request', 'parameter_invalid', undefined, { param: 'learner_name' })
  // FR-001 (013): demo accounts are created only by the provisioning command.
  if (isDemoEmail(email)) throw new AppError('permission', 'demo_account_locked')
  const user = await db().transaction(async (tx) => {
    const [existing] = await tx.select().from(users).where(eq(users.email, email))
    if (existing) return existing // a concurrent signup won
    const [u] = await tx.insert(users).values({
      id: newId('usr'), email, emailVerifiedAt: now, role: input.role, displayName: name,
      displayCurrency: defaultDisplayCurrency({ role: input.role, timeZone: null }), timeZone: validZone(input.time_zone),
      paysForMinor: !!input.pays_for_minor, learnerName: learner, isDemo: false,
    }).returning()
    // 014 policy acceptance, recorded as evidence in the append only audit log.
    await audit(tx, { actorType: 'user', actorId: u!.id, action: 'policy.accepted', subjectId: u!.id, detail: { versions: input.agreement.versions, age: input.agreement.age_attestation }, requestId })
    await publish(tx, { type: 'account.created', data: { user_id: u!.id, role: u!.role }, correlationId: requestId })
    return u!
  })
  return { user, ...(await createSession(user, !!input.shared_device, now)) }
}

export async function createSession(user: User, sharedDevice: boolean, now = new Date()): Promise<{ token: string; expiresAt: Date }> {
  const c = config()
  const token = randomBytes(32).toString('base64url')
  const hours = user.role === 'operator' ? c.OPERATOR_SESSION_HOURS : sharedDevice ? c.SHARED_DEVICE_SESSION_HOURS : c.AUTH_SESSION_MAX_DAYS * 24
  const expiresAt = new Date(now.getTime() + hours * 60 * MIN)
  const idle = new Date(Math.min(expiresAt.getTime(), now.getTime() + c.AUTH_SESSION_IDLE_DAYS * 24 * 60 * MIN))
  await db().insert(authSessions).values({ id: newId('aus'), tokenHash: sha256(token), userId: user.id, sharedDevice, idleExpiresAt: idle, expiresAt })
  await db().update(users).set({ lastSignedInAt: now }).where(eq(users.id, user.id))
  return { token, expiresAt }
}

export async function userForToken(token: string, now = new Date()): Promise<User | null> {
  const [row] = await db().select({ s: authSessions, u: users }).from(authSessions).innerJoin(users, eq(users.id, authSessions.userId))
    .where(and(eq(authSessions.tokenHash, sha256(token)), isNull(authSessions.revokedAt), gt(authSessions.idleExpiresAt, now), gt(authSessions.expiresAt, now)))
  if (!row || row.u.status === 'deleted' || row.u.status === 'suspended') return null
  if (now.getTime() - row.s.lastSeenAt.getTime() > MIN) {
    const c = config()
    const idle = new Date(Math.min(row.s.expiresAt.getTime(), now.getTime() + c.AUTH_SESSION_IDLE_DAYS * 24 * 60 * MIN))
    await db().update(authSessions).set({ lastSeenAt: now, idleExpiresAt: idle }).where(eq(authSessions.id, row.s.id))
  }
  return row.u
}

export async function revokeToken(token: string, reason = 'sign_out'): Promise<void> {
  await db().update(authSessions).set({ revokedAt: new Date(), revokeReason: reason }).where(and(eq(authSessions.tokenHash, sha256(token)), isNull(authSessions.revokedAt)))
}

export async function revokeAll(userId: string): Promise<void> {
  await db().update(authSessions).set({ revokedAt: new Date(), revokeReason: 'sign_out_everywhere' }).where(and(eq(authSessions.userId, userId), isNull(authSessions.revokedAt)))
}

export async function getUser(id: string): Promise<User | null> {
  const [u] = await db().select().from(users).where(eq(users.id, id))
  return u ?? null
}

export async function updateSettings(userId: string, patch: { display_name?: string; display_currency?: 'USD' | 'KES'; time_zone?: string }): Promise<User> {
  const set: Partial<typeof users.$inferInsert> = { updatedAt: new Date() }
  if (patch.display_name !== undefined) {
    const n = patch.display_name.trim()
    if (n.length < 1 || n.length > 60) throw new AppError('invalid_request', 'display_name_invalid', undefined, { param: 'display_name' })
    set.displayName = n
  }
  if (patch.display_currency) set.displayCurrency = patch.display_currency
  if (patch.time_zone) set.timeZone = validZone(patch.time_zone)
  const [u] = await db().update(users).set(set).where(eq(users.id, userId)).returning()
  return u!
}

