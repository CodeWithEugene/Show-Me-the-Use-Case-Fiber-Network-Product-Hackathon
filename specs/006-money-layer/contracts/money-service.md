# Internal contract: MoneyService

Exported from `server/src/wallet/service.ts`. Business level functions other features call. None of them exposes Fiber types, invoices or node addresses except where noted for 007 and 008, which also use `FiberGateway` directly ([gateway.md](gateway.md)). Method names follow what 004, 005, 007, 008, 009, 012 and 013 call in their own contracts.

```ts
type UserId = `usr_${string}`
type AccountId = `pac_${string}`

type Readiness = 'not_started' | 'provisioning' | 'activating' | 'ready' | 'low_capacity' | 'delayed' | 'action_needed'

interface MoneyService {
  // 004 ─ called from the account.created handler. Idempotent.
  ensurePaymentAccount(userId: UserId, role: 'tutor' | 'student'): Promise<AccountId>

  // 004 ─ deletion flow (FR-054). Throws MoneyError('balance_not_empty' | 'open_obligations').
  closePaymentAccount(userId: UserId): Promise<void>

  // 005 ─ on publish (FR-010). Idempotent. Returns immediately, work continues in a job.
  activateTutor(userId: UserId): Promise<{ readiness: Readiness }>

  // 005, 007, 008, 011 ─ FR-012. Fresh within 5 seconds.
  getReadiness(userId: UserId): Promise<{ state: Readiness; since: Date; accepting: boolean }>

  // 005 home, 007 summary, 011 public API. FR-030, FR-031.
  getBalance(userId: UserId): Promise<{
    available: bigint            // student spendable or tutor withdrawable
    held: bigint                 // student only, open deposits and in flight ticks
    currency: 'CKB' | 'RUSD'
    asOf: Date
    live: boolean                // false when served from the mirror because the node is unreachable
  }>

  // 007 preflight and 008 deposit check. FR-013.
  getPayerStatus(userId: UserId): Promise<{ canPay: boolean; available: bigint; account: AccountId; reason?: 'not_ready' | 'empty' | 'unreachable' }>

  // 007 preflight and after each tick. FR-013. True when the tutor account is ready and the hub's
  // remaining capacity toward the tutor covers `amount`.
  canReceive(tutorUserId: UserId, amount: bigint): Promise<{ canReceive: boolean; inboundRemaining: bigint; reason?: 'not_ready' | 'low_inbound' | 'unreachable' }>

  // 007 and 008 ─ resolve the accounts and pubkeys to pass to FiberGateway and PaymentGuard.
  getAccountForUser(userId: UserId): Promise<{ account: AccountId; pubkey: string; role: 'tutor' | 'student'; ready: boolean }>

  // Withdrawals (FR-016). Tutor pays a hub invoice.
  refillTutorLiquidity(userId: UserId, amount: bigint | 'all', reason: 'withdrawal' | 'demo_refill'): Promise<{ walletEventId: string; paymentHash: string }>

  // 009 reconciliation hooks. Read only, node truth. FR-050.
  verifyInvoice(payeeUserId: UserId, paymentHash: string): Promise<{ status: 'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired'; amount: bigint } | null>
  verifyPayment(payerUserId: UserId, paymentHash: string): Promise<{ status: 'Created' | 'Inflight' | 'Success' | 'Failed'; amount: bigint; fee: bigint } | null>
  channelBalances(userId: UserId): Promise<Array<{ channelId: string; state: string; local: bigint; remote: bigint; offeredTlc: bigint; receivedTlc: bigint }>>
  balanceHistory(userId: UserId, from: Date, to: Date): Promise<Array<{ takenAt: Date; spendable: bigint; held: bigint; causeRef: string | null }>>

  // 012 read models, shapes from 012 contracts/owner-read-services.md (FR-062). Called as money.* in 012's ports.
  hubStatus(): Promise<{ version: string; pubkey: string; peers: Array<{ pubkey: string; address: string }>; channels: ChannelRow[] }>
  paymentAccounts(): Promise<Array<{ user_id: UserId; role: 'tutor' | 'student'; node_ref: string; provisioning_status: string; created_at: Date; ready_at: Date | null }>>
  tutorLiquidity(): Promise<Array<{ user_id: UserId; remaining: bigint; currency: 'CKB' | 'RUSD'; rate_per_minute: bigint }>>   // also used by 013
  treasuryBalance(): Promise<{ amount: bigint; currency: 'CKB'; checked_at: Date }>
  retryActivation(userId: UserId, operatorId: UserId): Promise<void>     // action_needed back to activating
  abandonStuckChannel(channelId: string, operatorId: UserId): Promise<void>

  // 013 demo services (FR-060, FR-061). Each money moving call refuses non demo accounts with not_demo_account
  // after re-checking 013's isDemoUser.
  ensureTutorReady(userId: UserId, opts: { inboundCkb: bigint }): Promise<{ readiness: Readiness }>
  ensureStudentFunded(userId: UserId, opts: { balanceCkb: bigint }): Promise<{ available: bigint }>   // treasury top up, demo provisioning only
  spendableBalance(userId: UserId): Promise<bigint>                                                   // read only, any account
  demoReturnTutorBalance(userId: UserId): Promise<{ amount: bigint; payment_hash: string }>          // tutor pays its spendable balance to a hub invoice
  demoRefillStudent(userId: UserId, target: bigint): Promise<{ amount: bigint; payment_hash: string }> // hub pays target minus balance over the existing channel, kind hub_refill
  dryRunRoute(studentId: UserId, tutorId: UserId, amount: bigint): Promise<{ ok: boolean; fee: bigint | null; error?: string }>
  invoiceStatusForTutor(tutorId: UserId, paymentHash: string): Promise<'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired' | null>
}

type ChannelRow = {
  channel_id: string
  counterparty: { kind: 'public_peer' | 'user'; user_id?: UserId }
  state: string
  capacity: bigint
  local_balance: bigint
  remote_balance: bigint
  fee_ppm: number
  currency: 'CKB' | 'RUSD'
}
```

## Readiness change signal (FR-059)

`money.readiness_changed` is published through 001's bus as an internal event (DR-044, never a webhook) in the transaction that changes the state. 007 subscribes to resume sessions paused with `low_balance` and to fail preflight plainly for an unready tutor. Payload in [events.md](events.md).

## Display formatter (DR-010, FR-033, FR-063)

Written by 006 in `server/src/shared/money-display.ts`, the slot 001 exports through `@dakika/server/shared` (001 `contracts/money-and-time.md`). `client/lib/money.ts` is a thin wrapper that fetches the rates and calls it. 009 printable receipts and 010 emails import it on the server.

```ts
export type DisplayCurrency = 'USD' | 'KES'
export interface DemoRates { usdPerCkb: string; kesPerUsd: string }   // decimal strings from GET /app/money/rates

export function toDisplay(amount: Shannons, currency: DisplayCurrency, rates: DemoRates): { minor: bigint; currency: DisplayCurrency } // round half up to 2 decimals
export function fromDisplay(minor: bigint, currency: DisplayCurrency, rates: DemoRates, rounding: 'half_up' | 'down'): Shannons       // 007's cap input uses 'down'
export function formatMoney(amount: Shannons, opts: { display: DisplayCurrency; rates: DemoRates; locale: string; perMinute?: boolean }): string
export function defaultDisplayCurrency(input: { role: 'tutor' | 'student' | null; timeZone: string | null }): DisplayCurrency
// tutor -> KES, student -> USD, anonymous -> KES when timeZone is Africa/Nairobi, else USD
```

Totals are summed in shannons first and converted once. RUSD amounts convert to USD at 1 to 1 without the demo label for USD.

## Errors

`MoneyError` codes surfaced through the shared envelope by callers.

| Code | Envelope type | When |
|---|---|---|
| `not_ready` | `conflict` | Payment account or tutor readiness does not allow the action |
| `empty` | `payment_failed` | Student has no spendable balance |
| `unreachable` | `fiber_unavailable` | Node or hub unreachable |
| `limit_reached` | `rate_limited` | Top up daily count, per top up maximum or treasury daily limit |
| `treasury_unavailable` | `fiber_unavailable` | Treasury empty or chain RPC down |
| `balance_not_empty` | `conflict` | Account close with a withdrawable balance |
| `open_obligations` | `conflict` | Account close with an open session or deposit |
| `amount_invalid` | `invalid_request` | Zero, negative, fractional or above available |
| `not_demo_account` | `permission` | A 013 demo service called for a non demo account |

## Guarantees

- `activateTutor`, `ensurePaymentAccount`, `ensureTutorReady` and `ensureStudentFunded` are idempotent and safe under concurrent calls (row lock on the account).
- `getReadiness().accepting` is true only for `ready` and `low_capacity`.
- Reconciliation and read model functions never write and never call any state changing RPC.
- `refillTutorLiquidity` and `demoReturnTutorBalance` use the guarded `payInvoice` path (kind `transfer`, expected payee the hub pubkey). `demoRefillStudent` uses kind `hub_refill` (FR-060).
- All amounts are `bigint` shannons. 012 serialises them as decimal strings at its own boundary.

## Test double

`server/src/wallet/fake.ts` implements `MoneyService` in memory with `setReadiness(userId, state)`, `setBalance(userId, amount)` and `emitReadinessChanged(userId)` helpers. Tests inject it through the service factory, so no environment variable is needed and 005, 007, 008, 009 and 013 can test without Fiber.
