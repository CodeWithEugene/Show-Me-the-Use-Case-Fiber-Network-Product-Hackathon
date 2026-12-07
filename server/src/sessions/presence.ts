// Session live channel (007 contracts/websocket.md). Presence lives in memory in the one API process.
// shortcut: single process presence and broadcast, move to Postgres LISTEN/NOTIFY before running two API replicas.
import type { FastifyInstance } from 'fastify'
import type { WebSocket } from '@fastify/websocket'
import { and, eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { sessions, presenceEvents } from './schema.ts'
import { config } from '../config.ts'
import { isAllowedOrigin } from '../platform/origin.ts'
import { SESSION_COOKIE, demoFrameUser } from '../auth/http.ts'
import { userForToken } from '../auth/service.ts'
import { newId } from '../shared/ids.ts'
import { log } from '../platform/logger.ts'

export type Role = 'tutor' | 'student'
interface Conn { ws: WebSocket; role: Role; userId: string; lastBeat: number; beats: number[]; mobile: boolean; hidden: boolean }
interface Room { conns: Set<Conn>; lastSeen: Record<Role, number>; present: Record<Role, boolean>; hiddenOnMobile: Record<Role, boolean> }

const rooms = new Map<string, Room>()
const room = (id: string): Room => {
  let r = rooms.get(id)
  if (!r) rooms.set(id, r = { conns: new Set(), lastSeen: { tutor: 0, student: 0 }, present: { tutor: false, student: false }, hiddenOnMobile: { tutor: false, student: false } })
  return r
}

type Hooks = {
  snapshot: (sessionId: string, role: Role) => Promise<Record<string, unknown> | null>
  presenceChanged: (sessionId: string, changed: Role, present: boolean) => Promise<void>
}
let hooks: Hooks | undefined
export const setPresenceHooks = (h: Hooks) => { hooks = h }

/** Presence per FR-043: each participant seen within PRESENCE_TIMEOUT_SECONDS. */
export function presentAt(sessionId: string, at = Date.now()): Record<Role, boolean> {
  const r = rooms.get(sessionId)
  const limit = config().PRESENCE_TIMEOUT_SECONDS * 1000
  return { tutor: !!r && at - r.lastSeen.tutor <= limit && r.present.tutor, student: !!r && at - r.lastSeen.student <= limit && r.present.student }
}
export const bothPresent = (sessionId: string) => { const p = presentAt(sessionId); return p.tutor && p.student }
export const phoneHint = (sessionId: string, role: Role) => rooms.get(sessionId)?.hiddenOnMobile[role] ?? false

/** Send to every connection of the session. build returns the role filtered body, or null to skip that role. */
export function broadcast(sessionId: string, version: number, build: (role: Role) => Record<string, unknown> | null): void {
  const r = rooms.get(sessionId)
  if (!r) return
  const sentAt = new Date().toISOString()
  for (const c of r.conns) {
    const body = build(c.role)
    if (!body) continue
    send(c.ws, { ...body, session_id: sessionId, version, sent_at: sentAt })
  }
}
const send = (ws: WebSocket, msg: Record<string, unknown>) => {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg, (_k, x) => (typeof x === 'bigint' ? x.toString() : x)))
}
export function closeAll(sessionId: string, code: number): void {
  for (const c of rooms.get(sessionId)?.conns ?? []) c.ws.close(code)
  rooms.delete(sessionId)
}

async function record(sessionId: string, userId: string, role: Role, kind: 'joined' | 'left' | 'timed_out' | 'returned') {
  await db().insert(presenceEvents).values({ id: newId('pev'), sessionId, userId, role, kind, at: new Date() }).catch((e) => log().error({ err: e }, 'presence write failed'))
}

async function setPresent(sessionId: string, r: Room, role: Role, present: boolean, userId: string, kind: 'joined' | 'left' | 'timed_out' | 'returned') {
  if (r.present[role] === present) return
  r.present[role] = present
  if (present) r.hiddenOnMobile[role] = false
  await record(sessionId, userId, role, kind)
  await hooks?.presenceChanged(sessionId, role, present)
}

const CALL_KINDS = new Set(['ready', 'offer', 'answer', 'hangup'])
/**
 * Passes video call setup to the other participant. The media itself goes browser to browser and never
 * reaches this server. Only known kinds pass, and an SDP must be a string under 12 KB.
 */
function relayCall(r: Room, from: Role, msg: { kind?: string; sdp?: string }): void {
  if (!msg.kind || !CALL_KINDS.has(msg.kind)) return
  if (msg.sdp !== undefined && (typeof msg.sdp !== 'string' || msg.sdp.length > 12_000)) return
  for (const c of r.conns) if (c.role !== from) send(c.ws, { type: 'call', kind: msg.kind, from, ...(msg.sdp ? { sdp: msg.sdp } : {}) })
}

/** Times out participants who stopped sending heartbeats. Runs every second. */
let sweeper: NodeJS.Timeout | undefined
export function startPresenceSweeper(): void {
  sweeper = setInterval(() => {
    const now = Date.now(), limit = config().PRESENCE_TIMEOUT_SECONDS * 1000
    for (const [id, r] of rooms) for (const role of ['tutor', 'student'] as const) {
      if (r.present[role] && now - r.lastSeen[role] > limit) {
        const c = [...r.conns].find((x) => x.role === role)
        void setPresent(id, r, role, false, c?.userId ?? '', 'timed_out')
      }
    }
  }, 1000)
  sweeper.unref()
}
export const stopPresenceSweeper = () => { if (sweeper) clearInterval(sweeper) }

export async function presenceRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Params: { id: string } }>('/ws/sessions/:id', { websocket: true }, async (ws, req) => {
    const early: Array<[Buffer, boolean]> = []
    const buffer = (raw: Buffer, bin: boolean) => early.push([raw, bin])
    ws.on('message', buffer)
    if (!isAllowedOrigin(req.headers.origin)) return ws.close(4403, 'origin_not_allowed')
    // Browsers cannot set headers on a WebSocket, so a demo frame offers its session as a subprotocol.
    const offered = String(req.headers['sec-websocket-protocol'] ?? '').split(',').map((x) => x.trim()).find((x) => x.startsWith('dakika.demo.'))
    const token = req.cookies[SESSION_COOKIE]
    const user = offered ? await demoFrameUser(offered.slice('dakika.demo.'.length)) : token ? await userForToken(token) : null
    if (!user) return ws.close(4401, 'signed_out')
    const [s] = await db().select({ id: sessions.id, tutorId: sessions.tutorId, studentId: sessions.studentId, state: sessions.state, finalizedAt: sessions.finalizedAt }).from(sessions).where(eq(sessions.id, req.params.id))
    if (!s) return ws.close(4404, 'not_found')
    const role: Role | null = s.tutorId === user.id ? 'tutor' : s.studentId === user.id ? 'student' : null
    if (!role) return ws.close(4403, 'not_participant')
    if (s.finalizedAt) return ws.close(4410, 'ended')
    const r = room(s.id)
    if ([...r.conns].filter((c) => c.role === role).length >= config().MAX_CONNECTIONS_PER_PARTICIPANT) return ws.close(4409, 'too_many_connections')

    const conn: Conn = { ws, role, userId: user.id, lastBeat: Date.now(), beats: [], mobile: false, hidden: false }
    r.conns.add(conn)
    const seen = () => { r.lastSeen[role] = Date.now() }
    seen()
    const before = await db().select({ id: presenceEvents.id }).from(presenceEvents).where(and(eq(presenceEvents.sessionId, s.id), eq(presenceEvents.role, role))).limit(1)
    await setPresent(s.id, r, role, true, user.id, before.length ? 'returned' : 'joined')

    const ping = setInterval(() => { if (ws.readyState === 1) ws.ping() }, config().PRESENCE_HEARTBEAT_SECONDS * 1000)
    ws.on('pong', seen)
    ws.off('message', buffer)
    const onMessage = async (raw: Buffer, isBinary: boolean) => {
      if (isBinary) return ws.close(1003)
      const now = Date.now()
      conn.beats = conn.beats.filter((t) => now - t < 1000)
      conn.beats.push(now)
      if (conn.beats.length > 10) return ws.close(4408, 'flood')
      let msg: { type?: string; state?: string; visibility?: string; mobile?: boolean; kind?: string; sdp?: string }
      try { msg = JSON.parse(String(raw)) } catch { return }
      // Video call setup goes to the other person and is never throttled: a dropped offer would leave the call hanging.
      if (msg.type === 'call') return relayCall(r, role, msg)
      if (conn.beats.length > 2) return
      seen()
      if (!r.present[role]) await setPresent(s.id, r, role, true, user.id, 'returned')
      if (msg.type === 'hello') {
        conn.mobile = !!msg.mobile
        conn.hidden = msg.visibility === 'hidden'
        const snap = await hooks?.snapshot(s.id, role)
        if (snap) send(ws, { type: 'snapshot', session_id: s.id, version: snap.version, sent_at: new Date().toISOString(), session: snap })
      } else if (msg.type === 'visibility') {
        conn.hidden = msg.state === 'hidden'
        r.hiddenOnMobile[role] = conn.mobile && conn.hidden
      }
    }
    ws.on('message', onMessage)
    for (const [raw, bin] of early) await onMessage(raw, bin)
    ws.on('close', () => {
      clearInterval(ping)
      r.conns.delete(conn)
      // The last connection closing is a clean leave. The timeout handles silent drops.
      if (![...r.conns].some((c) => c.role === role)) void setPresent(s.id, r, role, false, user.id, 'left')
    })
  })
}
