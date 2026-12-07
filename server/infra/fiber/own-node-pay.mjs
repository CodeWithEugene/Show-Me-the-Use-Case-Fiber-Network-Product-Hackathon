// Pay a Dakika booking deposit from your own Fiber node, one that Dakika does not run.
// Usage: node own-node-pay.mjs <your node RPC URL> <Dakika hub address> <invoice> [channel CKB=1000]
// The hub address is shown next to the invoice in the app (a multiaddr ending in /p2p/<hub peer id>).
// It connects to the hub, opens a channel funded by your node if you have none, waits until it is ready, then pays.
const [rpcUrl, hubAddress, invoice, channelCkb = '1000'] = process.argv.slice(2)
if (!rpcUrl || !hubAddress || !invoice) { console.error('usage: own-node-pay.mjs <rpc url> <hub address> <invoice> [channel CKB]'); process.exit(1) }

const rpc = async (method, params = {}) => {
  const r = await (await fetch(rpcUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: [params] }) })).json()
  if (r.error) throw new Error(`${method}: ${r.error.message}`)
  return r.result
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ckb = (hex) => Number(BigInt(hex)) / 1e8

const me = await rpc('node_info')
console.log(`your node ${me.pubkey.slice(0, 16)}… fnn ${me.version}`)
const parsed = (await rpc('parse_invoice', { invoice })).invoice
console.log(`invoice for ${ckb(parsed.amount)} CKB`)

await rpc('connect_peer', { address: hubAddress }).catch((e) => console.log(`connect: ${e.message}`))
// The hub's pubkey is not in a multiaddr, so find the channel by the peer we just connected to.
let hub
for (let i = 0; i < 30 && !hub; i++) {
  const peers = (await rpc('list_peers')).peers
  hub = peers.find((p) => p.address?.split('/p2p/')[1] === hubAddress.split('/p2p/')[1])
  if (!hub) await sleep(1000)
}
if (!hub) { console.error('could not connect to the hub, check the address'); process.exit(1) }
const hubKey = hub.pubkey
const ready = async () => (await rpc('list_channels', { pubkey: hubKey })).channels.find((c) => c.state.state_name === 'ChannelReady')
if (!(await ready())) {
  console.log(`opening a ${channelCkb} CKB channel to the hub, funded by your node`)
  await rpc('open_channel', { pubkey: hubKey, funding_amount: '0x' + (BigInt(channelCkb) * 100000000n).toString(16), public: false })
  for (let i = 0; i < 120 && !(await ready()); i++) await sleep(5000)
  if (!(await ready())) { console.error('the channel did not become ready in 10 minutes'); process.exit(1) }
}
console.log('channel ready, paying the deposit')
// Dakika's 2.5 percent fee is above fnn's default fee cap of 0.5 percent, so allow up to 3 percent (max_fee_rate is per thousand).
// A hold invoice asks for a 16 hour final expiry, longer than fnn's default limit, so allow up to 2 days for the whole route.
const pay = await rpc('send_payment', { invoice, max_fee_rate: '0x1e', tlc_expiry_limit: '0x' + (2n * 24n * 3600n * 1000n).toString(16) })
for (let i = 0; i < 60; i++) {
  const p = await rpc('get_payment', { payment_hash: pay.payment_hash })
  // A hold invoice keeps the payment Inflight until Dakika settles or returns it, so Inflight is the success state here.
  if (p.status === 'Inflight' || p.status === 'Success') { console.log(`deposit held, payment reference ${pay.payment_hash}. The app now shows the booking as confirmed.`); process.exit(0) }
  if (p.status === 'Failed') { console.error(`payment failed: ${p.failed_error}`); process.exit(1) }
  await sleep(1000)
}
console.error('no answer from the network in a minute'); process.exit(1)
