import { FiberRpcError, FiberUnavailableError } from './rpc.ts'

export type GatewayErrorCode =
  | 'method_not_allowed' | 'payee_mismatch' | 'amount_mismatch' | 'currency_mismatch'
  | 'over_cap' | 'precondition_failed' | 'route_not_found' | 'insufficient_balance'
  | 'invoice_expired_or_unknown' | 'node_unreachable' | 'rate_limited' | 'version_mismatch'
  | 'timeout' | 'cancel_unsupported' | 'not_demo_account' | 'not_ready' | 'unknown'

const PLAIN: Record<GatewayErrorCode, string> = {
  method_not_allowed: 'Something went wrong with this payment',
  payee_mismatch: 'Something went wrong with this payment',
  amount_mismatch: 'Something went wrong with this payment',
  currency_mismatch: 'Something went wrong with this payment',
  over_cap: 'This payment would go over the limit',
  precondition_failed: 'The session is not running',
  route_not_found: 'We could not reach the other payment account yet',
  insufficient_balance: 'There is not enough money in the account',
  invoice_expired_or_unknown: 'This payment request expired',
  node_unreachable: 'We could not reach the payment account',
  rate_limited: 'Payments are busy, trying again',
  version_mismatch: 'The payment account needs an update',
  timeout: 'This payment is taking too long',
  cancel_unsupported: 'Something went wrong with this payment',
  not_demo_account: 'This is only for demo accounts',
  not_ready: 'The payment account is not ready',
  unknown: 'Something went wrong with this payment',
}
const RETRYABLE = new Set<GatewayErrorCode>(['route_not_found', 'invoice_expired_or_unknown', 'node_unreachable', 'rate_limited', 'timeout'])

export class GatewayError extends Error {
  readonly code: GatewayErrorCode
  readonly retryable: boolean
  readonly plainReason: string
  readonly detail: string | undefined
  constructor(code: GatewayErrorCode, detail?: string) {
    super(`${code}${detail ? `: ${detail}` : ''}`)
    this.code = code
    this.retryable = RETRYABLE.has(code)
    this.plainReason = PLAIN[code]
    this.detail = detail
  }
}

/** Map a Fiber failure text (RPC error message or a payment's failed_error) to a gateway code. */
export function classifyFailure(text: string | null | undefined): GatewayErrorCode {
  const t = text ?? ''
  if (/build route|no path|route/i.test(t)) return 'route_not_found'
  if (/insufficient|not enough|capacity|balance/i.test(t)) return 'insufficient_balance'
  if (/IncorrectOrUnknownPaymentDetails|expired|unknown payment/i.test(t)) return 'invoice_expired_or_unknown'
  if (/timeout|timed out/i.test(t)) return 'timeout'
  return 'unknown'
}

export function toGatewayError(err: unknown): GatewayError {
  if (err instanceof GatewayError) return err
  if (err instanceof FiberUnavailableError) {
    return new GatewayError(err.reason === 'rate_limited' ? 'rate_limited' : err.reason === 'version_mismatch' ? 'version_mismatch' : err.reason === 'timeout' ? 'timeout' : 'node_unreachable')
  }
  if (err instanceof FiberRpcError) return new GatewayError(classifyFailure(err.message), err.message.slice(0, 200))
  if (err instanceof TypeError && /not allowed/.test(err.message)) return new GatewayError('method_not_allowed')
  return new GatewayError('unknown', String((err as Error)?.message ?? err).slice(0, 200))
}
