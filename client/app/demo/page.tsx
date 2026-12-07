'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { post, type ApiError } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { useApp } from '@/lib/app-context'
import { Banner, Button, Card, ErrorText, LinkButton, Loading, Money, Page } from '@/components/ui'

interface Pair { pair: number; tutor: { display_name: string; email: string; subject: string; rate: { amount: string } }; student: { display_name: string; email: string }; available: boolean; suggested: boolean }
interface Accounts { pairs: Pair[]; signin_code: string; tick_seconds: number }

export default function DemoPage() {
  const { data, error } = useApi<Accounts>('/app/demo/accounts')
  const { me, reloadMe } = useApp()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<ApiError | null>(null)
  const [confirmSwitch, setConfirmSwitch] = useState<{ pair: number; role: 'tutor' | 'student' } | null>(null)

  const open = async (pair: number, role: 'tutor' | 'student', force = false) => {
    if (me && !force) return setConfirmSwitch({ pair, role })
    setBusy(true); setErr(null)
    try {
      const r = await post<{ redirect: string }>('/app/demo/signin', { pair, role })
      await reloadMe()
      router.push(r.redirect)
    } catch (e) { setErr(e as ApiError) } finally { setBusy(false) }
  }

  return (
    <Page title="Try Dakika in two minutes" lead="Open the tutor here, then open this page in a private window or on your phone and open the student. Two normal windows of one browser share the same sign in.">
      {error && <Banner tone="error">{error.message}</Banner>}
      {!data && !error && <Loading />}
      {data && (
        <>
          <Banner>Demo speed: one billed minute every {data.tick_seconds} seconds, so you can see payments arrive quickly.</Banner>
          <Card>
            <p>The quickest way to see it is both people side by side in one window.</p>
            <LinkButton href="/demo/live" className="mt-3">Open the side by side demo</LinkButton>
          </Card>
          {me && (
            <Banner tone="paused">
              This window is signed in as <strong>{me.display_name}</strong>. Open the other person in a private window or another device.
            </Banner>
          )}
          {confirmSwitch && (
            <Card>
              <p>Switching signs this window out of {me?.display_name}. The other person will need a private window or another device.</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button onClick={() => { const c = confirmSwitch; setConfirmSwitch(null); void open(c.pair, c.role, true) }}>Switch this window</Button>
                <Button variant="secondary" onClick={() => setConfirmSwitch(null)}>Keep {me?.display_name}</Button>
              </div>
            </Card>
          )}
          {data.pairs.map((p) => (
            <Card key={p.pair} aria-labelledby={`pair-${p.pair}`}>
              <h2 id={`pair-${p.pair}`} className="text-xl font-semibold">Demo pair {p.pair}{p.suggested ? ' (suggested)' : ''}</h2>
              <p className="mt-1 text-fg-muted">{p.tutor.display_name} teaches {p.tutor.subject} at <Money amount={p.tutor.rate.amount} /> a minute. {p.student.display_name} is the student.</p>
              {!p.available && <p className="mt-2 text-paused">Someone is using this pair right now. Try another pair or wait a few minutes.</p>}
              <div className="mt-4 flex flex-wrap gap-3">
                <Button disabled={busy} onClick={() => open(p.pair, 'tutor')}>Open as the demo tutor</Button>
                <Button disabled={busy} variant="secondary" onClick={() => open(p.pair, 'student')}>Open as the demo student</Button>
              </div>
            </Card>
          ))}
          <ErrorText error={err} />
          <p className="text-sm text-fg-muted">Prefer email sign in? Use the demo addresses above with the code <strong>{data.signin_code}</strong>. <a className="text-brand underline" href="/demo-status">See what is real and what is mocked</a>.</p>
        </>
      )}
    </Page>
  )
}
