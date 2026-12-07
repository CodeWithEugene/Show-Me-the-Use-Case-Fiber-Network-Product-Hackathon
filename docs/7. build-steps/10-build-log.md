# Build log

What was actually built, measured and decided, day by day. The plan lives in `03-day-by-day-plan.md`. This file records what happened.

## Monday 7 December 2026 (day 4)

Commit `37a9b6a`. Starting point was commit `0c33652`, which typechecked and passed its unit tests but had never made a Fiber payment, was not hosted, and had four P0 bugs listed in `docs/_research/notes/L-scope-and-code-review.md`.

### Direction agreed

* Keep Dakika and Kenyan tutors. Lead the pitch with the booking guarantee (a held deposit, fair no-show handling) rather than the per minute meter, because Sesh already pays coaches by the second.
* Prove everything on the public testnet with measured numbers before adding features.
* Cut scope to the judge path in note L section 2. The specs stay as the roadmap.

### Fiber network

* Five fnn 0.10.1 nodes from the official release binary, run by `server/infra/fiber/nodes.sh`. Node 0 is the hub (RPC 8300), nodes 1 to 4 are the user pool (RPC 8301 to 8304). RPC listens on 127.0.0.1 only. Keys and data live in `.fiber/` at the repository root, which is gitignored.
* Funded from the Nervos testnet faucet, 100,000 CKB for the hub and 10,000 CKB for each pool node. `server/infra/fiber/wallets.mjs` prints each node's funding address and balance.
* Two demo pairs provisioned by `pnpm demo:provision`. Each tutor has a 5,900 CKB public channel from the hub with the 2.5 percent fee. Each student funded a 2,000 CKB private channel to the hub from its own on chain balance.

### Measured results

| What | Result | How to repeat |
|---|---|---|
| First payment, student to hub to tutor, 25 CKB | `Success` and `Paid` in 109 ms | `node server/infra/fiber/pay.mjs` |
| Hub fee | 0.625 CKB on 25 CKB, exactly 2.5 percent | same |
| Hold invoice cancelled | `Received` in 205 ms, cancelled and payer `Failed` in 203 ms, student balance unchanged | `node server/infra/fiber/hold.mjs` |
| Hold invoice settled | `Paid` and `Success` 206 ms after `settle_invoice` | same |
| Hub to tutor channel open | About 80 seconds to `ChannelReady` | `pnpm demo:provision` |
| App minutes paid | 22 of 22 first time across 5 lessons, median 0.57 s | `/app/demo/snapshot` |
| Walk in lesson with a dropped connection | Paused, nothing paid while away, resumed by itself | `pnpm smoke walkin 2` |
| Booked lesson | Deposit covered minutes 1 to 10, settled at minute 10, per minute from 11, 312 s at demo speed | `pnpm smoke booked 2` |
| Tutor never joins | Deposit returned to the student after the grace period, 256 s | `pnpm smoke tutor-no-show 2` |

Example payment references. Minutes `0x193be24dcc81222fea8af9fcd4bc1a69155c6a0df400edd56445a78cbab5eb9d`, `0xa91eaf81000269ad76fefd6a632056e91985c12577aac4c515773280e48f4a52`. Settled deposit `0x849bae91402f9a5cf72472fe1655fd88cabe423ca3e8045a2f3823daa7bc0b42`.

### Bugs fixed

| Finding (note L) | Fix | Where |
|---|---|---|
| P0 1, top up refused outside fiber-forge | The student's own node opens the channel to the hub, after connecting and waiting for the peer handshake | `server/src/wallet/flows.ts` |
| P0 2, a failed invoice lookup read as expired paid a minute twice | Lookup errors are retried. A request is only replaced once the payer node says the old payment failed or never existed | `server/src/sessions/ticks.ts` |
| P0 3, ending near minute 10 charged the first minutes twice | Finalize waits for a running settle. No bundle is paid when the deposit is settling or settled. Release reports the real deposit state | `server/src/sessions/deposit.ts`, `engine.ts`, `bookings/service.ts` |
| P0 4, the early end bundle made a new request on every retry | The stored request is checked and reused. A second payment never starts while the first is in flight | `server/src/sessions/deposit.ts` |
| P1 5, idempotency check outside the per node queue | Moved inside the queue, only "not found" counts as absent | `server/src/fiber/gateway.ts` |
| P1 6, "covered by deposit" counter never right | Session view sends `covers_minutes` | `server/src/sessions/service.ts`, `client/app/s/[id]/page.tsx` |
| P1 7, Resume errored after a restart | `service_interrupted` can be resumed | `server/src/sessions/machine.ts`, `service.ts` |
| P1 8, empty balance shown as a routing failure | Payer balance is checked before calling it a route failure | `server/src/sessions/ticks.ts` |
| P1 9, leader lock could silently disable the sweeps | Waits up to 60 seconds for the lock, then refuses to start | `server/src/platform/leader.ts`, `main.ts` |
| P1 10, no tests for the money paths | Five tests against a real Postgres and a fake gateway | `server/test/db/money-paths.test.ts` |
| P1 11, missing `.env.example` and scripts | Added `server/.env.example`, `client/.env.example` and `scripts/smoke.ts` | |
| P2 14, two deposit completions at once | One completion per deposit at a time | `server/src/bookings/deposits.ts` |
| P2 16, no config safety checks | Fee limit must cover the hub fee, hold must be at least 16 hours, lead plus session plus safety release must fit in the hold | `server/src/config.ts` |
| New, found on testnet | A held deposit stays inside the payer's `local_balance` and is also reported as `offered_tlc_balance`. The app counted it as spendable. Spendable is now the difference | `server/src/wallet/service.ts` |
| New, found on testnet | `open_channel` right after `connect_peer` fails until peers exchange Init, and two channel opens from one node in a row fail until the first funding transaction is in a block. Provisioning now waits for both | `server/src/wallet/flows.ts`, `scripts/demo-provision.ts` |

Still open from note L. P1 12 (demo refill so judges cannot drain the demo students), P2 13 (two money formatters), P2 15 (receipt sequence order during a settle), P2 17 (a background tab still counts as present), P2 18 (Safari and `Secure` cookies on localhost).

### Product changes

* Side by side judge view at `/demo/live`. Both people of a demo pair in one window, each frame signed in separately through a demo only session header (and a WebSocket subprotocol, since browsers cannot set headers on sockets). Each side has a "Drop the connection" button to show the pause.
* Landing page now leads with "Lessons that cannot go unpaid", explains the three no-show outcomes, and shows the measured testnet numbers live from `/app/demo/snapshot`.
* Inside a demo frame the header is reduced to the navigation.
* Demo sign in rate limit raised from 10 to 40 a minute, since one side by side load signs in twice.

### Hosting

| Part | Where |
|---|---|
| Web app | Vercel project `dakika`, https://dakika.codewitheugene.top |
| API and WebSockets | https://dakika-api.codewitheugene.top, Cloudflare tunnel `dakika` to `localhost:8080`, config in `server/infra/cloudflared/config.yml` |
| API, Postgres and the five nodes | The founder's Mac, for now |

Lessons from setting it up.
* The browser calls `/api` on the app's own origin, so the session cookie is first party. This is a small proxy route (`client/app/api/[...path]/route.ts`), not a Next rewrite, because a rewrite forwards Cloudflare's `cf-connecting-ip` header and Cloudflare then refuses the request.
* The API host is one level deep (`dakika-api`), because Cloudflare's free certificate covers `*.codewitheugene.top` but not `*.dakika.codewitheugene.top`. An unused `api.dakika.codewitheugene.top` record is left in DNS and can be deleted.
* The default `~/.cloudflared/config.yml` belongs to a different tunnel, so tunnel commands must pass `--config server/infra/cloudflared/config.yml` and the tunnel id.

### Email

Sign in codes used to be written to a file and never sent. The API now sends them through Brevo (the provider the portfolio site uses) with a branded HTML and plain text template, logs the provider's reason when a send fails, and has tests for the template and the Brevo request. The Brevo key is stored as a sensitive variable in the portfolio's Vercel project and cannot be read back, so it has to be added to `server/.env` by hand.

Later the same day codes moved to SMTP from `dakika@medibora.com` on Truehost. Brevo delivered to Gmail, but into spam, because `codewitheugene.top` publishes `v=spf1 -all` and has no MX. medibora.com has MX, SPF, DKIM and DMARC. The first login attempts failed only because the mailbox was created as `dakika@`, not `noreply@`.

### Site redesign and video call (later on 7 December)

* New look modelled on a design the founder chose: dark first with a light theme, a logo mark (a clock with the paid minute filled in), favicon, home screen icon, manifest and share image, a header that collapses into a popover menu, a footer, and How it works, For tutors and Pricing pages. Every page checked at 375 px with no sideways scroll.
* Video call in the lesson room, `client/components/session/call.tsx`. Camera, microphone and screen sharing go browser to browser over WebRTC. The session WebSocket carries the setup only: the student offers, the tutor answers, each in one message with its network candidates (the socket limit went from 1 KB to 16 KB, and call messages skip the 2 per second throttle). Tested on the live site with both people side by side: connect, screen share at 1280 by 720, leave, rejoin from either side, and a paid lesson running alongside. The free Jitsi server was ruled out because it cuts embedded calls after about 5 minutes.
* Known limit. Only public STUN servers, no TURN relay, so two people both behind strict NAT (some mobile networks) may not connect. Add a TURN relay before a pilot. No recording, on purpose (minors, consent, storage).
* Demo refill, `server/src/demo/refill.ts`. The demo students had spent their money on test lessons, so a judge could not start one. Every minute the API pays a low demo student back from the hub's side of their own channel and sends a demo tutor's earnings back to the hub when the hub can no longer pay them. Both students went from 1.25 to 1,999 CKB on the first pass.

### Fixes after the grill (evening of 7 December)

The review in `docs/9. critique/02-grill-against-the-welcome-email.md` found these, and each is now fixed and checked.

| Problem | Fix | Proof |
|---|---|---|
| New sign ups never got a payment account, the pool of four nodes was all taken by the demo pairs | Four more nodes (5 to 8) funded with 10,000 CKB each from the hub's on chain wallet by `server/infra/fiber/fund.mjs`, which decrypts fnn's key file the way fnn does. A job every 5 minutes gives a node to anyone still waiting. `/health` shows `user_nodes.free` | `free: 4` on `/health` |
| Every payer node belonged to Dakika | A student can pay the booking deposit from their own Fiber node. The deposit row records `payer = own_node`, the booking confirms from the tutor's invoice alone, release and settle read the invoice, receipts and reconciliation do too. `server/infra/fiber/own-node-pay.mjs` connects, opens a channel the payer funds and pays | Over the internet from a node on the founder's Mac to the AWS hub, 250 CKB held, booking confirmed, the tutor cancelled, the payer's 900 CKB spendable again with nothing locked. Three database tests |
| Outside nodes could not reach the hub | The hub listens on a public address, `/ip4/51.21.112.212/tcp/8400`. A WebSocket route through the Cloudflare tunnel was tried first, fnn would not dial it, so it was dropped | Same test as above |
| The backend lived on a laptop | Moved to AWS EC2 `dakika-backend`, t4g.small in Stockholm, three systemd services that start on boot. The Mac copy of `.fiber/` is marked moved and `nodes.sh` refuses to start it | `smoke walkin 2` passes on the server, 4 minutes paid, paused on the drop, resumed |
| `/demo/live` named a third person in its banner | The window's own demo banner is hidden on that page, the headline now says "A lesson that cannot go unpaid" | |
| Three package scripts pointed at missing files | Removed | |
| README read like generated text and sent judges to agent instructions | Rewritten short, around what the organiser asked for | |

Two Fiber details found on the way. fnn's default `max_fee_rate` is 5 per thousand, below Dakika's 2.5 percent, so an outside payer must pass `max_fee_rate` 30 or routing reports no path. A hold invoice's 16 hour final expiry also needs `tlc_expiry_limit` above fnn's default.

### Not done yet

* Tutor interviews, a teammate, the demo video, and the 15 Quest 2 answers in the founder's own words (`docs/8. submission/submission/10-ckboost-field-answers.md` holds the facts).
* A TURN relay for video calls on strict mobile networks.
