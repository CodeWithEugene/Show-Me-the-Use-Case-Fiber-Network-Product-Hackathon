// buildApp() is used by main.ts and by tests.
import Fastify, { type FastifyInstance, type FastifyBaseLogger } from 'fastify'
import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import websocket from '@fastify/websocket'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import { config } from './config.ts'
import { newId } from './shared/ids.ts'
import { log } from './platform/logger.ts'
import { registerErrorHandling } from './platform/errors.ts'
import { originCheck, setAllowedOrigins } from './platform/origin.ts'
import { authRoutes } from './auth/routes.ts'

export type RouteModule = (app: FastifyInstance) => Promise<void>
const modules: RouteModule[] = [authRoutes]
export const registerRoutes = (m: RouteModule) => { modules.push(m) }

// Money travels as decimal strings of shannons (001 money contract).
const toJson = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x))

export async function buildApp(): Promise<FastifyInstance> {
  const c = config()
  setAllowedOrigins(c.APP_ORIGINS)
  const app = Fastify({
    loggerInstance: log() as unknown as FastifyBaseLogger,
    genReqId: () => newId('req'),
    requestIdLogLabel: 'request_id',
    bodyLimit: 32 * 1024,
    disableRequestLogging: c.DAKIKA_ENV === 'test',
    trustProxy: c.TRUSTED_TUNNEL_HOST ? [c.TRUSTED_TUNNEL_HOST] : false,
  })
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  app.setReplySerializer(toJson)
  app.addHook('onRequest', async (req, reply) => { reply.header('x-request-id', req.id) })
  registerErrorHandling(app)

  await app.register(cookie)
  await app.register(helmet, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'same-site' } })
  await app.register(cors, {
    // /v1 never sends CORS headers (DR-052). The App and Ops APIs allow the app origins with cookies.
    delegator: (req, cb) => cb(null, (req.url ?? '').startsWith('/v1') ? { origin: false } : { origin: c.APP_ORIGINS, credentials: true, methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['content-type', 'idempotency-key', 'x-dakika-demo-session'], exposedHeaders: ['x-request-id', 'retry-after'] }),
  })
  await app.register(rateLimit, { global: false })
  // 16 KB fits a video call offer, which carries its network candidates in one message.
  await app.register(websocket, { options: { maxPayload: 16 * 1024 } })
  app.addHook('onRequest', originCheck)

  app.get('/livez', async () => ({ status: 'ok' }))
  for (const m of modules) await app.register(m)
  return app
}
