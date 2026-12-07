'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { post, setFrameSession, type ApiError } from '@/lib/api'
import { useApp } from '@/lib/app-context'
import { Banner, Loading } from '@/components/ui'

/** One half of the side by side demo. Signs this frame in as one demo person, then goes where they start. */
function Enter() {
  const q = useSearchParams()
  const router = useRouter()
  const { reloadMe } = useApp()
  const [err, setErr] = useState<ApiError | null>(null)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return // one sign in per frame, also under React's development double run
    started.current = true
    const role = q.get('role') === 'tutor' ? 'tutor' : 'student'
    post<{ redirect: string; demo_session: string }>('/app/demo/signin', { pair: Number(q.get('pair') ?? 1), role, frame: true })
      .then(async (r) => { setFrameSession(r.demo_session); await reloadMe(); router.replace(r.redirect) }, setErr)
  }, [q, router, reloadMe])
  return <main className="mx-auto max-w-2xl px-4 py-8">{err ? <Banner tone="error">{err.message}</Banner> : <Loading />}</main>
}

export default function DemoFrame() {
  return <Suspense><Enter /></Suspense>
}
