'use client'
import { useApi } from '@/lib/use-api'

interface Snapshot { last_7d: { demo: { paid_session_minutes: number; tick_success_rate: number | null; payment_latency_seconds_p50: number | null; sessions: number } } }

const useDemo = () => useApi<Snapshot>('/app/demo/snapshot').data?.last_7d.demo

/** One line of measured numbers under the hero, so the claims on the page can be checked. */
export function LiveProof() {
  const d = useDemo()
  if (!d || d.paid_session_minutes === 0) return null
  return (
    <p className="mt-8 inline-block rounded-2xl border border-line bg-surface px-4 py-2 text-sm">
      <span className="me-2 inline-block size-2 rounded-full bg-paid align-middle" aria-hidden />
      Live on the Fiber testnet. <strong>{d.paid_session_minutes}</strong> paid minutes this week, half settled within <strong>{d.payment_latency_seconds_p50?.toFixed(2)} s</strong>.
    </p>
  )
}

/** The same numbers, large, for the gradient banner. */
export function LiveStats() {
  const d = useDemo()
  const stats: Array<[string, string]> = d && d.paid_session_minutes > 0
    ? [
        [String(d.paid_session_minutes), 'minutes paid on the Fiber testnet in the last 7 days'],
        [d.tick_success_rate === null ? 'n/a' : `${(d.tick_success_rate * 100).toFixed(1)}%`, 'of minutes paid on the first try'],
        [d.payment_latency_seconds_p50 === null ? 'n/a' : `${d.payment_latency_seconds_p50.toFixed(2)} s`, 'median time from the end of a minute to the tutor being paid'],
      ]
    : [['60', 'payments in an hour long lesson'], ['< 1 s', 'for each one to settle'], ['2.5%', 'the only fee, paid by the student']]
  return (
    <dl className="grid gap-8 sm:grid-cols-3">
      {stats.map(([v, l]) => (
        <div key={l}>
          <dt className="sr-only">{l}</dt>
          <dd className="font-display text-5xl font-bold">{v}</dd>
          <dd className="mt-2 text-white/80">{l}</dd>
        </div>
      ))}
    </dl>
  )
}
