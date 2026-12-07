# Dakika

**Lessons that cannot go unpaid.**

Dakika is for independent tutors in Kenya who teach students abroad. A student books a lesson and a 10 minute deposit is locked in a Fiber hold invoice. During the lesson the student pays the tutor once a minute over [Fiber Network](https://www.fiber.world). If the student never shows, the deposit goes to the tutor. If the tutor never shows, it goes back to the student. Nobody chases anybody.

Built for the Show Me the Use Case Fiber Network Product Hackathon, 4 to 18 December 2026.

## Try it

| What | Where |
|---|---|
| Both sides of a lesson in one window | https://dakika.codewitheugene.top/demo/live |
| The app | https://dakika.codewitheugene.top |
| Live health, including payments in the last 24 hours | https://dakika-api.codewitheugene.top/health |
| Demo video | _to be added_ |

On `/demo/live` the student starts a session on the right and the tutor's earnings rise on the left, one Fiber payment per billed minute. Press "Drop the connection" on either side and payment stops. The demo bills a minute every 15 seconds so you can see it move.

## How it uses Fiber

| Fiber feature | What Dakika does with it |
|---|---|
| Payment channels | One payment per billed minute, settled in under a second. 60 payments an hour is impossible on cards and wasteful on a layer 1 chain. |
| Hold invoices | The booking deposit. The tutor's node holds the payment, then settles it to the tutor or cancels it back to the student once the lesson decides. |
| Multi hop routing | Student node to Dakika hub to tutor node. Students and tutors never need a channel with each other. |
| Routing fees | Dakika's 2.5 percent fee is the hub's routing fee on the channel toward the tutor. There is no separate billing. |
| Dry run payments | Before a lesson the app checks the route and shows the fee. |

### Who holds the money

Be clear about this, because it matters. In this build Dakika runs the hub and hosts the tutor and student nodes, so for those accounts Dakika holds the keys. That is custodial and it is labelled in the app.

There is one path where Dakika holds nothing. When booking, a student can choose **Pay the deposit from my own Fiber node**. The app shows the hold invoice and the hub's address, and the student pays from their own `fnn`. The money stays locked in the student's own channel until the lesson resolves it. A no-show releases it back to their node and Dakika never touches it. [`own-node-pay.mjs`](server/infra/fiber/own-node-pay.mjs) does it in one command.

## Measured on the public Fiber testnet, 7 December 2026

All nodes run fnn 0.10.1 against the public testnet.

| What | Result |
|---|---|
| Student to hub to tutor, 25 CKB | Paid in 109 ms, hub fee exactly 2.5 percent |
| Billed minutes in the app | 105 in 24 hours, 99 percent paid first time, median 0.57 s |
| Booked lesson | Deposit held at booking, covered minutes 1 to 10, settled to the tutor at minute 10, then per minute payments |
| Tutor never joins | Deposit returned to the student after the grace period |
| Connection dropped | Paused within one heartbeat, nothing paid while away, resumed by itself |
| Deposit paid from a node the app does not run | Booking confirmed the moment it was held. The tutor cancelled and the full amount was back on the payer's node |

Repeat them with `pnpm --dir server smoke all 2`, or the raw Fiber steps with `server/infra/fiber/pay.mjs` and `hold.mjs`.

## What is real and what is simulated

| Part | Status |
|---|---|
| Per minute payments, deposits, fees, receipts | Real Fiber testnet payments |
| Tutor and student nodes | Real fnn nodes, hosted by Dakika, custodial |
| Deposit from your own node | Real, Dakika holds nothing |
| Card, bank and M-Pesa top ups and withdrawals | Simulated and labelled. They need a licensed partner |
| USD and KES prices | Fixed demo exchange rate, labelled |
| Video call | Real, browser to browser over WebRTC. No relay server yet, so two people both behind strict mobile networks may not connect |

## Run it yourself

You need Node.js 26.12 or later, pnpm, Docker and the official `fnn` 0.10.1 binary. Everything runs against the public Fiber testnet.

1. Download `fnn_v0.10.1-<your platform>-portable.tar.gz` from the [Fiber v0.10.1 release](https://github.com/nervosnetwork/fiber/releases/tag/v0.10.1) and unpack it into `.fiber/bin` at the repository root.
2. Start a hub and four user nodes. RPC listens on 127.0.0.1 only.

```bash
server/infra/fiber/nodes.sh up 4
```

3. Fund node 0 (the hub) with about 60,000 testnet CKB from the [faucet](https://faucet.nervos.org). Then send 10,000 from it to each user node.

```bash
node server/infra/fiber/wallets.mjs
```

```bash
node server/infra/fiber/fund.mjs 0 10000 1 2 3 4
```

4. Configure, start the database and the API, register the nodes and build two demo pairs. Provisioning opens real channels and takes a few minutes.

```bash
pnpm install
```

```bash
cp server/.env.example server/.env
```

Put the output of `openssl rand -hex 32` into `SESSION_SECRET` and `APP_ENCRYPTION_KEY` in `server/.env`.

```bash
pnpm --dir server db:up
```

```bash
pnpm --dir server db:migrate
```

```bash
pnpm --dir server dev
```

```bash
pnpm --dir server pool:register
```

```bash
pnpm --dir server demo:provision
```

5. Start the web app and open http://localhost:3000/demo/live.

```bash
pnpm --dir client dev
```

6. Check the whole product end to end.

```bash
pnpm --dir server smoke all 2
```

Unit tests run with `pnpm --dir server test`, and the money paths against a real Postgres with `pnpm --dir server test:db`.

## Known limits

* The backend runs on one machine. If it goes down, the site loads but lessons cannot start.
* Hosted nodes are custodial. The next step is the tutor's own node, so Dakika can never hold their earnings.
* A new tutor needs the hub to lock 5,900 testnet CKB in a channel toward them. On mainnet that is real capital per tutor.
* No relay server for video calls yet.

## Roadmap

| When | What |
|---|---|
| January 2027 | Pilot with real Kenyan tutors and their existing students on testnet |
| Q1 2027 | A licensed partner for top ups and M-Pesa withdrawals, stablecoin settlement |
| Q2 2027 | Mainnet hub, and tutors on their own nodes |

## Repository

| Folder | What lives there |
|---|---|
| [client](client/README.md) | The Next.js web app |
| [server](server/README.md) | API, session engine, Fiber gateway, bookings and deposits, receipts, node scripts |
| [docs](docs/README.md) | Research and product thinking behind the build |
| [specs](specs/README.md) | The long form product specification, kept as background |

## License

[MIT](LICENSE.md). Copyright (c) 2026 CodeWithEugene.
