// JSON-RPC transport to fnn nodes. Only src/fiber may import this file.
import type { z } from 'zod'
import { isAllowedMethod, type AllowedMethod } from './allowlist.ts'
import { log } from '../platform/logger.ts'

export type NodeRef = { kind: 'hub' } | { kind: 'user'; ref: string }
export const nodeKey = (n: NodeRef) => (n.kind === 'hub' ? 'hub' : n.ref)

export class FiberRpcError extends Error {
  readonly code: number
  readonly data: unknown
  constructor(code: number, message: string, data: unknown) { super(message); this.code = code; this.data = data }
}
export class FiberUnavailableError extends Error {
  readonly reason: 'unreachable' | 'timeout' | 'http_status' | 'version_mismatch' | 'rate_limited'
  constructor(reason: FiberUnavailableError['reason'], message?: string) { super(message ?? reason); this.reason = reason }
}

let resolveUrl: (n: NodeRef) => string | undefined = () => undefined
let unusable: (n: NodeRef) => boolean = () => false
let defaultTimeout = 10_000

export function setNodeUrlResolver(fn: (n: NodeRef) => string | undefined): void { resolveUrl = fn }
export function setUsabilityCheck(fn: (n: NodeRef) => boolean): void { unusable = (n) => !fn(n) }
export function setRpcTimeout(ms: number): void { defaultTimeout = ms }

let nextId = 1

export async function rpcCall<S extends z.ZodType>(
  node: NodeRef, method: AllowedMethod, params: unknown[], result: S, opts: { timeoutMs?: number } = {},
): Promise<z.infer<S>> {
  if (!isAllowedMethod(method)) throw new TypeError(`fiber method not allowed: ${String(method)}`)
  if (method !== 'node_info' && unusable(node)) throw new FiberUnavailableError('version_mismatch')
  const url = resolveUrl(node)
  if (!url) throw new FiberUnavailableError('unreachable', `no address for ${nodeKey(node)}`)
  const started = performance.now()
  let outcome = 'ok'
  let rpcCode: number | undefined
  try {
    let res: Response
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? defaultTimeout),
      })
    } catch (e) {
      outcome = 'unavailable'
      const timedOut = e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError')
      throw new FiberUnavailableError(timedOut ? 'timeout' : 'unreachable')
    }
    if (res.status === 429) { outcome = 'unavailable'; throw new FiberUnavailableError('rate_limited') }
    if (!res.ok) { outcome = 'unavailable'; throw new FiberUnavailableError('http_status', `http ${res.status}`) }
    const body = (await res.json()) as { result?: unknown; error?: { code: number; message: string; data?: unknown } }
    if (body.error) {
      outcome = 'rpc_error'
      rpcCode = body.error.code
      throw new FiberRpcError(body.error.code, body.error.message, body.error.data)
    }
    return result.parse(body.result)
  } finally {
    // Params and results are never logged (they can carry invoices and preimages).
    log().debug({ fiber_method: method, node: nodeKey(node), duration_ms: Math.round(performance.now() - started), outcome, rpc_code: rpcCode }, 'fiber rpc')
  }
}
