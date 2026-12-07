// Every setting and constant, parsed once (001 contracts/configuration.md, docs/specs/constants.md, DR-014).
import { z } from 'zod'

const RETIRED: Record<string, string> = {
  LATE_CANCEL_HOURS: 'LATE_CANCEL_WINDOW_HOURS',
  PAYMENT_RECORD_RETENTION_YEARS: 'RECORD_RETENTION_YEARS',
  API_ORIGIN: 'API_URL', APP_ORIGIN: 'APP_URL', WS_ORIGIN: 'NEXT_PUBLIC_WS_URL',
  UMAMI_ORIGIN: 'NEXT_PUBLIC_UMAMI_ORIGIN', SENTRY_ORIGIN: 'NEXT_PUBLIC_SENTRY_ORIGIN', CALL_ORIGIN: 'NEXT_PUBLIC_CALL_ORIGIN',
}

const int = (d: number, lo = 0, hi = Number.MAX_SAFE_INTEGER) => z.coerce.number().int().min(lo).max(hi).default(d)
const list = (d: number[]) => z.string().default(d.join(',')).transform((s) => s.split(',').map((x) => Number(x.trim().replace(/s$/, ''))))
const decimal = (d: string) => z.string().regex(/^\d+(\.\d+)?$/).default(d)
const bool = (d: boolean) => z.enum(['true', 'false']).default(d ? 'true' : 'false').transform((s) => s === 'true')
const hex64 = z.string().regex(/^[0-9a-f]{64}$/i, 'must be 64 hex characters')

const schema = z.object({
  // 001 platform
  DAKIKA_ENV: z.enum(['local', 'test', 'testnet', 'mainnet']).default('local'),
  PORT: int(8080, 1, 65535),
  APP_URL: z.url().default('http://localhost:3000'),
  API_URL: z.url().default('http://localhost:8080'),
  APP_ORIGINS: z.string().default('http://localhost:3000').transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean)),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: hex64,
  APP_ENCRYPTION_KEY: hex64,
  APP_ENCRYPTION_KEY_VERSION: int(1, 1),
  APP_ENCRYPTION_KEY_PREVIOUS: hex64.optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  GIT_SHA: z.string().default('dev'),
  TRUSTED_TUNNEL_HOST: z.string().optional(),

  // Fiber and CKB
  FIBER_VERSION: z.string().default('0.10.1'),
  FIBER_CURRENCY: z.enum(['Fibt', 'Fibb', 'Fibd']).default('Fibt'),
  FIBER_HUB_RPC_URL: z.url().default('http://127.0.0.1:8300'),
  // The hub's P2P address as outside nodes reach it, shown to students who pay a deposit from their own node.
  FIBER_HUB_PUBLIC_ADDRESS: z.string().optional(),
  FIBER_RPC_TIMEOUT_MS: int(10000, 100),
  NODE_PROVIDER: z.enum(['docker', 'keyway', 'forge']).default('forge'),
  CKB_RPC_URL: z.url().default('http://127.0.0.1:8114'),

  // 004 identity
  ACCOUNT_DELETION_GRACE_DAYS: int(7), AUTH_SESSION_IDLE_DAYS: int(14), AUTH_SESSION_MAX_DAYS: int(60),
  DATA_EXPORT_MIN_INTERVAL_HOURS: int(24), OPERATOR_SESSION_HOURS: int(12), SHARED_DEVICE_SESSION_HOURS: int(4),
  SIGNIN_CODE_LENGTH: int(6, 6, 6), SIGNIN_CODE_MAX_REQUESTS: int(3), SIGNIN_CODE_REQUEST_WINDOW_MINUTES: int(10),
  SIGNIN_CODE_TTL_MINUTES: int(10), SIGNIN_IP_MAX_REQUESTS_PER_HOUR: int(30), SIGNIN_LOCKOUT_MINUTES: int(15),
  SIGNIN_MAX_FAILED_ATTEMPTS: int(5), SIGNIN_RESEND_COOLDOWN_SECONDS: int(60), SIGNUP_TOKEN_TTL_MINUTES: int(15),
  OPERATOR_EMAILS: z.string().default('').transform((s) => s.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)),

  // 010 notifications
  EMAIL_TRANSPORT: z.enum(['smtp', 'brevo', 'resend', 'file']).default('file'),
  EMAIL_FROM: z.string().regex(/^[^<>]*<[^<>@\s]+@[^<>\s]+>$|^[^<>@\s]+@[^<>\s]+$/, 'must be an address or Name <address>').default('Dakika <noreply@codewitheugene.top>'),
  EMAIL_PROVIDER_API_KEY: z.string().optional(),
  EMAIL_REPLY_TO: z.string().optional(),
  // SMTP, as the MediBora backend uses it (Truehost, port 587 with STARTTLS or 465 with TLS).
  SMTP_HOST: z.string().optional(), SMTP_PORT: int(587, 1, 65535), SMTP_USER: z.string().optional(), SMTP_PASSWORD: z.string().optional(),
  EMAIL_SENDING_ENABLED: bool(true),

  // 005 tutor workspace
  TESTNET_RATE_MAX_USD_PER_MINUTE: decimal('0.50'), TESTNET_RATE_MIN_USD_PER_MINUTE: decimal('0.05'),

  // 006 money
  CHANNEL_RESERVE_CKB: int(100), DEMO_KES_PER_USD: decimal('129.25'), DEMO_USD_PER_CKB: decimal('0.01'),
  HUB_FEE_PPM: int(25000), MIN_CHANNEL_CKB: int(500), NODE_POOL_MIN_SPARE: int(2), ONCHAIN_CHANGE_BUFFER_CKB: int(62),
  STUDENT_MAX_FEE_RATE: int(30), TOPUP_MAX_CKB: int(2000), TOPUP_MAX_PER_DAY: int(3),
  TREASURY_DAILY_LIMIT_CKB: int(20000), TREASURY_LOW_CKB: int(5000), TUTOR_ACTIVATION_TIMEOUT_MINUTES: int(15),
  TUTOR_INBOUND_CKB: int(3000), TUTOR_INBOUND_LOW_MINUTES: int(30), RUSD_ENABLED: bool(false), TUTOR_ONCHAIN_RESERVE_CKB: int(200),

  // 007 live sessions
  ABANDON_AFTER_MINUTES: int(10), CAP_WARNING_PERCENT: int(80, 1, 99), DEFAULT_CAP_MINUTES: int(60),
  MAX_CONNECTIONS_PER_PARTICIPANT: int(3), PREFLIGHT_TIMEOUT_SECONDS: int(20), PRESENCE_HEARTBEAT_SECONDS: int(5),
  PRESENCE_TIMEOUT_SECONDS: int(15), SHORT_SESSION_FLAG_COUNT: int(3), TICK_INVOICE_EXPIRY_SECONDS: int(120),
  TICK_PAYMENT_TIMEOUT_SECONDS: int(30), TICK_RETRY_DELAYS_SECONDS: list([2, 5, 10]), TICK_SECONDS: int(60, 1),

  // 008 bookings
  BOOKING_DURATIONS_MINUTES: list([20, 30, 45, 60, 90]), BOOKING_MAX_LEAD_HOURS: int(12), BOOKING_SLOT_MINUTES: int(15),
  DEPOSIT_CONFIRM_TIMEOUT_SECONDS: int(120), OWN_NODE_DEPOSIT_WINDOW_MINUTES: int(30, 5), DEPOSIT_MINUTES: int(10, 1), HOLD_FINAL_EXPIRY_MS: int(57600000),
  HOLD_SAFETY_RELEASE_MINUTES: int(120), LATE_CANCEL_WINDOW_HOURS: int(2), NO_SHOW_GRACE_MINUTES: int(10),
  OPEN_BOOKINGS_MAX_PER_STUDENT: int(3), TLC_EXPIRY_LIMIT_MS: int(172800000),

  // 009 receipts
  RECONCILE_INTERVAL_MINUTES: int(5, 1), RECORD_RETENTION_YEARS: int(5),

  // 012 operator console
  HEALTH_PROBE_SECONDS: int(60, 5), HOLD_UNRESOLVED_ALERT_MINUTES: int(30), NODE_NOT_READY_ALERT_MINUTES: int(15),
  TICK_LATENCY_P50_TARGET_SECONDS: int(5), TICK_LATENCY_P95_TARGET_SECONDS: int(15), TICK_SUCCESS_TARGET_PERCENT: int(98),

  // 013 demo mode
  DEMO_MODE_ENABLED: bool(true), DEMO_SIGNIN_CODE: z.string().regex(/^\d{6}$/).optional(),
  DEMO_EMAIL_DOMAIN: z.string().default('demo.dakika.codewitheugene.top'), DEMO_NO_SHOW_GRACE_MINUTES: int(2),
  DEMO_PAIRS: int(3, 1, 20), DEMO_STUDENT_BALANCE_CKB: int(2000), DEMO_TICK_SECONDS: int(15, 1),
  DEMO_TUTOR_INBOUND_CKB: int(6000), DEMO_TUTOR_RATE_USD_PER_MINUTE: decimal('0.25'), DEMO_TUTOR_REFILL_BELOW_MINUTES: int(60),
})

export type Config = Readonly<z.infer<typeof schema>>

/** Parse and validate. Returns problems instead of exiting so tests can assert on them. */
export function parseConfig(env: Record<string, string | undefined>): { config?: Config; problems: string[] } {
  const problems: string[] = []
  for (const [old, now] of Object.entries(RETIRED)) if (env[old] !== undefined) problems.push(`config: ${old} is retired, use ${now}`)
  const cleaned = Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined && v !== ''))
  const r = schema.safeParse(cleaned)
  if (!r.success) {
    for (const issue of r.error.issues) problems.push(`config: ${String(issue.path[0])} ${issue.message}`)
    return { problems }
  }
  const c = r.data
  const hosted = c.DAKIKA_ENV === 'testnet' || c.DAKIKA_ENV === 'mainnet'
  if (c.DAKIKA_ENV === 'mainnet') problems.push('config: DAKIKA_ENV mainnet is locked')
  // Constitution II pins fnn 0.10.1. Local and test may point at fiber-forge, whose image is pinned by the tool.
  if (hosted && c.FIBER_VERSION !== '0.10.1') problems.push('config: FIBER_VERSION must be 0.10.1 on hosted environments')
  if (hosted && c.EMAIL_TRANSPORT === 'file') problems.push('config: EMAIL_TRANSPORT file is local only')
  if ((c.EMAIL_TRANSPORT === 'brevo' || c.EMAIL_TRANSPORT === 'resend') && !c.EMAIL_PROVIDER_API_KEY) problems.push(`config: EMAIL_PROVIDER_API_KEY required for ${c.EMAIL_TRANSPORT}`)
  if (c.EMAIL_TRANSPORT === 'smtp' && !(c.SMTP_HOST && c.SMTP_USER && c.SMTP_PASSWORD)) problems.push('config: SMTP_HOST, SMTP_USER and SMTP_PASSWORD required for smtp')
  if (hosted && c.NODE_PROVIDER === 'forge') problems.push('config: NODE_PROVIDER forge is local only')
  if (hosted && /^change-?me/i.test(c.SESSION_SECRET + c.APP_ENCRYPTION_KEY)) problems.push('config: SESSION_SECRET placeholder')
  if (c.DEMO_MODE_ENABLED && !c.DEMO_SIGNIN_CODE && c.DAKIKA_ENV !== 'test') problems.push('config: DEMO_SIGNIN_CODE required when DEMO_MODE_ENABLED')
  // Fiber's fee limit is per thousand. Below the hub fee every payment fails to route.
  if (c.STUDENT_MAX_FEE_RATE * 1000 < c.HUB_FEE_PPM) problems.push('config: STUDENT_MAX_FEE_RATE must cover HUB_FEE_PPM')
  if (c.HOLD_FINAL_EXPIRY_MS < 57_600_000) problems.push('config: HOLD_FINAL_EXPIRY_MS is below the 16 hour Fiber minimum')
  // A held deposit must be decided before its hold expires, or the channel can be forced on chain.
  const holdNeededMs = (c.BOOKING_MAX_LEAD_HOURS * 60 + Math.max(...c.BOOKING_DURATIONS_MINUTES) + c.HOLD_SAFETY_RELEASE_MINUTES) * 60_000
  if (holdNeededMs > c.HOLD_FINAL_EXPIRY_MS) problems.push('config: booking lead, longest session and safety release do not fit inside HOLD_FINAL_EXPIRY_MS')
  if (c.TICK_RETRY_DELAYS_SECONDS.some((n) => !Number.isInteger(n) || n <= 0)) problems.push('config: TICK_RETRY_DELAYS_SECONDS must be positive integers')
  return problems.length ? { problems } : { config: Object.freeze(c), problems }
}

let current: Config | undefined

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const { config, problems } = parseConfig(env)
  if (!config) {
    for (const p of problems) console.error(p)
    process.exit(78)
  }
  current = config
  return config
}

/** The loaded config. Tests call setConfig with a parsed test config. */
export function config(): Config {
  if (!current) throw new Error('config not loaded')
  return current
}
export function setConfig(c: Config): void { current = c }
