import { z } from 'zod'
import { AppError } from './errors.ts'

// Integer shannons, never JavaScript numbers (constitution II).
export type Shannons = bigint
export type Currency = 'CKB' | 'RUSD'
export const SHANNONS_PER_CKB = 100_000_000n
const MAX = 9223372036854775807n
const CANONICAL = /^(0|[1-9][0-9]{0,18})$/

export function shannons(value: bigint): Shannons {
  if (value < 0n || value > MAX) throw new AppError('invalid_request', 'amount_invalid')
  return value
}

export function parseShannons(value: unknown, param?: string): Shannons {
  if (typeof value !== 'string' || !CANONICAL.test(value) || BigInt(value) > MAX) {
    throw new AppError('invalid_request', 'amount_invalid', undefined, param ? { param } : undefined)
  }
  return BigInt(value)
}

export const formatShannons = (value: Shannons): string => value.toString()

export const shannonsSchema = z.string().regex(CANONICAL).refine((s) => BigInt(s) <= MAX).transform((s) => BigInt(s))
export const moneySchema = z.object({ amount: shannonsSchema, currency: z.enum(['CKB', 'RUSD']) })

export const add = (...values: Shannons[]): Shannons => values.reduce((a, b) => a + b, 0n)
export function sub(a: Shannons, b: Shannons): Shannons {
  if (b > a) throw new AppError('internal', 'internal_error', 'negative amount')
  return a - b
}
export const min = (a: Shannons, b: Shannons): Shannons => (a < b ? a : b)
export const max = (a: Shannons, b: Shannons): Shannons => (a > b ? a : b)
export const cmp = (a: Shannons, b: Shannons): -1 | 0 | 1 => (a < b ? -1 : a > b ? 1 : 0)
export function mulInt(a: Shannons, n: bigint | number): Shannons {
  if (typeof n === 'number' && (!Number.isSafeInteger(n) || n < 0)) throw new AppError('internal', 'internal_error', 'bad multiplier')
  return shannons(a * BigInt(n))
}
/** ceil(amount * ppm / 1_000_000), rounding always up. */
export const feeFromPpm = (amount: Shannons, ppm: bigint): Shannons => (amount * ppm + 999_999n) / 1_000_000n

export function ckbToShannons(ckb: string): Shannons {
  const m = /^(0|[1-9][0-9]*)(?:\.([0-9]{1,8}))?$/.exec(ckb)
  if (!m) throw new AppError('invalid_request', 'amount_invalid')
  return shannons(BigInt(m[1]!) * SHANNONS_PER_CKB + BigInt((m[2] ?? '').padEnd(8, '0')))
}

export function shannonsToCkbString(value: Shannons): string {
  const whole = value / SHANNONS_PER_CKB
  const frac = (value % SHANNONS_PER_CKB).toString().padStart(8, '0').replace(/0+$/, '')
  return frac ? `${whole}.${frac}` : whole.toString()
}
