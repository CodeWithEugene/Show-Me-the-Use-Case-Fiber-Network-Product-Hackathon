// Demo refill (013, DR-046). Judges keep using the same few demo accounts, so their money goes round in a loop:
// a demo student who runs low is paid back by the hub over their own channel (the hub's side holds what they spent),
// and a demo tutor whose hub side runs low sends their earnings back to the hub. Demo accounts only, real Fiber payments.
import { and, eq } from 'drizzle-orm'
import { config } from '../config.ts'
import { db } from '../db/client.ts'
import { paymentAccounts } from '../wallet/schema.ts'
import { accountInfo, hubAccount, listChannels, gateway, type AccountInfo, type FiberChannel } from '../fiber/index.ts'
import { ckb } from '../wallet/rates.ts'
import { invalidateBalance } from '../wallet/service.ts'
import { audit } from '../ops/audit.ts'
import { log } from '../platform/logger.ts'

const spendable = (chans: FiberChannel[]) => chans.reduce((a, c) => a + (c.local_balance > c.offered_tlc_balance ? c.local_balance - c.offered_tlc_balance : 0n), 0n)
const otherSide = (chans: FiberChannel[]) => chans.reduce((a, c) => a + c.remote_balance, 0n)
// A held deposit or a payment in flight. Leave the account alone until it settles.
const busy = (chans: FiberChannel[]) => chans.some((c) => c.offered_tlc_balance > 0n || c.received_tlc_balance > 0n)

async function demoAccounts(role: 'student' | 'tutor'): Promise<AccountInfo[]> {
  const rows = await db().select({ id: paymentAccounts.id }).from(paymentAccounts)
    .where(and(eq(paymentAccounts.role, role), eq(paymentAccounts.isDemo, true), eq(paymentAccounts.status, 'ready')))
  return (await Promise.all(rows.map((r) => accountInfo(r.id)))).filter((a): a is AccountInfo => !!a)
}

/** Moves `amount` from payer to payee with an invoice on the payee's node. Returns true when it settled. */
async function move(payer: AccountInfo, payee: AccountInfo, amount: bigint, kind: 'hub_refill' | 'transfer', why: string): Promise<boolean> {
  const inv = await gateway.createInvoice(payee.id, { amount, description: `dakika-demo-refill:${why}`, expirySeconds: 600 })
  const r = await gateway.payInvoice(payer.id, inv.invoiceAddress, kind, { expectedPayeePubkey: payee.pubkey, expectedAmount: amount })
  let status = r.status
  for (let i = 0; i < 20 && status !== 'Success' && status !== 'Failed'; i++) {
    await new Promise((res) => setTimeout(res, 500))
    status = (await gateway.paymentStatus(payer.id, r.paymentHash)).status
  }
  if (status !== 'Success') await gateway.cancelInvoice(payee.id, inv.paymentHash).catch(() => undefined)
  invalidateBalance(payer.id); invalidateBalance(payee.id)
  return status === 'Success'
}

export async function refillDemoAccounts(): Promise<{ students: number; tutors: number }> {
  const c = config()
  const done = { students: 0, tutors: 0 }
  if (!c.DEMO_MODE_ENABLED) return done
  const hub = await hubAccount()
  const target = ckb(c.DEMO_STUDENT_BALANCE_CKB)

  for (const s of await demoAccounts('student')) {
    const chans = (await listChannels(s, hub.pubkey)).filter((ch) => ch.state.state_name === 'ChannelReady')
    const have = spendable(chans)
    if (have >= target / 2n || busy(chans)) continue
    // Keep 1 CKB on the hub's side so the channel never runs to exactly zero.
    const room = otherSide(chans) - ckb(1)
    const amount = target - have < room ? target - have : room
    if (amount < ckb(10)) continue
    if (await move(hub, s, amount, 'hub_refill', s.id)) {
      done.students++
      await audit(db(), { actorType: 'system', action: 'demo.student_refilled', subjectId: s.userId, detail: { amount } })
    }
  }

  // A tutor can receive only what the hub's side of their channel holds. Below about an hour of lessons, send their earnings back.
  const keepInbound = ckb(c.DEMO_TUTOR_INBOUND_CKB) / 4n
  for (const t of await demoAccounts('tutor')) {
    const chans = (await listChannels(t, hub.pubkey)).filter((ch) => ch.state.state_name === 'ChannelReady' && ch.is_public)
    if (otherSide(chans) >= keepInbound || busy(chans)) continue
    const amount = spendable(chans) - ckb(1)
    if (amount < ckb(10)) continue
    if (await move(t, hub, amount, 'transfer', t.id)) {
      done.tutors++
      await audit(db(), { actorType: 'system', action: 'demo.tutor_inbound_restored', subjectId: t.userId, detail: { amount } })
    }
  }
  return done
}

let timer: NodeJS.Timeout | undefined
let running = false
/** Checks every minute. Runs in the leader process only, one pass at a time. */
export function startDemoRefill(): void {
  const tick = async () => {
    if (running) return
    running = true
    try {
      const r = await refillDemoAccounts()
      if (r.students || r.tutors) log().info(r, 'demo accounts refilled')
    } catch (e) {
      log().warn({ err: e }, 'demo refill failed, retrying next minute')
    } finally {
      running = false
    }
  }
  void tick()
  timer = setInterval(() => void tick(), 60_000)
  timer.unref()
}
export const stopDemoRefill = () => { if (timer) clearInterval(timer) }
