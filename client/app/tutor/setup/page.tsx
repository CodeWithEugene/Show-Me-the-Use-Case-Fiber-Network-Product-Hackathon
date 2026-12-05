'use client'
import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { api, post, type ApiError } from '@/lib/api'
import { useApi } from '@/lib/use-api'
import { useApp, useMoney } from '@/lib/app-context'
import { formatMoney, toShannons } from '@/lib/money'
import { RequireUser } from '@/components/shell'
import { Banner, Button, Card, ErrorText, Field, Loading, Page, inputCls } from '@/components/ui'

export interface Profile {
  status: 'draft' | 'published' | 'paused'; display_name: string; subjects: string[]; rate_per_minute: string | null; display_currency: 'USD' | 'KES'
  bio: string | null; languages: string[]; time_zone: string; late_cancel_policy: 'deposit_to_tutor' | 'refund'; version: number; slug: string | null
  readiness: { state: string } | null; rate_bounds: { min_per_minute: string; max_per_minute: string }; links: { room_url: string; booking_url: string } | null; is_demo: boolean
}

export default function SetupPage() {
  return <RequireUser role="tutor">{(me) => <Setup name={me.display_name} />}</RequireUser>
}

function Setup({ name }: { name: string }) {
  const p = useApi<Profile>('/app/tutor/profile')
  const { rates } = useMoney()
  const { reloadMe } = useApp()
  const router = useRouter()
  const [error, setError] = useState<ApiError | { message: string } | null>(null)
  const [busy, setBusy] = useState(false)
  // A new tutor has no profile yet (404 no_profile); the first PATCH creates the draft (005 rest-api).
  const missing = p.error?.code === 'no_profile'
  useEffect(() => {
    if (missing) api('/app/tutor/profile', { method: 'PATCH', body: { display_name: name, wizard_step: 1 } }).then(() => p.reload(), (e) => setError(e as ApiError))
  }, [missing])
  if (p.error && !missing) return <Page title="Set up your tutor profile"><ErrorText error={p.error} /></Page>
  if (!p.data || !rates) return <Page title="Set up your tutor profile"><Loading /></Page>
  const prof = p.data
  const cur = prof.display_currency
  const rateNow = prof.rate_per_minute ? formatMoney(prof.rate_per_minute, cur, rates).replace(/[^\d.]/g, '') : ''

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const currency = String(f.get('currency')) as 'USD' | 'KES'
    const rate = toShannons(String(f.get('rate')), currency, rates)
    if (rate === null) return setError({ message: 'Enter the rate as a number, for example 0.25.' })
    setBusy(true); setError(null)
    try {
      await api('/app/tutor/profile', { method: 'PATCH', body: {
        display_name: String(f.get('name')).trim(), subjects: [String(f.get('subject')).trim()].filter(Boolean),
        rate_per_minute: rate.toString(), rate_entry_unit: 'minute', display_currency: currency,
        bio: String(f.get('bio')).trim() || null, languages: String(f.get('languages')).split(',').map((s) => s.trim()).filter(Boolean),
        late_cancel_policy: String(f.get('policy')), wizard_step: 4, expected_version: prof.version,
      } })
      if (prof.status !== 'published') await post('/app/tutor/profile/publish')
      await reloadMe()
      router.push('/tutor')
    } catch (x) { setError(x as ApiError); void p.reload() } finally { setBusy(false) }
  }

  return (
    <Page title={prof.status === 'published' ? 'Edit your profile' : 'Set up your tutor profile'} lead="Students see this on your room and booking page.">
      {prof.is_demo && <Banner>This is a shared demo profile. Changes are locked.</Banner>}
      <Card>
        <form onSubmit={save} className="flex flex-col gap-5">
          <Field id="name" label="Name students see"><input id="name" name="name" defaultValue={prof.display_name} required maxLength={60} className={inputCls} /></Field>
          <Field id="subject" label="What you teach" hint="One main subject, for example Mathematics"><input id="subject" name="subject" defaultValue={prof.subjects[0] ?? ''} required maxLength={60} className={inputCls} aria-describedby="subject-hint" /></Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-medium">Show prices in</legend>
            <div className="flex gap-6">
              {(['USD', 'KES'] as const).map((c) => <p key={c} className="flex items-center gap-2"><input id={`cur-${c}`} type="radio" name="currency" value={c} defaultChecked={cur === c} className="size-5" /><label htmlFor={`cur-${c}`}>{c}</label></p>)}
            </div>
          </fieldset>
          <Field id="rate" label="Rate per minute" hint={`Between ${formatMoney(prof.rate_bounds.min_per_minute, cur, rates)} and ${formatMoney(prof.rate_bounds.max_per_minute, cur, rates)} a minute, in the currency above. Uses the labelled demo exchange rate.`}>
            <input id="rate" name="rate" inputMode="decimal" defaultValue={rateNow} required className={inputCls} aria-describedby="rate-hint" />
          </Field>
          <Field id="bio" label="About you (optional)" hint="Up to 280 characters. No links."><textarea id="bio" name="bio" defaultValue={prof.bio ?? ''} maxLength={280} rows={3} className={`${inputCls} py-2`} aria-describedby="bio-hint" /></Field>
          <Field id="languages" label="Languages" hint="Separate with commas"><input id="languages" name="languages" defaultValue={prof.languages.join(', ')} className={inputCls} aria-describedby="languages-hint" /></Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-medium">If a student cancels less than 2 hours before a booking</legend>
            <p className="flex items-center gap-2"><input id="pol-keep" type="radio" name="policy" value="deposit_to_tutor" defaultChecked={prof.late_cancel_policy === 'deposit_to_tutor'} className="size-5" /><label htmlFor="pol-keep">I keep the 10 minute deposit</label></p>
            <p className="flex items-center gap-2"><input id="pol-refund" type="radio" name="policy" value="refund" defaultChecked={prof.late_cancel_policy === 'refund'} className="size-5" /><label htmlFor="pol-refund">The student gets the deposit back</label></p>
          </fieldset>
          <ErrorText error={error} />
          <Button type="submit" disabled={busy || prof.is_demo}>{prof.status === 'published' ? 'Save changes' : 'Publish and get my links'}</Button>
        </form>
      </Card>
    </Page>
  )
}
