// Transactional email (010). Resend over its HTTP API, or files under server/tmp/mail for local runs.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { config } from '../config.ts'
import { db } from '../db/client.ts'
import { emailMessages } from './schema.ts'
import { newId } from '../shared/ids.ts'
import { AppError } from '../shared/errors.ts'

export interface Email { to: string; subject: string; text: string; template: string }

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
    await writeFile(`${mailDir}${new Date().toISOString().replace(/[:.]/g, '-')}-${e.template}.txt`, `To: ${e.to}\nSubject: ${e.subject}\n\n${e.text}\n`)
    await db().insert(emailMessages).values({ id, toEmail: e.to, template: e.template, status: 'sent', providerId: 'file' })
    return
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${c.EMAIL_PROVIDER_API_KEY}`, 'content-type': 'application/json', 'idempotency-key': id },
    body: JSON.stringify({ from: c.EMAIL_FROM, to: [e.to], subject: e.subject, text: e.text }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  if (!res?.ok) {
    await db().insert(emailMessages).values({ id, toEmail: e.to, template: e.template, status: 'failed', error: `http ${res?.status ?? 'network'}` })
    throw new AppError('internal', 'internal_error', 'We could not send the email. Please try again.')
  }
  const body = (await res.json()) as { id?: string }
  await db().insert(emailMessages).values({ id, toEmail: e.to, template: e.template, status: 'sent', providerId: body.id ?? null })
}
