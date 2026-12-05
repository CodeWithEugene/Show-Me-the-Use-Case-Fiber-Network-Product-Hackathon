'use client'
import { useState, type FormEvent } from 'react'
import { useMoney } from '@/lib/app-context'
import { toShannons, formatMoney } from '@/lib/money'
import { Button, ErrorText, Field, inputCls } from '@/components/ui'
import type { SessionView } from './types'

/** Cap field shown before start: "Stop me at {amount}, including fees." */
export function CapForm({ v, busy, error, onStart }: { v: SessionView; busy: boolean; error: { message: string } | null; onStart: (cap: string) => void }) {
  const { rates, currency, fmt } = useMoney()
  const so = v.student_only!
  const [localErr, setLocalErr] = useState<string | null>(null)
  if (!rates) return null
  const initial = formatMoney(so.default_cap, currency, rates).replace(/[^\d.]/g, '')
  const perMinute = BigInt(v.rate_per_minute) + BigInt(so.expected_fee)
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const cap = toShannons(String(new FormData(e.currentTarget).get('cap')), currency, rates)
    if (cap === null) return setLocalErr('Enter an amount, for example 5.')
    if (cap < BigInt(so.min_cap)) return setLocalErr(`Your limit must cover at least ${fmt(so.min_cap)}.`)
    setLocalErr(null)
    onStart(cap.toString())
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field id="cap" label={`Stop me at (${currency}), including fees`} hint={`${fmt(v.rate_per_minute)} a minute, plus Dakika's fee of ${fmt(so.expected_fee)} a minute. You can extend during the lesson.${v.deposit ? ` Your deposit of ${fmt(v.deposit.amount)} counts toward this limit.` : ''} Your balance: ${fmt(so.balance)}, about ${perMinute > 0n ? (BigInt(so.balance) / perMinute).toString() : '0'} minutes.`}>
        <input id="cap" name="cap" inputMode="decimal" defaultValue={initial} required className={inputCls} aria-describedby="cap-hint" aria-invalid={!!localErr} />
      </Field>
      <ErrorText error={localErr ? { message: localErr } : error} />
      <Button type="submit" disabled={busy}>Start session</Button>
    </form>
  )
}

/** Extra amounts offered when the cap is reached: +$5, +$10, or custom. */
export function CapRaise({ v, busy, onRaise, onDecline }: { v: SessionView; busy: boolean; onRaise: (cap: string) => void; onDecline: () => void }) {
  const { rates, currency, fmt } = useMoney()
  const [custom, setCustom] = useState('')
  if (!rates) return null
  const current = BigInt(v.student_only?.cap_amount ?? '0')
  const steps = ['5', '10'].map((usd) => toShannons(usd, 'USD', rates)!)
  const customAdd = toShannons(custom, currency, rates)
  return (
    <div className="flex flex-col gap-3">
      <p>You reached your limit of {fmt(current)}. Continue for a little longer?</p>
      <div className="flex flex-wrap gap-3">
        {steps.map((s) => <Button key={s.toString()} disabled={busy} onClick={() => onRaise((current + s).toString())}>Add {fmt(s)}</Button>)}
      </div>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (customAdd) onRaise((current + customAdd).toString()) }}>
        <Field id="custom-cap" label={`Custom amount to add (${currency})`}>
          <input id="custom-cap" inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} className={inputCls} />
        </Field>
        <Button type="submit" variant="secondary" disabled={busy || !customAdd}>Add</Button>
      </form>
      <Button variant="danger" disabled={busy} onClick={onDecline}>End the session</Button>
    </div>
  )
}
