import type { FastifyInstance, FastifyError } from 'fastify'
import { ZodError } from 'zod'
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod'
import { AppError, STATUS_FOR_TYPE, type ErrorType } from '../shared/errors.ts'
import { FiberUnavailableError } from '../fiber/rpc.ts'

interface Envelope { type: ErrorType; code: string; message: string; param?: string; retryAfter?: number; details?: Record<string, unknown> }

function toEnvelope(err: unknown): Envelope {
  if (err instanceof AppError) {
    return { type: err.type, code: err.code, message: err.message, param: err.options?.param, retryAfter: err.options?.retryAfterSeconds, details: err.options?.details }
  }
  if (err instanceof FiberUnavailableError) {
    const code = err.reason === 'version_mismatch' ? 'fiber_version_mismatch' : 'fiber_unavailable'
    return toEnvelope(new AppError('fiber_unavailable', code))
  }
  type Issue = { code: string; message: string; path: PropertyKey[] }
  const issues: Issue[] | null = err instanceof ZodError ? err.issues
    : hasZodFastifySchemaValidationErrors(err as FastifyError) ? (err as unknown as { validation: Array<{ params: { issue: Issue } }> }).validation.map((v) => v.params?.issue).filter((i): i is Issue => !!i)
    : null
  if (issues && !issues.length) return toEnvelope(new AppError('invalid_request', 'parameter_invalid'))
  if (issues?.length) {
    const first = issues[0]!
    const missing = first.code === 'invalid_type' && /received undefined/.test(first.message)
    return toEnvelope(new AppError('invalid_request', missing ? 'parameter_missing' : 'parameter_invalid', undefined, { param: first.path.join('.') || undefined }))
  }
  const fe = err as FastifyError
  if (fe?.code === 'FST_ERR_CTP_BODY_TOO_LARGE') return toEnvelope(new AppError('invalid_request', 'body_too_large'))
  if (fe?.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE') return toEnvelope(new AppError('invalid_request', 'content_type_unsupported'))
  if (fe?.statusCode === 429) return toEnvelope(new AppError('rate_limited', 'rate_limited', undefined, { retryAfterSeconds: 60 }))
  if (fe?.code === 'FST_ERR_CTP_EMPTY_JSON_BODY') return toEnvelope(new AppError('invalid_request', 'parameter_invalid', 'Send a JSON body, or no content-type header.'))
  if (fe?.statusCode === 400 && fe.code === 'FST_ERR_CTP_INVALID_JSON_BODY') return toEnvelope(new AppError('invalid_request', 'parameter_invalid'))
  return toEnvelope(new AppError('internal', 'internal_error'))
}

export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((err, req, reply) => {
    const e = toEnvelope(err)
    const status = err instanceof AppError ? err.status : e.code === 'body_too_large' ? 413 : e.code === 'content_type_unsupported' ? 415 : STATUS_FOR_TYPE[e.type]
    if (status >= 500) req.log.error({ err }, 'request failed')
    if (e.retryAfter) reply.header('retry-after', String(e.retryAfter))
    const body: Record<string, unknown> = { type: e.type, code: e.code, message: e.message, request_id: req.id }
    if (status < 500 && e.param) body.param = e.param
    if (status < 500 && e.details) body.details = e.details
    reply.status(status).send({ error: body })
  })
  app.setNotFoundHandler((req, reply) => {
    reply.status(404).send({ error: { type: 'not_found', code: 'route_not_found', message: 'There is nothing at this address.', request_id: req.id } })
  })
}
