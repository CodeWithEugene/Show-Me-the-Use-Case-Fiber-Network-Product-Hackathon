// Wiring for 006. A new account gets a pooled payment account (F03, F05).
import { subscribe } from '../events/bus.ts'
import { registerJob, enqueue } from '../platform/jobs.ts'
import { registerRoutes } from '../app.ts'
import { getUser } from '../auth/service.ts'
import { claimNode } from './pool.ts'
import { activateTutor } from './flows.ts'
import { walletRoutes } from './routes.ts'
import { log } from '../platform/logger.ts'
import { db } from '../db/client.ts'
import { tutorProfiles } from '../tutors/schema.ts'
import { and, eq } from 'drizzle-orm'

registerRoutes(walletRoutes)

registerJob('wallet.claim_node', async (d) => {
  const user = await getUser(String(d.userId))
  if (!user || user.role === 'operator') return
  const id = await claimNode(user.id, user.role, user.isDemo)
  if (!id) {
    log().warn({ user_id: user.id }, 'node pool empty, retrying in a minute')
    throw new Error('pool_empty') // pg-boss retries with backoff
  }
  // A tutor who published before a node was free gets activated now.
  const [published] = await db().select({ id: tutorProfiles.id }).from(tutorProfiles).where(and(eq(tutorProfiles.userId, user.id), eq(tutorProfiles.status, 'published')))
  if (published) await activateTutor(user.id)
}, { retryLimit: 30 })

subscribe('money', ['account.created'], async (event) => {
  await enqueue('wallet.claim_node', { userId: event.data.user_id as string }, { singletonKey: `claim:${event.data.user_id}` })
})
