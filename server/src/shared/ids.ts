import { z } from 'zod'
import { AppError } from './errors.ts'

// The master map prefix registry (docs/specs/README.md), DR-001 and DR-004.
export const ID_PREFIXES = {
  usr: 'User', tut: 'Tutor profile', pac: 'Payment account', room: 'Room', ses: 'Session', tick: 'Tick',
  bkg: 'Booking', dep: 'Deposit', stm: 'Statement', ntf: 'Notification', key: 'API key record',
  whe: 'Webhook endpoint', evt: 'Webhook event', req: 'Request id', eml: 'Email message', pev: 'Presence event',
  wev: 'Wallet event', sln: 'Session link', whd: 'Webhook delivery', rpt: 'Abuse report', rrn: 'Reconciliation run',
  rci: 'Reconciliation issue', rsl: 'Receipt share link', aud: 'Audit log entry', opa: 'Operator action',
  alt: 'Alert', hck: 'Health check', drs: 'Demo reset', sic: 'Sign in code', aus: 'Auth session',
  adr: 'Account deletion request', dxr: 'Data export request', sup: 'Sign in throttle', pol: 'Policy document version',
  pla: 'Policy acceptance', cns: 'Consent record', rpe: 'Report event', ubk: 'User block', prq: 'Privacy request',
  anf: 'Analytics fact', wls: 'Waitlist signup', rsp: 'Research participant', rfl: 'Referral',
} as const

export type IdPrefix = keyof typeof ID_PREFIXES
export type Id<P extends IdPrefix> = `${P}_${string}`

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

export function newId<P extends IdPrefix>(prefix: P): Id<P> {
  let out = ''
  const buf = new Uint8Array(1)
  while (out.length < 22) {
    crypto.getRandomValues(buf)
    if (buf[0]! < 248) out += ALPHABET[buf[0]! % 62] // rejection sampling keeps it uniform
  }
  return `${prefix}_${out}` as Id<P>
}

export function isId<P extends IdPrefix>(prefix: P, value: unknown): value is Id<P> {
  return typeof value === 'string' && new RegExp(`^${prefix}_[0-9A-Za-z]{22}$`).test(value)
}

export function parseId<P extends IdPrefix>(prefix: P, value: unknown, param?: string): Id<P> {
  if (!isId(prefix, value)) throw new AppError('invalid_request', 'id_invalid', undefined, param ? { param } : undefined)
  return value
}

export function idSchema<P extends IdPrefix>(prefix: P) {
  return z.string().regex(new RegExp(`^${prefix}_[0-9A-Za-z]{22}$`)) as unknown as z.ZodType<Id<P>>
}
