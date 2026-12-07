// Spike D3 outside the app: a hold invoice deposit, once cancelled (released) and once settled.
// Usage: node hold.mjs [studentRpcPort=8302] [tutorRpcPort=8301] [ckb=250]
import { createHash, randomBytes } from 'node:crypto'
const [s = '8302', t = '8301', ckb = '250'] = process.argv.slice(2)
const rpc = async (port, method, params) => {
  const r = await (await fetch(`http://127.0.0.1:${port}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: [params] }) })).json()
  if (r.error) throw new Error(`${method}: ${r.error.message}`)
  return r.result
}
const hex = (n) => '0x' + BigInt(n).toString(16)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const spendable = async () => (await rpc(s, 'list_channels', {})).channels.reduce((a, c) => a + BigInt(c.local_balance), 0n)
const until = async (what, f) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v) return Date.now() - t0; if (Date.now() - t0 > 60000) throw new Error(`timeout: ${what}`); await sleep(200) } }

for (const action of ['cancel', 'settle']) {
  const preimage = randomBytes(32), hash = '0x' + createHash('sha256').update(preimage).digest('hex')
  const before = await spendable()
  const inv = await rpc(t, 'new_invoice', { amount: hex(BigInt(ckb) * 100000000n), currency: 'Fibt', description: 'dakika hold proof', expiry: '0xe10', payment_hash: hash, hash_algorithm: 'sha256', final_expiry_delta: hex(57600000) })
  await rpc(s, 'send_payment', { invoice: inv.invoice_address, max_fee_rate: '0x1e', tlc_expiry_limit: hex(172800000) })
  const heldMs = await until('Received', async () => (await rpc(t, 'get_invoice', { payment_hash: hash })).status === 'Received')
  const payerWhileHeld = (await rpc(s, 'get_payment', { payment_hash: hash })).status
  const during = await spendable()
  if (action === 'cancel') await rpc(t, 'cancel_invoice', { payment_hash: hash })
  else await rpc(t, 'settle_invoice', { payment_hash: hash, payment_preimage: '0x' + preimage.toString('hex') })
  const want = action === 'cancel' ? 'Failed' : 'Success'
  const doneMs = await until(want, async () => (await rpc(s, 'get_payment', { payment_hash: hash })).status === want)
  const after = await spendable()
  console.log(JSON.stringify({ action, payment_hash: hash, held_in_ms: heldMs, payer_while_held: payerWhileHeld, resolved_in_ms: doneMs, payee_invoice: (await rpc(t, 'get_invoice', { payment_hash: hash })).status,
    payer_final: want, student_spendable_ckb: { before: Number(before) / 1e8, while_held: Number(during) / 1e8, after: Number(after) / 1e8 } }))
}
