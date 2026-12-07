// Send testnet CKB on chain from one local node's wallet to other nodes' wallets.
// Usage: node server/infra/fiber/fund.mjs <from node number> <amount CKB> <to node number> [more node numbers]
// Example: node server/infra/fiber/fund.mjs 0 10000 5 6 7 8   (the hub funds four new pool nodes)
// Testnet only. Run it while no channel is being opened from the sending node, so the two do not spend the same cells.
import { readFileSync } from 'node:fs'
import { scryptSync, createDecipheriv } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ccc } from '@ckb-ccc/core'

const root = join(dirname(fileURLToPath(import.meta.url)), '../../../.fiber')
const [from, amount, ...to] = process.argv.slice(2)
if (!from || !amount || !to.length) { console.error('usage: fund.mjs <from> <amount CKB> <to...>'); process.exit(1) }

// The default WebSocket endpoint hangs from some networks, the HTTP one is the same node wallets.mjs uses.
const client = new ccc.ClientPublicTestnet({ url: 'https://testnet.ckbapp.dev/' })
const lockOf = async (n) => (await (await fetch(`http://127.0.0.1:${8300 + Number(n)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'node_info', params: [] }) })).json()).result.default_funding_lock_script
// fnn encrypts its key file on first start (crates/fiber-lib/src/utils/encrypt_decrypt_file.rs):
// version byte, 16 byte salt, 12 byte nonce, AES-256-GCM ciphertext and tag, key from scrypt with log_n 17, r 8, p 1.
function readKey(n) {
  const b = readFileSync(join(root, `node${n}/ckb/key`))
  if (b.length === 64 || b.length === 66) return '0x' + b.toString('utf8').trim().replace(/^0x/, '')
  const salt = b.subarray(1, 17), nonce = b.subarray(17, 29), body = b.subarray(29, b.length - 16), tag = b.subarray(b.length - 16)
  const k = scryptSync(readFileSync(join(root, 'password'), 'utf8').trim(), salt, 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 512 * 1024 * 1024 })
  const d = createDecipheriv('aes-256-gcm', k, nonce); d.setAuthTag(tag)
  return '0x' + Buffer.concat([d.update(body), d.final()]).toString('hex')
}
const key = readKey(from)
const signer = new ccc.SignerCkbPrivateKey(client, key)
const mine = (await signer.getRecommendedAddressObj()).script
const theirs = await lockOf(from)
// The key file must be the wallet the node itself funds channels from, or we would spend someone else's cells.
if (mine.args !== theirs.args) { console.error(`node${from}'s key does not match its funding lock`); process.exit(1) }
const outputs = []
for (const n of to) {
  const s = await lockOf(n)
  outputs.push({ lock: { codeHash: s.code_hash, hashType: s.hash_type, args: s.args }, capacity: ccc.fixedPointFrom(amount) })
}
const tx = ccc.Transaction.from({ outputs })
await tx.completeInputsByCapacity(signer)
await tx.completeFeeBy(signer, 1000)
const hash = await signer.sendTransaction(tx)
console.log(`sent ${amount} CKB from node${from} to node${to.join(', node')} in ${hash}`)
process.exit(0)
