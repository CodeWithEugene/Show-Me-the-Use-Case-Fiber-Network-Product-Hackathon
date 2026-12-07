// pnpm channels:sync. Fills in tutor channel records from what the nodes report. Safe to rerun.
import { eq } from 'drizzle-orm'
import { loadConfig } from '../src/config.ts'
import { connect, disconnect, db } from '../src/db/client.ts'
import { setExpectedVersion } from '../src/fiber/version.ts'
import { paymentAccounts } from '../src/wallet/schema.ts'
import { syncTutorChannels } from '../src/wallet/flows.ts'

const c = loadConfig()
connect(c.DATABASE_URL)
setExpectedVersion(c.FIBER_VERSION)
for (const t of await db().select({ id: paymentAccounts.id, ref: paymentAccounts.nodeRef }).from(paymentAccounts).where(eq(paymentAccounts.role, 'tutor'))) {
  console.log(`${t.ref}: ${await syncTutorChannels(t.id)} record(s) filled in`)
}
await disconnect()
