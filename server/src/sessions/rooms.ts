// 007 ensureRoom. One room per tutor, created on publish.
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { rooms } from './schema.ts'
import { newId } from '../shared/ids.ts'

export async function ensureRoom(tutorUserId: string): Promise<string> {
  await db().insert(rooms).values({ id: newId('room'), tutorId: tutorUserId }).onConflictDoNothing()
  const [r] = await db().select({ id: rooms.id }).from(rooms).where(eq(rooms.tutorId, tutorUserId))
  return r!.id
}
