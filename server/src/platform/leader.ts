// One API process holds the leader lock. Only the leader runs timers that move money.
import pg from 'pg'

let client: pg.Client | undefined
let leader = false

export async function acquireLeadership(databaseUrl: string): Promise<boolean> {
  client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  const r = await client.query<{ ok: boolean }>(`select pg_try_advisory_lock(hashtext('dakika.leader')) as ok`)
  leader = r.rows[0]?.ok === true
  return leader
}

export const isLeader = (): boolean => leader
export async function releaseLeadership(): Promise<void> { await client?.end(); client = undefined; leader = false }
