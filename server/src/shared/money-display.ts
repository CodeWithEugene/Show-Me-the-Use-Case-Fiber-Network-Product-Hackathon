// The single display formatter (DR-010, owned by 006). Shannons to USD or KES with the labelled demo rate.
import type { Shannons } from './money.ts'

export type DisplayCurrency = 'USD' | 'KES'
export interface DemoRates { usdPerCkb: string; kesPerUsd: string }

// Decimal string to a scaled integer fraction: "0.01" -> { num: 1n, den: 100n }.
function ratio(s: string): { num: bigint; den: bigint } {
  const [w, f = ''] = s.split('.')
  const den = 10n ** BigInt(f.length)
  return { num: BigInt(w!) * den + BigInt(f || '0'), den }
}

// Round half up of a non negative rational.
const roundHalfUp = (num: bigint, den: bigint) => (num * 2n + den) / (den * 2n)

/** Minor units (cents) of the display currency. */
export function toDisplay(amount: Shannons, currency: DisplayCurrency, rates: DemoRates): { minor: bigint; currency: DisplayCurrency } {
  const usd = ratio(rates.usdPerCkb)
  let num = amount * usd.num * 100n
  let den = 100_000_000n * usd.den
  if (currency === 'KES') {
    const kes = ratio(rates.kesPerUsd)
    num *= kes.num
    den *= kes.den
  }
  return { minor: roundHalfUp(num, den), currency }
}

/** Minor units back to shannons. The cap input uses 'down' so a cap never exceeds what was typed. */
export function fromDisplay(minor: bigint, currency: DisplayCurrency, rates: DemoRates, rounding: 'half_up' | 'down'): Shannons {
  const usd = ratio(rates.usdPerCkb)
  let num = minor * 100_000_000n * usd.den
  let den = 100n * usd.num
  if (currency === 'KES') {
    const kes = ratio(rates.kesPerUsd)
    num *= kes.den
    den *= kes.num
  }
  return rounding === 'down' ? num / den : roundHalfUp(num, den)
}

export function formatMinor(minor: bigint, currency: DisplayCurrency, locale = 'en'): string {
  const whole = minor / 100n
  const cents = (minor % 100n).toString().padStart(2, '0')
  const grouped = new Intl.NumberFormat(locale).format(whole)
  return currency === 'USD' ? `$${grouped}.${cents}` : `KES ${grouped}.${cents}`
}

export function formatMoney(amount: Shannons, opts: { display: DisplayCurrency; rates: DemoRates; locale?: string; perMinute?: boolean }): string {
  const text = formatMinor(toDisplay(amount, opts.display, opts.rates).minor, opts.display, opts.locale)
  return opts.perMinute ? `${text} a minute` : text
}

export function defaultDisplayCurrency(input: { role: 'tutor' | 'student' | null; timeZone: string | null }): DisplayCurrency {
  if (input.role === 'tutor') return 'KES'
  if (input.role === 'student') return 'USD'
  return input.timeZone === 'Africa/Nairobi' ? 'KES' : 'USD'
}
