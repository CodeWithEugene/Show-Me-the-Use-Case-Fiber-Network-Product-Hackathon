'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { API_URL, post, type ApiError } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { fmtTime } from '@/lib/format'
import { RequireUser } from '@/components/shell'
import { Dialog } from '@/components/dialog'
import { Badge, Banner, Button, Card, ErrorText, LinkButton, Loading, Money, Page } from '@/components/ui'
import { DEPOSIT_STATE, STATUS, type Booking } from '@/components/booking'
import { CodeBlock } from '@/components/code-block'
import { OWN_NODE } from '@/content/demo/own-node'

export default function BookingPage() {
  const { id } = useParams<{ id: string }>()
  return <RequireUser>{() => <Detail id={id} />}</RequireUser>
}

function Detail({ id }: { id: string }) {
  const { data: b, error, reload } = useApi<Booking>(`/app/bookings/${id}`, 3000)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<ApiError | null>(null)
  if (error) return <Page title="Booking"><Banner tone="error">{error.message}</Banner></Page>
  if (!b) return <Page title="Booking"><Loading /></Page>
  const other = b.role === 'student' ? b.tutor.display_name : b.student.display_name
  const cancel = async () => {
    setOpen(false); setBusy(true); setErr(null)
    try { await post(`/app/bookings/${id}/cancel`, { expected_outcome: b.actions.cancel_outcome_now }); await reload() } catch (e) { setErr(e as ApiError); await reload() } finally { setBusy(false) }
  }
  const outcomeLine = b.actions.cancel_outcome_now === 'returned'
    ? (b.role === 'student' ? 'Your deposit comes back to you.' : 'The deposit goes back to your student.')
    : (b.role === 'student' ? `Your deposit goes to ${b.tutor.display_name} because it is less than 2 hours before the lesson.` : 'You keep the deposit because it is less than 2 hours before the lesson.')

  return (
    <Page title={`Lesson with ${other}`} lead={`${fmtTime(b.start_at)}, ${b.duration_minutes} minutes`}>
      <Card className="flex flex-col gap-3">
        <p className="flex flex-wrap items-center gap-2">Booking: <Badge tone={b.status === 'confirmed' ? 'paid' : b.status === 'requested' ? 'paused' : 'info'}>{STATUS[b.status] ?? b.status}</Badge></p>
        <p className="flex flex-wrap items-center gap-2">Deposit: <Money amount={b.deposit.amount.amount} className="font-semibold" /> <Badge tone={b.deposit.state === 'held' || b.deposit.state === 'used_for_lesson' ? 'paid' : 'info'}>{DEPOSIT_STATE[b.deposit.state] ?? b.deposit.state}</Badge></p>
        <p className="text-fg-muted">The deposit pays for the first 10 minutes when you both stay that long. If the lesson ends sooner, it is returned and only completed minutes are paid.</p>
        {b.deposit.payment_reference && <p className="text-sm">Payment reference <code className="break-all font-mono">{b.deposit.payment_reference}</code></p>}
      </Card>
      {b.deposit.own_node_invoice && (
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{OWN_NODE.title}</h2>
          <p>{OWN_NODE.body(b.deposit.pay_by ? fmtTime(b.deposit.pay_by) : null)}</p>
          <CodeBlock lang="bash" file={OWN_NODE.scriptName} code={OWN_NODE.command(b.deposit.hub_address, b.deposit.own_node_invoice)} />
          <p className="text-sm text-fg-muted"><a className="text-brand underline" href={OWN_NODE.scriptUrl}>{OWN_NODE.scriptName}</a>. {OWN_NODE.scriptHint}</p>
        </Card>
      )}
      {b.status === 'confirmed' && !b.session_id && (
        <div className="flex flex-wrap gap-3">
          <LinkButton href={new URL(b.room_url).pathname}>{b.role === 'student' ? 'Go to the room' : 'Open my room'}</LinkButton>
          <a className="inline-flex min-h-11 items-center rounded-md border border-border-strong bg-surface px-4" href={`${API_URL}${b.actions.calendar_url}`}>Add to calendar</a>
          {b.actions.can_cancel && <Button variant="secondary" disabled={busy} onClick={() => setOpen(true)}>Cancel booking</Button>}
        </div>
      )}
      {b.session_id && <LinkButton href={`/s/${b.session_id}`}>Open the session</LinkButton>}
      <ErrorText error={err} />
      <Dialog open={open} title="Cancel this booking?" onClose={() => setOpen(false)}>
        <p>{outcomeLine}</p>
        <form method="dialog" className="mt-5 flex flex-wrap gap-3">
          <Button type="submit" autoFocus>Keep the booking</Button>
          <Button variant="danger" onClick={cancel}>Cancel booking</Button>
        </form>
      </Dialog>
    </Page>
  )
}
