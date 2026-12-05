// Pooled hosted nodes (006 R-002). An operator script registers nodes, the API claims one per new user.
import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../db/client.ts'
import { paymentAccounts } from './schema.ts'
import { newId } from '../shared/ids.ts'
import { config } from '../config.ts'
import { checkNode, rememberNodeUrl, forgetAccount } from '../fiber/index.ts'

const infoShape = z.object({ version: z.string(), pubkey: z.string(), addresses: z.array(z.string()) }).passthrough()

/** Used by scripts/register-pool-node.ts. Idempotent on the node's pubkey. */
export async function registerNode(rpcUrl: string, role: 'hub' | 'pool', nodeRef: string): Promise<{ id: string; pubkey: string; version: string }> {
  const res = await fetch(rpcUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'node_info', params: [{}] }) })
  const info = infoShape.parse(((await res.json()) as { result: unknown }).result)
  if (info.version !== config().FIBER_VERSION) throw new Error(`node ${nodeRef} reports ${info.version}, expected ${config().FIBER_VERSION}`)
  const [existing] = await db().select().from(paymentAccounts).where(eq(paymentAccounts.pubkey, info.pubkey))
  if (existing) return { id: existing.id, pubkey: info.pubkey, version: info.version }
  const id = newId('pac')
  await db().insert(paymentAccounts).values({
    id, role: role === 'hub' ? 'hub' : null, provider: config().NODE_PROVIDER, nodeRef, rpcUrl, pubkey: info.pubkey,
    p2pAddress: info.addresses[0] ?? null, fnnVersion: info.version, status: role === 'hub' ? 'ready' : 'pooled',
  })
  return { id, pubkey: info.pubkey, version: info.version }
}

/** Claim a pooled node for a user. Safe under concurrent calls (row lock, skip locked). */
export async function claimNode(userId: string, role: 'tutor' | 'student', isDemo: boolean): Promise<string | null> {
  const id = await db().transaction(async (tx) => {
    const [mine] = await tx.select({ id: paymentAccounts.id }).from(paymentAccounts).where(eq(paymentAccounts.userId, userId))
    if (mine) return mine.id
    const r = await tx.execute<{ id: string }>(sql`select id from payment_accounts where status = 'pooled' order by created_at limit 1 for update skip locked`)
    const free = r.rows[0]?.id
    if (!free) return null
    await tx.update(paymentAccounts).set({ userId, role, isDemo, status: 'provisioning', assignedAt: new Date(), updatedAt: new Date() }).where(eq(paymentAccounts.id, free))
    return free
  })
  if (id) await refreshAccountStatus(id)
  return id
}

/** Version check, then ready or error. */
export async function refreshAccountStatus(id: string): Promise<void> {
  const [row] = await db().select().from(paymentAccounts).where(eq(paymentAccounts.id, id))
  if (!row || row.role === 'hub') return
  rememberNodeUrl(row.nodeRef, row.rpcUrl)
  const u = await checkNode({ kind: 'user', ref: row.nodeRef })
  const status = u.usable ? 'ready' : 'error'
  await db().update(paymentAccounts).set({ status, statusReason: u.usable ? null : u.reason === 'version_mismatch' ? 'version_mismatch' : 'node_unreachable', fnnVersion: u.version, updatedAt: new Date() })
    .where(and(eq(paymentAccounts.id, id)))
  forgetAccount(id)
}

export async function poolStats(): Promise<{ pooled: number }> {
  const r = await db().execute<{ n: string }>(sql`select count(*)::text as n from payment_accounts where status = 'pooled'`)
  return { pooled: Number(r.rows[0]?.n ?? 0) }
}
