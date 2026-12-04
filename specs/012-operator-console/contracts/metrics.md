# Contract: Metrics

Metrics are split (DR-042). 012 owns the operational metrics below (tick success rate, payment latency, liquidity, alerts, deposit resolutions, hub fees). 015 owns the product metrics (north star paid session minutes, activation, onboarding, funnels, repeat intent), computed by 015's `MetricsService` and shown by 012 as 015's `ProductMetricsPanel` on `/ops/metrics/product`. 012 never recomputes a product metric.

Operational metrics are served by `GET /ops/metrics?window=&population=` on `/ops`, and exported to 015 and 013 as `operationalMetrics` (below). No personal data.

## Parameters

| Parameter | Values | Meaning |
|---|---|---|
| `window` | `24h`, `7d`, `30d`, `all` | Rolling window ending now. A tick or deposit belongs to the window by its own time field named below |
| `population` | `pilot`, `demo`, `all` | `demo` means the tutor or the student is a demo account (013). `pilot` is everything else. Default `pilot` |

## Response

```json
{
  "window": "7d",
  "population": "pilot",
  "computed_at": "2026-12-14T09:00:00.000Z",
  "metrics": {
    "tick_success_rate": { "value": 0.988, "paid": 160, "failed": 2, "target": 0.98 },
    "payment_latency_seconds": { "p50": 2.4, "p95": 6.1, "samples": 160, "target_p50": 5, "target_p95": 15 },
    "liquidity": { "tutors": 7, "tutors_low": 1, "min_minutes_covered": 22 },
    "alerts": { "open_critical": 0, "open_warning": 1, "opened_in_window": 3 },
    "deposit_resolutions": { "due": 6, "resolved_correctly": 6, "overdue": 0, "needs_review": 1, "target_rate": 1.0 },
    "hub_fees": { "amount": "1012500000", "currency": "CKB" },
    "sessions": { "value": 14 }
  }
}
```

Any metric with no data in the window has `value` null (or null percentiles), rendered as "No data yet".

## Definitions

| Metric | Formula | Time field |
|---|---|---|
| `tick_success_rate` | `paid / (paid + failed)` over ticks in a final state. Retries within one tick count once. Ticks still `invoiced` or `paying` are excluded. Target `TICK_SUCCESS_TARGET_PERCENT` | Tick `created_at` |
| `payment_latency_seconds` | Percentiles of `paid_at - payment_started_at` over paid ticks (nearest rank method). Targets `TICK_LATENCY_P50_TARGET_SECONDS` and `TICK_LATENCY_P95_TARGET_SECONDS` | Tick `paid_at` |
| `liquidity` | From 006 `money.tutorLiquidity()` now (window ignored). `tutors_low` counts tutors below the threshold in FR-012 (`DEMO_TUTOR_REFILL_BELOW_MINUTES` for demo tutors, `TUTOR_INBOUND_LOW_MINUTES` otherwise) | Now |
| `alerts` | Open alerts by severity now, and alerts first seen in the window | Alert `first_seen_at` |
| `deposit_resolutions.due` | Deposits whose resolution time passed in the window | Resolution time |
| `deposit_resolutions.resolved_correctly` | Of those, deposits whose final outcome matches 008's rules (settled on student no-show or at minute 10, released on tutor no-show, neither present, not started, timely cancel or early end), as reported by 008 | Resolution time |
| `deposit_resolutions.overdue` | Of those, still held | Now |
| `deposit_resolutions.needs_review` | Bookings flagged for operator review by 008 (for example `not_started`, DR-024) and not yet reviewed | Now |
| `hub_fees` | Sum of tick `fee` for paid ticks | Tick `paid_at` |
| `sessions` | Count of sessions with at least one paid minute or a settled deposit | Session `started_at` |

Results are memoised for 30 seconds per `(window, population)`.

## Exported service

```ts
// server/src/ops/metrics.ts, used by 015's ProductMetricsPanel inputs and 013's public snapshot
operationalMetrics(input: { from: Date; to: Date; population: 'pilot' | 'demo' | 'all' }): Promise<{
  tickSuccessRate: number | null
  paymentLatencyP50Seconds: number | null
  paymentLatencyP95Seconds: number | null
  sessions: number
}>
```

## Public stats for the marketing counter

`GET /app/public/stats` on `https://api.dakika.codewitheugene.top`, public, no cookie, `Cache-Control: public, max-age=60`, in process memo 60 seconds, rate limited per address like `/health`. No authentication, no `Origin` check (read only). Owned by 012 (master map API surface), consumed by 003's live minutes counter. Errors use the shared envelope.

```json
{ "network": "testnet", "minutes_paid_total": 1284, "sessions_completed_total": 97, "last_paid_at": "2026-12-14T09:12:44Z", "as_of": "2026-12-14T09:13:00Z" }
```

| Field | Rule |
|---|---|
| `minutes_paid_total` | All time confirmed paid ticks plus settled deposit minutes, all populations, from 007 `sessions.tickStats({ window: 'all', population: 'all' })`. A raw count, not 015's north star figure |
| `sessions_completed_total` | All time ended sessions with at least one paid minute or a settled deposit |
| `last_paid_at` | Time of the newest paid tick, null before the first |
| `as_of` | Time the figures were computed |

Counts are integers, never money, ids or names. Before the first paid minute the counts are `0` and `last_paid_at` is null, never an error, and 003 shows its fallback copy for a zero count. On any owner failure the endpoint returns the last computed figures with their `as_of`, or 503 `internal` before the first computation, and 003 shows its fallback copy.
