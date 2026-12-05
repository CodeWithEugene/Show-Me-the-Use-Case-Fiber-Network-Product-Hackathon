// 005 validation rules (data-model.md) and slug rules (research R-004, R-005, FR-016 to FR-020).
import { z } from 'zod'
import { AppError, type ErrorCode } from '../shared/errors.ts'
import { rateBounds } from '../wallet/rates.ts'

const bad = (code: ErrorCode, param: string, message?: string) => new AppError('invalid_request', code, message, { param })
const URLISH = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|org|net|io|co|ke|me|app|dev|top|xyz)\b)/i

export function validName(raw: string): string {
  const n = raw.trim()
  if (n.length < 2 || n.length > 40 || !/\p{L}/u.test(n) || /[<>]/.test(n) || URLISH.test(n) || /\b(dakika|support|admin|operator)\b/i.test(n)) throw bad('name_invalid', 'display_name')
  return n
}
export function validSubjects(list: string[]): string[] {
  const s = list.map((x) => x.trim())
  if (s.length < 1 || s.length > 3 || s.some((x) => x.length < 2 || x.length > 40)) throw bad('subjects_invalid', 'subjects')
  return s
}
export function validRate(rate: bigint): bigint {
  const { min, max } = rateBounds()
  if (rate < min || rate > max) throw bad('rate_out_of_range', 'rate_per_minute')
  return rate
}
export function validBio(bio: string | null): string | null {
  if (bio === null || bio.trim() === '') return null
  if (bio.length > 280) throw bad('bio_too_long', 'bio')
  if (URLISH.test(bio)) throw bad('bio_has_link', 'bio')
  return bio
}
export function validLanguages(l: string[]): string[] {
  if (l.length > 5 || l.some((x) => x.trim().length < 2 || x.length > 40)) throw bad('languages_invalid', 'languages')
  return l.map((x) => x.trim())
}
const zones = new Set(Intl.supportedValuesOf('timeZone'))
export function validTimeZone(tz: string): string {
  if (!zones.has(tz) && tz !== 'UTC') throw bad('time_zone_invalid', 'time_zone')
  return tz
}

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/)
export const availabilitySchema = z.object({ days: z.object(Object.fromEntries(DAYS.map((d) => [d, z.array(z.tuple([hhmm, hhmm])).max(3)])) as Record<typeof DAYS[number], z.ZodArray<z.ZodTuple<[typeof hhmm, typeof hhmm]>>>) })
export type Availability = z.infer<typeof availabilitySchema>
export const DEFAULT_AVAILABILITY: Availability = { days: Object.fromEntries(DAYS.map((d) => [d, [['07:00', '22:00']]])) as Availability['days'] }
export function validAvailability(a: unknown): Availability {
  const r = availabilitySchema.safeParse(a)
  if (!r.success) throw bad('availability_invalid', 'availability')
  for (const d of DAYS) {
    const ranges = [...r.data.days[d]].sort((x, y) => x[0].localeCompare(y[0]))
    for (let i = 0; i < ranges.length; i++) {
      if (ranges[i]![0] >= ranges[i]![1]) throw bad('availability_invalid', 'availability')
      if (i > 0 && ranges[i]![0] < ranges[i - 1]![1]) throw bad('availability_invalid', 'availability')
    }
  }
  return r.data
}

// Slugs
export const SLUG_PATTERN = /^[a-z](?:[a-z0-9]|-(?=[a-z0-9])){2,29}$/
const RESERVED = new Set([
  'dakika', 'admin', 'support', 'operator', 'staff', 'official', 'help', 'api', 'www', 'mail', 'demo', 'test', 'null', 'undefined',
  // top level client route segments
  'r', 'b', 's', 'signin', 'signup', 'signout', 'tutor', 'tutors', 'student', 'wallet', 'bookings', 'receipts', 'ops', 'demo-status',
  'settings', 'og', 'about', 'privacy', 'terms', 'embed', 'developers', 'account', 'app', 'auth', 'health', 'status', 'pricing', 'legal', 'docs',
])
export const isReserved = (s: string) => RESERVED.has(s.toLowerCase())
export function slugCheck(s: string): 'invalid_format' | 'reserved' | null {
  if (!SLUG_PATTERN.test(s)) return 'invalid_format'
  return isReserved(s) ? 'reserved' : null
}
/** Base slug from a display name. Falls back to tutor plus 6 random characters. */
export function slugFromName(name: string): string {
  const s = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^[-0-9]+/, '').slice(0, 30).replace(/-+$/, '')
  return slugCheck(s) === null ? s : randomSlug()
}
export function randomSlug(): string {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return 'tutor-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => abc[b % 36]).join('')
}
