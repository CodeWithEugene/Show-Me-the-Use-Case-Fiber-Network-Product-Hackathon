// Copy for the For developers page. Kept here because it uses the Fiber terms (invoice, node, channel, hash)
// that the product screens never show. scripts/check-words.ts scans app/ and components/ only.
// Every snippet mirrors server/src/fiber and server/src/sessions, simplified for reading.

export const REPO = 'https://github.com/CodeWithEugene/Show-Me-the-Use-Case-Fiber-Network-Product-Hackathon'
export const FIBER_RPC_DOCS = 'https://github.com/nervosnetwork/fiber/blob/v0.10.1/crates/fiber-lib/src/rpc/README.md'

export const hero = {
  eyebrow: 'For developers',
  gradient: 'Built on Fiber,',
  plain: 'open to read.',
  lead: 'Dakika is a small TypeScript codebase on the Fiber Network, version 0.10.1, running on the public testnet. Every billed minute is a real Fiber payment from the student\'s node, through Dakika\'s hub, to the tutor\'s node. Here is how it works, with the calls it makes.',
}

export const architecture = `browser (Next.js 16, React 19)
   │  /api/*  proxied on the app's own origin, cookies first party
   ▼
API (Node 26, Fastify 5, Postgres 18, Drizzle)
   ├─ session engine   minute boundaries, presence, pause and resume
   ├─ bookings         hold invoice deposits, no-show resolution
   ├─ receipts         reconciled against both nodes
   └─ Fiber gateway    the only module that calls Fiber RPC
           │  JSON-RPC on 127.0.0.1 only
           ▼
student node ──▶ Dakika hub (fnn 0.10.1, 2.5% routing fee) ──▶ tutor node
                          │
                   CKB testnet`

export const snippets = {
  minute: {
    title: 'Pay one minute',
    body: 'Invoices per minute, not keysend, because a receiving node cannot see keysend payments over RPC. The tutor\'s node issues a request for exactly one minute, the student\'s node pays it through the hub, and the minute only counts once both nodes agree.',
    file: 'server/src/sessions/ticks.ts (simplified)', lang: 'ts',
    code: `// Tutor's node: a request for exactly one minute at the tutor's rate.
const inv = await rpc(tutorNode, 'new_invoice', [{
  amount: toHex(ratePerMinute),          // shannons, 25 CKB at the demo rate
  currency: 'Fibt',
  description: \`dakika:\${sessionId}:\${seq}\`,
  expiry: toHex(120n),
}])

// Student's node pays it through the hub. The hub's routing fee is Dakika's 2.5%.
const pay = await rpc(studentNode, 'send_payment', [{
  invoice: inv.invoice_address,
  max_fee_rate: toHex(30n),              // per thousand, must cover the hub's 25,000 ppm
  timeout: toHex(30n),
}])

// Both sides must agree before the minute is recorded as paid.
await until(() => rpc(studentNode, 'get_payment', [{ payment_hash: pay.payment_hash }]), 'Success')
await until(() => rpc(tutorNode, 'get_invoice', [{ payment_hash: pay.payment_hash }]), 'Paid')`,
  },
  deposit: {
    title: 'Hold a deposit, then settle or release it',
    body: 'A booking holds ten minutes with a hold invoice. Dakika makes the preimage and keeps it sealed, so the tutor\'s node accepts the payment but cannot claim it until Dakika decides. Settle pays the tutor, cancel returns the money. Measured on testnet, both resolve in about 200 ms.',
    file: 'server/src/bookings/deposits.ts (simplified)', lang: 'ts',
    code: `const preimage = randomBytes(32)                 // sealed in Postgres, sent only to settle
const paymentHash = '0x' + sha256(preimage)

// The tutor's node accepts the payment but cannot claim it yet.
const hold = await rpc(tutorNode, 'new_invoice', [{
  amount: toHex(ratePerMinute * 10n), currency: 'Fibt',
  payment_hash: paymentHash, hash_algorithm: 'sha256',
  final_expiry_delta: toHex(57_600_000n),          // 16 hours, Fiber's minimum
}])
// No timeout: the payment stays in flight while the deposit is held.
await rpc(studentNode, 'send_payment', [{ invoice: hold.invoice_address, tlc_expiry_limit: toHex(172_800_000n) }])

// Minute 10 with both present, or the student did not show: the tutor is paid.
await rpc(tutorNode, 'settle_invoice', [{ payment_hash: paymentHash, payment_preimage: '0x' + preimage.toString('hex') }])

// The tutor did not show, or the lesson ended early: the money goes back to the student.
await rpc(tutorNode, 'cancel_invoice', [{ payment_hash: paymentHash }])`,
  },
  fee: {
    title: 'The business model is a routing fee',
    body: 'The hub opens a public channel toward each tutor with a 2.5% proportional fee. Fiber charges a hop\'s fee on its outbound channel, so every payment to a tutor pays Dakika on the last hop, with no separate fee payment. A 25 CKB minute carries a fee of exactly 0.625 CKB.',
    file: 'server/src/wallet/flows.ts (simplified)', lang: 'ts',
    code: `await rpc(hub, 'open_channel', [{
  pubkey: tutorPubkey,
  funding_amount: toHex(6_000n * 100_000_000n),     // inbound for about 4 hours of demo lessons
  public: true,
  tlc_fee_proportional_millionths: toHex(25_000n),  // 2.5% on the hub's hop to the tutor
}])`,
  },
  socket: {
    title: 'The live session socket',
    body: 'Each lesson has one WebSocket per participant. Heartbeats prove presence, so payment pauses within 15 seconds of a drop. The same socket carries the video call setup, while the video itself goes browser to browser over WebRTC.',
    file: 'wss://dakika-api.codewitheugene.top/ws/sessions/:id', lang: 'jsonc',
    code: `// server → both, each paid minute
{ "type": "tick", "seq": 7, "amount": "2500000000", "payment_reference": "0x193b…", "totals": { "minutes_paid": 7 } }

// client → server every 5 s. No heartbeat for 15 s pauses payment.
{ "type": "heartbeat", "seq": 42 }

// video call setup, relayed to the other participant only
{ "type": "call", "kind": "offer", "sdp": "v=0 …" }`,
  },
  run: {
    title: 'Run it yourself',
    body: 'Everything runs against the public Fiber testnet, with no local chain. The README has the full steps, including funding the nodes from the faucet.',
    file: 'terminal', lang: 'bash',
    code: `server/infra/fiber/nodes.sh up 4      # hub on 8300, four user nodes, RPC on 127.0.0.1
node server/infra/fiber/wallets.mjs    # addresses to fund from the testnet faucet
pnpm install
pnpm --dir server db:up && pnpm --dir server db:migrate
pnpm --dir server dev                   # API on :8080
pnpm --dir server pool:register && pnpm --dir server demo:provision
pnpm --dir client dev                   # web app on :3000
pnpm --dir server smoke all 2           # walk in, booked and no-show lessons, end to end`,
  },
}

export const guards: Array<[string, string]> = [
  ['One gateway', 'Only server/src/fiber calls Fiber RPC, through an allow list of methods per node role.'],
  ['Checked before every payment', 'Payee public key, amount, currency, the student\'s spending cap and the session state.'],
  ['Never paid twice', 'Each minute has one payment hash. A lookup error is retried, never read as expired, and a second payment never starts beside one still in flight.'],
  ['Money is integers', 'bigint shannons end to end, hex only at the RPC edge, held deposits subtracted from spendable balance.'],
  ['Nothing exposed', 'Node RPC listens on 127.0.0.1. Only the API is published, through a Cloudflare tunnel.'],
  ['Honest about trust', 'In this build Dakika runs every node, so users trust Dakika rather than each other. Keys on the user\'s device are on the roadmap.'],
]

export const stack: Array<[string, string]> = [
  ['Payments', 'Fiber Network fnn 0.10.1 on CKB testnet'],
  ['API', 'Node 26, Fastify 5, Zod, Drizzle, Postgres 18'],
  ['Web', 'Next.js 16, React 19, Tailwind CSS 4'],
  ['Live', 'WebSockets for presence, WebRTC for video'],
  ['3D art', 'three.js, loaded only when on screen'],
  ['Tests', 'Vitest, money paths against a real database, smoke runs on testnet'],
]

export const links: Array<[string, string]> = [
  ['Source code', REPO],
  ['Deployment guide for people and agents', `${REPO}/blob/main/docs/deployment.md`],
  ['Build log with every measured result', `${REPO}/blob/main/docs/7.%20build-steps/10-build-log.md`],
  ['Fiber RPC reference, v0.10.1', FIBER_RPC_DOCS],
]
