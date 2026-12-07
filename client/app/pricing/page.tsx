import type { Metadata } from 'next'
import { Check } from 'lucide-react'
import { Faq, Hero, HeroArt, PillLink, SectionHead, wrap } from '@/components/marketing'

export const metadata: Metadata = { title: 'Pricing', description: 'Tutors keep their whole rate. Students pay a 2.5 percent fee, shown before they start.' }

const PLANS = [
  { name: 'Tutors', price: 'Free', note: 'You keep 100 percent of your rate', items: ['Booking page and room link', 'Paid minute by minute during lessons', 'Deposit kept when a student does not show', 'A receipt for every lesson'], cta: ['/signin', 'Start as a tutor'], featured: true },
  { name: 'Students', price: '2.5%', note: 'On top of the tutor\'s rate, shown before you start', items: ['Pay only for finished minutes', 'A spending limit you set', 'Deposit returned if the tutor does not show', 'Paying pauses if the call drops'], cta: ['/demo/live', 'See a lesson'], featured: false },
  { name: 'Tutor Pro', price: 'Later', note: 'About $5 a month, after the pilot', items: ['Calendar sync', 'Invoices and tax export', 'Booking page extras'], cta: null, featured: false },
] as const

const FAQ: Array<[string, string]> = [
  ['How much is the deposit?', 'Ten minutes at the tutor\'s rate, plus the 2.5 percent fee. It pays for the first ten minutes when the lesson happens.'],
  ['Why does the student pay the fee?', 'So the tutor receives exactly the rate they set. The student sees the fee before every lesson and booking.'],
  ['Are there other costs?', 'In production, cashing out to M-Pesa through a licensed partner costs about 1 percent. In this testnet demo nothing costs real money.'],
]

export default function Pricing() {
  return (
    <main>
      <Hero eyebrow="Pricing" gradient="One small fee." plain="Nothing else." lead="Tutors keep their whole rate. Students pay 2.5 percent on top, and see it before they start." visual={<HeroArt kind="tiers" src="/art/pricing-tiers.webp" />}>
        <PillLink href="/signin">Get started</PillLink>
      </Hero>
      <section className={`${wrap} pb-12`}>
        <ul className="grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => (
            <li key={p.name} className={`flex flex-col rounded-3xl p-7 ${p.featured ? 'bg-banner' : 'border border-line bg-surface'}`}>
              <h2 className="text-lg font-semibold">{p.name}</h2>
              <p className="mt-4 font-display text-5xl font-bold">{p.price}</p>
              <p className={`mt-2 ${p.featured ? 'text-white/85' : 'text-fg-muted'}`}>{p.note}</p>
              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {p.items.map((i) => <li key={i} className="flex gap-2"><Check aria-hidden className="mt-0.5 size-5 shrink-0" />{i}</li>)}
              </ul>
              {p.cta && <a href={p.cta[0]} className={`mt-8 inline-flex min-h-12 items-center justify-center rounded-full px-6 font-medium ${p.featured ? 'bg-white text-[#2A1C66]' : 'border border-line'}`}>{p.cta[1]}</a>}
            </li>
          ))}
        </ul>
      </section>
      <section className={`${wrap} py-12`}>
        <SectionHead eyebrow="Questions" title="About" gradient="the money." />
        <Faq items={FAQ} />
      </section>
    </main>
  )
}
