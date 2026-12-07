'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { useApp, type Me } from '@/lib/app-context'
import { post } from '@/lib/api'
import { Card, LinkButton, Loading } from './ui'

const NAV: Record<string, Array<[string, string]>> = {
  tutor: [['/tutor', 'Home'], ['/wallet', 'Balance'], ['/bookings', 'Bookings'], ['/sessions', 'Sessions']],
  student: [['/wallet', 'Balance'], ['/bookings', 'Bookings'], ['/sessions', 'Sessions']],
}

export function Header() {
  const { me, reloadMe } = useApp()
  const path = usePathname()
  const router = useRouter()
  const signOut = async () => { await post('/app/auth/signout').catch(() => undefined); await reloadMe(); router.push('/') }
  // Inside the side by side demo the outer page already carries the banners and the frame is short.
  const [framed, setFramed] = useState(false)
  useEffect(() => setFramed(window.self !== window.top), [])
  if (framed) {
    return (
      <header className="border-b border-line bg-surface">
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 px-4 py-1">
          <ul className="flex flex-1 flex-wrap gap-4">
            {(me ? NAV[me.role] ?? [] : []).map(([href, label]) => (
              <li key={href}><Link href={href} aria-current={path === href ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:text-brand aria-[current=page]:font-semibold aria-[current=page]:text-brand">{label}</Link></li>
            ))}
          </ul>
        </nav>
      </header>
    )
  }
  return (
    <>
      <p className="bg-highlight px-4 py-2 text-center text-sm text-on-brand">
        Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value.{' '}
        <Link href="/demo-status" className="underline">What is real</Link>
      </p>
      {me?.is_demo && (
        <p className="bg-brand-tint px-4 py-2 text-center text-sm">
          You are using a shared demo account ({me.display_name}). Some settings are locked.
        </p>
      )}
      <header className="border-b border-line bg-surface">
        <nav aria-label="Main" className="mx-auto flex max-w-[var(--container-content)] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href={me?.role === 'tutor' ? '/tutor' : '/'} className="font-display text-2xl font-bold text-brand">Dakika</Link>
          <ul className="flex flex-1 flex-wrap gap-4">
            {(me ? NAV[me.role] ?? [] : []).map(([href, label]) => (
              <li key={href}>
                <Link href={href} aria-current={path === href ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:text-brand aria-[current=page]:font-semibold aria-[current=page]:text-brand">{label}</Link>
              </li>
            ))}
          </ul>
          {me === undefined ? null : me ? (
            <button type="button" onClick={signOut} className="min-h-11 text-fg-muted hover:text-fg">Sign out</button>
          ) : (
            <span className="flex gap-4"><Link href="/demo" className="inline-flex min-h-11 items-center">Try the demo</Link><Link href="/signin" className="inline-flex min-h-11 items-center font-semibold text-brand">Sign in</Link></span>
          )}
        </nav>
      </header>
    </>
  )
}

/** Renders children only for a signed in user (of the given role, when set). */
export function RequireUser({ role, children }: { role?: 'tutor' | 'student'; children: (me: Me) => ReactNode }) {
  const { me } = useApp()
  const path = usePathname()
  if (me === undefined) return <main className="mx-auto max-w-2xl px-4 py-8"><Loading /></main>
  if (!me) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8">
        <Card>
          <h1 className="text-2xl font-bold">Sign in to continue</h1>
          <p className="mt-2 text-fg-muted">This page needs you to be signed in.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <LinkButton href={`/signin?next=${encodeURIComponent(path)}`}>Sign in</LinkButton>
            <LinkButton href="/demo" variant="secondary">Use a demo account</LinkButton>
          </div>
        </Card>
      </main>
    )
  }
  if (role && me.role !== role) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8">
        <Card><h1 className="text-2xl font-bold">This page is for {role}s</h1><p className="mt-2 text-fg-muted">You are signed in as a {me.role}.</p></Card>
      </main>
    )
  }
  return <>{children(me)}</>
}
