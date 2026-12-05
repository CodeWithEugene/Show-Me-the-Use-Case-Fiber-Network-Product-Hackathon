'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { post, type ApiError } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { fmtClock, fmtTime } from '@/lib/format'
import { RequireUser } from '@/components/shell'
import { Badge, Banner, Button, Card, Loading, Money, Page } from '@/components/ui'

type Amt = { amount: string }
interface Line { ref: string; kind: 'deposit' | 'minute' | 'early_end_bundle'; minute_from: number; minute_to: number; status: string; counted: boolean; amount: Amt; fee: Amt | null; payment_reference: string | null; paid_at: string | null; check: string }
interface Receipt {
  id: string; viewer_role: 'tutor' | 'student'; tutor: { display_name: string }; student: { display_name: string }; type: string; outcome: string
  started_at: string | null; ended_at: string | null; rate_per_minute: Amt; is_demo: boolean; lines: Line[]
  totals: { received: Amt; fees: Amt; total_paid: Amt; minutes: number }; check: { status: string; checked_at: string | null }; network: string; display_rate: { usd_per_ckb: string; kes_per_usd: string; label: string }
}
interface Verdict { verdict: 'confirmed' | 'not_matching' | 'unavailable'; checked_at: string }

const OUTCOME: Record<string, string> = { ended_by_student: 'Ended by the student', ended_by_tutor: 'Ended by the tutor', abandoned: 'Ended after a long pause', cap_declined: 'Ended at the limit', not_started: 'Never started', completed: 'Completed' }

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>()
  return <RequireUser>{() => <ReceiptView id={id} />}</RequireUser>
}

function ReceiptView({ id }: { id: string }) {
  const { data: r, error } = useApi<Receipt>(`/app/sessions/${id}/receipt`)
  if (error) return <Page title="Receipt"><Banner tone="error">{error.status === 404 ? 'We could not find this receipt.' : error.message}</Banner></Page>
  if (!r) return <Page title="Receipt"><Loading /></Page>
  const student = r.viewer_role === 'student'
  return (
    <Page wide title="Receipt" lead={`${r.tutor.display_name} and ${r.student.display_name} · ${fmtTime(r.started_at)} · ${OUTCOME[r.outcome] ?? r.outcome}`}>
      {r.network === 'testnet' && <Banner>Testnet demo. These are real Fiber Network payments with test money that has no value. Amounts use the {r.display_rate.label.toLowerCase()} of {r.display_rate.usd_per_ckb} USD per CKB.</Banner>}
      <Card className="grid gap-4 sm:grid-cols-3">
        <div><p className="text-sm text-fg-muted">Minutes</p><p className="text-2xl font-semibold">{r.totals.minutes}</p></div>
        <div><p className="text-sm text-fg-muted">{student ? 'Paid to the tutor' : 'You received'}</p><p className="text-2xl font-semibold"><Money amount={r.totals.received.amount} /></p></div>
        {student && <div><p className="text-sm text-fg-muted">Total you paid, including <Money amount={r.totals.fees.amount} /> Dakika fee</p><p className="text-2xl font-semibold"><Money amount={r.totals.total_paid.amount} /></p></div>}
      </Card>
      <Card aria-labelledby="lines">
        <h2 id="lines" className="text-xl font-semibold">Every paid minute</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-line"><th scope="col" className="py-2 pr-3">Minutes</th><th scope="col" className="py-2 pr-3">Paid at</th><th scope="col" className="py-2 pr-3">Amount</th><th scope="col" className="py-2 pr-3">Payment reference</th><th scope="col" className="py-2">Check</th></tr></thead>
            <tbody>
              {r.lines.map((l) => (
                <tr key={l.ref} className="border-b border-line align-top">
                  <th scope="row" className="py-2 pr-3 font-medium">{l.kind === 'deposit' ? `Deposit, ${l.minute_from} to ${l.minute_to}` : l.minute_from === l.minute_to ? l.minute_from : `${l.minute_from} to ${l.minute_to}`}{!l.counted ? ' (not charged)' : ''}</th>
                  <td className="py-2 pr-3">{l.paid_at ? fmtClock(l.paid_at) : '–'}</td>
                  <td className="py-2 pr-3"><Money amount={l.amount.amount} />{student && l.fee ? <span className="block text-fg-muted">+ <Money amount={l.fee.amount} /> fee</span> : null}</td>
                  <td className="py-2 pr-3"><code className="break-all font-mono text-xs">{l.payment_reference ?? '–'}</code></td>
                  <td className="py-2">{l.payment_reference ? <Check id={r.id} reference={l.payment_reference} /> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-fg-muted">Check asks both payment accounts, right now, whether this payment arrived.</p>
      </Card>
    </Page>
  )
}

function Check({ id, reference }: { id: string; reference: string }) {
  const [v, setV] = useState<Verdict | null>(null)
  const [err, setErr] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true); setErr(null)
    try { setV(await post<Verdict>(`/app/receipts/${id}/verify`, { payment_reference: reference })) } catch (e) { setErr(e as ApiError) } finally { setBusy(false) }
  }
  return (
    <span role="status" className="flex flex-col items-start gap-1">
      {v ? <Badge tone={v.verdict === 'confirmed' ? 'paid' : v.verdict === 'not_matching' ? 'error' : 'paused'}>{v.verdict === 'confirmed' ? 'Confirmed' : v.verdict === 'not_matching' ? 'Does not match' : 'Try later'}</Badge>
        : <Button variant="secondary" className="px-3 text-sm" disabled={busy} onClick={run}>Check</Button>}
      {err && <span className="text-error">{err.message}</span>}
    </span>
  )
}
