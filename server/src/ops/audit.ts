// Append only audit log (012). Every feature writes through this function.
import { auditLog } from './schema.ts'
import { newId } from '../shared/ids.ts'
import type { DbOrTx } from '../db/client.ts'

export interface AuditEntry {
  actorType: 'user' | 'operator' | 'system'
  actorId?: string | null
  action: string
  subjectId?: string | null
  detail?: Record<string, unknown>
  requestId?: string | null
}

const jsonSafe = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x)))

export async function audit(dbx: DbOrTx, e: AuditEntry): Promise<void> {
  await dbx.insert(auditLog).values({
    id: newId('aud'), actorType: e.actorType, actorId: e.actorId ?? null, action: e.action,
    subjectId: e.subjectId ?? null, detail: e.detail ? jsonSafe(e.detail) : null, requestId: e.requestId ?? null,
  })
}
