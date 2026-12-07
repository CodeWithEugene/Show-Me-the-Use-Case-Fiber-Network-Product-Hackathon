// One API process holds the leader lock. Only the leader runs timers that move money.
import pg from 'pg'

let client: pg.Client | undefined
let leader = false

export async function acquireLeadership(databaseUrl: string): Promise<boolean> {
  client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  // A deploy overlap means the old process still holds the lock for a few seconds. Wait for it rather than
  // serve without the timers that pause sessions and resolve deposits.
  for (let i = 0; i < 30 && !leader; i++) {
    const r = await client.query<{ ok: boolean }>(`select pg_try_advisory_lock(hashtext('dakika.leader')) as ok`)
    leader = r.rows[0]?.ok === true
    if (!leader) await new Promise((r) => setTimeout(r, 2000))
  }
  return leader
}

export const isLeader = (): boolean => leader
export async function releaseLeadership(): Promise<void> { await client?.end(); client = undefined; leader = false }
