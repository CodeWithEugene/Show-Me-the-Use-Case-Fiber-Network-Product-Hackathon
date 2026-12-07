# Metric definitions and MetricsService contract

015 owns product metrics (north star, activation, funnels). 012 owns operational metrics (tick success rate, payment latency, liquidity, alerts) and 015 only links to them (DR-042). Definitions and targets come from `docs/5. solution/07-business-model-and-metrics.md` and `docs/4. problem/06-user-research-plan.md`. 012 renders these through `ProductMetricsPanel` on `/ops`. The pilot export command prints the same values. 013's public snapshot (`/demo-status`) also reads `productMetrics` with the pilot cohort for its `paid_session_minutes`, `pilot_paid_session_minutes` and `activated_tutors` fields, so those numbers always equal `paid_minutes` and `activated_tutors` here (DR-042).

## Common rules

* Exclusions. Accounts that are demo (013 marker), internal or operator (004 flags) are excluded from every metric, as tutor or as student.
* Cohorts. `all` counts every non excluded record. `pilot` counts only sessions, bookings and tutors where the tutor or the student is linked to a research participant and the event time is inside that participant's pilot window.
* Periods. Weeks start Monday 00:00 Africa/Nairobi. A session belongs to the week of its end time.
* Empty. A metric with no qualifying records returns `value: null` and the client shows "No data yet".

## Metrics

| Key | Name | Definition | Unit | Target | Source |
|---|---|---|---|---|---|
| `paid_minutes` | Paid session minutes (north star) | Sum of `minutes_paid + deposit_minutes` over sessions ended in the period | minutes | 150 or more during the pilot | 007 session summaries |
| `paid_minutes_weekly` | Paid minutes by week | `paid_minutes` for each week in the range | series | rising | 007 |
| `activated_tutors` | Activated tutors | Distinct tutors with a `tutor_activated` fact at or before the period end. A tutor activates at the second paid session of the same tutor and student pair, that is the first paid session with a returning student, one who already had a paid session with that tutor (DR-043) | tutors | 3 to 5 | `analytics_events` |
| `tutors_onboarded` | Tutors onboarded | Tutors with a room link ready in the period | tutors | 3 to 5 | 005 |
| `sessions_completed` | Real sessions completed | Sessions ended in the period with `paid` true | sessions | 5 or more | 007 |
| `onboarding_time_median` | Tutor onboarding time | Median of room link ready time minus account creation time for tutors onboarded in the period, excluding payment readiness waiting | seconds | under 120 | 004 and 005 |
| `no_show_accuracy` | No-show resolutions correct | Deposits resolved in the period whose final state matches the glossary rule for the recorded presence, divided by deposits resolved | percent | 100 | 008 outcomes, checked against 009 reconciliation |
| `repeat_intent` | Student repeat intent | Debriefed pilot students and parents answering `yes`, divided by those debriefed | percent | majority (above 50) | research registry |
| `tick_success_rate` | Tick success rate | Shown from 012 operational metrics, not computed here (DR-042) | percent | `TICK_SUCCESS_TARGET_PERCENT` | 012 |
| `payment_latency_median` | Median payment latency | Shown from 012 operational metrics, not computed here (DR-042) | seconds | `TICK_LATENCY_P50_TARGET_SECONDS` | 012 |
| `waitlist_confirmed` | Waitlist confirmed | Signups confirmed in the period | people | none | waitlist |
| `waitlist_conversion` | Waitlist to account | Confirmed signups with an account created, divided by confirmed signups | percent | none | waitlist |

## Service interface (`server/src/growth/index.ts`)

```ts
type Cohort = 'all' | 'pilot'

interface MetricValue {
  key: string
  name: string
  definition: string
  unit: 'minutes' | 'tutors' | 'sessions' | 'seconds' | 'percent' | 'people'
  target: string | null
  value: number | null          // null means "No data yet"
  source: '007' | '005' | '004 and 005' | '008' | 'research' | '012' | 'waitlist' | 'analytics_events'
}

interface ProductMetrics {
  from: string                  // ISO date, Nairobi week boundaries
  to: string
  cohort: Cohort
  generated_at: string
  metrics: MetricValue[]
  weekly_paid_minutes: { week_start: string; minutes: number }[]
  notes: string[]               // for example "Pilot money was testnet money. No real money moved."
}

interface MetricsService {
  productMetrics(input: { from: Date; to: Date; cohort: Cohort }): Promise<ProductMetrics>
}
```

## Reads 015 needs from owners

| Owner | Read |
|---|---|
| 004 | `getUsers(ids)` flags `internal`, role, `created_at` through a `listUsersCreatedBetween` read |
| 005 | `roomReadyTimes(from, to)` returning tutor id and room link ready time |
| 007 | `sessionSummaries(from, to)` returning session id, tutor id, student id, ended at, `minutes_paid`, `deposit_minutes`, booked |
| 008 | `depositOutcomes(from, to)` returning deposit id, final state, expected state from presence |
| 012 | `operationalMetrics(from, to)` returning tick success rate and median latency |
| 013 | `isDemoUser(ids)` |

## Pilot report command

`pnpm tsx scripts/pilot-report.ts --from 2026-12-13 --to 2026-12-15 --cohort pilot` prints markdown.

```markdown
## Pilot metrics (13 to 15 December 2026, pilot cohort, testnet money)

| Metric | Value | Target |
|---|---|---|
| Tutors onboarded | 4 | 3 to 5 |
...

## Research participation

| Stage | Count |
|---|---|
| Interviewed | 12 |
...

## Debrief answers

| Would use again | Count |
|---|---|
| yes | 5 |
...
```

No codes, contacts, names or emails appear in the output.
