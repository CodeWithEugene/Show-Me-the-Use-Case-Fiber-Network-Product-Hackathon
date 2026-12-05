import { config } from '../config.ts'
import { fromDisplay, type DemoRates } from '../shared/money-display.ts'

export const demoRates = (): DemoRates => ({ usdPerCkb: config().DEMO_USD_PER_CKB, kesPerUsd: config().DEMO_KES_PER_USD })

/** USD decimal string (for example "0.25") to shannons at the demo rate. */
export function usdToShannons(usd: string): bigint {
  const [w, f = ''] = usd.split('.')
  const cents = BigInt(w!) * 100n + BigInt((f + '00').slice(0, 2))
  return fromDisplay(cents, 'USD', demoRates(), 'half_up')
}

export function rateBounds(): { min: bigint; max: bigint } {
  return { min: usdToShannons(config().TESTNET_RATE_MIN_USD_PER_MINUTE), max: usdToShannons(config().TESTNET_RATE_MAX_USD_PER_MINUTE) }
}

export const ckb = (n: number): bigint => BigInt(n) * 100_000_000n
