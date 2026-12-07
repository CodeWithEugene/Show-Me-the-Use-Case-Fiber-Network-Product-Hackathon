import Link from 'next/link'
import { LiveProof } from '@/components/live-proof'

const STEPS = [
  ['Book, and the deposit is held', 'The student books a time. The first ten minutes are locked on the Fiber Network. Nobody can spend them until the lesson happens or the booking is settled.'],
  ['Every minute is paid as it ends', 'After those ten minutes, each minute is its own payment from student to tutor, done in under a second.'],
  ['Leave, and the paying stops', 'If either person drops out, the meter pauses within seconds. Every payment is listed on the receipt.'],
]

const OUTCOMES = [
  ['Student does not turn up', 'The tutor keeps the held deposit.'],
  ['Tutor does not turn up', 'The deposit goes back to the student, automatically.'],
  ['Lesson ends early', 'The student pays only for the minutes taught, and the rest of the deposit goes back.'],
]

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[var(--container-content)] px-4 py-12">
      <section className="max-w-[var(--container-prose)]">
        <h1 className="text-4xl font-bold sm:text-5xl">Lessons that cannot go unpaid.</h1>
        <p className="mt-4 text-lg text-fg-muted">
          Dakika is for private tutors who teach students they found themselves. A booking holds a deposit, the lesson pays the tutor minute by minute while it happens, and nobody chases anyone for money afterwards.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/demo/live" className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 font-medium text-on-brand hover:bg-brand-strong">Watch a live lesson, both sides</Link>
          <Link href="/signin" className="inline-flex min-h-11 items-center rounded-md border border-border-strong bg-surface px-5 font-medium hover:bg-brand-tint">Sign in</Link>
        </div>
        <LiveProof />
      </section>
      <section aria-labelledby="how" className="mt-16">
        <h2 id="how" className="text-2xl font-bold">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="card rounded-lg border border-line bg-surface p-5">
              <span className="text-sm font-semibold text-brand">Step {i + 1}</span>
              <h3 className="mt-1 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-fg-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="fair" className="mt-16 max-w-[var(--container-prose)]">
        <h2 id="fair" className="text-2xl font-bold">When things go wrong</h2>
        <dl className="mt-4 flex flex-col divide-y divide-line">
          {OUTCOMES.map(([when, then]) => (
            <div key={when} className="flex flex-wrap justify-between gap-2 py-3"><dt className="font-semibold">{when}</dt><dd className="text-fg-muted">{then}</dd></div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-fg-muted">
          This is a testnet demo. Payments are real Fiber Network payments made with test money that has no value. <Link href="/demo-status" className="text-brand underline">What is real and what is not</Link>.
        </p>
      </section>
    </main>
  )
}
