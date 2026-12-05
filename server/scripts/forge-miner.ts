// Local only. fiber-forge's dev chain mines on demand, so this produces a block every 2 seconds
// to let channel funding and closing confirm while developing. Never used on testnet.
const url = process.env.CKB_RPC_URL ?? 'http://127.0.0.1:8114'
const every = Number(process.env.MINE_EVERY_MS ?? 2000)
console.log(`mining ${url} every ${every} ms`)
setInterval(() => {
  fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"jsonrpc":"2.0","id":1,"method":"generate_block","params":[]}' })
    .catch(() => console.error('dev chain unreachable'))
}, every)
