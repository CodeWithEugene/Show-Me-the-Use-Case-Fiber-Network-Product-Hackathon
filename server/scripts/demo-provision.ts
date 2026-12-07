// pnpm demo:provision. Creates DEMO_PAIRS demo pairs: published tutor with inbound capacity, funded student, route checked.
import { loadConfig } from '../src/config.ts'
import { connect, disconnect } from '../src/db/client.ts'
import { setEncryptionKeys } from '../src/platform/crypto.ts'
import { setExpectedVersion } from '../src/fiber/version.ts'
import { startJobs, stopJobs } from '../src/platform/jobs.ts'
import { dispatchOnce, markStarted } from '../src/events/bus.ts'
import '../src/modules.ts'
import { ensureDemoUser, upsertDemoProfile } from '../src/demo/service.ts'
import { activateTutor, startTopup } from '../src/wallet/flows.ts'
import { accountRow, getBalance, getReadiness } from '../src/wallet/service.ts'
import { ensureRoom } from '../src/sessions/rooms.ts'
import { ckb } from '../src/wallet/rates.ts'
import { gateway } from '../src/fiber/index.ts'

const c = loadConfig()
if (!c.DEMO_MODE_ENABLED || !['local', 'testnet'].includes(c.DAKIKA_ENV)) { console.error('demo:provision needs DEMO_MODE_ENABLED on local or testnet'); process.exit(1) }
connect(c.DATABASE_URL)
setEncryptionKeys(c.APP_ENCRYPTION_KEY, c.APP_ENCRYPTION_KEY_VERSION, c.APP_ENCRYPTION_KEY_PREVIOUS)
setExpectedVersion(c.FIBER_VERSION)
markStarted()
await startJobs(c.DATABASE_URL, false) // the API's workers run the steps; this process only queues them
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const waitFor = async (what: string, f: () => Promise<boolean>, seconds = 600) => {
  for (let i = 0; i < seconds / 3; i++) { await dispatchOnce(); if (await f()) return true; await sleep(3000) }
  console.error(`timed out waiting for ${what}`); return false
}

let allOk = true
for (let n = 1; n <= c.DEMO_PAIRS; n++) {
  const tutor = await ensureDemoUser('tutor', n), student = await ensureDemoUser('student', n)
  await upsertDemoProfile(tutor, n)
  await ensureRoom(tutor)
  const claimed = await waitFor(`pair ${n} payment accounts (add pool nodes with pnpm pool:register)`, async () => (await accountRow(tutor))?.status === 'ready' && (await accountRow(student))?.status === 'ready', 60)
  if (!claimed) { allOk = false; continue }
  await activateTutor(tutor)
  // One channel open at a time: the hub's on chain change is unusable until the previous funding transaction is in a block.
  await waitFor(`pair ${n} tutor ready`, async () => (await getReadiness(tutor)).accepting)
  const target = ckb(c.DEMO_STUDENT_BALANCE_CKB)
  const bal = await getBalance(student, true)
  if (bal.available < target / 2n) await startTopup(student, target - bal.available > ckb(c.MIN_CHANNEL_CKB) ? target - bal.available : ckb(c.MIN_CHANNEL_CKB), `demo-provision-${n}-${Date.now()}`, true, true)
  const tutorReady = await waitFor(`pair ${n} tutor ready`, async () => (await getReadiness(tutor)).accepting)
  const funded = await waitFor(`pair ${n} student funded`, async () => (await getBalance(student, true)).available >= target / 2n)
  let route = false
  if (tutorReady && funded) {
    const t = (await accountRow(tutor))!, s = (await accountRow(student))!
    const inv = await gateway.createInvoice(t.id, { amount: ckb(1), description: 'dakika:demo-provision', expirySeconds: 60 })
    route = await gateway.dryRun(s.id, inv.invoiceAddress).then(() => true, () => false)
    await gateway.cancelInvoice(t.id, inv.paymentHash).catch(() => undefined)
  }
  const b = await getBalance(student, true)
  console.log(`pair ${n}  tutor ready ${tutorReady}  student balance ${Number(b.available / 100_000_000n)} CKB  route ${route ? 'ok' : 'failed'}`)
  allOk &&= tutorReady && funded && route
}
await stopJobs()
await disconnect()
process.exit(allOk ? 0 : 1)
