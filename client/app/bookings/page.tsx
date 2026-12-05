'use client'
import Link from 'next/link'
import { useState } from 'react'
import { useApi } from '@/lib/use-api'
import { fmtTime } from '@/lib/format'
import { RequireUser } from '@/components/shell'
import { Badge, Card, Loading, Money, Page } from '@/components/ui'
import { STATUS, type Booking } from '@/components/booking'

export default function BookingsPage() {
  return <RequireUser>{() => <List />}</RequireUser>
}

function List() {
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming')
  const { data } = useApi<{ data: Booking[] }>(`/app/bookings?scope=${scope}`)
  return (
    <Page title="Bookings">
      <div role="group" aria-label="Show" className="flex gap-2">
        {(['upcoming', 'past'] as const).map((s) => (
          <button key={s} type="button" aria-pressed={scope === s} onClick={() => setScope(s)} className="min-h-11 rounded-md border border-border-strong px-4 aria-pressed:bg-brand aria-pressed:text-on-brand">{s === 'upcoming' ? 'Upcoming' : 'Past'}</button>
        ))}
      </div>
      <Card>
        {!data ? <Loading /> : data.data.length === 0 ? <p className="text-fg-muted">No {scope} bookings.</p> : (
          <ul className="flex flex-col divide-y divide-line">
            {data.data.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link href={`/bookings/${b.id}`} className="text-brand underline">{b.role === 'student' ? b.tutor.display_name : b.student.display_name}, {fmtTime(b.start_at)}</Link>
                <span className="flex items-center gap-3">{b.duration_minutes} min · <Money amount={b.deposit.amount.amount} /> deposit <Badge tone={b.status === 'confirmed' ? 'paid' : b.status === 'requested' ? 'paused' : 'info'}>{STATUS[b.status] ?? b.status}</Badge></span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  )
}
