'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useApi } from '@/lib/use-api'
import { Banner, Loading } from '@/components/ui'

interface Accounts { pairs: Array<{ pair: number; tutor: { display_name: string }; student: { display_name: string }; available: boolean; suggested: boolean }>; tick_seconds: number }

const STEPS = [
  'On the right, the student sets a spending limit and starts the session.',
  'On the left, the tutor opens the room. Each billed minute is one real Fiber payment, student to hub to tutor.',
  'Press "Drop the connection" on either side, or end the session. Payment stops with the lesson, and the receipt lists every payment with its Fiber reference.',
]

/** Both people of one demo pair in one window, each in a frame with its own session. */
export default function DemoLive() {
  const { data, error } = useApi<Accounts>('/app/demo/accounts')
  const [chosen, setChosen] = useState<number | null>(null)
  const [closed, setClosed] = useState<{ tutor: boolean; student: boolean }>({ tutor: false, student: false })
  // The pair stays in the address, so a reload returns to the same two people and their session.
  useEffect(() => { const q = Number(new URLSearchParams(location.search).get('pair')); if (q) setChosen(q) }, [])
  const pair = chosen ?? data?.pairs.find((p) => p.suggested)?.pair ?? data?.pairs[0]?.pair
  useEffect(() => { if (pair) history.replaceState(null, '', `?pair=${pair}`) }, [pair])
  const p = data?.pairs.find((x) => x.pair === pair)
  return (
    <main className="mx-auto w-full max-w-[var(--container-wide)] px-[var(--gutter)] py-6">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-[clamp(2rem,5vw,2.75rem)] leading-tight font-bold">A lesson that <span className="text-gradient">pays as it happens</span></h1>
        <ol className="mt-4 flex flex-col gap-1 text-fg-muted">{STEPS.map((s, i) => <li key={s}><span className="font-semibold text-brand">{i + 1}.</span> {s}</li>)}</ol>
      </div>
      {error && <div className="mt-4"><Banner tone="error">{error.message}</Banner></div>}
      {!data && !error && <Loading />}
      {data && data.pairs.length === 0 && <div className="mt-4"><Banner tone="paused">The demo accounts are being prepared. Try again in a few minutes.</Banner></div>}
      {data && p && (
        <>
          <p className="mt-4 text-center text-sm text-fg-muted">
            Demo speed, one billed minute every {data.tick_seconds} seconds.{' '}
            {data.pairs.length > 1 && <>Pair: {data.pairs.map((x) => (
              <button key={x.pair} type="button" onClick={() => setChosen(x.pair)} aria-pressed={x.pair === pair} className="mx-1 min-h-11 underline aria-pressed:font-semibold aria-pressed:text-brand">
                {x.pair}{x.available ? '' : ' (in use)'}
              </button>
            ))}. </>}
            <Link href="/demo" className="text-brand underline">Use two devices instead</Link>
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {(['tutor', 'student'] as const).map((role) => (
              <section key={`${pair}-${role}`} aria-label={`${role} view`} className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-1">
                  <h2 className="font-semibold">{role === 'tutor' ? `Tutor: ${p.tutor.display_name}` : `Student: ${p.student.display_name}`}</h2>
                  <button type="button" className="min-h-11 text-sm text-brand underline" onClick={() => setClosed((c) => ({ ...c, [role]: !c[role] }))}>
                    {closed[role] ? 'Come back' : 'Drop the connection'}
                  </button>
                </div>
                {closed[role]
                  ? <p className="flex h-[75vh] items-center justify-center px-6 text-center text-fg-muted">This side is offline, as if the call dropped. Watch the other side: the session pauses and no further minute is paid.</p>
                  : <iframe title={`${role} view`} src={`/demo/frame?pair=${pair}&role=${role}`} allow="camera; microphone; display-capture; fullscreen; autoplay" className="h-[75vh] w-full" />}
              </section>
            ))}
          </div>
        </>
      )}
    </main>
  )
}
