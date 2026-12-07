# Contract: Health

## `GET /health` and `HEAD /health`

| Item | Value |
|---|---|
| URL | `https://api.dakika.codewitheugene.top/health` |
| Auth | None |
| Rate limit | 60 per minute per client address, then `rate_limited` (429) with `Retry-After` |
| Caching | `Cache-Control: public, max-age=10`. In process memo for 10 seconds |
| CORS | Any origin, no credentials |
| Status code | 200 when `status` is `ok` or `degraded`, 503 when `down`. `HEAD` returns the same code with no body |

### Response body

```json
{
  "status": "ok",
  "stale": false,
  "network": "testnet",
  "release": "3f2a9c1",
  "checked_at": "2026-12-10T07:31:00.000Z",
  "fiber": {
    "expected_version": "0.10.1",
    "hub": {
      "version": "0.10.1",
      "usable": true,
      "pubkey": "03ab...",
      "peers": 9,
      "channels_ready": { "public_peers": 2, "users": 7 }
    },
    "user_nodes": { "total": 7, "usable": 7, "version_mismatch": 0, "unreachable": 0 }
  },
  "payments": {
    "last_paid_at": "2026-12-10T07:30:47.120Z",
    "minutes_paid_24h": 412,
    "success_rate_24h": 0.995,
    "median_latency_ms_24h": 2310
  },
  "sessions": { "active": 2 },
  "deposits": { "held": 1, "overdue": 0 },
  "database": "ok",
  "jobs": { "status": "ok", "failed_1h": 0 },
  "demo": { "enabled": true }
}
```

| Field | Type | Rules |
|---|---|---|
| `status` | `ok`, `degraded`, `down` | Rules below |
| `stale` | boolean | True when the newest probe is older than `3 * HEALTH_PROBE_SECONDS` |
| `network` | `testnet` or `mainnet` | From `DAKIKA_ENV` |
| `release` | string | First 7 characters of `GIT_SHA` |
| `checked_at` | instant | Time of the newest probe |
| `fiber.hub.version` | string or null | Null when unreachable |
| `fiber.hub.pubkey` | string or null | Public by nature |
| `payments.last_paid_at` | instant or null | Null before the first paid minute |
| `payments.success_rate_24h` | number 0 to 1 or null | Null with fewer than 1 attempt. Paid ticks over paid plus failed ticks, both populations |
| `payments.median_latency_ms_24h` | integer or null | |
| `sessions.active` | integer | Sessions in `running` or `paused`. Used by 001's deploy script |
| `deposits.overdue` | integer | Held past resolution time |
| `database` | `ok` or `down` | |
| `jobs.status` | `ok` or `degraded` | `degraded` if any registered job failed in the last hour |
| `demo.enabled` | boolean | From 013 |

No field contains a user id, email, display name, session id, booking id or payment reference.

### Status rules

1. `down` if `database` is `down` or `fiber.hub.usable` is false.
2. Otherwise `degraded` if any of these hold. `stale`, `user_nodes.usable < user_nodes.total`, `deposits.overdue > 0`, `jobs.status` is `degraded`, or `success_rate_24h < TICK_SUCCESS_TARGET_PERCENT / 100` with at least 20 attempts in 24 hours.
3. Otherwise `ok`.

If the database itself cannot be read, the handler returns 503 with `{ "status": "down", "database": "down", "checked_at": <now> }` and nothing else.

### Probe job `ops.health_probe`

| Item | Value |
|---|---|
| Schedule | Leader timer every `HEALTH_PROBE_SECONDS` (default 60), not cron, so sub minute values work |
| Steps | Database ping, hub `checkNode` (001), user nodes via 006 `money.paymentAccounts()` and `checkNode` with at most 5 concurrent and 3 second timeouts, hub peers and channels via 006 `money.hubStatus()`, `jobStatus()` (001), treasury via 006 `money.treasuryBalance()` (5 second timeout, last known value on failure), payment figures via 007 `sessions.tickStats({ window: '24h', population: 'all' })`, active sessions via 007 `sessions.countActive()`, holds via 008 `deposits.unresolved()` |
| Output | One `health_checks` row per component with a shared `probe_id` |
| Heartbeat | Pings the `health_probe` Better Stack heartbeat at most every 5 minutes after a successful run, and forwards the `deposits_sweep` and `reconciliation_run` heartbeats under the rules in `contracts/alerts.md` |
