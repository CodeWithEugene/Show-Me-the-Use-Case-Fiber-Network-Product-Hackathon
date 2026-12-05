import type { FastifyRequest } from 'fastify'
import { AppError } from '../shared/errors.ts'

let allowed = new Set<string>()
export const setAllowedOrigins = (origins: string[]): void => { allowed = new Set(origins) }
export const isAllowedOrigin = (origin: string | undefined): boolean => !!origin && allowed.has(origin)

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

/** One Origin check for every state changing App and Ops request (DR-006, DR-059). */
export async function originCheck(req: FastifyRequest): Promise<void> {
  if (SAFE.has(req.method)) return
  if (!req.url.startsWith('/app/') && !req.url.startsWith('/ops/')) return
  if (!isAllowedOrigin(req.headers.origin)) throw new AppError('permission', 'origin_not_allowed')
}
