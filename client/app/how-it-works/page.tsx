import type { Metadata } from 'next'
import { Banner, Faq, FeatureArt, Hero, MinuteDial, PillLink, SectionHead, Steps, wrap } from '@/components/marketing'

export const metadata: Metadata = { title: 'How it works', description: 'How Dakika pays tutors minute by minute, holds a deposit for bookings and handles no-shows fairly.' }

const OUTCOMES: Array<[string, string]> = [
  ['Both of you turn up', 'The deposit pays for the first ten minutes. After that each minute is paid as it ends.'],
  ['The student does not turn up', 'After the grace period the tutor keeps the deposit.'],
  ['The tutor does not turn up', 'After the grace period the deposit goes back to the student, automatically.'],
  ['The lesson ends early', 'The student pays for the minutes taught. The rest of the deposit goes back.'],
  ['The call drops', 'Paying pauses within seconds and starts again when you are both back. Nothing is charged while paused.'],
]

const FAQ: Array<[string, string]> = [
  ['Where does the lesson itself happen?', 'On the call you already use, Zoom, Google Meet or WhatsApp. Keep the Dakika room open beside it, so it knows you are both there. A call built into Dakika is on the roadmap.'],
  ['Do I need to know anything about crypto?', 'No. You sign in with your email and see prices in Kenyan shillings or US dollars. Dakika handles the payment network for you.'],
  ['Is this real money?', 'Not yet. This is a testnet demo. The payments are real payments on the Fiber Network, made with test money that has no value. Adding money and cashing out to M-Pesa are simulated and labelled.'],
  ['What stops a student from leaving without paying?', 'They cannot owe you more than the minute in progress. Every finished minute is already paid, and a booked lesson starts with ten minutes held.'],
  ['Who holds the money in this demo?', 'Dakika runs the payment accounts for everyone in this build, so you are trusting Dakika, not your student. Moving those accounts onto your own device is on the roadmap.'],
]

export default function HowItWorks() {
  return (
    <main>
      <Hero eyebrow="How it works" gradient="Paid by the minute," plain="while the lesson happens." lead="Dakika sits beside your usual video call. It holds a deposit when a student books, then pays the tutor for each minute as it ends." visual={<MinuteDial className="mx-auto w-full max-w-sm" />}>
        <PillLink href="/demo/live">Try it, both sides</PillLink>
      </Hero>

      <section className={`${wrap} py-12`}>
        <SectionHead eyebrow="For tutors" title="Three steps" gradient="to get paid." />
        <Steps items={[
          ['Set your rate', 'Sign in with your email, choose a price per minute and your subjects. Your room and booking page are ready straight away.'],
          ['Share your link', 'Send your booking page or room link on WhatsApp, email or wherever you talk to students.'],
          ['Teach and get paid', 'Your earnings count up during the lesson. Every minute is in your balance before the next one ends.'],
        ]} />
      </section>

      <section className={`${wrap} py-12`}>
        <SectionHead eyebrow="For students" title="Pay for" gradient="what you get." />
        <Steps items={[
          ['Book or join', 'Pick a time on your tutor\'s booking page, or join their room for a lesson right now.'],
          ['Set a limit', 'Choose the most a lesson can cost, including the 2.5 percent fee. You can raise it during the lesson.'],
          ['Stop any time', 'You pay only for finished minutes. If the call drops, paying pauses until you are back.'],
        ]} />
      </section>

      <section className={`${wrap} py-12`}>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <SectionHead eyebrow="Fair either way" title="When things" gradient="go wrong." />
            <div className="mt-6 max-w-xs"><FeatureArt kind="lock" src="/art/booking-lock.webp" /></div>
          </div>
        <dl className="grid gap-4 md:grid-cols-2">
          {OUTCOMES.map(([when, then]) => (
            <div key={when} className="rounded-2xl border border-line bg-surface p-6"><dt className="font-semibold">{when}</dt><dd className="mt-2 text-fg-muted">{then}</dd></div>
          ))}
        </dl>
        </div>
      </section>

      <Banner>
        <p className="eyebrow text-white/80">Why this is possible now</p>
        <h2 className="mt-3 max-w-3xl text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">Sixty payments an hour need a network built for small, instant payments.</h2>
        <p className="mt-4 max-w-3xl text-white/85">Each minute is a payment on the Fiber Network, which runs on Nervos CKB. A payment settles in under a second and costs a fraction of a cent, so paying for every minute costs almost nothing. Cards charge a minimum fee on every payment and can be reversed weeks later. Neither works for a lesson paid sixty times an hour.</p>
      </Banner>

      <section className={`${wrap} py-12`}>
        <SectionHead eyebrow="Questions" title="Good" gradient="questions." />
        <Faq items={FAQ} />
      </section>
    </main>
  )
}
