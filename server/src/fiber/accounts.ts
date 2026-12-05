// Resolves payment accounts to nodes. Node addresses never leave the server.
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { paymentAccounts } from '../wallet/schema.ts'
import { config } from '../config.ts'
import { setNodeUrlResolver, type NodeRef } from './rpc.ts'

export interface AccountInfo { id: string; role: 'hub' | 'tutor' | 'student' | null; nodeRef: string; rpcUrl: string; pubkey: string; isDemo: boolean; status: string; userId: string | null }

const cache = new Map<string, AccountInfo>()
const urls = new Map<string, string>()

export function nodeOf(a: AccountInfo): NodeRef {
  return a.role === 'hub' ? { kind: 'hub' } : { kind: 'user', ref: a.nodeRef }
}

export async function accountInfo(id: string, fresh = false): Promise<AccountInfo | null> {
  if (!fresh && cache.has(id)) return cache.get(id)!
  const [row] = await db().select().from(paymentAccounts).where(eq(paymentAccounts.id, id))
  if (!row) return null
  const info: AccountInfo = { id: row.id, role: row.role, nodeRef: row.nodeRef, rpcUrl: row.rpcUrl, pubkey: row.pubkey, isDemo: row.isDemo, status: row.status, userId: row.userId }
  cache.set(id, info)
  urls.set(row.nodeRef, row.rpcUrl)
  return info
}

export async function hubAccount(): Promise<AccountInfo> {
  const [row] = await db().select({ id: paymentAccounts.id }).from(paymentAccounts).where(eq(paymentAccounts.role, 'hub'))
  if (!row) throw new Error('hub payment account is not registered')
  return (await accountInfo(row.id))!
}

export const forgetAccount = (id: string) => { cache.delete(id) }
export const rememberNodeUrl = (ref: string, url: string) => { urls.set(ref, url) }

setNodeUrlResolver((n) => (n.kind === 'hub' ? config().FIBER_HUB_RPC_URL : urls.get(n.ref)))
