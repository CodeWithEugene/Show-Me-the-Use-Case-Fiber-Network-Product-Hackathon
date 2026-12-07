// Request authentication helpers shared by every module's routes.
import type { FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../shared/errors.ts'
import { config } from '../config.ts'
import { userForToken, type User, type Role } from './service.ts'

export const SESSION_COOKIE = '__Secure-dakika_session'

declare module 'fastify' { interface FastifyRequest { user?: User | null } }

export const DEMO_SESSION_HEADER = 'x-dakika-demo-session'

/** The side by side demo holds one session per frame, so it cannot use the shared cookie. Demo accounts only. */
export async function demoFrameUser(token: string | undefined): Promise<User | null> {
  if (!token || !config().DEMO_MODE_ENABLED) return null
  const u = await userForToken(token)
  return u?.isDemo ? u : null
}

export async function currentUser(req: FastifyRequest): Promise<User | null> {
  if (req.user !== undefined) return req.user
  const frame = req.headers[DEMO_SESSION_HEADER]
  if (typeof frame === 'string') { req.user = await demoFrameUser(frame); return req.user }
  const token = req.cookies[SESSION_COOKIE]
  req.user = token ? await userForToken(token) : null
  return req.user
}

export async function requireUser(req: FastifyRequest, roles?: Role[]): Promise<User> {
  const u = await currentUser(req)
  if (!u) throw new AppError('authentication', 'not_signed_in')
  if (roles && !roles.includes(u.role)) throw new AppError('permission', roles.includes('operator') ? 'operator_required' : 'role_required')
  return u
}

function cookieDomain(): string | undefined {
  const host = new URL(config().APP_URL).hostname
  return host === 'localhost' || host === '127.0.0.1' ? undefined : host
}

export function setSessionCookie(reply: FastifyReply, token: string, expiresAt: Date | null): void {
  reply.setCookie(SESSION_COOKIE, token, {
    path: '/', httpOnly: true, secure: true, sameSite: 'lax', domain: cookieDomain(),
    ...(expiresAt ? { expires: expiresAt } : {}),
  })
}

export function clearSessionCookie(reply: FastifyReply): void {
  reply.clearCookie(SESSION_COOKIE, { path: '/', httpOnly: true, secure: true, sameSite: 'lax', domain: cookieDomain() })
}
