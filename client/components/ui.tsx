'use client'
import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { CircleCheck, CircleAlert, CirclePause, Info } from 'lucide-react'
import { useMoney } from '@/lib/app-context'

const base = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed'
const variants = {
  primary: 'bg-brand text-on-brand hover:bg-brand-strong',
  secondary: 'border border-line bg-surface text-fg hover:bg-brand-tint',
  danger: 'bg-error text-on-error hover:opacity-90',
}
type Variant = keyof typeof variants

export function Button({ variant = 'primary', className = '', ...p }: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type="button" {...p} className={`${base} ${variants[variant]} ${className}`} />
}
export function LinkButton({ variant = 'primary', className = '', ...p }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...p} className={`${base} ${variants[variant]} ${className}`} />
}

export function Card({ children, className = '', ...p }: ComponentProps<'section'>) {
  return <section {...p} className={`card rounded-2xl border border-line bg-surface p-5 sm:p-6 ${className}`}>{children}</section>
}

export function Page({ title, lead, children, wide }: { title: string; lead?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <main className={`mx-auto w-full ${wide ? 'max-w-[var(--container-content)]' : 'max-w-2xl'} px-[var(--gutter)] py-10`}>
      <h1 className="text-[clamp(2rem,5vw,2.75rem)] leading-tight font-bold">{title}</h1>
      {lead && <p className="mt-2 text-fg-muted">{lead}</p>}
      <div className="mt-6 flex flex-col gap-5">{children}</div>
    </main>
  )
}

const tones = {
  info: { cls: 'bg-brand-tint text-fg', Icon: Info },
  paid: { cls: 'bg-paid-tint text-paid', Icon: CircleCheck },
  paused: { cls: 'bg-paused-tint text-paused', Icon: CirclePause },
  error: { cls: 'bg-error-tint text-error', Icon: CircleAlert },
}
export function Banner({ tone = 'info', children, live }: { tone?: keyof typeof tones; children: ReactNode; live?: boolean }) {
  const { cls, Icon } = tones[tone]
  return (
    <div role={live ? (tone === 'error' ? 'alert' : 'status') : undefined} className={`flex items-start gap-3 rounded-xl p-4 ${cls}`}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export function ErrorText({ error }: { error?: { message: string } | null }) {
  return <p role="alert" aria-live="assertive" className="min-h-6 text-error">{error?.message ?? ''}</p>
}

export function Money({ amount, className = '' }: { amount: string | bigint | null | undefined; className?: string }) {
  const { fmt, ckb } = useMoney()
  return <span className={`money ${className}`} title={ckb(amount)}>{fmt(amount)}</span>
}

export function Field({ id, label, hint, children }: { id: string; label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-sm text-fg-muted">{hint}</p>}
    </div>
  )
}
export const inputCls = 'min-h-12 w-full rounded-xl border border-line bg-surface-sunken px-4 text-fg focus:border-brand aria-[invalid=true]:border-error'

export function Badge({ tone = 'info', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  const { cls, Icon } = tones[tone]
  return <span className={`badge inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-medium ${cls}`}><Icon aria-hidden className="size-4" />{children}</span>
}

export function Loading({ what = 'Loading' }: { what?: string }) {
  return <p role="status" className="text-fg-muted">{what}…</p>
}

export function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <span className="text-sm text-fg-muted">{label}</span>
      <span className="text-2xl font-semibold">{children}</span>
    </div>
  )
}
