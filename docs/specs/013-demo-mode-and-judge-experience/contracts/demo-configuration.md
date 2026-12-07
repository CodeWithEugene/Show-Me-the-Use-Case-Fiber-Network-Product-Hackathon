# Contract: Demo configuration

Parsed by 001's `server/src/config.ts`. All rows are forbidden on mainnet. Every name and default is in [`docs/specs/constants.md`](../../constants.md) (DR-014). The Status column records which names 013 introduced.

| Name | Default | Status | Meaning |
|---|---|---|---|
| `DEMO_MODE_ENABLED` | `true` on local and testnet, `false` on test | new | Master switch for demo sign in, demo policy values and maintenance |
| `DEMO_TICK_SECONDS` | 15 | existing | Length of a billed minute for demo sessions. Each bills one full minute's price |
| `DEMO_NO_SHOW_GRACE_MINUTES` | 2 | existing | Grace after a demo booking's start time |
| `DEMO_TUTOR_INBOUND_CKB` | 6000 | existing | Hub channel size toward each demo tutor |
| `DEMO_USD_PER_CKB` | 0.01 | existing | Display only, labelled |
| `DEMO_SIGNIN_CODE` | none, required when enabled | new | Six digits, published on the demo pages. Rejected if it equals `000000` or `123456` |
| `DEMO_PAIRS` | 3 | new | Number of demo pairs, 1 to 20 |
| `DEMO_EMAIL_DOMAIN` | `demo.dakika.codewitheugene.top` | new | Domain of demo account emails, no mail records |
| `DEMO_TUTOR_RATE_USD_PER_MINUTE` | 0.25 | new | Demo tutor rate, must be within the testnet rate limits of F02 |
| `DEMO_STUDENT_BALANCE_CKB` | 2000 | new | Target demo student balance |
| `DEMO_TUTOR_REFILL_BELOW_MINUTES` | 60 | new | Refill threshold in demo minutes for tutors and students |
| `DEMO_RESET_CRON` | `0 0 * * *` | new | Nightly reset schedule in UTC |

Validation.

1. `DEMO_TICK_SECONDS` must be at least 10 and at most `TICK_SECONDS`.
2. `DEMO_TUTOR_RATE_USD_PER_MINUTE` must be between `TESTNET_RATE_MIN_USD_PER_MINUTE` and `TESTNET_RATE_MAX_USD_PER_MINUTE`.
3. `DEMO_STUDENT_BALANCE_CKB` must be at least `MIN_CHANNEL_CKB`.
4. `DEMO_TUTOR_REFILL_BELOW_MINUTES` times the demo rate in CKB must be below `DEMO_TUTOR_INBOUND_CKB`.
5. Any `DEMO_*` on mainnet fails start with `config: DEMO_* forbidden on mainnet`.

Client settings. None. The client reads demo values from `GET /app/demo/accounts`.
