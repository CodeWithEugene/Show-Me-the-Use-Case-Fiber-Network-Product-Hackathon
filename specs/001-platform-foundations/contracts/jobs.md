# Contract: Background jobs and leadership

## Registration

```ts
// server/src/jobs/registry.ts
export interface JobDefinition<P extends object = object> {
  name: `${string}.${string}`        // <feature>.<job>, for example 'bookings.resolve_no_shows'
  payload: z.ZodType<P>
  schedule?: { cron: string }        // UTC, minute granular, for example '* * * * *'
  retry: { limit: number; delaySeconds: number; backoff: boolean }
  singleton?: 'queue' | 'key'        // 'queue' runs one at a time; 'key' dedupes by singletonKey
  timeoutSeconds?: number            // default 300
  handler: (payload: P, ctx: { jobId: string; correlationId?: string; log: Logger; clock: Clock }) => Promise<void>
}

export function registerJob<P extends object>(def: JobDefinition<P>): void
export function enqueue<P extends object>(name: string, payload: P, opts?: { tx?: Tx; startAfter?: Date; singletonKey?: string; correlationId?: string }): Promise<string>
export function jobStatus(): Promise<Array<{
  name: string; schedule?: string; lastCompletedAt?: string; lastFailedAt?: string; lastError?: string; queued: number; failed: number
}>>
```

Rules.

* Handlers are idempotent. Running a job twice with the same payload has the same effect as running it once.
* Job payloads never contain secrets. They carry ids.
* `enqueue` with `tx` joins the caller's transaction.
* Jobs are registered at module load. The runner starts after all modules have loaded.

## Leadership

* On start every process tries `pg_try_advisory_lock(hashtext('dakika.leader'))` on a dedicated connection.
* The winner is the leader. It calls `boss.schedule` for every job with a `schedule`, starts in process timers registered with `onLeader(start, stop)`, and logs `leader acquired`.
* Followers retry every 10 seconds, still work queues, and log `follower` once.
* If the leader's lock connection drops, it calls every `stop` callback at once and stops scheduling.

```ts
// server/src/platform/leader.ts
export function onLeader(start: () => void | Promise<void>, stop: () => void | Promise<void>): void
export function isLeader(): boolean
```

The tick scheduler (007) and presence timers use `onLeader`.

## Initial jobs owned by 001

| Name | Schedule (UTC) | Does |
|---|---|---|
| `events.prune` | `0 2 * * *` | Deletes domain events older than 90 days |
| `events.<subscriber>` | on demand | One queue per subscriber, created by `subscribe` |

Jobs owned by other features are listed in their contracts (for example `bookings.resolve_no_shows` in 008, `receipts.reconcile` in 009, `ops.health_probe` and `ops.evaluate_alerts` in 012, `demo.nightly_reset` and `demo.liquidity_check` in 013).
