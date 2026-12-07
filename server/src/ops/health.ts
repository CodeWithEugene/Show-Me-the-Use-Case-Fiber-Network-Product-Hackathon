// Public health (012 contracts/health.md). Computed on request, memoised 10 seconds.
// shortcut: no background probe job; each read probes at most once per 10 s. Add ops.health_probe when alerts need history.
import type { FastifyInstance } from 'fastify'
import { sql } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { config } from '../config.ts'
import { hubAccount, gateway, listChannels } from '../fiber/index.ts'
import { poolStats } from '../wallet/pool.ts'

let memo: { at: number; code: number; body: Record<string, unknown> } | null = null

async function compute(): Promise<{ code: number; body: Record<string, unknown> }> {
  const c = config()
  const now = new Date()
  let q
  try {
    q = (await db().execute<Record<string, string | null>>(sql`select
      (select max(paid_at) from ticks where status = 'paid')::text last_paid_at,
      (select count(*) from ticks where status = 'paid' and paid_at > now() - interval '24 hours')::text paid,
      (select count(*) from ticks where status = 'failed' and updated_at > now() - interval '24 hours')::text failed,
      (select percentile_cont(0.5) within group (order by latency_ms) from ticks where status = 'paid' and paid_at > now() - interval '24 hours')::text p50,
      (select count(*) from sessions where state in ('running','paused'))::text active,
      (select count(*) from deposits where status = 'held')::text held,
      (select count(*) from deposits d join bookings b on b.id = d.booking_id where d.status = 'held' and b.resolution_at < now() - interval '5 minutes')::text overdue,
      (select count(*) from payment_accounts where user_id is not null)::text total_nodes,
      (select count(*) from payment_accounts where user_id is not null and status = 'ready')::text usable_nodes,
      (select count(*) from payment_accounts where user_id is not null and status_reason = 'version_mismatch')::text mismatch,
      (select count(*) from pgboss.job where state = 'failed' and completed_on > now() - interval '1 hour')::text failed_jobs`)).rows[0]!
  } catch {
    return { code: 503, body: { status: 'down', database: 'down', checked_at: now } }
  }
  const hub = await hubAccount().catch(() => null)
  const info = hub ? await gateway.nodeInfo(hub.id).catch(() => null) : null
  const chans = hub && info ? await listChannels(hub).catch(() => []) : []
  const ready = chans.filter((x) => x.state.state_name === 'ChannelReady')
  const paid = Number(q.paid), failed = Number(q.failed)
  const rate = paid + failed ? paid / (paid + failed) : null
  const total = Number(q.total_nodes), usable = Number(q.usable_nodes)
  const usableHub = !!info && info.version === c.FIBER_VERSION
  const jobs = Number(q.failed_jobs) > 0 ? 'degraded' : 'ok'
  const degraded = usable < total || Number(q.overdue) > 0 || jobs === 'degraded' || (rate !== null && paid + failed >= 20 && rate < c.TICK_SUCCESS_TARGET_PERCENT / 100)
  const status = !usableHub ? 'down' : degraded ? 'degraded' : 'ok'
  return {
    code: status === 'down' ? 503 : 200,
    body: {
      status, stale: false, network: c.DAKIKA_ENV === 'mainnet' ? 'mainnet' : 'testnet', release: c.GIT_SHA.slice(0, 7), checked_at: now,
      fiber: {
        expected_version: c.FIBER_VERSION,
        hub: { version: info?.version ?? null, usable: usableHub, pubkey: hub?.pubkey ?? null, channels_ready: { public_peers: ready.filter((x) => x.is_public).length, users: ready.length } },
        user_nodes: { total, usable, version_mismatch: Number(q.mismatch), unreachable: total - usable - Number(q.mismatch), free: (await poolStats()).pooled },
      },
      payments: { last_paid_at: q.last_paid_at ? new Date(q.last_paid_at) : null, minutes_paid_24h: paid, success_rate_24h: rate, median_latency_ms_24h: q.p50 === null ? null : Math.round(Number(q.p50)) },
      sessions: { active: Number(q.active) }, deposits: { held: Number(q.held), overdue: Number(q.overdue) }, database: 'ok', jobs: { status: jobs, failed_1h: Number(q.failed_jobs) },
      demo: { enabled: c.DEMO_MODE_ENABLED },
    },
  }
}

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  const handler = async (_req: unknown, reply: import('fastify').FastifyReply) => {
    if (!memo || Date.now() - memo.at > 10_000) memo = { at: Date.now(), ...(await compute()) }
    reply.header('cache-control', 'public, max-age=10').header('access-control-allow-origin', '*').status(memo.code)
    return memo.body
  }
  app.get('/health', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, handler)
}
