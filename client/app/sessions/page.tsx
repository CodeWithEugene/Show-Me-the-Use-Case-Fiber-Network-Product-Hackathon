'use client'
import Link from 'next/link'
import { useApi } from '@/lib/use-api'
import { fmtTime, plural } from '@/lib/format'
import { RequireUser } from '@/components/shell'
import { Card, Loading, Money, Page } from '@/components/ui'

interface Row { id: string; kind: string; occurred_at: string; other: { display_name: string }; type: string; outcome: string; minutes: number; amount: { amount: string }; href: string }

export default function SessionsPage() {
  return <RequireUser>{(me) => <List tutor={me.role === 'tutor'} />}</RequireUser>
}

function List({ tutor }: { tutor: boolean }) {
  const { data } = useApi<{ data: Row[] }>('/app/receipts?limit=50')
  return (
    <Page title="Sessions" lead={tutor ? 'Every session and what you received.' : 'Every session and what you paid, with receipts.'}>
      <Card>
        {!data ? <Loading /> : data.data.length === 0 ? <p className="text-fg-muted">No sessions yet.</p> : (
          <ul className="flex flex-col divide-y divide-line">
            {data.data.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link href={r.href} className="text-brand underline">{r.other.display_name}, {fmtTime(r.occurred_at)}</Link>
                <span>{r.type === 'booked' ? 'Booked' : 'Walk in'} · {plural(r.minutes, 'minute')} · <Money amount={r.amount.amount} className="font-medium" /></span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  )
}
