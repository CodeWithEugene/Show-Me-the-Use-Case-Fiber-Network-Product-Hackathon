'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { CircleDot, Wifi, WifiOff } from 'lucide-react'
import { api, post, type ApiError } from '@/lib/api'
import { useSessionSocket, type ServerMessage } from '@/lib/socket'
import { useMoney } from '@/lib/app-context'
import { fmtClock, plural } from '@/lib/format'
import { RequireUser } from '@/components/shell'
import { Badge, Banner, Button, Card, ErrorText, LinkButton, Loading, Money } from '@/components/ui'
import { Dialog } from '@/components/dialog'
import { CapForm, CapRaise } from '@/components/session/cap'
import { pauseCopy, preflightCopy, type SessionView } from '@/components/session/types'
import { CallPanel, type CallMessage } from '@/components/session/call'

export default function SessionPage() {
  const { id } = useParams<{ id: string }>()
  return <RequireUser>{() => <Live id={id} />}</RequireUser>
}

function Live({ id }: { id: string }) {
  const [v, setV] = useState<SessionView | null>(null)
  const [loadErr, setLoadErr] = useState<ApiError | null>(null)
  const [actionErr, setActionErr] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const [endOpen, setEndOpen] = useState(false)
  const [retrying, setRetrying] = useState<number | null>(null)
  const [warning, setWarning] = useState<{ minutes_left: number; minutes_left_limited_by: string } | null>(null)
  const [pulse, setPulse] = useState(0)
  const { fmt } = useMoney()
  const callInbox = useRef<((m: CallMessage) => void) | null>(null)

  const refresh = useCallback(async () => {
    try { setV(await api<SessionView>(`/app/sessions/${id}`)); setLoadErr(null) } catch (e) { setLoadErr(e as ApiError) }
  }, [id])
  useEffect(() => { void refresh() }, [refresh])

  // Snapshots replace local state; every other message is a hint to refetch the role-filtered view.
  const onMessage = useCallback((m: ServerMessage) => {
    if (m.type === 'call') return callInbox.current?.(m as unknown as CallMessage)
    if (m.type === 'snapshot') return setV(m.session as SessionView)
    if (m.type === 'tick') { setPulse((n) => n + 1); setRetrying(null) }
    if (m.type === 'retrying') setRetrying(Number(m.attempt))
    if (m.type === 'cap_warning') setWarning(m as unknown as { minutes_left: number; minutes_left_limited_by: string })
    if (m.type === 'state' && m.state !== 'running') setRetrying(null)
    void refresh()
  }, [refresh])
  const { status, closeCode, send } = useSessionSocket(id, onMessage)

  const act = async (path: string, body?: unknown) => {
    setBusy(true); setActionErr(null)
    try { await post(`/app/sessions/${id}/${path}`, body); await refresh() } catch (e) { setActionErr(e as ApiError) } finally { setBusy(false) }
  }

  if (loadErr) return <main className="mx-auto max-w-2xl px-4 py-8"><Banner tone="error">{loadErr.status === 404 ? 'We could not find this session.' : loadErr.status === 403 ? 'This session is private.' : loadErr.message}</Banner></main>
  if (!v) return <main className="mx-auto max-w-2xl px-4 py-8"><Loading /></main>

  const student = v.role === 'student'
  const other = student ? v.tutor : v.student
  const so = v.student_only
  const inDeposit = v.deposit && (v.deposit.state === 'held' || v.deposit.state === 'settling') && v.running_minutes <= v.deposit.covers_minutes

  return (
    <main className="mx-auto w-full max-w-[var(--container-content)] px-[var(--gutter)] py-6">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Session with {other.display_name}</h1>
        <StateChip v={v} />
        {v.demo_speed && <Badge>Demo speed: a minute every {v.tick_seconds} s</Badge>}
        {v.state !== 'ended' && <span className="ml-auto flex items-center gap-2 text-sm text-fg-muted">
          {status === 'open' ? <Wifi aria-hidden className="size-4" /> : <WifiOff aria-hidden className="size-4" />}
          {status === 'open' ? 'Connected' : status === 'closed' ? 'Disconnected' : 'Reconnecting'}
        </span>}
      </header>

      {closeCode === 4409 && <div className="mt-4"><Banner tone="error">This session is open in too many tabs. Close one and reload.</Banner></div>}

      {v.state !== 'ended' && (
        <div className="mt-6"><CallPanel role={student ? 'student' : 'tutor'} otherName={other.display_name} send={send} inbox={callInbox} live={status === 'open'} /></div>
      )}

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Card>
            <h2 className="sr-only">Who is here</h2>
            <ul className="flex flex-col gap-2">
              {[v.tutor, v.student].map((p, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CircleDot aria-hidden className={`size-4 ${p.present ? 'text-paid' : 'text-fg-muted'}`} />
                  {p.display_name}{(i === 0) === !student ? ' (you)' : ''}: {p.present ? 'here' : 'away'}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-fg-muted">Use the video call above, or your own call. Keep this page open so your minutes are counted.</p>
          </Card>

          <div aria-live="assertive">
            {v.state === 'paused' && <Banner tone="paused">{pauseCopy(v)}</Banner>}
            {v.state === 'created' && v.preflight_failure && (
              <Banner tone="error">{(student ? preflightCopy(v.preflight_failure, v.tutor.display_name).student : preflightCopy(v.preflight_failure, v.tutor.display_name).tutor) ?? 'Try again.'}</Banner>
            )}
          </div>

          {v.state === 'created' && (
            <Card>
              {!student ? <p>{v.student.present ? `${v.student.display_name} is here. They will start the session.` : 'Waiting for your student.'}</p>
                : !v.tutor.present ? <p>Waiting for {v.tutor.display_name}. You can set your limit now.</p> : null}
              {student && so && <div className="mt-3"><CapForm v={v} busy={busy} error={actionErr} onStart={(cap) => act('start', { cap_amount: cap })} /></div>}
            </Card>
          )}
          {v.state === 'preflight' && (
            <Card>
              <label htmlFor="pf">{student ? `Checking the connection to ${v.tutor.display_name}'s payment account` : 'Getting ready to start'}</label>
              <progress id="pf" className="mt-2 w-full" />
            </Card>
          )}
          {v.state === 'paused' && student && v.pause_reason === 'cap_reached' && (
            <Card><CapRaise v={v} busy={busy} onRaise={(cap) => act('cap', { cap_amount: cap })} onDecline={() => act('cap-decline')} /></Card>
          )}
          {v.state === 'paused' && student && v.pause_reason === 'low_balance' && <LinkButton href="/wallet">Add money</LinkButton>}
          {v.state === 'paused' && ['payment_failed', 'preflight_failed', 'operator', 'service_interrupted'].includes(v.pause_reason ?? '') && (
            <Button disabled={busy} onClick={() => act('resume')}>Resume</Button>
          )}
          {v.state !== 'created' && v.state !== 'ended' && <ErrorText error={actionErr} />}
          {v.state === 'ended' && (
            <Card>
              <p role="status" className="text-lg font-semibold">Session ended</p>
              <p className="mt-1 text-fg-muted">{v.finalized_at ? 'Every paid minute is on the receipt.' : 'Finishing the last payment…'}</p>
              <LinkButton href={`/receipts/${v.id}`} className="mt-4">See the receipt</LinkButton>
            </Card>
          )}
          {v.state !== 'ended' && <Button variant="secondary" onClick={() => setEndOpen(true)}>End session</Button>}
        </div>

        <div className="flex flex-col gap-5">
          <Card aria-labelledby="counter">
            <h2 id="counter" className="text-sm text-fg-muted">{student ? 'Spent so far, including fees' : 'Earned so far'}</h2>
            <p className="mt-1 flex items-center gap-3 text-5xl font-bold">
              <span key={pulse} aria-hidden className={`inline-block size-3 rounded-full bg-paid ${pulse ? 'pulse-once' : ''}`} />
              <Money amount={student ? so?.total_spent : v.total_paid} className="text-paid" />
            </p>
            <p className="mt-2 text-fg-muted">
              {plural(v.minutes_paid + (v.deposit?.state === 'settled' ? v.deposit.minutes : 0), 'minute')} paid
              {student && so?.cap_amount ? ` of your ${fmt(so.cap_amount)} limit` : ''}
            </p>
            {inDeposit && <p className="mt-1">Covered by deposit. {v.running_minutes} of {v.deposit!.covers_minutes} minutes.</p>}
            {v.state === 'running' && v.next_boundary_at && <NextPayment at={v.next_boundary_at} />}
            {retrying && v.state === 'running' && <p className="mt-2 text-paused">Retrying this minute's payment (attempt {retrying + 1}).</p>}
            {student && warning && v.state === 'running' && (
              <p className="mt-2 text-paused">About {plural(warning.minutes_left, 'minute')} left {warning.minutes_left_limited_by === 'balance' ? 'on your balance' : 'of your limit'}.</p>
            )}
            <Announcer v={v} />
          </Card>
          <Card aria-labelledby="paid-minutes">
            <h2 id="paid-minutes" className="text-xl font-semibold">Paid minutes</h2>
            {v.recent_ticks.length === 0 ? <p className="mt-2 text-fg-muted">Nothing paid yet. Each minute is paid when it ends.</p> : (
              <ol className="mt-3 flex flex-col divide-y divide-line">
                {v.recent_ticks.map((t) => (
                  <li key={t.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>{t.kind === 'deposit' ? `Deposit, minutes 1 to ${t.minutes}` : t.minutes > 1 ? `Minutes up to ${t.seq}` : `Minute ${t.seq}`} · {fmtClock(t.paid_at)}</span>
                    <Money amount={t.amount} className="font-medium text-paid" />
                  </li>
                ))}
              </ol>
            )}
            <Link href={`/receipts/${v.id}`} className="mt-3 inline-flex min-h-11 items-center text-brand underline">See full receipt</Link>
          </Card>
        </div>
      </div>

      <Dialog open={endOpen} title="End the session?" onClose={() => setEndOpen(false)}>
        <p>You will only pay for completed minutes.</p>
        <form method="dialog" className="mt-5 flex flex-wrap gap-3">
          <Button type="submit" autoFocus>Keep going</Button>
          <Button variant="danger" onClick={() => { setEndOpen(false); void act('end') }}>End session</Button>
        </form>
      </Dialog>
    </main>
  )
}

function StateChip({ v }: { v: SessionView }) {
  if (v.state === 'running') return <Badge tone="paid">Live</Badge>
  if (v.state === 'paused') return <Badge tone="paused">Paused</Badge>
  if (v.state === 'ended') return <Badge tone="info">Ended</Badge>
  if (v.state === 'preflight') return <Badge tone="paused">Starting</Badge>
  return <Badge>Not started</Badge>
}

function NextPayment({ at }: { at: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const s = Math.max(0, Math.round((new Date(at).getTime() - now) / 1000))
  return <p className="mt-2 text-fg-muted">This minute is paid when it ends, in {s} s.</p>
}

/** Polite summary for screen readers, at most once a minute. */
function Announcer({ v }: { v: SessionView }) {
  const { fmt } = useMoney()
  const [text, setText] = useState('')
  const last = useRef(0)
  useEffect(() => {
    if (v.state !== 'running' || Date.now() - last.current < 60_000) return
    last.current = Date.now()
    setText(v.role === 'student' ? `${plural(v.minutes_paid, 'minute')} paid, ${fmt(v.student_only?.total_spent)} spent.` : `Earned ${fmt(v.total_paid)}. ${plural(v.minutes_paid, 'minute')} paid.`)
  }, [v, fmt])
  return <p aria-live="polite" className="sr-only">{text}</p>
}
