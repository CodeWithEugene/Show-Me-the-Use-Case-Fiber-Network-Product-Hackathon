// Raw proof outside the app: tutor node makes an invoice, student node pays it through the hub.
// Usage: node pay.mjs [studentRpcPort=8302] [tutorRpcPort=8301] [ckb=25]
const [s = '8302', t = '8301', ckb = '25'] = process.argv.slice(2)
const rpc = async (port, method, params) => {
  const r = await (await fetch(`http://127.0.0.1:${port}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: [params] }) })).json()
  if (r.error) throw new Error(`${method}: ${r.error.message}`)
  return r.result
}
const hex = (n) => '0x' + BigInt(n).toString(16)
const inv = await rpc(t, 'new_invoice', { amount: hex(BigInt(ckb) * 100000000n), currency: 'Fibt', description: 'dakika raw proof', expiry: '0x78' })
const hash = inv.invoice.data.payment_hash
const start = Date.now()
let p = await rpc(s, 'send_payment', { invoice: inv.invoice_address, max_fee_rate: '0x1e' })
while (p.status !== 'Success' && p.status !== 'Failed') { await new Promise((r) => setTimeout(r, 100)); p = await rpc(s, 'get_payment', { payment_hash: hash }) }
const ms = Date.now() - start
const paid = (await rpc(t, 'get_invoice', { payment_hash: hash })).status
console.log(JSON.stringify({ payment_hash: hash, payer: p.status, payee_invoice: paid, amount_ckb: Number(ckb), fee_ckb: Number(BigInt(p.fee)) / 1e8, ms, failed_error: p.failed_error ?? undefined }))
