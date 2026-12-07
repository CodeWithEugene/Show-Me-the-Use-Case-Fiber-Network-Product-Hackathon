# L. Scope and code review

Written Monday 7 December 2026 (day 4 of 15) from the seat of a staff engineer reviewing the pre-work and the first code commit `0c33652`. Eleven days remain until 23:59 UTC on Friday 18 December. This note complements `K-strategy-red-team.md`, which covers the pitch and market. This one covers what can be built, what is wrong in the specs, and what is wrong in the code.

## 1. Verdict

The specs cannot be delivered and should not be the work plan. The code is better than the specs suggest, and it is the real asset.

* 16 features, 967 functional requirements and 1,251 tasks against roughly 110 to 130 working hours left for a solo builder is about 6 minutes per task, before testing, deployment, the video and the submission. No team of this size has shipped that in 11 days, and judges reward a narrow loop that works over a wide product that half works (see K, section on the July losing pattern).
* The analysis report calls the specs "Ready for implementation". That pass checked consistency between documents, not feasibility. It is true and irrelevant.
* The day plan is about three days behind on the part that matters. No spike has a result (`docs/7. build-steps/04-spikes-and-decisions.md` reads "to fill" five times), no task in any `tasks.md` is ticked, and there is no hub, no VPS and no Fiber infrastructure in the repo. Days 1 to 3 delivered application code but not the hosted Fiber network the code needs.
* Commit `0c33652` is a solid, compact core. The gateway, the tick engine, the session state machine, presence, hold invoice deposits, mock withdrawal, receipts and demo provisioning exist in about 5,700 lines of server code, typecheck clean, with 31 passing unit tests. The Fiber RPC parameter names and types match v0.10.1. But it has never run on testnet, its student top up refuses to run anywhere except the local fiber-forge chain, and it has two double payment paths and one deposit race that a judge can hit in demo mode.

Recommendation. Freeze the specs as the "Later" roadmap. Build only the closed loop below, on hosted testnet, by Friday 11 December, then spend the second week on robustness, evidence and the video.

## 2. Demo critical path, cut list and revised plan

### 2.1 The minimum for a winning demo

A judge opens the site, signs in to a demo pair with the published code in two browsers, and sees these moments, each backed by a real Fiber testnet payment they can check.

1. Hosted stack. Hub on fnn 0.10.1 connected to the public testnet nodes, a fixed pool of 6 to 8 user nodes (3 or 4 demo pairs) each prefunded once with the on chain reserve, API plus Postgres behind the Cloudflare Tunnel, client on Vercel. Node RPC on the private Docker network only.
2. Tutor ready. Hub opens a public channel toward the tutor with the 2.5 percent hub fee (`wallet/flows.ts` activation, exists).
3. Student funded. Replace the forge only top up with a hub funded channel plus a hub refill payment (DR-046 path, the gateway already allows `hub_refill` for demo accounts). This also removes the need for an on chain treasury transfer per top up.
4. Live session. Preflight, per minute ticks at demo speed, the payment reference per minute, presence pause and auto resume, cap warning and cap reached, end (exists, fix the P0 and P1 findings).
5. Booked session. Hold invoice deposit at booking, settle at minute 10, release on a tutor no show and on an early end, settle on a student no show (exists, fix the race, run spike D3 on testnet first).
6. Receipt. Every line with its payment hash and a "verified against the node" mark from reconciliation (exists in part).
7. Honesty. Testnet banner, `/demo-status` with the real versus mocked table, demo refill or reset so judges do not drain the pairs.
8. Submission. README with the evidence block and run instructions, a video under 5 minutes, CKBoost answers, a short deck.

Stretch, only if the loop is green by Friday 11 December. One side of the payment that Dakika does not control (K's main recommendation), for example a judge or a teammate running their own fnn node as the student and connecting to the hub. This is worth more score than any feature in the cut list.

### 2.2 Cut list

| Area | Cut or defer | Keep |
|---|---|---|
| 001 platform | Outbox with per subscriber retries (already built, do not extend), next-intl (DR-055, the code already does not use it), CI and CD polish, 44 id prefixes beyond the ones in use | Config, error envelope, migrations, one deploy script |
| 002 brand | Brand kit, motion system, component catalogue | Tokens and the components already in `client/components` |
| 003 marketing | Help centre, stories, SEO work, Open Graph per page | One landing page with the honest pitch and two buttons, try the demo and watch the video |
| 004 identity | Export, deletion, shared device sessions, operator roles beyond one env list | Email code sign in, fixed demo code |
| 005 tutor workspace | Share kit, students list, availability editor beyond defaults | Setup, rate, room link |
| 006 money | Automatic node provisioning, `NODE_POOL_MIN_SPARE`, treasury daily limits, RUSD (D5), KeyWay (D1 option A) | Gateway, fixed pool, activation, hub funded top up, mock withdrawal |
| 008 bookings | Calendar export, reminders, late cancel policies beyond the default | Booking page, hold deposit, resolution sweep |
| 009 receipts | Statements, downloads, PDF, share links | Receipt page, reconciliation against the node |
| 010 notifications | Everything except the sign in email (or rely on the demo code and drop email for the hackathon) | Sign in code email |
| 011 developer platform | All of it. Public API, keys, webhooks, embed, Fumadocs portal, sandbox, changelog | A "For engineers" README section that shows the gateway and the RPC calls |
| 012 operator console | Alerts, audit browser, support actions, metrics history | `/health` and one read only page with live sessions and tick latency |
| 013 demo | Demo resets with retained receipts across resets | Demo pairs, demo speed, `/demo-status`, refill |
| 014 trust and legal | 8 policy documents, consent registry, safeguarding, abuse reports, security headers beyond helmet defaults | One "Terms and privacy, draft for review" page and the testnet banner |
| 015 analytics and growth | Umami, waitlist, research registry, referrals, offers | Nothing. Count sessions from the database for the README |
| 016 submission | Nothing, but write against the CKBoost fields only | Video, README, answers, deck |
| Pilot | The 3 to 5 tutor pilot day as a build dependency | Two recorded sessions with consenting people, labelled honestly |
| Infra | Cloudflare Email Routing for five addresses (DR-053), self hosted analytics host | Tunnel for the API only |

This cuts roughly 80 percent of the tasks, in line with K.

### 2.3 Revised 11 day plan

| Day | Date | Goal | Done when |
|---|---|---|---|
| 0 | Mon 7 Dec (evening) | VPS provisioned, hub on fnn 0.10.1 synced, connected to bottle and bracer, funded from the faucet | Hub has a `ChannelReady` public channel |
| 1 | Tue 8 Dec | Pool nodes up and prefunded, `pool:register`, fix P0 findings 1 to 4 below, write the missing `server/.env.example` | Tutor activation reaches ready on testnet |
| 2 | Wed 9 Dec | Hub funded top up via refill (DR-046), first real 10 minute session on testnet at demo speed, spikes D2 and D3 run and recorded | 10 ticks `Paid` on the tutor node, D2 and D3 have results |
| 3 | Thu 10 Dec | API and client deployed behind the Tunnel and on Vercel, booking with hold deposit on testnet, settle and release both proven | Student no show settles, tutor no show releases, on the hosted stack |
| 4 | Fri 11 Dec | Checkpoint. Fix P1 findings, receipts reconcile, `/demo-status`, demo refill. Write gateway and tick tests against a fake gateway | Two browsers run the full judge path end to end, and the stretch go or no go is decided |
| 5 | Sat 12 Dec | Failure handling on camera (stop the tutor node mid session, kill a tab, exhaust the cap), mobile layout pass | Each failure pauses and recovers on the hosted stack |
| 6 | Sun 13 Dec | Stretch (independent student node) or polish. Two recorded real sessions with consent | Recordings saved |
| 7 | Mon 14 Dec | README with the evidence block, architecture diagram, run locally and deploy runbook, real versus mocked | A person who did not build it runs it from the README |
| 8 | Tue 15 Dec | Video recorded and cut, screenshots under 80 KB | Video uploaded unlisted |
| 9 | Wed 16 Dec | CKBoost answers drafted offline, deck, judge guide tested on a fresh browser profile, repo access for judges | Every field drafted |
| 10 | Thu 17 Dec | Feature freeze 12:00 Nairobi, rehearsal, bug fixes only, uptime monitor, VPS paid through February | Submission checklist green |
| 11 | Fri 18 Dec | Tag `v1.0.0-hackathon`, submit by 18:00 Nairobi | Confirmation screenshot |

## 3. Spec issues

### 3.1 Scope and process

1. The feature index marks 12 of 16 features as MVP while the same file names a 7 feature critical path. The MVP column should match the cut list above, with everything else marked Later.
2. Constitution IV ("done only when acceptance passes on hosted testnet") and VII ("code that diverges MUST update the matching spec in the same change") turn every code change into a document change across 1,251 tasks. Amend both for the hackathon window, for example by freezing the specs and recording divergence in one changelog file.
3. Zero tasks are ticked although about a third of the MVP core exists in code. `tasks.md` no longer reflects reality and should not be used to track progress this week.
4. The day plan schedules developer platform slices on days 9, 11, 12 and 13 (DR-058) and a real pilot on day 10. Both compete with the only things judges will actually test.

### 3.2 Over engineering in the specs

| Item | Where | Why it is too much now |
|---|---|---|
| Transactional outbox with per subscriber delivery, backoff and retry limits | 001, `server/src/events/bus.ts` | Useful later. For the demo, the only subscriber that matters is the session resuming after a top up. Keep what exists, add nothing |
| pg-boss plus an advisory lock leader | 001, `platform/jobs.ts`, `platform/leader.ts` | One replica is mandated anyway (presence is in memory). The leader lock adds a failure mode, see finding 9 |
| Node pool with automatic claiming and spare minimums | 006 | A fixed list of 6 to 8 nodes registered by hand is enough for judges |
| Webhooks, signing, delivery log, embed, Fumadocs portal, sandbox | 011, DR-044, DR-051, DR-052, DR-054, DR-064 | No judge will integrate an API in a review session |
| next-intl message catalogue | DR-055 | The code already inlines strings. Retire DR-055 |
| 8 policy documents, consent registry, safeguarding, abuse reports | 014 | One draft terms and privacy page suffices for a testnet demo with no real money |
| Self hosted Umami, research registry, referrals, founding tutor offer | 015, DR-015, DR-041 | No traffic to measure before the deadline |
| Operator alerts, audit browser, reconciliation runs and issues as entities | 009, 012 | A reconciliation check per receipt line and one ops page cover the demo |
| Cloudflare Email Routing for five addresses | DR-053 | Only needed if those addresses are printed somewhere |

### 3.3 Internal contradictions still present

1. DR-010 and constitution II require one display formatter shared by client and server. The code has two with different rounding. `client/lib/money.ts` truncates to millionths, `server/src/shared/money-display.ts` rounds half up to cents, so a receipt email and the screen can differ by a cent.
2. 006 FR-046 says the gateway MUST send at most one payment at a time per payer. A held deposit stays `Inflight` for hours, yet 007 FR-063 pays the early end bundle from the same student while the hold is still there. Either FR-046 means "one send call at a time" (what the code does) or the early end design breaks it. Say which.
3. DR-006 sets a `Secure` cookie on every environment. Local development runs on `http://localhost`, where Safari drops `Secure` cookies. The "things to verify" list mentions it, but no decision covers local development.
4. DR-014 says `server/.env.example` mirrors the constants registry. The file does not exist.
5. G2 says partial final minutes are free. The engine also restarts the minute after every pause (FR-044, FR-105), so a tutor loses up to 59 seconds per pause, not only at the end. Neither the constitution nor the copy says so. Decide whether that is intended and disclose it.
6. The real versus mocked table says top up is "testnet CKB sent from our treasury". The code has no treasury transfer and refuses top up on testnet. The DR-046 refill path is the simpler honest version and should replace the table row.
7. DR-046 allows hub refills for demo accounts so 013 can keep demo liquidity alive, but no flow uses it and demo accounts cannot top up (`demo_topup_disabled`). At 25 CKB a minute a demo student with 2,000 CKB lasts about 78 minutes across all judges.

### 3.4 Specs checked against the Fiber v0.10.1 RPC reference

Checked against `crates/fiber-lib/src/rpc/README.md` and `rpc/invoice.rs` at tag v0.10.1.

| Spec claim | Status |
|---|---|
| `new_invoice` with `payment_hash`, `hash_algorithm` `sha256`, `final_expiry_delta` in milliseconds, minimum 16 hours, maximum 14 days | Correct. `0x36ee800` is exactly the 16 hour minimum, so there is no slack if anyone lowers it |
| `send_payment` for deposits without `timeout` and with `tlc_expiry_limit` 48 hours | Correct. The reference says each hop adds a default delta of 1 day, so 16 hours plus one hub hop fits inside 48 hours |
| Hub fee via `tlc_fee_proportional_millionths` on the hub's outbound channel toward the tutor | Correct. The reference states the fee is taken from the outbound channel configuration |
| `max_fee_rate` is per thousand with a default of 5 | Correct, and important. `STUDENT_MAX_FEE_RATE` must stay at 25 or more or every payment fails to route. Nothing asserts that |
| `cancel_invoice` releases a `Received` hold invoice | Unverified. The RPC reference and the doc comment in `rpc/invoice.rs` both say only `Open` invoices can be cancelled. The RPC handler forwards to the network actor, so the "source allows it" claim lives deeper and must be proven by spike D3 on testnet. `analysis-report.md` states it as a fact in the spike table, which overstates it. If D3 fails, the fallback (settle then refund) needs a tutor to hub to student payment and costs the student a second routing fee, which the cap rule (DR-012) does not account for |
| Hold lifetime | The final TLC expires 16 hours after payment. `BOOKING_MAX_LEAD_HOURS` 12 plus a 90 minute session plus the 120 minute safety release is 15.5 hours, which fits by 30 minutes. A held TLC near expiry can force the channel to close on chain, so add a config assertion that ties these four constants together |
| Node `pubkey` and invoice `payee_public_key` | Both are hex without `0x` in v0.10.1, so the payee guard compares like with like. `new_invoice` signs and adds the payee key when the node has its key, which fnn does |
| Status enums | `Created`, `Inflight`, `Success`, `Failed` and `Open`, `Received`, `Paid`, `Cancelled`, `Expired` match the reference |
| Currency | `Fibt` for testnet matches |

No spec uses a wrong method or parameter name. The one real Fiber risk is D3, and it has not been run.

## 4. Code findings for commit `0c33652`

Severity. P0 blocks or breaks the demo or moves money wrongly. P1 likely to bite during judging. P2 fix if time allows. Line numbers refer to the commit.

| # | Sev | File and line | Issue | Fix |
|---|---|---|---|---|
| 1 | P0 | `server/src/wallet/flows.ts:133` | Top up returns `treasury_failed` whenever `NODE_PROVIDER` is not `forge`, and `config.ts:110` forbids `forge` on testnet. No student can be funded on the hosted stack, so no session can start there. `demo-provision.ts` uses the same path | Hub opens a channel toward the student (hub funded) and pays a hub refill invoice to the student (DR-046, `hub_refill` already allowed for demo accounts). Removes the on chain treasury step |
| 2 | P0 | `server/src/sessions/ticks.ts:95` | `invoiceStatus(...).catch(() => 'Expired')` turns any tutor RPC hiccup into "expired", supersedes the hash and creates and pays a new invoice, while the first payment may still be `Inflight` or have succeeded. That pays one minute twice | On a status error, return a retryable failure instead of superseding. Before superseding, check `paymentStatus` of the old hash on the student node and only supersede when it is `Failed` or absent |
| 3 | P0 | `server/src/sessions/deposit.ts:56` with `server/src/bookings/service.ts:247` | Ending a booked session while the minute 10 settle is in progress (`depositState` `settling`) runs `endBookedEarly`, which pays a 9 minute bundle and then asks for a release. `decide` refuses the release because the deposit is `settling`, `releaseDepositForSession` returns `released` anyway, and the deposit then settles. The student pays the first 9 minutes twice and the session row says released. Demo speed makes the window about 20 seconds wide | In `finalize`, await the running settle (track it like `inflightFor`) and skip the bundle when the deposit is `settling` or `settled`. Make `releaseDepositForSession` return the real deposit status instead of `released` when `decide` refuses |
| 4 | P0 | `server/src/sessions/deposit.ts:87` | `payBundle` creates a fresh invoice on every retry and pays it, without checking whether the previous attempt's payment is still `Inflight` or later succeeded. A slow first attempt plus a retry pays the bundle twice. The old invoices are never cancelled | Reuse the stored invoice while it is `Open`, check `paymentStatus` of the stored hash before creating another, and cancel superseded invoices, as the tick ladder does |
| 5 | P1 | `server/src/fiber/gateway.ts:175` | The idempotency check (`get_payment`) runs outside the per node `serial` queue and swallows every error as "no payment". Two concurrent calls for the same invoice can both pass the check. Fiber likely rejects a duplicate hash, but the guard should not depend on that | Move the `get_payment` check inside `serial`, and only treat a "not found" RPC error as absence |
| 6 | P1 | `client/app/s/[id]/page.tsx:59` | `inDeposit` compares `running_minutes` with `deposit.minutes`, which is `depositMinutes`, 0 until the settle. "Covered by deposit, N of 0 minutes" never shows correctly, which is the core of the booked session demo | Send `DEPOSIT_MINUTES` in the session view (for example `deposit.covers_minutes`) and compare against it |
| 7 | P1 | `client/app/s/[id]/page.tsx:114` and `server/src/sessions/service.ts:161` | The Resume button shows for `service_interrupted`, but the server answers `not_resumable` for that reason (the machine only resumes it through presence). After a restart a user who clicks Resume sees an error | Remove `service_interrupted` from the button list, or allow `resume_requested` for it in `machine.ts:52` |
| 8 | P1 | `server/src/fiber/errors.ts:47` | `classifyFailure` tests `/route/` before `/insufficient/`. Fiber commonly reports a payer without enough balance as a route build failure, so the session pauses as `payment_failed` with retries and hub resyncs, not as `low_balance` with the "Add money" action | Before classifying a route failure, compare the payer's spendable balance with amount plus fee and return `insufficient_balance` when short |
| 9 | P1 | `server/src/modules.ts:15` with `server/src/platform/leader.ts:10` | Leadership is tried once with no retry and no loud log. A process that starts while an old one still holds the lock (deploy overlap) serves HTTP and WebSockets and arms minute timers through `apply`, but never runs the presence sweeper, restart recovery, the deposit sweep or reconciliation. Silent drops then never pause a session | For one replica, drop the leader lock and always start the engine. If kept, retry acquisition and refuse to serve until leader |
| 10 | P1 | `server/test` | No tests for the gateway guards, the tick ladder, deposit settle and release, or presence (constitution IV names all of them). The `db` and `fiber` vitest projects contain no files. Findings 2 to 4 would have been caught by a fake gateway test | Add `ticks.test.ts` and `deposits.test.ts` against a fake gateway that can delay, fail and report `Inflight`, covering findings 2 to 4 |
| 11 | P1 | `server/package.json` scripts | `db:seed`, `forge:env`, `env:check` and `smoke` point at files that do not exist, and `server/.env.example` is missing, so nobody else can run the server from the README | Add `.env.example`, delete or write the four scripts |
| 12 | P1 | `server/src/wallet/flows.ts:92` | Demo accounts cannot top up and no demo refill flow exists (DR-046), so judges drain the demo pairs | Scheduled refill for demo students below a threshold through `hub_refill`, plus a "reset demo" action |
| 13 | P2 | `client/lib/money.ts:15` and `server/src/shared/money-display.ts:15` | Two formatters with different rounding, against DR-010 | Use the server module from the client (pure TypeScript, no imports), delete the client copy |
| 14 | P2 | `server/src/bookings/deposits.ts:199` | The sweep relaunches `complete` for every decision older than 30 seconds, even when the first `complete` is still polling, so settle and cancel calls run concurrently for the same hash | Track in progress deposit ids in memory and skip them |
| 15 | P2 | `server/src/sessions/engine.ts:191` | `inDeposit` requires `depositState` `held`. During `settling` a boundary bills minute 11 with `seq` from `nextSeq` before the settle sets `nextSeq` to 11, so seq numbering on receipts can come out of order | Treat `settling` as in deposit, or have the settle only start after billing is paused for that boundary |
| 16 | P2 | `server/src/config.ts:73` | Nothing asserts `STUDENT_MAX_FEE_RATE * 1000 >= HUB_FEE_PPM`, `HOLD_FINAL_EXPIRY_MS >= 57600000`, or that lead time plus longest session plus safety release fits inside the hold | Add three checks to `parseConfig` |
| 17 | P2 | `server/src/sessions/presence.ts:113` | Presence is a WebSocket pong. A desktop tab in the background keeps answering, so a participant who left the call but kept the page open is billed. Acceptable for the demo, but say it in the copy | Disclose in the room copy. Later, require client heartbeats rather than pongs |
| 18 | P2 | `server/src/auth/http.ts:32` | `Secure` cookie on `http://localhost` works in Chrome but not Safari | Document "use Chrome locally" or run the dev servers on https |

Checked and fine. Hex conversion is lowercase canonical and only in `fiber/hex.ts`. Amounts are `bigint` end to end and serialised as decimal strings. Fees round up the same way Fiber does. The cap guard counts the deposit and its fee (DR-012), and the database enforces `total_spent = total_paid + total_fees` and `total_spent <= cap_amount`. Ticks are unique per `(session_id, seq)` and per payment hash. The deposit preimage is generated server side, sealed with a row bound key and only sent in `settleHold`. Deposits are paid with no `timeout` and with `tlc_expiry_limit`. RPC params and results are never logged. Origin checks cover `/app`, `/ops` and the WebSocket, CORS is limited to `APP_ORIGINS` with credentials, `/v1` sends no CORS. Every RPC method and parameter name matches v0.10.1. Fiber infrastructure (hub, pool, ports) is not in the repo, so RPC exposure cannot be checked yet. Make sure no fnn RPC port is published when the compose file is written.

Dead or over built code to leave alone rather than extend. The outbox dispatcher polling every 300 ms, the leader lock, pg-boss for three job types, `resyncWithHub` (keep it, it encodes a real testnet lesson), and `isLeader`, which nothing calls.

## 5. What ran

All on macOS with Node 26.13.1 and pnpm 12.18.0, at commit `0c33652` on a clean tree.

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Passed in 6.7 s, 202 packages, lockfile passed the supply chain policy |
| `pnpm -r typecheck` | Passed for client and server |
| `pnpm -r test` | Passed. Client 4 tests (`node --test`), server 27 tests in 3 files (vitest unit project) |
| `node client/scripts/check-words.ts` | Passed ("copy check passed") |

Not run. The `db` and `fiber` test projects (no test files exist), the server itself (needs Postgres and fnn nodes), `next build`, and anything against testnet. Every code finding above comes from reading the code, not from a failing run. The Fiber checks used the v0.10.1 RPC README and `rpc/invoice.rs` fetched from GitHub at tag v0.10.1.
