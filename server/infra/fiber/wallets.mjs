// Prints each local node's testnet funding address and on-chain balance. Usage: node wallets.mjs [N=4]
const CKB = 'https://testnet.ckbapp.dev/'
const rpc = async (url, method, params) => (await (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result
const A = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'
const polymod = (v) => { let c = 1; for (const x of v) { const b = c >>> 25; c = ((c & 0x1ffffff) << 5) ^ x; [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3].forEach((g, i) => { if ((b >> i) & 1) c ^= g }) } return c }
function bech32m(hrp, bytes) {
  const d = []; let acc = 0, bits = 0
  for (const b of bytes) { acc = (acc << 8) | b; bits += 8; while (bits >= 5) { bits -= 5; d.push((acc >> bits) & 31) } }
  if (bits) d.push((acc << (5 - bits)) & 31)
  const h = [...hrp].map((c) => c.charCodeAt(0) >> 5).concat(0, [...hrp].map((c) => c.charCodeAt(0) & 31))
  const p = polymod([...h, ...d, 0, 0, 0, 0, 0, 0]) ^ 0x2bc830a3
  return hrp + '1' + [...d, ...[0, 1, 2, 3, 4, 5].map((i) => (p >> (5 * (5 - i))) & 31)].map((x) => A[x]).join('')
}
export const address = (s) => bech32m('ckt', Buffer.concat([Buffer.from([0]), Buffer.from(s.code_hash.slice(2), 'hex'), Buffer.from([{ data: 0, type: 1, data1: 2, data2: 4 }[s.hash_type]]), Buffer.from(s.args.slice(2), 'hex')]))
const n = Number(process.argv[2] ?? 4)
for (let i = 0; i <= n; i++) {
  const info = await rpc(`http://127.0.0.1:${8300 + i}`, 'node_info', [])
  const s = info.default_funding_lock_script
  const cap = await rpc(CKB, 'get_cells_capacity', [{ script: s, script_type: 'lock' }])
  console.log(`node${i} ${address(s)} ${Number(BigInt(cap?.capacity ?? '0x0') / 100000000n)} CKB`)
}
