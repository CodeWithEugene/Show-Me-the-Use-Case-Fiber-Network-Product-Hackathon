'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Menu } from 'lucide-react'
import { Logo } from './logo'
import { GitHubLink, ThemeToggle, REPO_URL } from './nav-extras'
import { useApp, type Me } from '@/lib/app-context'
import { post } from '@/lib/api'
import { Card, LinkButton, Loading } from './ui'

const APP_NAV: Record<string, Array<[string, string]>> = {
  tutor: [['/tutor', 'Home'], ['/wallet', 'Balance'], ['/bookings', 'Bookings'], ['/sessions', 'Sessions']],
  student: [['/wallet', 'Balance'], ['/bookings', 'Bookings'], ['/sessions', 'Sessions']],
}
const SITE_NAV: Array<[string, string]> = [['/how-it-works', 'How it works'], ['/tutors', 'For tutors'], ['/developers', 'For developers'], ['/pricing', 'Pricing'], ['/demo/live', 'Live demo']]

/**
 * One navigation list at every width (modern-web-guidance "navbar"). Inline when the row fits,
 * a native popover behind a Menu button when it does not. Measured, not a fixed breakpoint.
 */
export function Header() {
  const { me, reloadMe } = useApp()
  const path = usePathname()
  const router = useRouter()
  const signOut = async () => { await post('/app/auth/signout').catch(() => undefined); await reloadMe(); router.push('/') }
  const [framed, setFramed] = useState(false)
  const header = useRef<HTMLElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => setFramed(window.self !== window.top), [])

  const links = me ? APP_NAV[me.role] ?? [] : SITE_NAV
  useEffect(() => {
    const h = header.current, row = inner.current, ul = list.current
    if (!h || !row || !ul) return
    let lastWidth = 0
    const measure = () => {
      const wasWide = h.classList.contains('is-wide')
      if (!wasWide && h.clientWidth <= lastWidth) return
      lastWidth = h.clientWidth
      const open = ul.matches(':popover-open')
      h.classList.add('is-wide', 'is-measuring')
      ul.removeAttribute('popover')
      const wide = row.scrollWidth <= row.clientWidth
      h.classList.toggle('is-wide', wide)
      if (!wide) { ul.setAttribute('popover', 'auto'); if (open) ul.showPopover() }
      requestAnimationFrame(() => h.classList.remove('is-measuring'))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(h); ro.observe(ul)
    return () => ro.disconnect()
  }, [links.length, me])
  // Close the phone menu after following a link.
  useEffect(() => { const ul = list.current; if (ul?.matches(':popover-open')) ul.hidePopover() }, [path])

  if (framed) {
    return (
      <header className="border-b border-line bg-surface">
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 px-4 py-1">
          <ul className="flex flex-1 flex-wrap gap-4">
            {(me ? APP_NAV[me.role] ?? [] : []).map(([href, label]) => (
              <li key={href}><Link href={href} aria-current={path === href ? 'page' : undefined} className="inline-flex min-h-11 items-center hover:text-brand aria-[current=page]:font-semibold aria-[current=page]:text-brand">{label}</Link></li>
            ))}
          </ul>
        </nav>
      </header>
    )
  }
  return (
    <>
      <p className="bg-surface-sunken px-4 py-1.5 text-center text-xs text-fg-muted">
        Testnet demo. Payments are real Fiber Network payments with test money that has no value.{' '}
        <Link href="/demo-status" className="text-brand underline">What is real</Link>
      </p>
      {/* /demo/live shows two other demo people side by side, so naming the window's own account there only confuses. */}
      {me?.is_demo && path !== '/demo/live' && <p className="bg-brand-tint px-4 py-1.5 text-center text-xs">Shared demo account, {me.display_name}. Some settings are locked.</p>}
      <header ref={header} className="site-header sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-md">
        <div ref={inner} className="header-inner mx-auto flex max-w-[var(--container-wide)] items-center gap-6 px-[var(--gutter)] py-2">
          <Link href={me?.role === 'tutor' ? '/tutor' : '/'} className="flex min-h-11 items-center" aria-label="Dakika home"><Logo /></Link>
          <nav aria-label="Main" className="site-nav ms-auto">
            <button type="button" className="menu-button inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4" popoverTarget="site-menu" aria-controls="site-menu">
              <Menu aria-hidden className="size-5" /><span>Menu</span>
            </button>
            <ul ref={list} id="site-menu" popover="auto" className="site-menu rounded-xl border border-line bg-surface p-2 shadow-[var(--shadow-3)]">
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} aria-current={path === href ? 'page' : undefined} className="flex min-h-11 items-center rounded-full px-4 text-fg-muted hover:text-fg aria-[current=page]:bg-brand-tint aria-[current=page]:text-fg">{label}</Link>
                </li>
              ))}
              <li><GitHubLink /></li>
              <li><ThemeToggle /></li>
              <li className="menu-action">
                {me === undefined ? null : me
                  ? <button type="button" onClick={signOut} className="flex min-h-11 w-full items-center rounded-full px-4 text-fg-muted hover:text-fg">Sign out</button>
                  : <Link href="/signin" className="flex min-h-11 items-center justify-center rounded-full bg-fg px-5 font-medium text-bg hover:opacity-90">Sign in</Link>}
              </li>
            </ul>
          </nav>
        </div>
      </header>
    </>
  )
}

export function Footer() {
  const [framed, setFramed] = useState(true)
  useEffect(() => setFramed(window.self !== window.top), [])
  if (framed) return null
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-[var(--container-wide)] gap-10 px-[var(--gutter)] py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-sm text-fg-muted">Lessons that cannot go unpaid. Private tutors are paid minute by minute while they teach, over the Fiber Network on Nervos CKB.</p>
        </div>
        <nav aria-label="Product">
          <h2 className="text-sm font-semibold">Product</h2>
          <ul className="mt-3 flex flex-col gap-1 text-sm text-fg-muted">
            {SITE_NAV.map(([href, label]) => <li key={href}><Link href={href} className="inline-flex min-h-9 items-center hover:text-fg">{label}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label="More">
          <h2 className="text-sm font-semibold">More</h2>
          <ul className="mt-3 flex flex-col gap-1 text-sm text-fg-muted">
            <li><Link href="/demo-status" className="inline-flex min-h-9 items-center hover:text-fg">What is real in this demo</Link></li>
            <li><Link href="/signin" className="inline-flex min-h-9 items-center hover:text-fg">Sign in</Link></li>
            <li><a href={REPO_URL} target="_blank" rel="noopener" className="inline-flex min-h-9 items-center hover:text-fg">Source code</a></li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-line px-4 py-5 text-center text-xs text-fg-muted">Testnet demo built for the Fiber Network hackathon, December 2026. No real money moves.</p>
    </footer>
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
