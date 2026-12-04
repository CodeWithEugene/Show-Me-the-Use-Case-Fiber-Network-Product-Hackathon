# Internal contract: FiberGateway

The only code allowed to call Fiber RPC. Exported from `server/src/fiber/index.ts`. Callers are 006's own wallet module, 007 (ticks and preflight) and 008 (deposits). It sits on 001's transport (`rpcCall` in `server/src/fiber/rpc.ts`, global `ALLOWED_METHODS` in `server/src/fiber/allowlist.ts`, hex in `server/src/fiber/hex.ts`, version check in `server/src/fiber/version.ts`). Lint rejects any import of `server/src/fiber/rpc.ts` outside `server/src/fiber/`.

Amounts are `bigint` shannons in and out. Hex conversion happens only in 001's `server/src/fiber/hex.ts`. Payment hashes and pubkeys are lowercase hex strings with `0x` for hashes and without for pubkeys, exactly as Fiber returns them.

## Types

```ts
type AccountId = `pac_${string}`
type Hex32 = `0x${string}`                     // payment hash or preimage
type FiberCurrency = 'Fibt' | 'Fibb' | 'Fibd'   // from FIBER_CURRENCY (001 config), 'Fibt' on testnet. Never appears in Dakika's API

type PaymentKind = 'tick' | 'deposit' | 'transfer' | 'hub_refill'   // hub_refill only from the hub to a demo account (DR-046)
type PaymentStatus = 'Created' | 'Inflight' | 'Success' | 'Failed'
type InvoiceStatus = 'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired'

interface Invoice {
  invoiceAddress: string        // never logged, never sent to browsers
  paymentHash: Hex32
  amount: bigint
  payeePubkey: string
  expiresAt: Date
}

interface PaymentGuard {
  expectedPayeePubkey: string   // tutor node for ticks and deposits, hub for transfers
  expectedAmount: bigint        // frozen tick amount, deposit amount, or transfer amount
  remainingCap?: bigint         // ticks only. Cap minus total spent so far (deposit, ticks, fees)
  expectedFee?: bigint          // from the latest dryRun. Defaults to amount × STUDENT_MAX_FEE_RATE ÷ 1000
  precondition?: () => Promise<void>  // evaluated immediately before send_payment. Throw to refuse. 007 checks session running and both present here
}
// The currency guard is not a caller field. The gateway always compares with FIBER_CURRENCY (and the RUSD script when enabled).
// The state guard is precondition(), run under the payer's send lock, so 007's requested expectedCurrency and sessionState need no extra fields.

interface PaymentResult {
  paymentHash: Hex32
  status: PaymentStatus         // deposits report 'Inflight' while held
  fee: bigint                   // routing fee paid, 0 until Success
  failedError?: GatewayErrorCode
  reused: boolean               // true when an existing payment for this hash was returned
}

type GatewayErrorCode =
  | 'method_not_allowed' | 'payee_mismatch' | 'amount_mismatch' | 'currency_mismatch'
  | 'over_cap' | 'precondition_failed' | 'route_not_found' | 'insufficient_balance'
  | 'invoice_expired_or_unknown' | 'node_unreachable' | 'rate_limited' | 'version_mismatch'
  | 'timeout' | 'cancel_unsupported' | 'not_demo_account' | 'unknown'

class GatewayError extends Error {
  code: GatewayErrorCode
  retryable: boolean
  plainReason: string           // safe to show, no crypto words
}
```

## Interface

```ts
interface FiberGateway {
  nodeInfo(account: AccountId): Promise<{ version: string; pubkey: string; addresses: string[]; fundingLockScript: Script }>

  createInvoice(payee: AccountId, args: {
    amount: bigint
    description: string            // ids only, never names. "dakika:<ses_id>:<minute>"
    expirySeconds: number          // TICK_INVOICE_EXPIRY_SECONDS for ticks
    udtTypeScript?: Script         // RUSD stretch
  }): Promise<Invoice>

  createHoldInvoice(payee: AccountId, args: {
    amount: bigint
    paymentHash: Hex32             // SHA-256 of a preimage the caller generated and keeps encrypted
    description: string            // "dakika-deposit:<bkg_id>"
    expirySeconds: number          // invoice payment window, for example 3600
    udtTypeScript?: Script
  }): Promise<Invoice>             // always hash_algorithm sha256, final_expiry_delta HOLD_FINAL_EXPIRY_MS

  dryRun(payer: AccountId, invoiceAddress: string, kind?: PaymentKind): Promise<{ fee: bigint }>

  payInvoice(payer: AccountId, invoiceAddress: string, kind: PaymentKind, guard: PaymentGuard): Promise<PaymentResult>

  paymentStatus(payer: AccountId, paymentHash: Hex32): Promise<{ status: PaymentStatus; fee: bigint; failedError?: GatewayErrorCode }>

  invoiceStatus(payee: AccountId, paymentHash: Hex32): Promise<InvoiceStatus>

  settleHold(payee: AccountId, paymentHash: Hex32, preimage: Hex32): Promise<void>

  cancelHold(payee: AccountId, paymentHash: Hex32): Promise<void>      // hold invoices, Open or (subject to D3) Received

  cancelInvoice(payee: AccountId, paymentHash: Hex32): Promise<{ status: InvoiceStatus }>  // any Open invoice. Idempotent, an already Cancelled or Expired invoice returns its status
}
```

Functions used only inside 006 (not exported to other features) live in `server/src/fiber/channels.ts`. `connectPeer`, `openChannel`, `listChannels`, `abandonChannel`, `updateChannelFee`, `shutdownChannel`.

## RPC mapping

| Gateway function | Fiber RPC (v0.10.1) | Parameters set by the gateway |
|---|---|---|
| `nodeInfo` | `node_info` | none |
| `createInvoice` | `new_invoice` | `amount` hex, `currency` `FIBER_CURRENCY`, `description`, `expiry` hex seconds, optional `udt_type_script` |
| `createHoldInvoice` | `new_invoice` | as above plus `payment_hash`, `hash_algorithm` `sha256`, `final_expiry_delta` hex of `HOLD_FINAL_EXPIRY_MS` |
| `dryRun` | `parse_invoice` then `send_payment` | `invoice`, `dry_run: true`, `max_fee_rate` hex of `STUDENT_MAX_FEE_RATE` (and `tlc_expiry_limit` for deposits) |
| `payInvoice` (tick) | `parse_invoice`, `get_payment`, `send_payment` | `invoice`, `max_fee_rate` hex of `STUDENT_MAX_FEE_RATE`, `timeout` hex of `TICK_PAYMENT_TIMEOUT_SECONDS` |
| `payInvoice` (deposit) | same | `invoice`, `max_fee_rate` hex of `STUDENT_MAX_FEE_RATE`, `tlc_expiry_limit` hex of `TLC_EXPIRY_LIMIT_MS`, **no** `timeout` |
| `payInvoice` (transfer) | same | `invoice`, `max_fee_amount` `0x0`, `timeout` hex of `TICK_PAYMENT_TIMEOUT_SECONDS` |
| `payInvoice` (hub_refill) | same, on the hub | `invoice`, `max_fee_amount` `0x0`, `timeout` hex of `TICK_PAYMENT_TIMEOUT_SECONDS`, payee must be a demo account |
| `paymentStatus` | `get_payment` | `payment_hash` |
| `invoiceStatus` | `get_invoice` | `payment_hash` |
| `settleHold` | `settle_invoice` | `payment_hash`, `payment_preimage` |
| `cancelHold` | `cancel_invoice` | `payment_hash` |
| `cancelInvoice` | `get_invoice` then `cancel_invoice` when `Open` | `payment_hash` |

Worked example from the Fiber design. A tick of 25 CKB is `2500000000n` shannons, `"0x9502f900"`. A 10 minute deposit at that rate is `25000000000n`, `"0x5d21dba00"`.

## Allow list by node role

| Method | Hub | Tutor | Student |
|---|---|---|---|
| `node_info`, `list_channels`, `list_peers` | yes | yes | yes |
| `connect_peer` | yes | yes (hub only) | yes (hub only) |
| `open_channel` | yes (to tutors and public nodes) | no | yes (to the hub only) |
| `accept_channel` | yes | yes | no |
| `abandon_channel` | yes | no | yes |
| `update_channel` | yes | no | no |
| `shutdown_channel` | yes (operator action or account close) | yes (account close) | yes (account close) |
| `new_invoice` | yes (withdrawal and refill invoices) | yes | yes (refund fallback only, research R-015) |
| `parse_invoice` | yes | yes | yes |
| `get_invoice`, `cancel_invoice`, `settle_invoice` | yes | yes | yes |
| `send_payment`, `get_payment` | yes (dry runs, and `hub_refill` payments to demo accounts only, DR-046) | yes (transfers to the hub only) | yes |

Anything else (for example `backup`, `send_btc`, Dev, Watchtower or Prof methods) is refused with `method_not_allowed` and an audit entry. `abandon_channel` and `shutdown_channel` are not yet in 001's global `ALLOWED_METHODS` and are requested there (FR-011, FR-054). `connect_peer` and `open_channel` targets are checked against the hub pubkey or the configured public node pubkeys.

## Guard order for `payInvoice`

1. Payer account exists, is `ready`, and its role may call `send_payment`.
2. `parse_invoice` on the payer node.
3. Invoice payee pubkey equals `guard.expectedPayeePubkey`, else `payee_mismatch`.
4. Invoice amount equals `guard.expectedAmount`, else `amount_mismatch`.
5. Invoice currency equals `FIBER_CURRENCY` (and the UDT script matches when RUSD), else `currency_mismatch`.
5a. Invoice expiry is in the future, else `invoice_expired_or_unknown`.
5b. For kind `hub_refill`, the payee account has `is_demo` true and 013's `isDemoUser` confirms it, else `not_demo_account`.
6. If `guard.remainingCap` is set, `expectedAmount + expectedFee ≤ remainingCap`, else `over_cap`.
7. `get_payment` on the payer for the invoice payment hash. If `Created`, `Inflight` or `Success`, return it with `reused: true`.
8. Acquire the payer's send lock.
9. Run `guard.precondition()`. Any throw gives `precondition_failed`.
10. `send_payment` with the kind's options. Release the lock when Fiber returns.

Steps 1 to 9 never send anything. Each refusal is audited with its code.

## Guard test matrix (must pass, unit and fiber-forge)

| Case | Expected |
|---|---|
| Payee differs by one byte | `payee_mismatch`, no `send_payment` |
| Amount one shannon higher or lower | `amount_mismatch` |
| Invoice currency `Fibb` on testnet | `currency_mismatch` |
| Amount plus expected fee exceeds remaining cap by one shannon | `over_cap` |
| Precondition throws (session paused) | `precondition_failed` |
| Same invoice paid twice concurrently | One `send_payment`, second call `reused: true` |
| Method `backup` requested | `method_not_allowed` |
| Student tries `open_channel` to a non hub pubkey | `method_not_allowed` |
| Deposit payment stays `Inflight` | Reported as held, never as `timeout` |
| Node answers 429 twice then OK | Backoff, single successful send |
| Invoice expired before payment | `invoice_expired_or_unknown`, no `send_payment` |
| `hub_refill` to a pilot account | `not_demo_account`, no `send_payment` |
| Two `new_invoice` calls on one node at once | Serialised, second waits for the first |
| `cancelInvoice` on a `Paid` invoice | Returns `Paid`, nothing cancelled |

## Error mapping

| Fiber signal | Gateway code | Retryable | Plain reason |
|---|---|---|---|
| `Failed to build route` | `route_not_found` | yes | We could not reach the other payment account yet |
| `failed_error` mentioning insufficient balance or capacity | `insufficient_balance` | no | There is not enough money in the account |
| `IncorrectOrUnknownPaymentDetails` | `invoice_expired_or_unknown` | yes (fresh invoice) | This payment request expired |
| Connection refused or timeout talking to RPC | `node_unreachable` | yes | We could not reach the payment account |
| HTTP 429 | `rate_limited` | yes | Payments are busy, trying again |
| `node_info.version` differs | `version_mismatch` | no | The payment account needs an update |
| Tick payment still `Inflight` after `TICK_PAYMENT_TIMEOUT_SECONDS` | `timeout` | yes | This payment is taking too long |
| `cancel_invoice` refused on `Received` | `cancel_unsupported` | no | (internal, 008 uses the fallback) |
| `hub_refill` payee not a demo account | `not_demo_account` | no | (internal, 013 skips the account) |
| Anything else | `unknown` | no | Something went wrong with this payment |

Callers own retry policy (007 uses `TICK_RETRY_DELAYS_SECONDS`). The gateway itself retries only `rate_limited` within one call.

## Serialisation and backoff

- One `send_payment` at a time per payer account (fiber issue 1742).
- State changing calls (`send_payment`, `new_invoice`, `settle_invoice`, `cancel_invoice`, `open_channel`, `update_channel`) are serialised per node through one in process queue per node.
- HTTP 429 on any call backs off 250 ms doubling to 4 seconds with jitter, then the call is retried within the same gateway call up to the caller's deadline. Read calls are not queued but limited to one in flight per hash.

## Polling helpers

`paymentStatus` and `invoiceStatus` are single reads, so the caller chooses its poll interval. Defaults are 500 ms for ticks and transfers (Fiber has no paid webhook) and 5 seconds for deposits already held. 008 polls once a second while waiting for `Received` within `DEPOSIT_CONFIRM_TIMEOUT_SECONDS`. The gateway limits one in flight status read per hash, so faster polling never stacks calls.

## Secrets

- `invoiceAddress` and preimages are never logged, never written to the audit log, never returned to browsers.
- `settleHold` is the only function that sends a preimage to a node.
- Description strings carry ids only (`dakika:<ses_id>:<minute>`, `dakika-deposit:<bkg_id>`, `dakika-withdrawal:<wev_id>`).
