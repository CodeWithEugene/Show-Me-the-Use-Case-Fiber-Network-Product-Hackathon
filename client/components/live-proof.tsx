'use client'
import { useApi } from '@/lib/use-api'

interface Snapshot { last_7d: { demo: { paid_session_minutes: number; tick_success_rate: number | null; payment_latency_seconds_p50: number | null; sessions: number } } }

/** Measured numbers from the running system, so the claims on this page can be checked. */
export function LiveProof() {
  const { data } = useApi<Snapshot>('/app/demo/snapshot')
  const d = data?.last_7d.demo
  if (!d || d.paid_session_minutes === 0) return null
  return (
    <p className="mt-6 rounded-md border border-line bg-surface px-4 py-3 text-sm">
      Last 7 days on the Fiber testnet: <strong>{d.paid_session_minutes}</strong> paid minutes in <strong>{d.sessions}</strong> lessons,{' '}
      {d.tick_success_rate !== null && <><strong>{(d.tick_success_rate * 100).toFixed(1)}%</strong> paid first time, </>}
      {d.payment_latency_seconds_p50 !== null && <>half of them settled within <strong>{d.payment_latency_seconds_p50.toFixed(2)} s</strong>.</>}
    </p>
  )
}
