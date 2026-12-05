// Register the hub and pooled user nodes. Usage: node scripts/register-pool-node.ts [hub=URL] [pool=URL ...]
// With no arguments on forge: hub = FIBER_HUB_RPC_URL, pool = ports 8301..8304.
import { loadConfig } from '../src/config.ts'
import { connect, disconnect } from '../src/db/client.ts'
import { registerNode, poolStats } from '../src/wallet/pool.ts'

const c = loadConfig()
await connect(c.DATABASE_URL)
const args = process.argv.slice(2)
const targets = args.length
  ? args.map((a) => { const [role, url] = a.split('='); return { role: role as 'hub' | 'pool', url: url! } })
  : [{ role: 'hub' as const, url: c.FIBER_HUB_RPC_URL }, ...[8301, 8302, 8303, 8304].map((p) => ({ role: 'pool' as const, url: `http://127.0.0.1:${p}` }))]
for (const t of targets) {
  const ref = t.role === 'hub' ? 'hub' : `forge-${new URL(t.url).port}`
  const r = await registerNode(t.url, t.role, ref)
  console.log(`${t.role} ${ref} ${r.id} ${r.pubkey.slice(0, 12)}… fnn ${r.version}`)
}
console.log('pool', await poolStats())
await disconnect()
