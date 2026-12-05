'use client'
import Link from 'next/link'
import { useApi } from '@/lib/use-api'
import { fmtTime, plural } from '@/lib/format'
import { RequireUser } from '@/components/shell'
import { Readiness } from '@/components/readiness'
import { CopyLink } from '@/components/copy-link'
import { Card, LinkButton, Loading, Money, Page, Stat } from '@/components/ui'

type Panel<T> = { status: 'ok'; data: T } | { status: 'error' }
interface Home {
  readiness: Panel<{ state: string }>; balance: Panel<{ withdrawable: string }>; earned_today: Panel<{ amount: string }>
  upcoming_bookings: Panel<Array<{ id: string; student_display_name: string; start_at: string; duration_minutes: number }>>
  recent_sessions: Panel<Array<{ id: string; student_display_name: string; ended_at: string; minutes_paid: number; deposit_minutes: number; tutor_received: string }>>
  links: { room_url: string; booking_url: string } | null; profile_status: string
}
const sorry = <p className="text-fg-muted">We could not load this right now.</p>
const path = (url: string) => new URL(url).pathname

export default function TutorHome() {
  return <RequireUser role="tutor">{(me) => <HomeView name={me.display_name} />}</RequireUser>
}

function HomeView({ name }: { name: string }) {
  const { data } = useApi<Home>('/app/tutor/home', 5000)
  if (!data) return <Page title={`Hello, ${name}`}><Loading /></Page>
  if (data.profile_status !== 'published') {
    return <Page title={`Hello, ${name}`}><Card><p>Finish your profile to get your room and booking links.</p><LinkButton href="/tutor/setup" className="mt-4">Set up my profile</LinkButton></Card></Page>
  }
  return (
    <Page wide title={`Hello, ${name}`}>
      <Card className="flex flex-wrap items-center justify-between gap-4">
        {data.readiness.status === 'ok' ? <Readiness state={data.readiness.data.state} /> : sorry}
        <div className="flex flex-wrap gap-3">
          {data.links && <LinkButton href={path(data.links.room_url)}>Open my room</LinkButton>}
          <LinkButton href="/tutor/setup" variant="secondary">Edit profile</LinkButton>
        </div>
      </Card>
      <div className="grid gap-5 sm:grid-cols-2">
        <Card><Stat label="Earned today">{data.earned_today.status === 'ok' ? <Money amount={data.earned_today.data.amount} /> : '–'}</Stat></Card>
        <Card><Stat label="Available to withdraw">{data.balance.status === 'ok' ? <Money amount={data.balance.data.withdrawable} /> : '–'}</Stat><Link href="/wallet" className="mt-2 inline-flex min-h-11 items-center text-brand underline">Withdraw</Link></Card>
      </div>
      {data.links && (
        <Card aria-labelledby="links">
          <h2 id="links" className="text-xl font-semibold">Share your links</h2>
          <div className="mt-3 flex flex-col gap-2">
            <CopyLink label="Room" url={data.links.room_url} />
            <CopyLink label="Booking page" url={data.links.booking_url} />
          </div>
        </Card>
      )}
      <Card aria-labelledby="upcoming">
        <h2 id="upcoming" className="text-xl font-semibold">Upcoming bookings</h2>
        {data.upcoming_bookings.status !== 'ok' ? sorry : data.upcoming_bookings.data.length === 0 ? <p className="mt-2 text-fg-muted">No bookings yet. Share your booking page.</p> : (
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {data.upcoming_bookings.data.map((b) => <li key={b.id} className="py-2"><Link href={`/bookings/${b.id}`} className="text-brand underline">{b.student_display_name}</Link>, {fmtTime(b.start_at)}, {b.duration_minutes} minutes</li>)}
          </ul>
        )}
      </Card>
      <Card aria-labelledby="recent">
        <h2 id="recent" className="text-xl font-semibold">Recent sessions</h2>
        {data.recent_sessions.status !== 'ok' ? sorry : data.recent_sessions.data.length === 0 ? <p className="mt-2 text-fg-muted">No sessions yet.</p> : (
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {data.recent_sessions.data.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2">
                <Link href={`/receipts/${s.id}`} className="text-brand underline">{s.student_display_name}, {fmtTime(s.ended_at)}</Link>
                <span>{plural(s.minutes_paid + s.deposit_minutes, 'minute')} · <Money amount={s.tutor_received} /></span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  )
}
