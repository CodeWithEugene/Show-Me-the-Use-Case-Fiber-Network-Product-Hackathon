// FiberGateway (006 contracts/gateway.md). The only code that moves money on Fiber.
import { z } from 'zod'
import { config } from '../config.ts'
import { rpcCall, FiberRpcError } from './rpc.ts'
import { toHex, fromHex } from './hex.ts'
import { serial } from './queue.ts'
import { GatewayError, classifyFailure, toGatewayError } from './errors.ts'
import { accountInfo, hubAccount, nodeOf, type AccountInfo } from './accounts.ts'
import { listChannels } from './channels.ts'
import { eq } from 'drizzle-orm'
import { db } from '../db/client.ts'
import { paymentAccounts } from '../wallet/schema.ts'
import { audit } from '../ops/audit.ts'

export type Hex32 = `0x${string}`
export type PaymentKind = 'tick' | 'deposit' | 'transfer' | 'hub_refill'
export type PaymentStatus = 'Created' | 'Inflight' | 'Success' | 'Failed'
export type InvoiceStatus = 'Open' | 'Received' | 'Paid' | 'Cancelled' | 'Expired'

export interface Invoice { invoiceAddress: string; paymentHash: Hex32; amount: bigint; payeePubkey: string; expiresAt: Date }
export interface PaymentGuard {
  expectedPayeePubkey: string
  expectedAmount: bigint
  remainingCap?: bigint
  expectedFee?: bigint
  precondition?: () => Promise<void>
}
export interface PaymentResult { paymentHash: Hex32; status: PaymentStatus; fee: bigint; failedError?: GatewayError['code']; reused: boolean }

const hexAmount = z.string().transform((s) => fromHex(s))
const invoiceShape = z.object({
  currency: z.string(),
  amount: hexAmount.nullish(),
  data: z.object({ timestamp: hexAmount, payment_hash: z.string(), attrs: z.array(z.record(z.string(), z.unknown())) }),
}).passthrough()
const newInvoiceShape = z.object({ invoice_address: z.string(), invoice: invoiceShape })
const paymentShape = z.object({ payment_hash: z.string(), status: z.enum(['Created', 'Inflight', 'Success', 'Failed']), fee: hexAmount, failed_error: z.string().nullish() }).passthrough()
const getInvoiceShape = z.object({ status: z.enum(['Open', 'Received', 'Paid', 'Cancelled', 'Expired']) }).passthrough()

const resyncedAt = new Map<string, number>()
const RESYNC_MIN_INTERVAL_MS = 60_000
const RESYNC_POLLS = 6
const RESYNC_POLL_MS = 2000

// Which node roles may pay which kinds (006 allow list by node role).
const PAYER_ROLES: Record<PaymentKind, Array<AccountInfo['role']>> = {
  tick: ['student'], deposit: ['student'], transfer: ['tutor'], hub_refill: ['hub'],
}

async function account(id: string): Promise<AccountInfo> {
  const a = await accountInfo(id)
  if (!a) throw new GatewayError('not_ready', 'unknown account')
  return a
}

function attr<T>(inv: z.infer<typeof invoiceShape>, key: string): T | undefined {
  return inv.data.attrs.find((a) => key in a)?.[key] as T | undefined
}

function readInvoice(address: string, inv: z.infer<typeof invoiceShape>): Invoice & { currency: string } {
  const expirySeconds = fromHex((attr<string>(inv, 'expiry_time') ?? '0xe10'))
  return {
    invoiceAddress: address,
    paymentHash: inv.data.payment_hash as Hex32,
    amount: inv.amount ?? 0n,
    payeePubkey: attr<string>(inv, 'payee_public_key') ?? '',
    expiresAt: new Date(Number(inv.data.timestamp + expirySeconds * 1000n)),
    currency: inv.currency,
  }
}

async function refuse(payer: AccountInfo, code: GatewayError['code'], kind: PaymentKind, detail?: Record<string, unknown>): Promise<never> {
  await audit(db(), { actorType: 'system', action: 'fiber.payment_refused', subjectId: payer.id, detail: { code, kind, ...detail } })
  throw new GatewayError(code)
}

async function call<S extends z.ZodType>(a: AccountInfo, method: Parameters<typeof rpcCall>[1], params: Record<string, unknown>, shape: S, timeoutMs?: number): Promise<z.infer<S>> {
  try {
    return await rpcCall(nodeOf(a), method, [params], shape, { timeoutMs })
  } catch (e) {
    throw toGatewayError(e)
  }
}

export const gateway = {
  async nodeInfo(accountId: string) {
    const a = await account(accountId)
    return call(a, 'node_info', {}, z.object({ version: z.string(), pubkey: z.string(), addresses: z.array(z.string()) }).passthrough())
  },

  async createInvoice(payee: string, args: { amount: bigint; description: string; expirySeconds: number }): Promise<Invoice> {
    const a = await account(payee)
    const r = await serial(a.nodeRef, () => call(a, 'new_invoice', {
      amount: toHex(args.amount), currency: config().FIBER_CURRENCY, description: args.description, expiry: toHex(BigInt(args.expirySeconds)),
    }, newInvoiceShape))
    return readInvoice(r.invoice_address, r.invoice)
  },

  async createHoldInvoice(payee: string, args: { amount: bigint; paymentHash: Hex32; description: string; expirySeconds: number }): Promise<Invoice> {
    const a = await account(payee)
    const r = await serial(a.nodeRef, () => call(a, 'new_invoice', {
      amount: toHex(args.amount), currency: config().FIBER_CURRENCY, description: args.description, expiry: toHex(BigInt(args.expirySeconds)),
      payment_hash: args.paymentHash, hash_algorithm: 'sha256', final_expiry_delta: toHex(BigInt(config().HOLD_FINAL_EXPIRY_MS)),
    }, newInvoiceShape))
    return readInvoice(r.invoice_address, r.invoice)
  },

  async parseInvoice(payer: string, invoiceAddress: string) {
    const a = await account(payer)
    const r = await call(a, 'parse_invoice', { invoice: invoiceAddress }, z.object({ invoice: invoiceShape }))
    return readInvoice(invoiceAddress, r.invoice)
  },

  async dryRun(payer: string, invoiceAddress: string, kind: PaymentKind = 'tick'): Promise<{ fee: bigint }> {
    const a = await account(payer)
    const once = async () => {
      const r = await call(a, 'send_payment', { invoice: invoiceAddress, dry_run: true, ...feeOptions(kind) }, paymentShape)
      if (r.status === 'Failed') throw new GatewayError(classifyFailure(r.failed_error), r.failed_error ?? undefined)
      return { fee: r.fee }
    }
    try {
      return await once()
    } catch (e) {
      if (!(e instanceof GatewayError) || e.code !== 'route_not_found' || !(await gateway.resyncWithHub(payer))) throw e
      // The graph refills over a few seconds after reconnecting; stay inside the preflight timeout.
      for (let i = 0; i < RESYNC_POLLS; i++) {
        await new Promise((r) => setTimeout(r, RESYNC_POLL_MS))
        try { return await once() } catch (x) { if (!(x instanceof GatewayError) || x.code !== 'route_not_found') throw x }
      }
      throw e
    }
  },

  /**
   * Reconnects a user node to the hub so gossip resyncs its view of the network.
   * A node whose graph went stale (for example after the host slept) finds no route even though its channels are ready.
   * Returns false when skipped: throttled, a payment is in flight, or the account is the hub.
   */
  async resyncWithHub(accountId: string): Promise<boolean> {
    const last = resyncedAt.get(accountId) ?? 0
    if (Date.now() - last < RESYNC_MIN_INTERVAL_MS) return false
    const a = await account(accountId)
    if (a.role === 'hub') return false
    const hub = await hubAccount()
    const chans = await listChannels(a, hub.pubkey).catch(() => [])
    if (chans.some((c) => c.offered_tlc_balance > 0n || c.received_tlc_balance > 0n)) return false
    const [row] = await db().select({ address: paymentAccounts.p2pAddress }).from(paymentAccounts).where(eq(paymentAccounts.id, hub.id))
    const address = row?.address ?? (await gateway.nodeInfo(hub.id)).addresses[0]
    if (!address) return false
    resyncedAt.set(accountId, Date.now())
    await call(a, 'disconnect_peer', { pubkey: hub.pubkey }, z.unknown()).catch(() => undefined)
    await new Promise((r) => setTimeout(r, 1000))
    await call(a, 'connect_peer', { address }, z.unknown())
    await audit(db(), { actorType: 'system', action: 'fiber.hub_resync', subjectId: accountId })
    return true
  },

  async payInvoice(payerId: string, invoiceAddress: string, kind: PaymentKind, guard: PaymentGuard): Promise<PaymentResult> {
    const payer = await account(payerId)
    if (payer.status !== 'ready' || !PAYER_ROLES[kind].includes(payer.role)) return refuse(payer, payer.status !== 'ready' ? 'not_ready' : 'method_not_allowed', kind)
    const inv = await gateway.parseInvoice(payerId, invoiceAddress)
    if (inv.payeePubkey !== guard.expectedPayeePubkey) return refuse(payer, 'payee_mismatch', kind)
    if (inv.amount !== guard.expectedAmount) return refuse(payer, 'amount_mismatch', kind, { expected: guard.expectedAmount, got: inv.amount })
    if (inv.currency !== config().FIBER_CURRENCY) return refuse(payer, 'currency_mismatch', kind)
    if (inv.expiresAt.getTime() <= Date.now()) return refuse(payer, 'invoice_expired_or_unknown', kind)
    if (kind === 'hub_refill') {
      const payee = await accountByPubkey(inv.payeePubkey)
      if (!payee?.isDemo) return refuse(payer, 'not_demo_account', kind)
    }
    if (guard.remainingCap !== undefined) {
      const fee = guard.expectedFee ?? (guard.expectedAmount * BigInt(config().STUDENT_MAX_FEE_RATE)) / 1000n
      if (guard.expectedAmount + fee > guard.remainingCap) return refuse(payer, 'over_cap', kind)
    }
    return serial(payer.nodeRef, async () => {
      // Idempotency, inside the per node queue. A payment that already exists for this hash is returned, never sent twice.
      // Only "not found" counts as absent; any other lookup error stops the send.
      const existing = await gateway.findPayment(payerId, inv.paymentHash)
      if (existing && existing.status !== 'Failed') return { paymentHash: inv.paymentHash, status: existing.status, fee: existing.fee, reused: true }
      if (guard.precondition) {
        try { await guard.precondition() } catch { return refuse(payer, 'precondition_failed', kind) }
      }
      const r = await call(payer, 'send_payment', { invoice: invoiceAddress, ...feeOptions(kind) }, paymentShape)
      const failedError = r.status === 'Failed' ? classifyFailure(r.failed_error) : undefined
      return { paymentHash: r.payment_hash as Hex32, status: r.status, fee: r.fee, failedError, reused: false }
    })
  },

  async paymentStatus(payerId: string, paymentHash: Hex32): Promise<{ status: PaymentStatus; fee: bigint; failedError?: GatewayError['code']; failedText?: string }> {
    const a = await account(payerId)
    const r = await call(a, 'get_payment', { payment_hash: paymentHash }, paymentShape)
    return { status: r.status, fee: r.fee, failedError: r.status === 'Failed' ? classifyFailure(r.failed_error) : undefined, failedText: r.failed_error ?? undefined }
  },

  /** Like paymentStatus, but null when the node has never seen the payment. Any other error is thrown. */
  async findPayment(payerId: string, paymentHash: Hex32) {
    try {
      return await gateway.paymentStatus(payerId, paymentHash)
    } catch (e) {
      if (e instanceof GatewayError && /not found/i.test(e.detail ?? '')) return null
      throw e
    }
  },

  async invoiceStatus(payeeId: string, paymentHash: Hex32): Promise<InvoiceStatus> {
    const a = await account(payeeId)
    return (await call(a, 'get_invoice', { payment_hash: paymentHash }, getInvoiceShape)).status
  },

  async settleHold(payeeId: string, paymentHash: Hex32, preimage: Hex32): Promise<void> {
    const a = await account(payeeId)
    // The only function that ever sends a preimage to a node.
    await serial(a.nodeRef, () => call(a, 'settle_invoice', { payment_hash: paymentHash, payment_preimage: preimage }, z.unknown()))
  },

  async cancelHold(payeeId: string, paymentHash: Hex32): Promise<void> {
    const a = await account(payeeId)
    try {
      await serial(a.nodeRef, () => call(a, 'cancel_invoice', { payment_hash: paymentHash }, z.unknown()))
    } catch (e) {
      if (e instanceof GatewayError && e.code === 'unknown') throw new GatewayError('cancel_unsupported', e.detail)
      throw e
    }
  },

  async cancelInvoice(payeeId: string, paymentHash: Hex32): Promise<{ status: InvoiceStatus }> {
    const status = await gateway.invoiceStatus(payeeId, paymentHash)
    if (status !== 'Open') return { status }
    const a = await account(payeeId)
    await serial(a.nodeRef, () => call(a, 'cancel_invoice', { payment_hash: paymentHash }, z.unknown())).catch(() => undefined)
    return { status: await gateway.invoiceStatus(payeeId, paymentHash) }
  },
}

function feeOptions(kind: PaymentKind): Record<string, string> {
  const c = config()
  const timeout = toHex(BigInt(c.TICK_PAYMENT_TIMEOUT_SECONDS))
  switch (kind) {
    case 'tick': return { max_fee_rate: toHex(BigInt(c.STUDENT_MAX_FEE_RATE)), timeout }
    // Held deposits stay incomplete until settled, so no short timeout (Fiber design E.3).
    case 'deposit': return { max_fee_rate: toHex(BigInt(c.STUDENT_MAX_FEE_RATE)), tlc_expiry_limit: toHex(BigInt(c.TLC_EXPIRY_LIMIT_MS)) }
    case 'transfer':
    case 'hub_refill': return { max_fee_amount: '0x0', timeout }
  }
}

async function accountByPubkey(pubkey: string): Promise<AccountInfo | null> {
  const [row] = await db().select({ id: paymentAccounts.id }).from(paymentAccounts).where(eq(paymentAccounts.pubkey, pubkey))
  return row ? accountInfo(row.id) : null
}

export { GatewayError, FiberRpcError }
