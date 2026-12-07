# Contract: Configuration

All server settings are parsed by `server/src/config.ts` into a frozen `config` object. Product constants keep the names and default values of the constants registry `docs/specs/constants.md` (DR-014). Retired names listed at the top of the registry (`LATE_CANCEL_HOURS`, `PAYMENT_RECORD_RETENTION_YEARS`, `API_ORIGIN`, `APP_ORIGIN`, `WS_ORIGIN`, `UMAMI_ORIGIN`, `SENTRY_ORIGIN`, `CALL_ORIGIN`) are refused with `config: <NAME> is retired, use <NEW NAME>`. `server/.env.example` lists every row below with a comment, and `pnpm env:check` validates a file against the schema.

Legend for environments. **L** local, **T** test, **N** testnet, **M** mainnet (locked). **R** required, **O** optional, **F** forbidden. Secret rows are marked **S**.

## Platform (owned by 001)

| Name | L | T | N | M | S | Default or example | Notes |
|---|---|---|---|---|---|---|---|
| `DAKIKA_ENV` | R | R | R | R | | `local` | `local`, `test`, `testnet`, `mainnet` (start refused) |
| `PORT` | O | O | O | O | | `8080` | API listen port inside the container |
| `APP_URL` | R | O | R | R | | `https://dakika.codewitheugene.top` | Links in emails and redirects |
| `API_URL` | R | O | R | R | | `https://api.dakika.codewitheugene.top` | |
| `APP_ORIGINS` | R | O | R | R | | `https://dakika.codewitheugene.top` | Comma list, exact origins for CORS and WebSocket checks |
| `DATABASE_URL` | R | R | R | R | S | `postgres://dakika:...@db:5432/dakika` | |
| `SESSION_SECRET` | R | R | R | R | S | 32 bytes hex | Used by 004 |
| `APP_ENCRYPTION_KEY` | R | R | R | R | S | 32 bytes hex | Current key for `sealSecret`, version from `APP_ENCRYPTION_KEY_VERSION` |
| `APP_ENCRYPTION_KEY_VERSION` | O | O | O | O | | `1` | Integer |
| `APP_ENCRYPTION_KEY_PREVIOUS` | O | O | O | O | S | | Previous key during rotation, version is current minus one |
| `LOG_LEVEL` | O | O | O | O | | `info` | `debug` allowed only on L and T |
| `SENTRY_DSN` | O | F | O | O | | | Reporting is off when empty |
| `SENTRY_ENVIRONMENT` | O | F | O | O | | value of `DAKIKA_ENV` | |
| `SENTRY_TRACES_SAMPLE_RATE` | O | F | O | O | | `0.1` | 0 to 1 |
| `GIT_SHA` | O | O | R | R | | set by the image build | Release tag for Sentry and `/health` |
| `TUNNEL_TOKEN` | F | F | R | R | S | | Read by the `tunnel` container only, never by the API |
| `TRUSTED_TUNNEL_HOST` | F | F | O | O | | `tunnel` | Compose service whose `CF-Connecting-IP` is trusted |

## Fiber and CKB (names from `docs/specs/constants.md`, used by 001 and 006)

| Name | L | T | N | M | S | Default | Notes |
|---|---|---|---|---|---|---|---|
| `FIBER_VERSION` | R | R | R | R | | `0.10.1` | Exact match required on every node |
| `FIBER_CURRENCY` | R | R | R | R | | `Fibt` | Must be `Fibb` on mainnet |
| `FIBER_HUB_RPC_URL` | R | O | R | R | | `http://dakika-hub:8227` | Local value comes from `scripts/forge-env.sh` |
| `FIBER_RPC_TIMEOUT_MS` | O | O | O | O | | `10000` | Transport default, per call overrides allowed |
| `FIBER_HUB_KEY_PASSWORD` | F | F | R | R | S | | Passed to the hub container as `FIBER_SECRET_KEY_PASSWORD`, never read by the API |
| `NODE_PROVIDER` | R | R | R | R | | `docker` | `docker`, `keyway` (spike D1), `forge` (local only, maps users to fiber-forge nodes, owned by 006) |
| `KEYWAY_API_KEY` | O | F | O | F | S | | Only when `NODE_PROVIDER=keyway` |
| `TREASURY_PRIVATE_KEY` | O | F | R | F | S | | Testnet only |
| `CKB_RPC_URL` | R | O | R | R | | `https://testnet.ckbapp.dev/` | |
| Product constants | O | O | O | O | | per `docs/specs/constants.md` | Every name in the registry's feature tables, for example `TICK_SECONDS`, `DEMO_TICK_SECONDS`, `DEPOSIT_MINUTES`, `NO_SHOW_GRACE_MINUTES`, `DEMO_NO_SHOW_GRACE_MINUTES`, `BOOKING_MAX_LEAD_HOURS`, `PRESENCE_HEARTBEAT_SECONDS`, `PRESENCE_TIMEOUT_SECONDS`, `ABANDON_AFTER_MINUTES`, `TICK_RETRY_DELAYS_SECONDS`, `TICK_INVOICE_EXPIRY_SECONDS`, `HOLD_FINAL_EXPIRY_MS`, `HUB_FEE_PPM`, `STUDENT_MAX_FEE_RATE`, `TUTOR_INBOUND_CKB`, `DEMO_TUTOR_INBOUND_CKB`, `TUTOR_ONCHAIN_RESERVE_CKB`, `TESTNET_RATE_MIN_USD_PER_MINUTE`, `TESTNET_RATE_MAX_USD_PER_MINUTE`, `MIN_CHANNEL_CKB`, `DEMO_USD_PER_CKB`, `DEMO_KES_PER_USD`, `TLC_EXPIRY_LIMIT_MS`, `LATE_CANCEL_WINDOW_HOURS`, `RECORD_RETENTION_YEARS`. Defaults equal the registry. A unit test compares the schema's names and defaults with the registry tables. `DEMO_*` and `TESTNET_*` are forbidden on M |

## Settings owned by other features (listed so `.env.example` is complete)

| Name | Owner | Notes |
|---|---|---|
| `EMAIL_PROVIDER_API_KEY` (S), `EMAIL_FROM` (`noreply@dakika.codewitheugene.top`) | 010 | |
| `OPS_ALERT_EMAILS`, `TELEGRAM_BOT_TOKEN` (S), `TELEGRAM_CHAT_ID`, `BETTERSTACK_HEARTBEAT_URLS` (S), `TREASURY_LOW_CKB`, `HEALTH_PROBE_SECONDS`, `ALERT_REMIND_MINUTES`, `NODE_NOT_READY_ALERT_MINUTES`, `HOLD_UNRESOLVED_ALERT_MINUTES`, `PAYMENTS_STALE_ALERT_MINUTES`, `TICK_SUCCESS_TARGET_PERCENT`, `TICK_LATENCY_P50_TARGET_SECONDS`, `TICK_LATENCY_P95_TARGET_SECONDS` | 012 | See 012 `contracts/alerts.md` |
| `DEMO_MODE_ENABLED`, `DEMO_SIGNIN_CODE` (S on paper, published on the demo page by design), `DEMO_PAIRS`, `DEMO_EMAIL_DOMAIN`, `DEMO_TUTOR_RATE_USD_PER_MINUTE`, `DEMO_STUDENT_BALANCE_CKB`, `DEMO_TUTOR_REFILL_BELOW_MINUTES`, `DEMO_RESET_CRON` | 013 | All forbidden on M. See 013 `contracts/demo-configuration.md` |

## Validation rules

1. Every row marked R for the current environment must be present and non empty.
2. On N and M, any secret whose value is `change-me`, starts with `change-me`, or is shorter than its minimum length is treated as missing.
3. Rows marked F for the current environment must be absent.
4. Hex keys must be exactly 64 hex characters. URLs must parse. Integers must be whole numbers in their documented range. Comma lists are trimmed and must be non empty.
5. On failure the process prints one line per problem in the form `config: <NAME> <problem>` and exits with code 78. Values are never printed.
6. On success the process logs `config loaded` with the environment, commit and the list of setting names present (not values).

## Client settings (`client/.env.example`, read by `client/lib/env.ts`)

| Name | Example | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.dakika.codewitheugene.top` | |
| `NEXT_PUBLIC_WS_URL` | `wss://api.dakika.codewitheugene.top` | |
| `NEXT_PUBLIC_NETWORK_LABEL` | `Testnet demo` | Shown in banners |
| `NEXT_PUBLIC_ENV` | `testnet` | |
| `NEXT_PUBLIC_SENTRY_DSN` | | Public by design |
| `NEXT_PUBLIC_SENTRY_ORIGIN` | from the Sentry DSN | Owned by 014, used in the Content Security Policy |
| `NEXT_PUBLIC_UMAMI_ORIGIN` | `https://stats.dakika.codewitheugene.top` | Owned by 015 (DR-041) |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | | Owned by 015 |
| `NEXT_PUBLIC_CALL_ORIGIN` | from spike D4 | Owned by 007 |
| `SENTRY_AUTH_TOKEN` | | Build time only on Vercel for source maps. Never prefixed `NEXT_PUBLIC_` |

`client/scripts/check-public-env.ts` fails the build if any variable whose name contains `SECRET`, `KEY` (except `SENTRY_DSN`), `TOKEN`, `PASSWORD` or `PRIVATE` is prefixed `NEXT_PUBLIC_`.
