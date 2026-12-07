import type { Metadata } from 'next'
import { BadgeCheck, CalendarX, Link2, Wallet2 } from 'lucide-react'
import { Banner, Comparison, Hero, HeroArt, PillLink, SectionHead, wrap } from '@/components/marketing'

export const metadata: Metadata = { title: 'For tutors', description: 'Keep your whole rate, get paid during the lesson, and stop losing money to no-shows.' }

const POINTS = [
  { Icon: BadgeCheck, title: 'Keep your whole rate', body: 'You set the price and receive all of it. Students pay a 2.5 percent fee on top, shown before they start.' },
  { Icon: Wallet2, title: 'Paid during the lesson', body: 'No more chasing payments at the end of the month. Each finished minute is already in your balance.' },
  { Icon: CalendarX, title: 'No-shows paid for', body: 'A booking holds ten minutes up front. If your student does not turn up, you keep it.' },
  { Icon: Link2, title: 'One link to share', body: 'Your booking page and room work in any browser. Students sign in with an email, nothing to install.' },
]

export default function Tutors() {
  return (
    <main>
      <Hero visual={<HeroArt kind="hourglass" src="/art/minutes-hourglass.webp" />} eyebrow="For tutors" gradient="Keep your rate." plain="All of it." lead="Dakika is for tutors who find their own students, at home or abroad, and are tired of late payments, packages paid up front and lessons nobody turned up for.">
        <PillLink href="/signin">Start as a tutor</PillLink>
        <PillLink href="/demo/live" variant="ghost">See a lesson first</PillLink>
      </Hero>

      <section className={`${wrap} py-12`}>
        <ul className="grid gap-4 sm:grid-cols-2">
          {POINTS.map(({ Icon, title, body }) => (
            <li key={title} className="rounded-2xl border border-line bg-surface p-6">
              <span className="bg-banner inline-grid size-12 place-items-center rounded-xl"><Icon aria-hidden className="size-6" /></span>
              <h2 className="mt-4 text-xl font-semibold">{title}</h2>
              <p className="mt-2 text-fg-muted">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${wrap} py-12`}>
        <SectionHead eyebrow="The difference" title="What you keep from" gradient="a $15 lesson." />
        <Comparison />
        <p className="mt-3 text-sm text-fg-muted">Marketplace commissions apply to students the marketplace finds for you. In production a cash out to M-Pesa costs about 1 percent through a licensed partner. In this testnet demo it is simulated.</p>
      </section>

      <Banner>
        <div className="grid items-center gap-8 md:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 className="text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">Set up in about two minutes.</h2>
            <p className="mt-3 text-white/85">Sign in with your email, set your rate and subjects, and share your link.</p>
          </div>
          <div className="flex md:justify-end"><a href="/signin" className="inline-flex min-h-12 items-center rounded-full bg-white px-6 font-medium text-[#2A1C66] hover:opacity-90">Start as a tutor</a></div>
        </div>
      </Banner>
    </main>
  )
}
