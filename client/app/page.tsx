import Link from 'next/link'

const STEPS = [
  ['Tutor shares a room link', 'Set your rate per minute once. Your room and booking page are ready to share.'],
  ['Student joins and sets a limit', 'Choose the most a session can spend. Nothing is charged before the first minute ends.'],
  ['Each minute is paid as it ends', 'The tutor sees every minute arrive within seconds. Stop any time and pay only for the minutes used.'],
]

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[var(--container-content)] px-4 py-12">
      <section className="max-w-[var(--container-prose)]">
        <h1 className="text-4xl font-bold sm:text-5xl">Pay your tutor by the minute.</h1>
        <p className="mt-4 text-lg text-fg-muted">
          Dakika pays tutors for every minute of a live lesson as it happens. Students never prepay a package, and tutors never chase a late payment.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/demo" className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 font-medium text-on-brand hover:bg-brand-strong">Try the live demo</Link>
          <Link href="/signin" className="inline-flex min-h-11 items-center rounded-md border border-border-strong bg-surface px-5 font-medium hover:bg-brand-tint">Sign in or create an account</Link>
        </div>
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
    </main>
  )
}
