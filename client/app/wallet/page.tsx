'use client'
import { useEffect, useState, type FormEvent } from 'react'
import { post, type ApiError } from '@/lib/api'
import { useApi, newKey } from '@/lib/use-api'
import { fmtTime } from '@/lib/format'
import { RequireUser } from '@/components/shell'
import { Badge, Banner, Button, Card, ErrorText, Field, Loading, Money, Page, Stat, inputCls } from '@/components/ui'
import type { Me } from '@/lib/app-context'

interface Wallet { role: 'tutor' | 'student'; available: string; held: string; live: boolean; as_of: string; limits: { topup_min: string; topup_max: string; topups_left_today: number } | null; pending: { id: string; kind: 'topup' | 'withdrawal'; stage: string } | null }
interface Ev { id: string; kind: 'topup' | 'withdrawal'; amount: string; status: 'pending' | 'done' | 'failed'; stage: string; mock: boolean; phone_masked: string | null; payment_reference: string | null; created_at: string; failure: { message: string } | null }

const STAGE: Record<string, string> = { sending: 'Sending test money', opening: 'Connecting your balance to Dakika', paying: 'Sending your earnings', done: 'Done', failed: 'Did not go through' }

export default function WalletPage() {
  return <RequireUser>{(me) => <Wallet me={me} />}</RequireUser>
}

function Wallet({ me }: { me: Me }) {
  const w = useApi<Wallet>('/app/wallet')
  const events = useApi<{ data: Ev[] }>('/app/wallet/events?limit=20')
  const pending = w.data?.pending
  // Poll while something is in flight, then refresh both views.
  useEffect(() => {
    if (!pending) return
    const t = setInterval(() => { void w.reload(); void events.reload() }, 2000)
    return () => clearInterval(t)
  }, [pending?.id])

  return (
    <Page title="Balance" lead={me.role === 'student' ? 'Money you can spend on lessons.' : 'Money you have earned and can withdraw.'}>
      <Card aria-labelledby="bal">
        <h2 id="bal" className="sr-only">Your balance</h2>
        {!w.data ? (w.error ? <ErrorText error={w.error} /> : <Loading />) : (
          <div className="flex flex-wrap gap-8">
            <Stat label={me.role === 'student' ? 'Available to spend' : 'Available to withdraw'}><Money amount={w.data.available} /></Stat>
            {me.role === 'student' && w.data.held !== '0' && <Stat label="Held for a booking"><Money amount={w.data.held} /></Stat>}
          </div>
        )}
        {w.data && !w.data.live && <p className="mt-3 text-paused">Showing your last known balance from {fmtTime(w.data.as_of)}. We will refresh it when we can.</p>}
      </Card>
      {pending && <Banner tone="paused" live>{STAGE[pending.stage] ?? 'Working on it'}… This can take up to a minute.</Banner>}
      {w.data && me.role === 'student' && w.data.limits && <TopUp limits={w.data.limits} busy={!!pending} disabled={me.is_demo} onStarted={() => { void w.reload(); void events.reload() }} />}
      {w.data && me.role === 'tutor' && <Withdraw busy={!!pending} disabled={me.is_demo || w.data.available === '0'} onStarted={() => { void w.reload(); void events.reload() }} />}
      <Card aria-labelledby="activity">
        <h2 id="activity" className="text-xl font-semibold">Activity</h2>
        {!events.data ? <Loading /> : events.data.data.length === 0 ? <p className="mt-2 text-fg-muted">Nothing yet.</p> : (
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {events.data.data.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <span className="font-medium">{e.kind === 'topup' ? 'Added money' : `Withdrawal${e.phone_masked ? ` to ${e.phone_masked}` : ''}`}</span>
                  <span className="block text-sm text-fg-muted">{fmtTime(e.created_at)}{e.mock ? ' · Test money, mocked' : ''}</span>
                  {e.failure && <span className="block text-sm text-error">{e.failure.message}</span>}
                </span>
                <span className="flex items-center gap-3">
                  <Money amount={e.amount} />
                  <Badge tone={e.status === 'done' ? 'paid' : e.status === 'failed' ? 'error' : 'paused'}>{e.status === 'done' ? 'Done' : e.status === 'failed' ? 'Failed' : 'In progress'}</Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  )
}

function TopUp({ limits, busy, disabled, onStarted }: { limits: NonNullable<Wallet['limits']>; busy: boolean; disabled: boolean; onStarted: () => void }) {
  const min = BigInt(limits.topup_min), max = BigInt(limits.topup_max)
  const options = [min, (min + max) / 2n, max]
  const [error, setError] = useState<ApiError | null>(null)
  const [sending, setSending] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSending(true); setError(null)
    try { await post('/app/wallet/topups', { amount: String(new FormData(e.currentTarget).get('amount')) }, newKey()); onStarted() } catch (x) { setError(x as ApiError) } finally { setSending(false) }
  }
  return (
    <Card aria-labelledby="add">
      <h2 id="add" className="text-xl font-semibold">Add money</h2>
      <p className="mt-1 text-sm text-fg-muted">Testnet demo: this adds test money with no value. Card, bank and M-Pesa top ups are mocked. {limits.topups_left_today} left today.</p>
      {disabled ? <p className="mt-3">Demo accounts are topped up for you.</p> : (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <fieldset className="flex flex-wrap gap-4">
            <legend className="mb-2 font-medium">Amount</legend>
            {options.map((o, i) => (
              <p key={i} className="flex items-center gap-2"><input id={`amt-${i}`} type="radio" name="amount" value={o.toString()} defaultChecked={i === 0} className="size-5" /><label htmlFor={`amt-${i}`}><Money amount={o} /></label></p>
            ))}
          </fieldset>
          <ErrorText error={error} />
          <Button type="submit" disabled={busy || sending || limits.topups_left_today === 0}>Add test money</Button>
        </form>
      )}
    </Card>
  )
}

function Withdraw({ busy, disabled, onStarted }: { busy: boolean; disabled: boolean; onStarted: () => void }) {
  const [error, setError] = useState<ApiError | null>(null)
  const [sending, setSending] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSending(true); setError(null)
    try { await post('/app/wallet/withdrawals', { amount: 'all', phone: String(new FormData(e.currentTarget).get('phone')).trim() }, newKey()); onStarted() } catch (x) { setError(x as ApiError) } finally { setSending(false) }
  }
  return (
    <Card aria-labelledby="wd">
      <h2 id="wd" className="text-xl font-semibold">Withdraw to M-Pesa</h2>
      <p className="mt-1 text-sm text-fg-muted">Testnet demo: the M-Pesa transfer is mocked. Your earnings leave your Dakika balance for real.</p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
        <Field id="phone" label="M-Pesa phone number" hint="For example 0712 345 678">
          <input id="phone" name="phone" type="tel" autoComplete="tel" required className={inputCls} aria-describedby="phone-hint" />
        </Field>
        <ErrorText error={error} />
        <Button type="submit" disabled={busy || sending || disabled}>Withdraw everything</Button>
      </form>
    </Card>
  )
}
