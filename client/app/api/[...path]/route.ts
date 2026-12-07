// Forwards /api/* to the API on this app's origin, so the session cookie is first party.
// A plain rewrite forwards every incoming header, and Cloudflare in front of both hosts rejects its own
// cf-* headers coming back in, so only the headers the API uses are passed on.
const TARGET = process.env.API_PROXY_TARGET ?? 'http://localhost:8080'
const PASS = ['content-type', 'cookie', 'origin', 'idempotency-key', 'x-dakika-demo-session', 'user-agent', 'accept']
const BACK = ['content-type', 'set-cookie', 'cache-control', 'retry-after', 'x-request-id', 'content-disposition']

async function proxy(req: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await params
  const url = new URL(req.url)
  const headers = new Headers()
  for (const h of PASS) { const v = req.headers.get(h); if (v) headers.set(h, v) }
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (ip) headers.set('x-forwarded-for', ip)
  const res = await fetch(`${TARGET}/${path.map(encodeURIComponent).join('/')}${url.search}`, {
    method: req.method, headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.arrayBuffer(), redirect: 'manual', cache: 'no-store',
  }).catch(() => null)
  if (!res) return Response.json({ error: { type: 'network', code: 'unreachable', message: 'We could not reach Dakika. Try again in a moment.' } }, { status: 502 })
  const out = new Headers()
  for (const h of BACK) { const v = h === 'set-cookie' ? null : res.headers.get(h); if (v) out.set(h, v) }
  for (const c of res.headers.getSetCookie()) out.append('set-cookie', c)
  return new Response(res.body, { status: res.status, headers: out })
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE }
