# Contract: Alerts, notifications and uptime

## Settings

| Name | Default | Meaning |
|---|---|---|
| `OPS_ALERT_EMAILS` | none, required on testnet | Comma list of team addresses |
| `TELEGRAM_BOT_TOKEN` | none, secret, required on testnet | Team bot |
| `TELEGRAM_CHAT_ID` | none, required on testnet | Team chat |
| `BETTERSTACK_HEARTBEAT_URLS` | none, secret | JSON object `{ "health_probe": url, "pg_backup": url, "demo_reset": url, "deposits_sweep": url, "reconciliation_run": url }` |
| `HEALTH_PROBE_SECONDS` | 60 | Probe interval |
| `ALERT_REMIND_MINUTES` | 60 | Reminder interval for unacknowledged critical alerts |
| `TREASURY_LOW_CKB` | 5000 | From the environment setup doc section 7 |
| `NODE_NOT_READY_ALERT_MINUTES` | 15 | From F03 criterion 3 |
| `HOLD_UNRESOLVED_ALERT_MINUTES` | 30 | From F15 criterion 5 and threat T7 |
| `PAYMENTS_STALE_ALERT_MINUTES` | 0 (off) | Set to 60 on pilot days, per the deploy and operations runbook |
| `TICK_SUCCESS_TARGET_PERCENT` | 98 | From the metrics table |
| `TICK_LATENCY_P50_TARGET_SECONDS` | 5 | From F09 criterion 6 |
| `TICK_LATENCY_P95_TARGET_SECONDS` | 15 | From the non functional requirements |

## Rules

Evaluated by `ops.evaluate_alerts` every minute (cron `* * * * *`, leader only).

| Rule (`alert_rule`) | Severity | Subject key | Condition | Source |
|---|---|---|---|---|
| `hub_unusable` | critical | `hub` | Latest hub check not usable (unreachable or wrong release) | health checks |
| `node_unusable` | warning | `node:<ref>` | A user node unreachable or wrong release in the latest probe | health checks |
| `tutor_not_ready` | warning | `user:<usr id>` | Tutor payment account not ready more than `NODE_NOT_READY_ALERT_MINUTES` after sign up (006 also retries once, F03) | 006 `money.paymentAccounts()` |
| `tick_success_low` | warning | `global` | Success rate over the last 24 hours below `TICK_SUCCESS_TARGET_PERCENT` with at least 20 attempts | 007 `sessions.tickStats` |
| `tick_latency_high` | warning | `global` | Over the last 50 paid minutes, median above `TICK_LATENCY_P50_TARGET_SECONDS` or 95th percentile above `TICK_LATENCY_P95_TARGET_SECONDS` | 007 |
| `payments_stale` | warning | `global` | Setting above 0 and no paid minute for that many minutes while at least one session is running | 007 |
| `treasury_low` | warning | `treasury` | Treasury balance below `TREASURY_LOW_CKB` | 006 |
| `treasury_unknown` | warning | `treasury` | Treasury balance could not be read for 15 minutes | health checks |
| `hold_unresolved` | critical | `deposit:<bkg id>` | Deposit held more than `HOLD_UNRESOLVED_ALERT_MINUTES` after its resolution time | 008 `unresolved()` |
| `deposit_needs_review` | warning | `booking:<bkg id>` | 008 reports `needsReview` (problem `needs_review`) for a booking, for example a deposit released with reason `not_started` (DR-024), an anomaly or a safety release. Resolves when 008 clears the flag | 008 `unresolved()` |
| `reconciliation_issue` | critical | `issue:<id>` | An open reconciliation issue | 009 |
| `job_failed` | warning | `job:<name>` | A registered job failed after its retries in the last hour | 001 `jobStatus()` |
| `event_delivery_failed` | warning | `delivery:<subscriber>` | Any failed delivery for that subscriber | 001 |
| `health_stale` | critical | `global` | Newest probe older than `3 * HEALTH_PROBE_SECONDS` (only detectable while the evaluator runs, the external heartbeat covers a dead leader) | health checks |
| `demo_liquidity_low` | warning | `demo_tutor:<usr id>` | 013 reports a demo tutor below its refill threshold and the automatic refill failed | 013 `demo.liquidityStatus()` |
| `demo_reset_failed` | warning | `demo_reset` | The last demo reset finished with failures | 013 |
| `session_payment_anomaly` | warning | `session:<ses id>` | 007 reports `guard_rejected`, `tick_stuck`, `late_boundary`, `early_end_payment_failed` or `deposit_settle_failed` for a session | 007 |
| `money_signal` | warning, or critical for `money.treasury_*` | `money:<signal>` | Any `money.*` signal from 006 (for example readiness changes that leave a tutor unable to receive, refill failures, treasury limits) | 006 |

Lifecycle and deduplication follow the Alert state transitions in `data-model.md`.

## Messages

Telegram (plain text, one message per evaluation with all new alerts, one with all resolved alerts).

```
[Dakika testnet] 2 new alerts
CRITICAL hub_unusable: Hub unreachable since 07:31 UTC
WARNING treasury_low: Treasury 4,210 CKB, below 5,000 CKB
Open the console: https://dakika.codewitheugene.top/ops
```

```
[Dakika testnet] Resolved: hub_unusable (lasted 6 minutes)
```

Reminder for unacknowledged critical alerts.

```
[Dakika testnet] Still open, not acknowledged: hold_unresolved deposit bkg_... overdue 48 minutes
```

Email via 010 template `ops_alert` with subject `[Dakika testnet] <n> new alert(s)` and the same lines plus the console link. Messages contain ids and amounts only, never emails, names, codes or keys.

## Delivery rules

* Notifications are sent after the evaluation transaction commits.
* A failed send stores the error in `alerts.notify_failures` and is retried on the next evaluation, without reopening or duplicating the alert.
* Telegram sends use a 5 second timeout. Email sends use 010's service and its retries.
* Every opened and resolved alert also writes an audit entry (`ops.alert_opened`, `ops.alert_resolved`).

## External uptime monitoring (Better Stack)

| Monitor | Target | Interval | Expectation |
|---|---|---|---|
| API health | `https://api.dakika.codewitheugene.top/health` | 3 minutes | HTTP 2xx within 10 seconds |
| Web app | `https://dakika.codewitheugene.top/` | 3 minutes | HTTP 200 |
| Demo status | `https://dakika.codewitheugene.top/demo-status` | 3 minutes | HTTP 200 |
| Heartbeat `health_probe` | pinged by `ops.health_probe` | expected every 5 minutes | Grace 10 minutes |
| Heartbeat `pg_backup` | pinged by 001 `pg-backup.sh` | daily | Grace 2 hours |
| Heartbeat `demo_reset` | pinged by 013 `demo.nightly_reset` | daily | Grace 2 hours |
| Heartbeat `deposits_sweep` | forwarded by `ops.health_probe` when 001 `jobStatus()` shows 008's `deposits-sweep` completed within the last 3 minutes | expected every 5 minutes | Grace 10 minutes |
| Heartbeat `reconciliation_run` | forwarded by `ops.health_probe` when 001 `jobStatus()` shows 009's `reconciliation-run` completed within `2 * RECONCILE_INTERVAL_MINUTES` | expected every 10 minutes | Grace 20 minutes |

Forwarded heartbeats stop when the job stops even though the API is alive, so a stuck sweep or reconciliation is caught from outside. They also stop when the API dies, which the `health_probe` heartbeat already reports.

Alerting policy. Email to the team and Better Stack's Telegram integration to the team chat. Monitors reach the public hosts through the Cloudflare Tunnel, never the VPS address, which accepts only SSH (DR-040). A public status page at `status.dakika.codewitheugene.top` is Later (US8).
