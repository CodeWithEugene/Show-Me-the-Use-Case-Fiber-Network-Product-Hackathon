import pino, { type Logger } from 'pino'

// One redaction list for every log line (001 FR-027).
export const REDACT_PATHS = [
  'req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]',
  '*.email', '*.code', '*.signup_token', '*.preimage', '*.payment_preimage', '*.invoice', '*.invoice_address',
  '*.invoiceAddress', '*.token', '*.secret', '*.password', '*.phone', 'email', 'code', 'preimage', 'phone',
]

let instance: Logger = pino({ level: 'silent' })

export function createLogger(level: string, pretty: boolean): Logger {
  instance = pino({
    level,
    redact: { paths: REDACT_PATHS, censor: '[redacted]' },
    ...(pretty ? { transport: { target: 'pino-pretty', options: { singleLine: true, ignore: 'pid,hostname' } } } : {}),
  })
  return instance
}

export const log = (): Logger => instance
