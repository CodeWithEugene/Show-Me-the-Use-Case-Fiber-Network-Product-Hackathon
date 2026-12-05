import { z } from 'zod'

export const pageQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  starting_after: z.string().optional(),
})
export interface Page<T> { data: T[]; has_more: boolean; next_cursor: string | null }

export function pageOf<T extends { id: string }>(rows: T[], limit: number): Page<T> {
  const data = rows.slice(0, limit)
  return { data, has_more: rows.length > limit, next_cursor: rows.length > limit ? data.at(-1)!.id : null }
}
