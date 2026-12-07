// Typed fetch for the App API. Cookies ride along, errors arrive as the shared envelope.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api'
/** WebSockets cannot pass through a hosted rewrite, so production sets NEXT_PUBLIC_WS_URL to the API host. */
export const wsUrl = (): string => process.env.NEXT_PUBLIC_WS_URL ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api`

/** Set only inside a frame of the side by side demo. window.name belongs to the frame and survives reloads. */
const FRAME = 'dakika-demo:'
export const frameSession = (): string | null => (typeof window !== 'undefined' && window.name.startsWith(FRAME) ? window.name.slice(FRAME.length) : null)
export const setFrameSession = (token: string): void => { window.name = FRAME + token }

export class ApiError extends Error {
  status: number
  type: string
  code: string
  constructor(status: number, type: string, code: string, message: string) {
    super(message)
    this.status = status
    this.type = type
    this.code = code
  }
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; idempotencyKey?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (opts.body !== undefined) headers['content-type'] = 'application/json'
  if (opts.idempotencyKey) headers['idempotency-key'] = opts.idempotencyKey
  const frame = frameSession()
  if (frame) headers['x-dakika-demo-session'] = frame
  let res: Response
  try {
    res = await fetch(API_URL + path, { method: opts.method ?? (opts.body === undefined ? 'GET' : 'POST'), headers, credentials: 'include', body: opts.body === undefined ? undefined : JSON.stringify(opts.body) })
  } catch {
    throw new ApiError(0, 'network', 'unreachable', 'We could not reach Dakika. Check your connection and try again.')
  }
  if (res.status === 204) return undefined as T
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    const e = json?.error
    throw new ApiError(res.status, e?.type ?? 'unknown', e?.code ?? 'unknown', e?.message ?? 'Something went wrong. Try again.')
  }
  return json as T
}

export const post = <T>(path: string, body?: unknown, idempotencyKey?: string) => api<T>(path, { method: 'POST', body, idempotencyKey })
