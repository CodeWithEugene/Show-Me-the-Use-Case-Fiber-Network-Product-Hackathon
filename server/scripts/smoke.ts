// pnpm smoke [booked|walkin|tutor-no-show|all] [pair=2]
// Drives one demo pair end to end through the running API, as both people, over HTTP and WebSockets,
// on whatever Fiber network the API is connected to. Prints one JSON line per scenario and exits 1 on any failure.
// Needs the API running (pnpm dev) with demo mode on and the pair provisioned (pnpm demo:provision).

// The API on this machine by default. Set SMOKE_API_URL to test a hosted one.
const API = process.env.SMOKE_API_URL ?? 'http://localhost:8080'
const ORIGIN = process.env.APP_URL ?? 'http://localhost:3000'
const [which = 'all', pairArg = '2'] = process.argv.slice(2)
const pair = Number(pairArg)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const ckb = (s: string | null | undefined) => (s == null ? null : Number(BigInt(s)) / 1e8)

type Json = Record<string, any>
class Person {
  token = ''
  ws: WebSocket | null = null
  beat: ReturnType<typeof setInterval> | undefined
  readonly role: 'tutor' | 'student'
  constructor(role: 'tutor' | 'student') { this.role = role }
  async signIn() {
    this.token = (await call<{ demo_session: string }>('', 'POST', '/app/demo/signin', { pair, role: this.role, frame: true })).demo_session
  }
  get = (path: string) => call<Json>(this.token, 'GET', path)
  post = (path: string, body?: unknown) => call<Json>(this.token, 'POST', path, body)
  /** Opens the session socket and keeps heartbeats going, which is what "present" means to the server. */
  join(sessionId: string) {
    const ws = new WebSocket(`${API.replace(/^http/, 'ws')}/ws/sessions/${sessionId}`, { protocols: [`dakika.demo.${this.token}`], headers: { origin: ORIGIN } } as never)
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'hello', client_time: new Date().toISOString(), visibility: 'visible', mobile: false }))
      let seq = 0
      this.beat = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ type: 'heartbeat', seq: ++seq })), 5000)
    }
    ws.onclose = () => clearInterval(this.beat)
    this.ws = ws
  }
  leave() { clearInterval(this.beat); this.ws?.close(1000); this.ws = null }
}

async function call<T>(token: string, method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { origin: ORIGIN }
  if (token) headers['x-dakika-demo-session'] = token
  if (body !== undefined) headers['content-type'] = 'application/json'
  const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${JSON.stringify(json?.error ?? json)}`)
  return json as T
}

async function until<T>(what: string, seconds: number, f: () => Promise<T | false | null | undefined>): Promise<T> {
  const end = Date.now() + seconds * 1000
  for (;;) {
    const v = await f()
    if (v) return v
    if (Date.now() > end) throw new Error(`timed out after ${seconds}s waiting for ${what}`)
    await sleep(1000)
  }
}

const slugOf = async (p: Person) => ((await p.get('/app/demo/accounts')).pairs as Json[]).find((x) => x.pair === pair)!.tutor.room_url.split('/r/')[1] as string

async function clearOpenSession(student: Person, slug: string) {
  const room = await student.get(`/app/rooms/${slug}`)
  if (room.my_open_session_id) await student.post(`/app/sessions/${room.my_open_session_id}/end`).catch(() => undefined)
}

async function book(student: Person, slug: string) {
  const page = await student.get(`/app/booking-pages/${slug}?duration_minutes=20`)
  if (!page.viewer?.can_book) throw new Error(`cannot book: ${page.viewer?.blocked_reason}`)
  const b = await student.post('/app/bookings', { tutor_slug: slug, start_at: page.slots[0], duration_minutes: 20, expected_deposit: page.deposit.amount.amount ?? page.deposit.amount })
  const held = await until('deposit held', 60, async () => { const v = await student.get(`/app/bookings/${b.id}`); return v.deposit.state === 'held' && v })
  return held
}

/** Walk in lesson: start, a few paid minutes, end, receipt. */
async function walkin(tutor: Person, student: Person, slug: string) {
  await clearOpenSession(student, slug)
  const s = await student.post('/app/sessions', { room_slug: slug })
  student.join(s.id); tutor.join(s.id)
  await sleep(2000)
  const cap = s.student_only.default_cap
  await student.post(`/app/sessions/${s.id}/start`, { cap_amount: cap })
  await until('3 paid minutes', 120, async () => (await student.get(`/app/sessions/${s.id}`)).minutes_paid >= 3)
  // Drop the student: the session must pause and no further minute may be paid.
  student.leave()
  const paused = await until('pause on drop', 40, async () => { const v = await tutor.get(`/app/sessions/${s.id}`); return v.state === 'paused' && v })
  const before = paused.minutes_paid
  await sleep(Number(s.tick_seconds) * 1000 + 3000)
  const stillPaused = await tutor.get(`/app/sessions/${s.id}`)
  if (stillPaused.minutes_paid !== before) throw new Error('a minute was paid while the student was away')
  student.join(s.id)
  await until('auto resume', 60, async () => (await tutor.get(`/app/sessions/${s.id}`)).state === 'running')
  await until('one more paid minute', 60, async () => (await tutor.get(`/app/sessions/${s.id}`)).minutes_paid > before)
  await student.post(`/app/sessions/${s.id}/end`)
  const r = await until('receipt', 60, async () => student.get(`/app/sessions/${s.id}/receipt`).catch(() => null))
  tutor.leave(); student.leave()
  return { session_id: s.id, minutes_paid: r.totals.minutes, paused_on_drop: true, no_charge_while_paused: true, resumed: true }
}

/** Booked lesson: hold deposit, minutes 1 to 10 covered, settle at minute 10, then per minute billing. */
async function booked(tutor: Person, student: Person, slug: string) {
  await clearOpenSession(student, slug)
  const b = await book(student, slug)
  const wait = new Date(b.start_at).getTime() - Date.now()
  if (wait > 0) await sleep(wait + 1000)
  const s = await student.post('/app/sessions', { booking_id: b.id })
  student.join(s.id); tutor.join(s.id)
  await sleep(2000)
  await student.post(`/app/sessions/${s.id}/start`, { cap_amount: s.student_only.default_cap })
  const tick = Number(s.tick_seconds)
  await until('deposit settled at minute 10', tick * 14 + 60, async () => (await student.get(`/app/sessions/${s.id}`)).deposit?.state === 'settled')
  await until('minute 11 paid', tick * 3 + 30, async () => (await student.get(`/app/sessions/${s.id}`)).minutes_paid >= 1)
  await student.post(`/app/sessions/${s.id}/end`)
  const after = await until('booking completed', 60, async () => { const v = await student.get(`/app/bookings/${b.id}`); return v.status === 'completed' && v })
  tutor.leave(); student.leave()
  return { session_id: s.id, booking_id: b.id, deposit: after.deposit.state, deposit_outcome: after.deposit.outcome, deposit_reference: after.deposit.payment_reference }
}

/** The tutor never comes: after the grace period the held deposit goes back to the student. */
async function tutorNoShow(_tutor: Person, student: Person, slug: string) {
  await clearOpenSession(student, slug)
  const b = await book(student, slug)
  const wait = new Date(b.start_at).getTime() - Date.now()
  if (wait > 0) await sleep(wait + 1000)
  const s = await student.post('/app/sessions', { booking_id: b.id })
  student.join(s.id)
  const graceLeft = new Date(b.resolution_at).getTime() - Date.now()
  const after = await until('deposit released', Math.max(0, graceLeft) / 1000 + 120, async () => { const v = await student.get(`/app/bookings/${b.id}`); return v.deposit.state === 'returned' && v })
  student.leave()
  return { booking_id: b.id, status: after.status, deposit: after.deposit.state, deposit_outcome: after.deposit.outcome }
}

const SCENARIOS = { walkin, booked, 'tutor-no-show': tutorNoShow }
const run = which === 'all' ? Object.keys(SCENARIOS) : [which]
let failed = false
const tutor = new Person('tutor'), student = new Person('student')
await tutor.signIn(); await student.signIn()
const slug = await slugOf(student)
for (const name of run) {
  const started = Date.now()
  try {
    const out = await SCENARIOS[name as keyof typeof SCENARIOS](tutor, student, slug)
    console.log(JSON.stringify({ scenario: name, ok: true, seconds: Math.round((Date.now() - started) / 1000), ...out }))
  } catch (e) {
    failed = true
    tutor.leave(); student.leave()
    console.log(JSON.stringify({ scenario: name, ok: false, seconds: Math.round((Date.now() - started) / 1000), error: String((e as Error).message) }))
  }
}
process.exit(failed ? 1 : 0)
export { ckb }
