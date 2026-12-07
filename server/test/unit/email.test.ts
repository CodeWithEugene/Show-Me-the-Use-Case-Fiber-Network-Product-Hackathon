import { describe, it, expect, vi, afterEach } from 'vitest'
import { signInCode } from '../../src/notifications/templates.ts'
import { parseAddress, sendBrevo } from '../../src/notifications/email.ts'
import { parseConfig, setConfig } from '../../src/config.ts'

const base = { DAKIKA_ENV: 'test', DATABASE_URL: 'postgres://x', SESSION_SECRET: 'a'.repeat(64), APP_ENCRYPTION_KEY: 'b'.repeat(64) }

describe('sign in code template', () => {
  const r = signInCode({ code: '042917', minutes: 10, appUrl: 'https://dakika.codewitheugene.top' })
  it('puts the code in the subject, text and html', () => {
    expect(r.subject).toBe('042917 is your Dakika code')
    expect(r.text).toContain('042917')
    // One unbroken string, so copying it never picks up a space.
    expect(r.html).toContain('>042917<')
    expect(r.html).toContain('10 minutes')
  })
  it('escapes what it inserts', () => {
    expect(signInCode({ code: '123456', minutes: 10, appUrl: 'https://x.test/"><script>' }).html).not.toContain('<script>')
  })
})

describe('email settings', () => {
  it('parses senders', () => {
    expect(parseAddress('Dakika <eugene@codewitheugene.top>')).toEqual({ name: 'Dakika', email: 'eugene@codewitheugene.top' })
    expect(parseAddress('eugene@codewitheugene.top')).toEqual({ email: 'eugene@codewitheugene.top' })
  })
  it('needs a key for a real provider', () => {
    expect(parseConfig({ ...base, EMAIL_TRANSPORT: 'brevo' }).problems.join()).toMatch(/EMAIL_PROVIDER_API_KEY required for brevo/)
  })
})

describe('brevo transport', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('sends html and text from the configured sender', async () => {
    setConfig(parseConfig({ ...base, EMAIL_TRANSPORT: 'brevo', EMAIL_PROVIDER_API_KEY: 'k', EMAIL_FROM: 'Dakika <eugene@codewitheugene.top>' }).config!)
    const fetch = vi.fn(async () => new Response('{"messageId":"m1"}', { status: 201 }))
    vi.stubGlobal('fetch', fetch)
    await sendBrevo({ to: 'a@b.test', subject: 's', text: 't', html: '<p>h</p>', template: 'sign_in_code' }, 'eml_1')
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.brevo.com/v3/smtp/email')
    expect((init.headers as Record<string, string>)['api-key']).toBe('k')
    expect(JSON.parse(init.body as string)).toMatchObject({ sender: { name: 'Dakika', email: 'eugene@codewitheugene.top' }, to: [{ email: 'a@b.test' }], textContent: 't', htmlContent: '<p>h</p>' })
  })
})

describe('smtp settings', () => {
  it('needs host, user and password', () => {
    expect(parseConfig({ ...base, EMAIL_TRANSPORT: 'smtp', SMTP_HOST: 'mail.test' }).problems.join()).toMatch(/SMTP_HOST, SMTP_USER and SMTP_PASSWORD required/)
    expect(parseConfig({ ...base, EMAIL_TRANSPORT: 'smtp', SMTP_HOST: 'mail.test', SMTP_USER: 'u', SMTP_PASSWORD: 'p' }).problems).toEqual([])
  })
})
