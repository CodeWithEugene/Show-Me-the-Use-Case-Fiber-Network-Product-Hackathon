// TutorService (005 contracts/internal-service.md). Other features read tutors only through here.
import { and, eq, ne, or, sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { tutorProfiles } from './schema.ts'
import { users } from '../auth/schema.ts'
import { AppError } from '../shared/errors.ts'
import { newId } from '../shared/ids.ts'
import { config } from '../config.ts'
import { audit } from '../ops/audit.ts'
import { getReadiness } from '../wallet/service.ts'
import { activateTutor } from '../wallet/flows.ts'
import { ensureRoom } from '../sessions/rooms.ts'
import { rateBounds } from '../wallet/rates.ts'
import { updateSettings, type User } from '../auth/service.ts'
import * as v from './validate.ts'

export type Profile = typeof tutorProfiles.$inferSelect

export interface ProfilePatch {
  display_name?: string; subjects?: string[]; rate_per_minute?: bigint; rate_entry_unit?: 'minute' | 'hour'
  display_currency?: 'USD' | 'KES'; bio?: string | null; languages?: string[]; time_zone?: string; bookings_open?: boolean
  availability?: unknown; late_cancel_policy?: 'deposit_to_tutor' | 'refund'; wizard_step?: number; expected_version?: number
}

export async function profileForUser(userId: string): Promise<Profile | null> {
  const [p] = await db().select().from(tutorProfiles).where(and(eq(tutorProfiles.userId, userId), ne(tutorProfiles.status, 'deleted')))
  return p ?? null
}

export const initials = (name: string | null) => (name ?? '').split(/\s+/).map((w) => w.match(/\p{L}/u)?.[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?'
const avatar = (p: Profile) => ({ kind: 'initials', initials: initials(p.displayName), seed: p.avatarSeed, url: null })
const links = (p: Profile) => p.status === 'published' && p.slug ? { room_url: `${config().APP_URL}/r/${p.slug}`, booking_url: `${config().APP_URL}/b/${p.slug}` } : null

export async function ownerView(p: Profile, user: User) {
  const r = await getReadiness(p.userId)
  const { min, max } = rateBounds()
  return {
    id: p.id, status: p.status, display_name: p.displayName, subjects: p.subjects, rate_per_minute: p.ratePerMinute, rate_entry_unit: p.rateEntryUnit,
    currency: 'CKB', display_currency: user.displayCurrency, bio: p.bio, languages: p.languages, time_zone: p.timeZone, avatar: avatar(p),
    slug: p.slug, slug_change_available: p.status === 'published' && !p.slugChangedAt, bookings_open: p.bookingsOpen,
    availability: p.availability ?? v.DEFAULT_AVAILABILITY, late_cancel_policy: p.lateCancelPolicy, is_demo: p.isDemo, wizard_step: p.wizardStep,
    version: p.version, readiness: { state: r.state, since: r.since }, rate_bounds: { min_per_minute: min, max_per_minute: max }, links: links(p),
  }
}

function assertNotDemo(user: User) {
  if (user.isDemo) throw new AppError('permission', 'demo_account_locked')
}

export async function patchProfile(user: User, patch: ProfilePatch, requestId?: string): Promise<Profile> {
  assertNotDemo(user)
  const set: Partial<Profile> = {}
  if (patch.display_name !== undefined) set.displayName = v.validName(patch.display_name)
  if (patch.subjects !== undefined) set.subjects = v.validSubjects(patch.subjects)
  if (patch.rate_per_minute !== undefined) set.ratePerMinute = v.validRate(patch.rate_per_minute)
  if (patch.rate_entry_unit !== undefined) set.rateEntryUnit = patch.rate_entry_unit
  if (patch.bio !== undefined) set.bio = v.validBio(patch.bio)
  if (patch.languages !== undefined) set.languages = v.validLanguages(patch.languages)
  if (patch.time_zone !== undefined) set.timeZone = v.validTimeZone(patch.time_zone)
  if (patch.bookings_open !== undefined) set.bookingsOpen = patch.bookings_open
  if (patch.availability !== undefined) set.availability = v.validAvailability(patch.availability)
  if (patch.late_cancel_policy !== undefined) set.lateCancelPolicy = patch.late_cancel_policy
  if (patch.display_currency) await updateSettings(user.id, { display_currency: patch.display_currency })

  return db().transaction(async (tx) => {
    const [cur] = await tx.select().from(tutorProfiles).where(eq(tutorProfiles.userId, user.id)).for('update')
    if (!cur) {
      const [created] = await tx.insert(tutorProfiles).values({ id: newId('tut'), userId: user.id, timeZone: user.timeZone ?? 'Africa/Nairobi', wizardStep: patch.wizard_step ?? 1, ...set }).returning()
      return created!
    }
    if (cur.status === 'deleted') throw new AppError('not_found', 'no_profile')
    if (patch.expected_version !== cur.version) throw new AppError('conflict', 'version_conflict')
    if (patch.wizard_step !== undefined && cur.status === 'draft') set.wizardStep = Math.max(cur.wizardStep, Math.min(4, Math.max(1, patch.wizard_step)))
    const [updated] = await tx.update(tutorProfiles).set({ ...set, version: cur.version + 1, updatedAt: new Date() }).where(eq(tutorProfiles.id, cur.id)).returning()
    if (cur.status === 'published') {
      const changed = (['ratePerMinute', 'lateCancelPolicy', 'availability'] as const).filter((k) => k in set && JSON.stringify(set[k], (_, x) => typeof x === 'bigint' ? x.toString() : x) !== JSON.stringify(cur[k], (_, x) => typeof x === 'bigint' ? x.toString() : x))
      if (changed.length) await audit(tx, { actorType: 'user', actorId: user.id, action: 'tutor.profile_changed', subjectId: cur.id, detail: { fields: changed, rate_from: cur.ratePerMinute, rate_to: updated!.ratePerMinute }, requestId })
    }
    return updated!
  })
}

async function slugFree(tx: Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0], slug: string, exceptId?: string): Promise<boolean> {
  const rows = await tx.select({ id: tutorProfiles.id }).from(tutorProfiles)
    .where(or(sql`lower(${tutorProfiles.slug}) = ${slug.toLowerCase()}`, sql`lower(${tutorProfiles.previousSlug}) = ${slug.toLowerCase()}`))
  return rows.every((r) => r.id === exceptId)
}

export async function slugAvailability(slug: string, exceptId?: string): Promise<{ slug: string; available: boolean; reason: 'taken' | 'reserved' | 'invalid_format' | null; suggestions: string[] }> {
  const s = slug.trim().toLowerCase()
  const reason = v.slugCheck(s)
  const free = reason === null && await slugFree(db() as never, s, exceptId)
  const out = { slug: s, available: reason === null && free, reason: reason ?? (free ? null : 'taken' as const), suggestions: [] as string[] }
  if (!out.available) {
    const base = reason === 'invalid_format' ? v.slugFromName(s) : s.slice(0, 27)
    for (const cand of [`${base}-2`, `${base}-ke`, `${base}-3`, `${base}-tutor`.slice(0, 30)]) {
      if (out.suggestions.length >= 3) break
      if (v.slugCheck(cand) === null && await slugFree(db() as never, cand)) out.suggestions.push(cand)
    }
  }
  return out
}

export async function publish(user: User, requestId?: string): Promise<Profile> {
  assertNotDemo(user)
  const p = await db().transaction(async (tx) => {
    const [cur] = await tx.select().from(tutorProfiles).where(eq(tutorProfiles.userId, user.id)).for('update')
    if (!cur || cur.status === 'deleted') throw new AppError('not_found', 'no_profile')
    if (cur.status === 'published') return cur
    const missing = [!cur.displayName && 'display name', !cur.subjects.length && 'subjects', !cur.ratePerMinute && 'rate'].filter(Boolean)
    if (missing.length) throw new AppError('invalid_request', 'profile_incomplete', `Please add your ${missing.join(', ')} first.`)
    let slug = v.slugFromName(cur.displayName!)
    const base = slug
    for (let i = 2; !(await slugFree(tx, slug)); i++) slug = i <= 99 ? `${base.slice(0, 27)}-${i}` : v.randomSlug()
    const seed = [...slug].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 12, 0)
    const [updated] = await tx.update(tutorProfiles).set({ status: 'published', slug, avatarSeed: seed, publishedAt: new Date(), version: cur.version + 1, wizardStep: 4, updatedAt: new Date() }).where(eq(tutorProfiles.id, cur.id)).returning()
    await audit(tx, { actorType: 'user', actorId: user.id, action: 'tutor.published', subjectId: cur.id, detail: { slug }, requestId })
    return updated!
  })
  await ensureRoom(user.id)
  const r = await getReadiness(user.id)
  if (r.state === 'not_started' || r.state === 'provisioning' || r.state === 'action_needed') {
    try { await activateTutor(user.id) } catch { throw new AppError('fiber_unavailable', 'activation_queue_unavailable') }
  }
  return p
}

export async function changeSlug(user: User, slug: string, expectedVersion: number): Promise<Profile> {
  assertNotDemo(user)
  const s = slug.trim().toLowerCase()
  const why = v.slugCheck(s)
  if (why) throw new AppError('invalid_request', why === 'reserved' ? 'slug_reserved' : 'slug_invalid', undefined, { param: 'slug' })
  return db().transaction(async (tx) => {
    const [cur] = await tx.select().from(tutorProfiles).where(eq(tutorProfiles.userId, user.id)).for('update')
    if (!cur || cur.status !== 'published') throw new AppError('conflict', 'not_published')
    if (cur.version !== expectedVersion) throw new AppError('conflict', 'version_conflict')
    if (cur.slugChangedAt) throw new AppError('conflict', 'slug_change_used')
    if (s === cur.slug) return cur
    if (!(await slugFree(tx, s, cur.id))) throw new AppError('conflict', 'slug_taken')
    const [u] = await tx.update(tutorProfiles).set({ previousSlug: cur.slug, slug: s, slugChangedAt: new Date(), version: cur.version + 1, updatedAt: new Date() }).where(eq(tutorProfiles.id, cur.id)).returning()
    return u!
  })
}

export function shareKit(p: Profile) {
  const l = links(p)
  if (!l) throw new AppError('conflict', 'not_published')
  const name = p.displayName!
  const room_message = `Hi, this is my Dakika room for live lessons with ${name}. You only pay for the minutes you get. ${l.room_url}`
  const booking_message = `Hi, you can book a lesson with ${name} here. A small deposit holds your time and pays for your first ${config().DEPOSIT_MINUTES} minutes. ${l.booking_url}`
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
  const sig = `${name} · ${p.subjects[0]} tutor`
  return {
    ...l, room_message, booking_message,
    whatsapp_room_url: `https://wa.me/?text=${encodeURIComponent(room_message)}`,
    whatsapp_booking_url: `https://wa.me/?text=${encodeURIComponent(booking_message)}`,
    email_signature_text: `${sig} · Book a lesson at ${l.booking_url}`,
    email_signature_html: `${esc(sig)} · <a href="${esc(l.booking_url)}">Book a lesson</a>`,
    qr_file_names: { room: `dakika-${p.slug}-room`, booking: `dakika-${p.slug}-booking` },
  }
}

// Internal contract
export interface TutorForSession { tutorId: string; tutorUserId: string; displayName: string; ratePerMinute: bigint; timeZone: string; acceptingSessions: boolean; isDemo: boolean }

async function bySlugRow(slug: string): Promise<Profile> {
  const s = slug.toLowerCase()
  const [p] = await db().select().from(tutorProfiles).where(and(eq(tutorProfiles.status, 'published'), or(sql`lower(${tutorProfiles.slug}) = ${s}`, sql`lower(${tutorProfiles.previousSlug}) = ${s}`)))
  if (!p) throw new AppError('not_found', 'tutor_not_found')
  return p
}
async function forSession(p: Profile): Promise<TutorForSession> {
  const r = await getReadiness(p.userId)
  return { tutorId: p.id, tutorUserId: p.userId, displayName: p.displayName!, ratePerMinute: p.ratePerMinute!, timeZone: p.timeZone, acceptingSessions: r.accepting, isDemo: p.isDemo }
}
export async function getTutorBySlug(slug: string): Promise<TutorForSession & { canonicalSlug: string; profile: Profile }> {
  const p = await bySlugRow(slug)
  return { ...(await forSession(p)), canonicalSlug: p.slug!, profile: p }
}
export async function getTutorByUserId(userId: string): Promise<TutorForSession> {
  const p = await profileForUser(userId)
  if (!p || p.status !== 'published') throw new AppError('not_found', 'tutor_not_found')
  return forSession(p)
}
export async function getPolicySnapshot(tutorUserId: string) {
  const p = await profileForUser(tutorUserId)
  if (!p) throw new AppError('not_found', 'tutor_not_found')
  return { lateCancelPolicy: p.lateCancelPolicy, ratePerMinute: p.ratePerMinute!, timeZone: p.timeZone }
}
export async function getPublicCard(slug: string) {
  const p = await bySlugRow(slug)
  const r = await getReadiness(p.userId)
  const [u] = await db().select({ cur: users.displayCurrency }).from(users).where(eq(users.id, p.userId))
  return {
    id: p.id, slug, canonical_slug: p.slug, display_name: p.displayName, subjects: p.subjects, subject: p.subjects[0], rate_per_minute: p.ratePerMinute,
    currency: 'CKB', display_currency: u?.cur ?? 'KES', bio: p.bio, languages: p.languages, time_zone: p.timeZone, avatar: avatar(p),
    accepting_sessions: r.accepting, ready: r.accepting, bookings_open: p.bookingsOpen, is_demo: p.isDemo, version: p.version, card_version: p.updatedAt.toISOString(),
  }
}

/** Local weekday and minute of day for an instant in a time zone. */
function localParts(at: Date, tz: string): { day: typeof v.DAYS[number]; minute: number; date: string } {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', year: 'numeric', month: '2-digit', day: '2-digit', hourCycle: 'h23' })
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]))
  return { day: p.weekday!.toLowerCase().slice(0, 3) as typeof v.DAYS[number], minute: Number(p.hour) * 60 + Number(p.minute), date: `${p.year}-${p.month}-${p.day}` }
}
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))

/** 005 checkBookable. Start and end inside one availability range on the tutor's local calendar, within the lead window. */
export async function checkBookable(tutorUserId: string, startAt: Date, durationMinutes: number, now = new Date()): Promise<{ bookable: boolean; reason: 'ok' | 'bookings_paused' | 'outside_window' | 'not_ready' | 'too_far_ahead' }> {
  const p = await profileForUser(tutorUserId)
  if (!p || p.status !== 'published' || !p.bookingsOpen) return { bookable: false, reason: 'bookings_paused' }
  if (!(await getReadiness(tutorUserId)).accepting) return { bookable: false, reason: 'not_ready' }
  if (startAt.getTime() > now.getTime() + config().BOOKING_MAX_LEAD_HOURS * 3_600_000) return { bookable: false, reason: 'too_far_ahead' }
  return { bookable: startAt > now && fitsAvailability(p, startAt, durationMinutes), reason: startAt > now && fitsAvailability(p, startAt, durationMinutes) ? 'ok' : 'outside_window' }
}
export function fitsAvailability(p: Profile, startAt: Date, durationMinutes: number): boolean {
  const a = (p.availability as v.Availability | null) ?? v.DEFAULT_AVAILABILITY
  const s = localParts(startAt, p.timeZone), e = localParts(new Date(startAt.getTime() + durationMinutes * 60_000), p.timeZone)
  const endMin = e.date === s.date ? e.minute : e.minute === 0 ? 1440 : -1
  return a.days[s.day].some(([from, to]) => toMin(from) <= s.minute && endMin > s.minute && endMin <= toMin(to))
}
