// Display formatting for integer shannon amounts. Display only: money logic stays on the server.
export interface Rates { usd_per_ckb: string; kes_per_usd: string; label: string; network: string }
export type DisplayCurrency = 'USD' | 'KES' | 'CKB'

const MICRO = 1_000_000n
const SHANNONS_PER_CKB = 100_000_000n

/** "0.01" -> 10000n (the decimal scaled by 1e6). */
export function scaled(decimal: string): bigint {
  const [whole = '0', frac = ''] = decimal.trim().split('.')
  return BigInt(whole) * MICRO + BigInt((frac + '000000').slice(0, 6))
}

/** Amount in millionths of the display currency. */
export function toMicro(shannons: bigint, currency: DisplayCurrency, rates: Rates): bigint {
  if (currency === 'CKB') return (shannons * MICRO) / SHANNONS_PER_CKB
  const usd = (shannons * scaled(rates.usd_per_ckb)) / SHANNONS_PER_CKB
  return currency === 'USD' ? usd : (usd * scaled(rates.kes_per_usd)) / MICRO
}

export function formatMoney(amount: string | bigint, currency: DisplayCurrency, rates: Rates): string {
  const micro = toMicro(BigInt(amount), currency, rates)
  const abs = micro < 0n ? -micro : micro
  // Sub-cent amounts (fees) keep up to four decimals so they never show as zero.
  const digits = abs !== 0n && abs < 10_000n ? 4 : 2
  const n = Number(micro) / 1e6
  if (currency === 'CKB') return `${new Intl.NumberFormat('en', { maximumFractionDigits: 4 }).format(n)} CKB`
  return new Intl.NumberFormat('en', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: digits }).format(n)
}

/** Parse a display amount typed by the user back to shannons, rounded down. */
export function toShannons(input: string, currency: DisplayCurrency, rates: Rates): bigint | null {
  if (!/^\d+(\.\d{0,6})?$/.test(input.trim())) return null
  const micro = scaled(input)
  if (currency === 'CKB') return (micro * SHANNONS_PER_CKB) / MICRO
  const usdMicro = currency === 'USD' ? micro : (micro * MICRO) / scaled(rates.kes_per_usd)
  return (usdMicro * SHANNONS_PER_CKB) / scaled(rates.usd_per_ckb)
}
