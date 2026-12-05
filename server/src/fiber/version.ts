import { z } from 'zod'
import { rpcCall, nodeKey, setUsabilityCheck, type NodeRef } from './rpc.ts'

export interface NodeUsability {
  node: NodeRef
  version: string | null
  pubkey: string | null
  usable: boolean
  reason: 'ok' | 'version_mismatch' | 'unreachable'
  checkedAt: Date
}

const registry = new Map<string, NodeUsability>()
const listeners: Array<(u: NodeUsability) => void> = []
let expected = '0.10.1'

export function setExpectedVersion(v: string): void { expected = v }

const nodeInfoShape = z.object({ version: z.string(), pubkey: z.string() }).passthrough()

export async function checkNode(node: NodeRef): Promise<NodeUsability> {
  let u: NodeUsability
  try {
    const info = await rpcCall(node, 'node_info', [{}], nodeInfoShape, { timeoutMs: 5000 })
    const ok = info.version === expected // exact string compare, 0.10.1-rc1 fails
    u = { node, version: info.version, pubkey: info.pubkey, usable: ok, reason: ok ? 'ok' : 'version_mismatch', checkedAt: new Date() }
  } catch {
    u = { node, version: null, pubkey: null, usable: false, reason: 'unreachable', checkedAt: new Date() }
  }
  const prev = registry.get(nodeKey(node))
  registry.set(nodeKey(node), u)
  if (!prev || prev.usable !== u.usable || prev.reason !== u.reason) for (const cb of listeners) cb(u)
  return u
}

/** Nodes never checked are treated as usable so a fresh node can be probed by its first call. */
export function isUsable(node: NodeRef): boolean {
  const u = registry.get(nodeKey(node))
  return !u || u.reason !== 'version_mismatch'
}

export const usabilitySnapshot = (): NodeUsability[] => [...registry.values()]
export const onUsabilityChange = (cb: (u: NodeUsability) => void): void => { listeners.push(cb) }

setUsabilityCheck(isUsable)
