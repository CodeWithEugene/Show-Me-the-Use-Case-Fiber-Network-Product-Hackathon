'use client'
import { useApi } from '@/lib/use-api'
import { API_URL } from '@/lib/api'
import { fmtTime } from '@/lib/format'
import { Card, Loading, Money, Page } from '@/components/ui'
import { REAL_VS_MOCKED } from '@/content/demo/real-vs-mocked'

interface Snapshot { computed_at: string; last_7d: Record<'pilot' | 'demo', { paid_session_minutes: number; tick_success_rate: number | null; payment_latency_seconds_p50: number | null; sessions: number }> }
interface Payments { data: Array<{ payment_reference: string; amount: string; minute: number; paid_at: string }> }

const pct = (x: number | null) => (x == null ? 'none yet' : `${Math.round(x * 1000) / 10}%`)

export default function DemoStatus() {
  const snap = useApi<Snapshot>('/app/demo/snapshot', 60_000)
  const pays = useApi<Payments>('/app/demo/payments?limit=10', 15_000)
  return (
    <Page wide title="What is real in this demo" lead="Payments in this demo are real Fiber Network payments with test money that has no value. Top ups and withdrawals are mocked and labelled.">
      <Card aria-labelledby="numbers">
        <h2 id="numbers" className="text-xl font-semibold">Last 7 days</h2>
        {!snap.data ? <Loading /> : (
          <dl className="mt-3 grid gap-4 sm:grid-cols-2">
            {(['pilot', 'demo'] as const).map((k) => (
              <div key={k}>
                <dt className="font-medium">{k === 'pilot' ? 'Pilot sessions' : 'Demo sessions'}</dt>
                <dd className="text-fg-muted">{snap.data!.last_7d[k].sessions} sessions, {snap.data!.last_7d[k].paid_session_minutes} paid minutes, {pct(snap.data!.last_7d[k].tick_success_rate)} paid first time or on retry, median {snap.data!.last_7d[k].payment_latency_seconds_p50 ?? '–'} s per payment</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>
      <Card aria-labelledby="recent">
        <h2 id="recent" className="text-xl font-semibold">Latest demo payments</h2>
        {!pays.data ? <Loading /> : pays.data.data.length === 0 ? <p className="mt-2 text-fg-muted">No demo minutes paid yet. Start one from the demo page.</p> : (
          <ul className="mt-3 flex flex-col gap-2">
            {pays.data.data.map((p) => (
              <li key={p.payment_reference} className="flex flex-wrap justify-between gap-2">
                <span>Minute {p.minute} · <Money amount={p.amount} /> · {fmtTime(p.paid_at)}</span>
                <code className="break-all font-mono text-sm text-fg-muted">{p.payment_reference}</code>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card aria-labelledby="engineers">
        <h2 id="engineers" className="text-xl font-semibold">For engineers: real versus mocked</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-line"><th scope="col" className="py-2 pr-4">Capability</th><th scope="col" className="py-2 pr-4">Hackathon build</th><th scope="col" className="py-2">Production plan</th></tr></thead>
            <tbody>{REAL_VS_MOCKED.map(([a, b, c]) => <tr key={a} className="border-b border-line align-top"><th scope="row" className="py-2 pr-4 font-medium">{a}</th><td className="py-2 pr-4">{b}</td><td className="py-2">{c}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="mt-3 text-sm">Live system health: <a className="text-brand underline" href={`${API_URL}/health`}>health JSON</a>.</p>
      </Card>
    </Page>
  )
}
