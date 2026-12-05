'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { CircleDot } from 'lucide-react'
import { post, type ApiError } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { useApp } from '@/lib/app-context'
import { fmtClock, fmtTime } from '@/lib/format'
import { Banner, Button, Card, ErrorText, LinkButton, Loading, Money, Page } from '@/components/ui'

interface Room {
  slug: string; canonical_slug: string
  tutor: { id: string; display_name: string; subject: string; rate_per_minute: string; avatar: { initials: string }; bio: string | null; languages: string[]; is_demo: boolean }
  tutor_ready: boolean; tutor_busy: boolean; my_open_session_id: string | null; my_open_booking: { id: string; start_at: string } | null
  waiting: Array<{ session_id: string; state: string; student: { display_name: string }; present: boolean; waiting_since: string }> | null
}

export default function RoomPage() {
  const { slug } = useParams<{ slug: string }>()
  const { me } = useApp()
  const router = useRouter()
  const room = useApi<Room>(`/app/rooms/${slug}`, 5000)
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const r = room.data

  useEffect(() => { if (r && r.canonical_slug !== slug) router.replace(`/r/${r.canonical_slug}`) }, [r, slug, router])

  if (room.error) return <Page title="Room"><Banner tone="error">{room.error.status === 404 ? 'We could not find this room. Check the link with your tutor.' : room.error.message}</Banner></Page>
  if (!r || me === undefined) return <Page title="Room"><Loading /></Page>
  const isOwner = me?.id === r.tutor.id
  const join = async () => {
    setBusy(true); setError(null)
    try {
      const s = await post<{ id: string }>('/app/sessions', r.my_open_booking ? { booking_id: r.my_open_booking.id } : { room_slug: r.canonical_slug })
      router.push(`/s/${s.id}`)
    } catch (e) { setError(e as ApiError); setBusy(false) }
  }

  return (
    <Page title={isOwner ? 'Your room' : `${r.tutor.display_name}'s room`}>
      <Card className="flex items-start gap-4">
        <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-tint text-xl font-bold text-brand">{r.tutor.avatar.initials}</span>
        <div>
          <h2 className="text-xl font-semibold">{r.tutor.display_name}</h2>
          <p className="text-fg-muted">{r.tutor.subject} · <Money amount={r.tutor.rate_per_minute} /> a minute{r.tutor.languages.length ? ` · ${r.tutor.languages.join(', ')}` : ''}</p>
          {r.tutor.bio && <p className="mt-2">{r.tutor.bio}</p>}
          <p className="mt-2 text-sm">You only pay for the minutes you get. If the call drops, the meter stops.</p>
        </div>
      </Card>

      {isOwner ? (
        <Card aria-labelledby="waiting">
          <h2 id="waiting" className="text-xl font-semibold">Students waiting</h2>
          {!r.waiting?.length ? <p className="mt-2 text-fg-muted">Nobody is waiting. Students who open your room link appear here.</p> : (
            <ul className="mt-3 flex flex-col divide-y divide-line">
              {r.waiting.map((w) => (
                <li key={w.session_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-2">
                    <CircleDot aria-hidden className={`size-4 ${w.present ? 'text-paid' : 'text-fg-muted'}`} />
                    {w.student.display_name}, {w.present ? 'here' : 'away'} since {fmtClock(w.waiting_since)}{w.state !== 'created' ? ' (in session)' : ''}
                  </span>
                  <LinkButton href={`/s/${w.session_id}`}>Join</LinkButton>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : !me ? (
        <Card><LinkButton href={`/signin?next=${encodeURIComponent(`/r/${slug}`)}`}>Sign in to join</LinkButton></Card>
      ) : me.role !== 'student' ? (
        <Banner>Only students can join a room.</Banner>
      ) : (
        <Card className="flex flex-col gap-3">
          {!r.tutor_ready && <Banner tone="paused">We are still setting up {r.tutor.display_name}&apos;s payment account. Sessions will start once it is ready.</Banner>}
          {r.tutor_busy && !r.my_open_session_id && <Banner tone="paused">{r.tutor.display_name} is in another session right now. You can wait here.</Banner>}
          {r.my_open_booking && <p>Your booked session at {fmtTime(r.my_open_booking.start_at)}.</p>}
          {r.my_open_session_id ? <LinkButton href={`/s/${r.my_open_session_id}`}>Back to your session</LinkButton>
            : <Button disabled={busy} onClick={join}>{r.my_open_booking ? 'Join your booked session' : `Join ${r.tutor.display_name}'s room`}</Button>}
          <ErrorText error={error} />
          <p className="text-sm text-fg-muted">Want a fixed time instead? <Link className="text-brand underline" href={`/b/${r.canonical_slug}`}>Book a lesson</Link>.</p>
        </Card>
      )}
    </Page>
  )
}
