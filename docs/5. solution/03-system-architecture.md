# System architecture

## Components

```
                 Browser (tutor)                     Browser (student)
                 Next.js web app                     Next.js web app
                        |  HTTPS + WebSocket               |
                        +----------------+-----------------+
                                         |
                              Dakika API (Node, TypeScript)
          +------------------------------+-------------------------------+
          | Auth (email code)  | Session engine | Booking and deposit jobs  |
          | Profiles           | Presence hub   | Receipts                  |
          | Mock top up and withdraw            | Operator status            |
          +------------------------------+-------------------------------+
                                         |
                                 Fiber gateway module
                     (the only code that talks to Fiber RPC)
                                         |
             +---------------------------+---------------------------+
             |                           |                           |
      Student user nodes            Dakika hub node             Tutor user nodes
      (fnn 0.10.1, hosted)          (fnn 0.10.1, public,        (fnn 0.10.1, hosted)
                                     outbound only)
             |                           |                           |
             +----- channel ----> hub ---+---- channel -----> tutor -+
                                         |
                              CKB testnet (via public RPC)
                                         |
                    Database (Postgres)  +  Treasury wallet (testnet CKB)
```

## Responsibilities

| Component | Owns | Never does |
|---|---|---|
| Web app | Screens, live counter, presence heartbeat, call view | Talk to Fiber directly, hold keys |
| API | Users, profiles, bookings, sessions, receipts, mocks, jobs | Call Fiber RPC outside the gateway |
| Session engine | Session state machine, tick scheduling, pause and resume rules, cap enforcement | Pay without a guard check |
| Presence hub | WebSocket connections, heartbeats, broadcasting meter updates | Decide payments on its own |
| Fiber gateway | All RPC calls, guards (payee, amount, cap), retries, idempotency | Accept arbitrary RPC methods from callers |
| Node provider | Create, start and address user nodes, store their secrets encrypted | Expose RPC ports publicly |
| Hub node | Routes all payments, provides inbound liquidity to tutors, earns the routing fee | Hold user balances beyond its own channels |
| Treasury | Funds the hub and mock top ups on testnet | Exist on mainnet (replaced by the on ramp partner) |
| Database | Source of truth for app state, mirror of payments for display | Be the source of truth for money. Fiber nodes are |

## Source of truth rule

Money truth lives in Fiber nodes. The database mirrors payment results for speed and history, but any receipt line can be checked against the tutor node with `get_invoice` and the student node with `get_payment`. A reconciliation job compares them every few minutes and flags mismatches on the operator page.

## Node hosting model

The node provider is the one place the two options from spike D1 differ.

| | Option A. CKB KeyWay hosted node | Option B. Our own hosted fnn per user |
|---|---|---|
| Login | KeyWay email OTP | Our email code |
| Keys | Lit network signing key controlled by the user's email | Encrypted on our server (custodial on testnet, labelled) |
| Node | KeyWay managed native node per user | One fnn 0.10.1 Docker container per user on our VPS |
| Our control | Lower, depends on api.ckbkeyway.dev | Full |
| Story for judges | Builds on a Part 1 winner, closer to non custodial | Simple, reliable, honest about custody |
| Risk | Third party uptime, unknown limits for server driven ticks | Server resources per node, custody caveat |

Whichever wins, the gateway interface stays the same (`createInvoice`, `createHoldInvoice`, `payInvoice`, `getInvoiceStatus`, `getPaymentStatus`, `settleHold`, `cancelHold`, `dryRun`), so the session engine does not care.

Roadmap. Move to keys on the user's device using the official Fiber hosted LSP in fnn 0.11 and `fiber-lsp-sdk`, once it is stable.

## Deployment

| Piece | Where |
|---|---|
| Web app | Vercel Pro at `https://dakika.codewitheugene.top` |
| API, gateway, jobs | One VPS (for example 4 vCPU, 8 GB RAM, Ubuntu) with Docker Compose |
| Hub node | Same VPS. Dials out to the public testnet nodes, so no inbound port is needed. RPC 8227 bound to localhost or the Docker network only. Port 8228 opens only if we later want other nodes to dial in |
| User nodes (option B) | Same VPS, Docker network only, no public ports |
| Database | Postgres container with daily backup |
| TLS and ingress | Cloudflare Tunnel publishes the API at `https://api.dakika.codewitheugene.top`. The VPS keeps every inbound port closed except SSH |
| Monitoring | Uptime check on the public health endpoint, logs to file with rotation |

The web app and API must stay online through January 2027 for judging.

## Data flows

### One tick (happy path)

1. Session engine timer fires for session S, minute n.
2. Engine checks state is `running`, both present, and total spent (deposit, ticks, fees) plus this tick and its expected fee is at most the cap.
3. Gateway asks the tutor node for an invoice of one tick amount with description `dakika:S:n`.
4. Gateway parses the invoice and checks payee pubkey equals the tutor node, amount equals the tick amount, currency is `Fibt`.
5. Gateway tells the student node to pay it, with a fee limit.
6. Gateway polls the student node `get_payment` until `Success` or `Failed`, and the tutor node `get_invoice` until `Paid`.
7. Engine writes the receipt line, updates totals, broadcasts the new counter to both browsers.

### Booking deposit

1. API generates preimage and payment hash, stores the preimage encrypted.
2. Gateway asks the tutor node for a hold invoice using the payment hash.
3. Student node pays it. The tutor node reports `Received`. Booking is `deposit_held`.
4. At minute 10 of a session with both present, or on a student no-show, the gateway calls `settle_invoice` with the preimage. On a tutor no-show, a timely cancel or a session that ends before minute 10, it calls `cancel_invoice` (and in the last case the completed minutes are paid with one normal invoice).

## Scaling notes (post hackathon)

* One hub can serve many tutors. Add a second hub for redundancy before mainnet.
* Per user Docker nodes do not scale past a few hundred users on one machine, which is why the roadmap moves to the official hosted LSP with tenant isolation.
* Tick work is light (one invoice and one payment per active session per minute). 1,000 concurrent sessions is about 17 payments per second through the hub, which needs load testing because Fiber nodes have rate limited under concurrent load (fiber issue 1742).
