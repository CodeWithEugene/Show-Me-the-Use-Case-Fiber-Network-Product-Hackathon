# Constants registry

The single list of named constants for Dakika. Specs, plans, code (`server/src/config.ts`) and `server/.env.example` use these names and values. A feature that needs a new constant adds it here in the same change. Values are testnet defaults. See DR-014 in [decisions.md](decisions.md).

Retired names, never use them. `LATE_CANCEL_HOURS` (use `LATE_CANCEL_WINDOW_HOURS`), `PAYMENT_RECORD_RETENTION_YEARS` (use `RECORD_RETENTION_YEARS`), `API_ORIGIN`, `APP_ORIGIN`, `WS_ORIGIN` (use `API_URL`, `APP_URL`, `NEXT_PUBLIC_WS_URL`), `UMAMI_ORIGIN`, `SENTRY_ORIGIN`, `CALL_ORIGIN` (use the `NEXT_PUBLIC_` forms).

## 004 Identity and accounts

| Name | Value | Meaning |
|---|---|---|
| `ACCOUNT_DELETION_GRACE_DAYS` | 7 | Days a deletion request waits before it runs, cancellable |
| `AUTH_SESSION_IDLE_DAYS` | 14 | Sign in session expires after this many idle days |
| `AUTH_SESSION_MAX_DAYS` | 60 | Absolute sign in session lifetime |
| `DATA_EXPORT_MIN_INTERVAL_HOURS` | 24 | Minimum time between data export requests |
| `OPERATOR_SESSION_HOURS` | 12 | Operator sign in session lifetime |
| `SHARED_DEVICE_SESSION_HOURS` | 4 | Longer than a lesson, shorter than a cafe day |
| `SIGNIN_CODE_LENGTH` | 6 | F01 criterion 1 |
| `SIGNIN_CODE_MAX_REQUESTS` | 3 | F01 criterion 4 |
| `SIGNIN_CODE_REQUEST_WINDOW_MINUTES` | 10 | F01 criterion 4 |
| `SIGNIN_CODE_TTL_MINUTES` | 10 | F01 criterion 1 |
| `SIGNIN_IP_MAX_REQUESTS_PER_HOUR` | 30 | Allows a classroom or cyber cafe behind one address |
| `SIGNIN_LOCKOUT_MINUTES` | 15 | F01 criterion 3 |
| `SIGNIN_MAX_FAILED_ATTEMPTS` | 5 | F01 criterion 3 |
| `SIGNIN_RESEND_COOLDOWN_SECONDS` | 60 | Below the window so three requests fit in ten minutes |
| `SIGNUP_TOKEN_TTL_MINUTES` | 15 | Time to finish sign up after verifying the code |

## 005 Tutor workspace

| Name | Value | Meaning |
|---|---|---|
| `TESTNET_RATE_MAX_USD_PER_MINUTE` | 0.50 | Highest tutor rate on testnet |
| `TESTNET_RATE_MIN_USD_PER_MINUTE` | 0.05 | Lowest tutor rate on testnet |

## 006 Money layer

| Name | Value | Meaning |
|---|---|---|
| `CHANNEL_RESERVE_CKB` | 100 | Reserve per side of a CKB channel |
| `DEMO_KES_PER_USD` | set on day 1 | Display only, from a current published rate, labelled |
| `DEMO_USD_PER_CKB` | 0.01 | Display only demo exchange rate |
| `FIBER_VERSION` | 0.10.1 | Every node must report this version |
| `HUB_FEE_PPM` | 25000 | Hub routing fee on channels toward tutors (2.5 percent) |
| `MIN_CHANNEL_CKB` | 500 | Never fund a channel below this |
| `NODE_POOL_MIN_SPARE` | 2 | Pre created spare user nodes |
| `ONCHAIN_CHANGE_BUFFER_CKB` | 62 | Change and fee buffer per node |
| `STUDENT_MAX_FEE_RATE` | 30 | Per thousand fee limit on student payments |
| `TOPUP_MAX_CKB` | 2000 | Largest mock top up |
| `TOPUP_MAX_PER_DAY` | 3 | Mock top ups per student per day |
| `TREASURY_DAILY_LIMIT_CKB` | 20000 | Treasury outflow per day |
| `TREASURY_LOW_CKB` | 5000 | Alert threshold |
| `TUTOR_ACTIVATION_TIMEOUT_MINUTES` | 15 | Retry once then alert |
| `TUTOR_INBOUND_CKB` | 3000 | Hub channel toward each tutor |
| `TUTOR_INBOUND_LOW_MINUTES` | 30 | Refill when inbound covers fewer minutes |
| `RUSD_ENABLED` | false | Stretch. Turns on RUSD channels and invoices once testnet RUSD is obtained |
| `TUTOR_ONCHAIN_RESERVE_CKB` | 200 | On chain CKB sent to each tutor node for its reserve |

## 007 Live sessions

| Name | Value | Meaning |
|---|---|---|
| `ABANDON_AFTER_MINUTES` | 10 | Paused time before a session ends as abandoned |
| `CAP_WARNING_PERCENT` | 80 | F11 warning threshold |
| `DEFAULT_CAP_MINUTES` | 60 | F11 "or 60 minutes" for walk-in sessions |
| `MAX_CONNECTIONS_PER_PARTICIPANT` | 3 | Allows two tabs and a phone, bounds abuse |
| `PREFLIGHT_TIMEOUT_SECONDS` | 20 | Upper bound so preflight never hangs, covers the route retry ladder |
| `PRESENCE_HEARTBEAT_SECONDS` | 5 | Browser heartbeat interval |
| `PRESENCE_TIMEOUT_SECONDS` | 15 | Missing heartbeat time before pause |
| `SHORT_SESSION_FLAG_COUNT` | 3 | Short session abuse signal per pair per UTC day |
| `TICK_INVOICE_EXPIRY_SECONDS` | 120 | Per minute invoice expiry |
| `TICK_PAYMENT_TIMEOUT_SECONDS` | 30 | Timeout for one minute's payment |
| `TICK_RETRY_DELAYS_SECONDS` | 2, 5, 10 | Retry delays for a failed minute |
| `TICK_SECONDS` | 60 | Length of a billed minute |

## 008 Bookings and deposits

| Name | Value | Meaning |
|---|---|---|
| `BOOKING_DURATIONS_MINUTES` | 20, 30, 45, 60, 90 | DR-025 |
| `BOOKING_MAX_LEAD_HOURS` | 12 | How far ahead a booking may start |
| `BOOKING_SLOT_MINUTES` | 15 | DR-025 |
| `DEPOSIT_CONFIRM_TIMEOUT_SECONDS` | 120 | Wait for Received before failing a booking |
| `DEPOSIT_MINUTES` | 10 | Deposit size in minutes of the rate |
| `HOLD_FINAL_EXPIRY_MS` | 57600000 | 16 hours, Fiber minimum final expiry for hold invoices |
| `HOLD_SAFETY_RELEASE_MINUTES` | 120 | Release a held deposit this long before its hold could expire |
| `LATE_CANCEL_WINDOW_HOURS` | 2 | Cancel later than this and the deposit goes to the tutor by default |
| `NO_SHOW_GRACE_MINUTES` | 10 | Grace after a booked start before no-show resolution |
| `OPEN_BOOKINGS_MAX_PER_STUDENT` | 3 | DR-025 |
| `TLC_EXPIRY_LIMIT_MS` | 172800000 | 2 days, passed on deposit payments |

## 009 Receipts and statements

| Name | Value | Meaning |
|---|---|---|
| `RECONCILE_INTERVAL_MINUTES` | 5 | Reconciliation job interval |
| `RECORD_RETENTION_YEARS` | 5 | Payment record retention, pending advocate review |

## 010 Notifications

| Name | Value | Meaning |
|---|---|---|
| `BOOKING_REMINDER_MIN_LEAD_MINUTES` | 15 | An offset closer than this when scheduling is skipped |
| `BOOKING_REMINDER_OFFSETS_MINUTES` | 60, 10 | Reminder times before a booking (DR-026) |
| `EMAIL_DAILY_QUOTA` | 100 | Provider plan's daily cap. Confirm on day one |
| `EMAIL_LOG_RETENTION_DAYS` | 90 | EmailMessage rows deleted after this |
| `EMAIL_MAX_SENDS_PER_SECOND` | 2 | Provider request rate. Confirm the account's limit on day one |
| `EMAIL_RECIPIENT_HOURLY_CAP` | 20 | Per recipient flood limit, excluding code emails |
| `EMAIL_SEND_RETRY_LIMIT` | 5 | Attempts for queued sends |
| `NOTIFICATION_RETENTION_DAYS` | 180 | Notification rows deleted after this |

## 011 Developer platform

| Name | Value | Meaning |
|---|---|---|
| `API_AUTH_FAILURE_LIMIT_PER_MINUTE` | 20 | Failed authentications per client address per minute |
| `API_KEYS_MAX_PER_ACCOUNT` | 10 | Active keys per account |
| `API_KEY_LAST_USED_RESOLUTION_SECONDS` | 60 | How often `last_used_at` is written per key |
| `API_MAX_BODY_KB` | 32 | Largest accepted `/v1` request body |
| `API_RATE_LIMIT_PER_MINUTE` | 100 | Requests per key per minute |
| `API_VERSION_CURRENT` | 2026-12-18 | Current dated API version |
| `IDEMPOTENCY_TTL_HOURS` | 24 | How long idempotent responses are kept |
| `SESSION_LINK_DEFAULT_TTL_MINUTES` | 1440 | Default link lifetime (24 hours) |
| `SESSION_LINK_MAX_TTL_MINUTES` | 10080 | Longest link lifetime (7 days) |
| `WEBHOOK_DISABLE_AFTER_DAYS` | 5 | Later, sustained failure before auto disable |
| `WEBHOOK_ENDPOINTS_MAX_PER_ACCOUNT` | 5 | Endpoints per account |
| `WEBHOOK_LOG_BODY_BYTES` | 1024 | Response body bytes kept per attempt |
| `WEBHOOK_LOG_RETENTION_DAYS` | 30 | Delivery log retention |
| `WEBHOOK_RETRY_DELAYS` | 5s, 5m, 30m, 2h, 5h, 10h, 10h | Delays before attempts 2 to 8 |
| `WEBHOOK_SECRET_ROTATION_HOURS` | 24 | Later, both secrets sign during rotation |
| `WEBHOOK_SIGNATURE_TOLERANCE_SECONDS` | 300 | Tolerance recommended to consumers |
| `WEBHOOK_TIMEOUT_SECONDS` | 10 | Per attempt timeout |

## 012 Operator console

| Name | Value | Meaning |
|---|---|---|
| `ALERT_REMIND_MINUTES` | 60 | Reminder interval for unacknowledged critical alerts |
| `HEALTH_PROBE_SECONDS` | 60 | Probe interval |
| `HOLD_UNRESOLVED_ALERT_MINUTES` | 30 | From F15 criterion 5 and threat T7 |
| `NODE_NOT_READY_ALERT_MINUTES` | 15 | From F03 criterion 3 |
| `PAYMENTS_STALE_ALERT_MINUTES` | 0 (off) | Set to 60 on pilot days, per the deploy and operations runbook |
| `TICK_LATENCY_P50_TARGET_SECONDS` | 5 | From F09 criterion 6 |
| `TICK_LATENCY_P95_TARGET_SECONDS` | 15 | From the non functional requirements |
| `TICK_SUCCESS_TARGET_PERCENT` | 98 | From the metrics table |

## 013 Demo mode

| Name | Value | Meaning |
|---|---|---|
| `DEMO_EMAIL_DOMAIN` | demo.dakika.codewitheugene.top | new , Domain of demo account emails, no mail records |
| `DEMO_NO_SHOW_GRACE_MINUTES` | 2 | Demo only grace |
| `DEMO_PAIRS` | 3 | new , Number of demo pairs, 1 to 20 |
| `DEMO_RESET_CRON` | 0 0 * * * | new , Nightly reset schedule in UTC |
| `DEMO_STUDENT_BALANCE_CKB` | 2000 | new , Target demo student balance |
| `DEMO_TICK_SECONDS` | 15 | Demo only, bills one minute's price every 15 seconds |
| `DEMO_TUTOR_INBOUND_CKB` | 6000 | Hub channel toward each demo tutor |
| `DEMO_TUTOR_RATE_USD_PER_MINUTE` | 0.25 | new , Demo tutor rate, must be within the testnet rate limits of F02 |
| `DEMO_TUTOR_REFILL_BELOW_MINUTES` | 60 | new , Refill threshold in demo minutes for tutors and students |

## 014 Trust, safety and legal

| Name | Value | Meaning |
|---|---|---|
| `CONSENT_CHANGE_RATE_LIMIT_PER_HOUR` | 30 | Consent changes per account per hour |
| `HSTS_MAX_AGE_SECONDS` | 31536000 | Final HSTS lifetime after the 300 second ramp |
| `MATERIAL_CHANGE_NOTICE_DAYS` | 14 | Notice before a material policy change takes effect |
| `REPORT_NORMAL_FIRST_RESPONSE_HOURS` | 72 | Longest time to first response on a normal report |
| `REPORT_RATE_LIMIT_PER_HOUR` | 5 | Non urgent reports per account or network address per hour |
| `REPORT_URGENT_FIRST_RESPONSE_HOURS` | 24 | Longest time to first human action on an urgent safety report. Target is one hour during pilot sessions |
| `SECURITY_TXT_RENEW_DAYS` | 30 | CI fails when `security.txt` expires within this many days |

## 015 Analytics, research and growth

| Name | Value | Meaning |
|---|---|---|
| `ANALYTICS_FACT_RETENTION_DAYS` | 730 | Two years of trend history for metrics |
| `FOUNDING_TUTOR_CUTOFF_DATE` | 2027-03-31 | End of the pilot phase |
| `FOUNDING_TUTOR_LIMIT` | 100 | "The first 100 tutors" in the go to market plan |
| `FOUNDING_TUTOR_WAIVER_MONTHS` | 3 | "Zero fees for the first three months" |
| `PILOT_WINDOW_END` | 2026-12-15T23:59:59+03:00 | Pilot runbook plus debrief day |
| `PILOT_WINDOW_START` | 2026-12-13T00:00:00+03:00 | Pilot runbook |
| `REFERRAL_ATTRIBUTION_DAYS` | 30 | Common attribution window |
| `REFERRAL_MAX_REWARDS` | 10 | Caps fraud exposure |
| `RESEARCH_CONTACT_RETENTION_UNTIL` | 2027-03-31 | End of roadmap phase 1 |
| `WAITLIST_CONFIRM_TTL_DAYS` | 7 | Long enough for people who check email weekly |
| `WAITLIST_PENDING_PURGE_DAYS` | 30 | Unconfirmed data is not kept |
| `WAITLIST_RESEND_MIN_MINUTES` | 10 | Stops email bombing through repeat submits |
| `WAITLIST_SIGNUPS_PER_IP_PER_HOUR` | 10 | Allows a shared campus network |

## Environment, origins and secrets

Set per environment. Secrets live in the team vault and the server's root only env file, never in git. R means required, O optional, F set only on the VPS or in the tunnel.

| Name | Owner | Default or note |
|---|---|---|
| `API_URL` | 001 | R |
| `APP_ENCRYPTION_KEY` | 001 | R |
| `APP_ENCRYPTION_KEY_PREVIOUS` | 001 | O |
| `APP_ENCRYPTION_KEY_VERSION` | 001 | O |
| `APP_ORIGINS` | 001 | R |
| `APP_SECRET` | 015 | secret |
| `APP_URL` | 001 | R |
| `BETTERSTACK_HEARTBEAT_URLS` | 012 | none, secret |
| `CKB_RPC_URL` | 001 | R |
| `CONSENT_TOKEN_SECRET` | 014 | secret |
| `CSP_REPORT_URI` | 014 | Sentry security report URL for the web project, env `CSP_REP |
| `DAKIKA_ENV` | 001 | R |
| `DATABASE_URL` | 001 | R |
| `DEMO_MODE_ENABLED` | 013 | `true` on local and testnet, `false` on test |
| `DEMO_SIGNIN_CODE` | 013 | none, required when enabled |
| `EMAIL_FROM` | 010 | `Dakika <noreply@dakika.codewitheugene.top>` |
| `EMAIL_PROVIDER_API_KEY` | 010 | secret |
| `EMAIL_PROVIDER_WEBHOOK_SECRET` | 010 | secret |
| `EMAIL_REPLY_TO` | 010 | empty |
| `EMAIL_SENDING_ENABLED` | 010 | `true` |
| `EMAIL_TRANSPORT` | 010 | `resend` |
| `EMBED_ORIGINS_MAX_PER_KEY` | 011 | 10 |
| `FIBER_CURRENCY` | 001 | R |
| `FIBER_HUB_KEY_PASSWORD` | 001 | F |
| `FIBER_HUB_RPC_URL` | 001 | R |
| `FIBER_RPC_TIMEOUT_MS` | 001 | O |
| `GIT_SHA` | 001 | O |
| `KEYWAY_API_KEY` | 001 | O |
| `LOG_LEVEL` | 001 | O |
| `NEXT_PUBLIC_API_URL` | 001 | `https://api.dakika.codewitheugene.top` |
| `NEXT_PUBLIC_CALL_ORIGIN` | 007 | from spike D4 |
| `NEXT_PUBLIC_ENV` | 001 | `testnet` |
| `NEXT_PUBLIC_NETWORK_LABEL` | 001 | `Testnet demo` |
| `NEXT_PUBLIC_SENTRY_DSN` | 001 | set per environment |
| `NEXT_PUBLIC_SENTRY_ORIGIN` | 014 | from the Sentry DSN |
| `NEXT_PUBLIC_UMAMI_ORIGIN` | 015 | `https://stats.dakika.codewitheugene.top` |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | 015 | R |
| `NEXT_PUBLIC_WS_URL` | 001 | `wss://api.dakika.codewitheugene.top` |
| `NODE_PROVIDER` | 001 | R |
| `OPS_ALERT_EMAILS` | 012 | none, required on testnet |
| `PORT` | 001 | O |
| `PSEUDONYM_KEY` | 014 | secret |
| `SENTRY_AUTH_TOKEN` | 001 | set per environment |
| `SENTRY_DSN` | 001 | O |
| `SENTRY_ENVIRONMENT` | 001 | O |
| `SENTRY_TRACES_SAMPLE_RATE` | 001 | O |
| `SESSION_SECRET` | 001 | R |
| `TELEGRAM_BOT_TOKEN` | 012 | none, secret, required on testnet |
| `TELEGRAM_CHAT_ID` | 012 | none, required on testnet |
| `TREASURY_PRIVATE_KEY` | 001 | O |
| `TRUSTED_TUNNEL_HOST` | 001 | F |
| `TUNNEL_TOKEN` | 001 | F |
