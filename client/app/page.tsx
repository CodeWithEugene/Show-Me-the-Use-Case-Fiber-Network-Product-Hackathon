import { CalendarCheck, Timer, PauseCircle, ReceiptText } from 'lucide-react'
import { LiveProof, LiveStats } from '@/components/live-proof'
import { Banner, Comparison, Feature, FeatureArt, Hero, PillLink, SectionHead, wrap } from '@/components/marketing'

export default function Home() {
  return (
    <main>
      <Hero
        eyebrow="For private tutors"
        gradient="Lessons that"
        plain="cannot go unpaid."
        lead="Your student books a time and a deposit is held. While you teach, every minute is paid to you as it ends. If they do not show up, you keep the deposit. Nobody chases anyone for money."
      >
        <PillLink href="/demo/live">Watch a live lesson</PillLink>
        <PillLink href="/how-it-works" variant="ghost">How it works</PillLink>
        <div className="basis-full"><LiveProof /></div>
      </Hero>

      <section className={`${wrap} border-y border-line py-6`}>
        <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm text-fg-muted">
          <li>Runs on the <strong className="text-fg">Fiber Network</strong></li>
          <li>Settles on <strong className="text-fg">Nervos CKB</strong></li>
          <li>Prices in <strong className="text-fg">KES</strong> and <strong className="text-fg">USD</strong></li>
          <li>Sign in with <strong className="text-fg">email</strong>, nothing to install</li>
        </ul>
      </section>

      <Feature eyebrow="Bookings" title="A deposit that" gradient="settles itself." art={<FeatureArt Icon={CalendarCheck} />}>
        <p>When a student books, ten minutes of the lesson are held. Nobody can spend them until the lesson happens or the booking is settled.</p>
        <p>Both of you turn up, and the deposit pays for the first ten minutes. The student does not, and you keep it. You do not, and it goes straight back to them.</p>
      </Feature>
      <Feature flip eyebrow="Paid as you teach" title="Earnings that arrive" gradient="while you teach." art={<FeatureArt Icon={Timer} hue={-25} />}>
        <p>After the deposit, each minute is its own payment from your student to you, done in under a second. You watch your earnings count up during the lesson.</p>
        <p>You keep your whole rate. Students pay a 2.5 percent fee on top, shown before they start.</p>
      </Feature>
      <Feature eyebrow="Fair to students" title="Pay only for" gradient="the minutes you get." art={<FeatureArt Icon={PauseCircle} hue={30} />}>
        <p>Students set a spending limit before they start. If the call drops or either of you leaves, paying pauses within seconds and picks up again when you are both back.</p>
        <p>Stop whenever you like. There are no packages to buy up front.</p>
      </Feature>
      <Feature flip eyebrow="Receipts" title="Every minute," gradient="accounted for." art={<FeatureArt Icon={ReceiptText} hue={-50} />}>
        <p>Each lesson ends with a receipt that lists every paid minute with its Fiber Network payment reference, so both of you can check it.</p>
      </Feature>

      <Banner>
        <p className="eyebrow text-white/80">Measured, not promised</p>
        <h2 className="mt-3 mb-10 max-w-2xl text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">Real payments, every minute, on a live payment network.</h2>
        <LiveStats />
      </Banner>

      <section className={`${wrap} py-14`}>
        <SectionHead eyebrow="For tutors" title="Keep your rate." gradient="All of it." lead="What a tutor keeps from a $15 lesson taught to a student found on their own, compared with the usual ways of getting paid." />
        <Comparison />
        <p className="mt-3 text-sm text-fg-muted">Marketplace commissions apply to students the marketplace finds for you. In production a cash out to M-Pesa costs about 1 percent through a licensed partner.</p>
      </section>

      <Banner>
        <div className="grid items-center gap-8 md:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 className="text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">See a lesson pay out in real time.</h2>
            <p className="mt-3 text-white/85">Open the tutor and the student side by side. Start a lesson, drop the connection, and watch what happens to the money.</p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <a href="/demo/live" className="inline-flex min-h-12 items-center rounded-full bg-white px-6 font-medium text-[#2A1C66] hover:opacity-90">Open the live demo</a>
            <a href="/tutors" className="inline-flex min-h-12 items-center rounded-full border border-white/50 px-6 font-medium text-white hover:bg-white/10">For tutors</a>
          </div>
        </div>
      </Banner>
    </main>
  )
}
