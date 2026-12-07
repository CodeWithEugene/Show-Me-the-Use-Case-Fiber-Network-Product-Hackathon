'use client'
import { useState, type FormEvent } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { post, type ApiError } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { useApp } from '@/lib/app-context'
import { fmtClock, fmtDay } from '@/lib/format'
import { OWN_NODE } from '@/content/demo/own-node'
import { Banner, Button, Card, ErrorText, Field, LinkButton, Loading, Money, Page, inputCls } from '@/components/ui'

type Amt = { amount: string }
interface BookingPage {
  tutor: { display_name: string; subject: string; slug: string; ready: boolean }
  rate_per_minute: Amt; deposit: { minutes: number; amount: Amt; expected_fee: Amt }
  late_cancel_policy: 'deposit_to_tutor' | 'refund'; late_cancel_window_hours: number
  durations: number[]; estimate: { lesson: Amt; fee: Amt; total: Amt }; slots: string[]
}

export default function BookPage() {
  const { slug } = useParams<{ slug: string }>()
  const { me } = useApp()
  const router = useRouter()
  const [duration, setDuration] = useState(45)
  const page = useApi<BookingPage>(`/app/booking-pages/${slug}?duration_minutes=${duration}`)
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const [ownNode, setOwnNode] = useState(false)
  const p = page.data

  if (page.error) return <Page title="Book a lesson"><Banner tone="error">{page.error.status === 404 ? 'We could not find this booking page.' : page.error.message}</Banner></Page>
  if (!p) return <Page title="Book a lesson"><Loading /></Page>

  const days = new Map<string, string[]>()
  for (const s of p.slots) { const d = fmtDay(s); days.set(d, [...(days.get(d) ?? []), s]) }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const start = new FormData(e.currentTarget).get('slot')
    if (!start) return setError({ message: 'Choose a time.' } as ApiError)
    setBusy(true); setError(null)
    try {
      const b = await post<{ id: string }>('/app/bookings', { tutor_slug: p.tutor.slug, start_at: String(start), duration_minutes: duration, expected_deposit: p.deposit.amount.amount, pay_from: ownNode ? 'own_node' : 'dakika' })
      router.push(`/bookings/${b.id}`)
    } catch (x) { setError(x as ApiError); void page.reload(); setBusy(false) }
  }

  return (
    <Page title={`Book ${p.tutor.display_name}`} lead={p.tutor.subject}>
      <Card>
        <p><Money amount={p.rate_per_minute.amount} /> a minute. You pay for the minutes you use.</p>
        <p className="mt-2">
          Booking holds a deposit of <Money amount={p.deposit.amount.amount} /> ({p.deposit.minutes} minutes). It pays for your first {p.deposit.minutes} minutes.
          If {p.tutor.display_name} does not show, it comes back to you. {p.late_cancel_policy === 'refund'
            ? 'If you cancel late, it still comes back to you.'
            : `If you cancel less than ${p.late_cancel_window_hours} hours before, it goes to ${p.tutor.display_name}.`}
        </p>
      </Card>
      {!me ? (
        <Card><LinkButton href={`/signin?next=${encodeURIComponent(`/b/${slug}`)}`}>Sign in to book</LinkButton></Card>
      ) : me.role !== 'student' ? <Banner>Only students can book lessons.</Banner> : (
        <Card>
          <form onSubmit={submit} className="flex flex-col gap-5">
            <Field id="duration" label="Lesson length">
              <select id="duration" name="duration" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={inputCls}>
                {p.durations.map((d) => <option key={d} value={d}>{d} minutes</option>)}
              </select>
            </Field>
            <p>Estimated total for {duration} minutes: <Money amount={p.estimate.total.amount} className="font-semibold" />, including Dakika&apos;s fee of <Money amount={p.estimate.fee.amount} />.</p>
            {days.size === 0 ? <p className="text-fg-muted">No open times right now.</p> : [...days].slice(0, 7).map(([day, slots]) => (
              <fieldset key={day} className="flex flex-wrap gap-2">
                <legend className="mb-2 font-medium">{day}</legend>
                {slots.map((s) => (
                  <label key={s} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong px-3 has-[:checked]:bg-brand-tint has-[:checked]:font-semibold">
                    <input type="radio" name="slot" value={s} className="size-4" />{fmtClock(s)}
                  </label>
                ))}
              </fieldset>
            ))}
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={ownNode} onChange={(e) => setOwnNode(e.target.checked)} className="mt-1 size-4" />
              <span>{OWN_NODE.choice} <span className="text-fg-muted">{OWN_NODE.choiceHint}</span></span>
            </label>
            <ErrorText error={error} />
            <Button type="submit" disabled={busy || !p.tutor.ready}>Book and hold <Money amount={p.deposit.amount.amount} /></Button>
            <p className="text-sm text-fg-muted">Times are shown in your time zone.</p>
          </form>
        </Card>
      )}
    </Page>
  )
}
