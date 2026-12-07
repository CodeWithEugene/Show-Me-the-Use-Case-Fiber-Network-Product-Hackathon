// Transactional email (010). Brevo or Resend over their HTTP APIs, or files under server/tmp/mail for local runs.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { config } from '../config.ts'
import { db } from '../db/client.ts'
import { emailMessages } from './schema.ts'
import { newId } from '../shared/ids.ts'
import { AppError } from '../shared/errors.ts'
import { log } from '../platform/logger.ts'

export interface Email { to: string; subject: string; text: string; html?: string; template: string }

const mailDir = fileURLToPath(new URL('../../tmp/mail/', import.meta.url))

export async function sendEmail(e: Email): Promise<void> {
  const c = config()
  const id = newId('eml')
  // Demo accounts never receive email (DR-045).
  if (!c.EMAIL_SENDING_ENABLED || e.to.endsWith(`@${c.DEMO_EMAIL_DOMAIN}`)) {
    await db().insert(emailMessages).values({ id, toEmail: e.to, template: e.template, status: 'suppressed' })
    return
  }
  if (c.EMAIL_TRANSPORT === 'file') {
    await mkdir(mailDir, { recursive: true })
    const stem = `${mailDir}${new Date().toISOString().replace(/[:.]/g, '-')}-${e.template}`
    await writeFile(`${stem}.txt`, `To: ${e.to}\nSubject: ${e.subject}\n\n${e.text}\n`)
    if (e.html) await writeFile(`${stem}.html`, e.html)
    await db().insert(emailMessages).values({ id, toEmail: e.to, template: e.template, status: 'sent', providerId: 'file' })
    return
  }
  const res = await (c.EMAIL_TRANSPORT === 'brevo' ? sendBrevo(e, id) : sendResend(e, id)).catch(() => null)
  if (!res?.ok) {
    // The provider's reason (bad key, unverified sender) is what an operator needs. It never contains the key.
    const reason = `http ${res?.status ?? 'network'}${res ? ` ${(await res.text().catch(() => '')).slice(0, 300)}` : ''}`
    log().error({ template: e.template, transport: c.EMAIL_TRANSPORT, reason }, 'email_send_failed')
    await db().insert(emailMessages).values({ id, toEmail: e.to, template: e.template, status: 'failed', error: reason })
    throw new AppError('internal', 'internal_error', 'We could not send the email. Please try again.')
  }
  const body = (await res.json().catch(() => ({}))) as { id?: string; messageId?: string }
  await db().insert(emailMessages).values({ id, toEmail: e.to, template: e.template, status: 'sent', providerId: body.messageId ?? body.id ?? null })
}

/** "Dakika <a@b.c>" or "a@b.c" to Brevo's { name, email }. */
export function parseAddress(raw: string): { name?: string; email: string } {
  const m = raw.match(/^\s*"?([^"<]*?)"?\s*<([^<>\s]+)>\s*$/)
  return m ? { ...(m[1] ? { name: m[1] } : {}), email: m[2]! } : { email: raw.trim() }
}

// Brevo transactional API, the same provider and sender the codewitheugene.top portfolio uses.
export function sendBrevo(e: Email, id: string): Promise<Response> {
  const c = config()
  const sender = parseAddress(c.EMAIL_FROM)
  return fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': c.EMAIL_PROVIDER_API_KEY!, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender, to: [{ email: e.to }], replyTo: parseAddress(c.EMAIL_REPLY_TO ?? c.EMAIL_FROM), subject: e.subject,
      textContent: e.text, ...(e.html ? { htmlContent: e.html } : {}), tags: ['dakika', e.template], headers: { 'X-Dakika-Message-Id': id },
    }),
    signal: AbortSignal.timeout(10_000),
  })
}

function sendResend(e: Email, id: string): Promise<Response> {
  const c = config()
  return fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${c.EMAIL_PROVIDER_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': id },
    body: JSON.stringify({ from: c.EMAIL_FROM, to: [e.to], subject: e.subject, text: e.text, ...(e.html ? { html: e.html } : {}) }),
    signal: AbortSignal.timeout(10_000),
  })
}
