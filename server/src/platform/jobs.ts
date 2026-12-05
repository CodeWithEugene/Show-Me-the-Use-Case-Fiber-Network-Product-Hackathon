// Durable jobs and schedules on pg-boss (001 contracts/jobs.md). Only the leader schedules.
import { PgBoss } from 'pg-boss'
import { log } from './logger.ts'

type JobHandler = (data: Record<string, unknown>) => Promise<void>
interface JobDef { name: string; handler: JobHandler; cron?: string; retryLimit: number }

const defs = new Map<string, JobDef>()
let boss: PgBoss | undefined

export function registerJob(name: string, handler: JobHandler, opts: { cron?: string; retryLimit?: number } = {}): void {
  defs.set(name, { name, handler, cron: opts.cron, retryLimit: opts.retryLimit ?? 5 })
}

export async function startJobs(databaseUrl: string, leader: boolean): Promise<void> {
  boss = new PgBoss({ connectionString: databaseUrl, schema: 'pgboss' })
  boss.on('error', (err) => log().error({ err }, 'pg-boss error'))
  await boss.start()
  for (const d of defs.values()) {
    await boss.createQueue(d.name, { retryLimit: d.retryLimit, retryDelay: 5, retryBackoff: true })
    await boss.work(d.name, async (jobs) => {
      for (const job of jobs) await d.handler((job.data ?? {}) as Record<string, unknown>)
    })
    if (leader && d.cron) await boss.schedule(d.name, d.cron)
  }
}

export async function enqueue(name: string, data: Record<string, unknown> = {}, opts: { singletonKey?: string; startAfterSeconds?: number } = {}): Promise<void> {
  if (!boss) {
    // Tests and scripts without the runner execute inline, honouring the delay.
    if (opts.startAfterSeconds) await new Promise((r) => setTimeout(r, opts.startAfterSeconds! * 1000))
    await defs.get(name)?.handler(data)
    return
  }
  await boss.send(name, data, { singletonKey: opts.singletonKey, startAfter: opts.startAfterSeconds })
}

export async function stopJobs(): Promise<void> {
  await boss?.stop({ graceful: true, timeout: 10_000 })
  boss = undefined
}
