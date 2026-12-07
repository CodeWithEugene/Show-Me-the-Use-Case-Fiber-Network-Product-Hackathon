import type { Metadata } from 'next'
import { Banner, Hero, HeroArt, PillLink, SectionHead, wrap } from '@/components/marketing'
import { CodeBlock } from '@/components/code-block'
import { LiveStats } from '@/components/live-proof'
import { architecture, guards, hero, links, snippets, stack } from '@/content/developers'

export const metadata: Metadata = { title: 'For developers', description: 'How Dakika pays by the minute on the Fiber Network, with the calls it makes, the safety checks and how to run it.' }

const ORDER = ['minute', 'deposit', 'fee', 'socket'] as const

export default function Developers() {
  return (
    <main>
      <Hero eyebrow={hero.eyebrow} gradient={hero.gradient} plain={hero.plain} lead={hero.lead} visual={<HeroArt kind="code" src="/art/developers-code.webp" />}>
        <PillLink href="#run">Run it yourself</PillLink>
        <PillLink href="/demo/live" variant="ghost">Watch it pay</PillLink>
      </Hero>

      <section className={`${wrap} py-12`}>
        <SectionHead eyebrow="Architecture" title="Four parts," gradient="one money path." />
        <pre className="mt-8 overflow-x-auto rounded-2xl border border-line bg-surface-sunken p-6 font-mono text-sm leading-relaxed text-fg-muted">{architecture}</pre>
      </section>

      {ORDER.map((k, i) => {
        const s = snippets[k]
        return (
          <section key={k} className={`${wrap} grid gap-8 py-12 lg:grid-cols-[1fr_1.6fr] lg:items-start`}>
            <div className="lg:sticky lg:top-24">
              <p className="eyebrow text-brand">{String(i + 1).padStart(2, '0')}</p>
              <h2 className="mt-3 text-[clamp(1.6rem,2.6vw,2.6rem)] leading-tight font-bold">{s.title}</h2>
              <p className="mt-4 text-fg-muted">{s.body}</p>
            </div>
            <CodeBlock file={s.file} lang={s.lang} code={s.code} />
          </section>
        )
      })}

      <section className={`${wrap} py-12`}>
        <SectionHead eyebrow="Safety" title="Rules the code" gradient="keeps." />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {guards.map(([t, b]) => <li key={t} className="rounded-2xl border border-line bg-surface p-6"><h3 className="font-semibold">{t}</h3><p className="mt-2 text-fg-muted">{b}</p></li>)}
        </ul>
      </section>

      <Banner>
        <p className="eyebrow text-white/80">Measured on the public testnet</p>
        <h2 className="mt-3 mb-10 text-[clamp(1.9rem,3.2vw,3.6rem)] leading-tight font-bold">Numbers from the running system.</h2>
        <LiveStats />
      </Banner>

      <section id="run" className={`${wrap} grid scroll-mt-24 gap-8 py-12 lg:grid-cols-[1fr_1.6fr] lg:items-start`}>
        <div>
          <p className="eyebrow text-brand">Run it</p>
          <h2 className="mt-3 text-[clamp(1.6rem,2.6vw,2.6rem)] leading-tight font-bold">{snippets.run.title}</h2>
          <p className="mt-4 text-fg-muted">{snippets.run.body}</p>
        </div>
        <CodeBlock file={snippets.run.file} lang={snippets.run.lang} code={snippets.run.code} />
      </section>

      <section className={`${wrap} grid gap-10 py-12 md:grid-cols-2`}>
        <div>
          <SectionHead eyebrow="Stack" title="What it is" gradient="built with." />
          <dl className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
            {stack.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-2 px-5 py-3"><dt className="font-medium">{k}</dt><dd className="text-fg-muted">{v}</dd></div>)}
          </dl>
        </div>
        <div>
          <SectionHead eyebrow="Read more" title="Go" gradient="deeper." />
          <ul className="mt-6 flex flex-col gap-3">
            {links.map(([t, href]) => <li key={href}><a href={href} target="_blank" rel="noopener" className="flex min-h-12 items-center justify-between rounded-2xl border border-line bg-surface px-5 hover:border-brand">{t}<span aria-hidden>↗</span></a></li>)}
          </ul>
        </div>
      </section>
    </main>
  )
}
