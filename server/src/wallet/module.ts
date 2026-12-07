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
import { and, eq, sql } from 'drizzle-orm'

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

// A user who signed up while the pool was empty gets a node once one is registered, however long that takes.
registerJob('wallet.claim_waiting', async () => {
  const r = await db().execute<{ id: string }>(sql`select u.id from users u where u.role in ('tutor','student') and not exists (select 1 from payment_accounts p where p.user_id = u.id)`)
  for (const { id } of r.rows) await enqueue('wallet.claim_node', { userId: id }, { singletonKey: `claim:${id}` })
}, { cron: '*/5 * * * *' })

subscribe('money', ['account.created'], async (event) => {
  await enqueue('wallet.claim_node', { userId: event.data.user_id as string }, { singletonKey: `claim:${event.data.user_id}` })
})
