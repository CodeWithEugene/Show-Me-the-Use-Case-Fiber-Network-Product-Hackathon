// Building blocks for the marketing pages. Server components, no client code.
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export const wrap = 'mx-auto w-full max-w-[var(--container-wide)] px-4'

export function PillLink({ href, children, variant = 'solid' }: { href: string; children: ReactNode; variant?: 'solid' | 'ghost' }) {
  const cls = variant === 'solid' ? 'bg-fg text-bg hover:opacity-90' : 'border border-line text-fg hover:bg-surface'
  return <Link href={href} className={`inline-flex min-h-12 items-center justify-center rounded-full px-6 font-medium transition ${cls}`}>{children}</Link>
}

/** The hero picture: a lit sphere inside a clock face of 60 minute marks, one hand sweeping once a minute. */
export function MinuteOrb({ className = '' }: { className?: string }) {
  return (
    <div className={`relative aspect-square ${className}`} aria-hidden="true">
      <div className="orb-glow absolute inset-[18%]" />
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full text-fg-muted">
        {Array.from({ length: 60 }, (_, i) => (
          <line key={i} x1="100" y1={i % 5 === 0 ? 4 : 7} x2="100" y2="13" stroke="currentColor" strokeOpacity={i % 5 === 0 ? 0.7 : 0.3} strokeWidth={i % 5 === 0 ? 1.6 : 0.8} transform={`rotate(${i * 6} 100 100)`} />
        ))}
        {/* The minute being paid: a bright mark travelling round the dial once a minute. */}
        <g className="minute-hand">
          <circle cx="100" cy="9" r="4" fill="#C17CF2" />
          <circle cx="100" cy="9" r="9" fill="#C17CF2" opacity="0.25" />
        </g>
      </svg>
      <div className="orb absolute inset-[17%]" />
    </div>
  )
}

export function Hero({ eyebrow, gradient, plain, lead, children, visual }: { eyebrow?: string; gradient: string; plain: string; lead: ReactNode; children?: ReactNode; visual?: ReactNode }) {
  return (
    <section className={`${wrap} grid items-center gap-10 pt-12 pb-16 md:grid-cols-[1.15fr_1fr] md:pt-20`}>
      <div>
        {eyebrow && <p className="eyebrow text-brand">{eyebrow}</p>}
        <h1 className="mt-3 text-[clamp(2.6rem,6.5vw,4.6rem)] leading-[1.02] font-bold">
          <span className="text-gradient">{gradient}</span><br />{plain}
        </h1>
        <p className="mt-6 max-w-xl text-lg text-fg-muted">{lead}</p>
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
      {visual ?? <MinuteOrb className="mx-auto w-full max-w-md" />}
    </section>
  )
}

/** A small glass tile with an icon, the visual for each feature row. */
export function FeatureArt({ Icon, hue = 0 }: { Icon: LucideIcon; hue?: number }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-xs" aria-hidden="true" style={{ filter: hue ? `hue-rotate(${hue}deg)` : undefined }}>
      <div className="orb-glow absolute inset-[20%]" />
      <div className="orb absolute inset-[14%] opacity-90" />
      <div className="absolute inset-[34%] grid place-items-center rounded-3xl border border-white/25 bg-white/10 backdrop-blur-md">
        <Icon className="size-1/2 text-white" strokeWidth={1.5} />
      </div>
    </div>
  )
}

export function Feature({ eyebrow, title, gradient, children, art, flip = false }: { eyebrow: string; title: string; gradient: string; children: ReactNode; art: ReactNode; flip?: boolean }) {
  return (
    <section className={`${wrap} grid items-center gap-10 py-14 md:grid-cols-2`}>
      <div className={flip ? 'md:order-2' : ''}>{art}</div>
      <div>
        <p className="eyebrow text-brand">{eyebrow}</p>
        <h2 className="mt-3 text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">{title} <span className="text-gradient">{gradient}</span></h2>
        <div className="mt-4 flex max-w-lg flex-col gap-3 text-fg-muted">{children}</div>
      </div>
    </section>
  )
}

export function Banner({ children }: { children: ReactNode }) {
  return <section className={`${wrap} py-10`}><div className="bg-banner relative overflow-hidden rounded-[2rem] px-6 py-12 sm:px-12">{children}</div></section>
}

export function SectionHead({ eyebrow, title, gradient, lead }: { eyebrow?: string; title: string; gradient?: string; lead?: ReactNode }) {
  return (
    <div className="max-w-2xl">
      {eyebrow && <p className="eyebrow text-brand">{eyebrow}</p>}
      <h2 className="mt-3 text-[clamp(1.9rem,4vw,2.8rem)] leading-tight font-bold">{title}{gradient && <> <span className="text-gradient">{gradient}</span></>}</h2>
      {lead && <p className="mt-4 text-fg-muted">{lead}</p>}
    </div>
  )
}

export function Steps({ items }: { items: Array<[string, string]> }) {
  return (
    <ol className="mt-8 grid gap-4 sm:grid-cols-3">
      {items.map(([title, body], i) => (
        <li key={title} className="rounded-2xl border border-line bg-surface p-6">
          <span className="text-gradient font-display text-4xl font-bold">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="mt-3 text-lg font-semibold">{title}</h3>
          <p className="mt-2 text-fg-muted">{body}</p>
        </li>
      ))}
    </ol>
  )
}

/** Questions and answers. Native details elements sharing a name, so one opens at a time. */
export function Faq({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <div className="mt-8 flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
      {items.map(([q, a]) => (
        <details key={q} name="faq" className="group px-6">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium">
            {q}<span aria-hidden className="text-2xl text-brand transition group-open:rotate-45">+</span>
          </summary>
          <div className="pb-5 text-fg-muted">{a}</div>
        </details>
      ))}
    </div>
  )
}

/** What a tutor keeps from a $15 lesson. Figures from docs/5. solution/07-business-model-and-metrics.md. */
export function Comparison() {
  const rows: Array<[string, string, string, string]> = [
    ['Tutor receives', '$10.05 to $12.30', 'About $14.55, if the student pays', '$15.00'],
    ['When', 'Days later, then a withdrawal', 'Whenever the student pays', 'During the lesson'],
    ['Most you can be owed', 'Little', 'The whole lesson, or a month of them', 'One minute'],
  ]
  const cols: Array<[string, number]> = [['Dakika', 3], ['Tutoring marketplace, 33 to 18 percent', 1], ['Billed, then PayPal to M-Pesa', 2]]
  return (
    <>
    {/* Phones: one card per option, Dakika first. */}
    <ul className="mt-8 grid gap-3 sm:hidden">
      {cols.map(([name, i]) => (
        <li key={name} className={`rounded-2xl p-5 ${i === 3 ? 'bg-banner' : 'border border-line bg-surface'}`}>
          <h3 className="font-semibold">{name}</h3>
          <dl className="mt-3 grid gap-2 text-sm">
            {rows.map((r) => <div key={r[0]} className="flex justify-between gap-4"><dt className={i === 3 ? 'text-white/80' : 'text-fg-muted'}>{r[0]}</dt><dd className="text-right font-medium">{r[i]}</dd></div>)}
          </dl>
        </li>
      ))}
    </ul>
    <div className="mt-8 hidden overflow-x-auto rounded-2xl border border-line bg-surface sm:block">
      <table className="w-full min-w-[36rem] text-left">
        <caption className="sr-only">What a tutor keeps from a $15 lesson</caption>
        <thead><tr className="border-b border-line text-sm text-fg-muted"><th scope="col" className="p-4 font-normal">For a $15 lesson</th><th scope="col" className="p-4 font-normal">Tutoring marketplace, 33 to 18 percent</th><th scope="col" className="p-4 font-normal">Billed, then PayPal to M-Pesa</th><th scope="col" className="p-4 font-semibold text-fg">Dakika</th></tr></thead>
        <tbody>
          {rows.map(([label, a, b, d]) => (
            <tr key={label} className="border-b border-line last:border-0">
              <th scope="row" className="p-4 font-medium">{label}</th><td className="p-4 text-fg-muted">{a}</td><td className="p-4 text-fg-muted">{b}</td><td className="p-4 font-semibold text-brand">{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  )
}
