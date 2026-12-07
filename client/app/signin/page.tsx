'use client'
import { Suspense, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { post, api, ApiError } from '@/lib/api'
import { useApp } from '@/lib/app-context'
import { Button, Card, ErrorText, Field, Page, inputCls } from '@/components/ui'
import { useApi } from '@/lib/use-api'

type Step = { kind: 'email' } | { kind: 'code'; email: string } | { kind: 'signup'; email: string; token: string }

export default function SignInPage() {
  return <Suspense><SignIn /></Suspense>
}

function SignIn() {
  const [step, setStep] = useState<Step>({ kind: 'email' })
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')
  const [email, setEmail] = useState('')
  const router = useRouter()
  const next = useSearchParams().get('next')
  const { reloadMe } = useApp()

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null)
    try { await fn() } catch (e) { setError(e as ApiError) } finally { setBusy(false) }
  }
  const finish = async (role: string) => {
    await reloadMe()
    if (next?.startsWith('/') && !next.startsWith('//')) return router.push(next)
    if (role === 'tutor') {
      const p = await api<{ status: string }>('/app/tutor/profile').catch(() => null)
      return router.push(p?.status === 'published' ? '/tutor' : '/tutor/setup')
    }
    router.push('/wallet')
  }

  const onEmail = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const address = email.trim()
    void run(async () => { await post('/app/auth/start', { email: address }); setCode(''); setStep({ kind: 'code', email: address }) })
  }
  const onCode = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (step.kind !== 'code') return
    const f = new FormData(e.currentTarget)
    void run(async () => {
      const r = await post<{ status: string; user?: { role: string }; signup_token?: string }>('/app/auth/verify', {
        email: step.email, code, shared_device: f.get('shared') === 'on',
      })
      if (r.status === 'signed_in') return finish(r.user!.role)
      setStep({ kind: 'signup', email: step.email, token: r.signup_token! })
    })
  }
  const onSignup = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (step.kind !== 'signup') return
    const f = new FormData(e.currentTarget)
    const role = String(f.get('role'))
    void run(async () => {
      await post('/app/auth/signup', {
        signup_token: step.token, role, display_name: String(f.get('name') ?? '').trim(),
        time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        agreement: { age_attestation: 'adult_18_plus', agree_to_terms: true, versions: { terms: '1.0', privacy: '1.0' } },
      })
      await finish(role)
    })
  }

  return (
    <Page title={step.kind === 'signup' ? 'Create your account' : 'Sign in'} lead={step.kind === 'email' ? 'We will email you a six digit code. No password needed.' : undefined}>
      <Card>
        {step.kind === 'email' && (
          <form onSubmit={onEmail} className="flex flex-col gap-4" noValidate>
            <Field id="email" label="Email address">
              <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} aria-invalid={!!error} aria-describedby="err" />
            </Field>
            <div id="err"><ErrorText error={error} /></div>
            <Button type="submit" disabled={busy}>Email me a code</Button>
          </form>
        )}
        {step.kind === 'email' && <DemoCredentials onPick={setEmail} />}
        {step.kind === 'code' && (
          <form onSubmit={onCode} className="flex flex-col gap-4">
            <p>We sent a code to <strong>{step.email}</strong>. It works for 10 minutes.</p>
            <Field id="code" label="Six digit code">
              {/* Digits only. A pasted "123 456" or "123456 " keeps all six digits instead of losing the last one to a space. */}
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} className={`${inputCls} tracking-widest`} aria-invalid={!!error} aria-describedby="err" />
            </Field>
            <p className="flex items-center gap-2">
              <input id="shared" name="shared" type="checkbox" className="size-5" />
              <label htmlFor="shared">This is a shared computer (sign me out when I close the browser)</label>
            </p>
            <div id="err"><ErrorText error={error} /></div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={busy}>Sign in</Button>
              <Button variant="secondary" onClick={() => setStep({ kind: 'email' })}>Use a different email</Button>
            </div>
          </form>
        )}
        {step.kind === 'signup' && (
          <form onSubmit={onSignup} className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-medium">I am a</legend>
              <p className="flex items-center gap-2"><input id="role-student" type="radio" name="role" value="student" defaultChecked className="size-5" /><label htmlFor="role-student">Student or parent paying for lessons</label></p>
              <p className="flex items-center gap-2"><input id="role-tutor" type="radio" name="role" value="tutor" className="size-5" /><label htmlFor="role-tutor">Tutor getting paid for lessons</label></p>
            </fieldset>
            <Field id="name" label="Your name (shown to the other person)">
              <input id="name" name="name" autoComplete="name" required maxLength={60} className={inputCls} />
            </Field>
            <p className="flex items-start gap-2">
              <input id="adult" name="adult" type="checkbox" required className="mt-1 size-5" />
              <label htmlFor="adult">I am 18 or older and I agree to the terms of use and privacy notice.</label>
            </p>
            <div id="err"><ErrorText error={error} /></div>
            <Button type="submit" disabled={busy}>Create account</Button>
          </form>
        )}
      </Card>
    </Page>
  )
}

interface DemoAccounts { pairs: Array<{ pair: number; tutor: { display_name: string; email: string }; student: { display_name: string; email: string } }>; signin_code: string }

/** Shared demo accounts for judges. They get no email: the code below always works for them. */
function DemoCredentials({ onPick }: { onPick: (email: string) => void }) {
  const { data } = useApi<DemoAccounts>('/app/demo/accounts')
  if (!data?.pairs.length) return null
  return (
    <details className="mt-6 rounded-md border border-line px-4 py-2">
      <summary className="min-h-11 cursor-pointer content-center font-medium">Demo credentials</summary>
      <p className="mt-2 text-sm text-fg-muted">
        Shared accounts for judges and testers. Pick an address, press &ldquo;Email me a code&rdquo;, then enter the code <strong className="font-mono text-fg">{data.signin_code}</strong>. No email is sent to these addresses.
      </p>
      <table className="mt-3 w-full text-sm">
        <thead><tr className="text-left text-fg-muted"><th className="py-1 font-normal">Who</th><th className="py-1 font-normal">Email</th></tr></thead>
        <tbody>
          {data.pairs.flatMap((p) => [p.tutor, p.student].map((a) => (
            <tr key={a.email} className="border-t border-line">
              <td className="py-2 pr-3">{a.display_name}</td>
              <td className="py-1"><button type="button" onClick={() => onPick(a.email)} className="min-h-11 break-all text-left font-mono text-brand underline">{a.email}</button></td>
            </tr>
          )))}
        </tbody>
      </table>
      <p className="mt-2 mb-2 text-sm text-fg-muted">To see both people at once, open the <a href="/demo/live" className="text-brand underline">side by side demo</a> instead.</p>
    </details>
  )
}
