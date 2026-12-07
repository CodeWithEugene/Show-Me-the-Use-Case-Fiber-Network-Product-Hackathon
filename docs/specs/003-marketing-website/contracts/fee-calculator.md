# Contract: Fee calculator

File `client/lib/fee-calculator.ts`, pure, no I/O. Used by `client/components/marketing/fee-calculator.tsx` (compact on home and How it works, full on Pricing) and by the For tutors earnings example. Data shapes are `FeeInput` and `FeeResult` in [../data-model.md](../data-model.md).

```ts
export type Currency = "USD" | "KES";
export function parseRate(input: string, currency: Currency): { ok: true; minor: bigint } | { ok: false; reason: "empty" | "not_a_number" | "too_small" | "too_large" | "too_many_decimals" };
export function calculateFees(input: { hourlyRateMinor: bigint; currency: Currency }): FeeResult;
export function formatMinor(minor: bigint, currency: Currency, locale: string): string; // Intl.NumberFormat on a decimal string, never Number on money
```

## Rules

* Constants by name from `docs/specs/constants.md` (DR-014) through the client constants module (001), mirroring `server/src/config.ts`. `HUB_FEE_PPM`, `DEPOSIT_MINUTES`, `TESTNET_RATE_MAX_USD_PER_MINUTE`.
* Rounding is half up to one minor unit (cent) at each derived figure. Division uses `(a * 2n + b) / (2n * b)` style integer arithmetic.
* `parseRate` accepts digits with optional group separators (comma, space, narrow no break space) and at most two decimals, strips a leading currency symbol or code, rejects negatives, and enforces 1 minor unit to 1,000.00 USD or 150,000.00 KES.
* Changing currency resets to that currency's default example (15 USD, 1,950 KES). Values are never converted between currencies.
* Comparison basis points are claims in `client/content/site/claims.ts` (`preply-commission-range` 3300 and 1800, `paypal-mpesa-conversion` 300, `cash-out-estimate` 100).
* `aboveTestnetCap` is true only for USD when `perMinuteMinor` exceeds `TESTNET_RATE_MAX_USD_PER_MINUTE` in cents.
* Results are labelled as an estimate per hour, because real sessions bill each minute separately.

## Test vectors (`client/lib/fee-calculator.test.ts`)

| # | Currency | Hourly | Per minute | Fee per hour | Student pays | Tutor receives | Deposit | Preply 33 / 18 | PayPal to M-Pesa | Above cap |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | USD | 15.00 | 0.25 | 0.38 | 15.38 | 15.00 | 2.50 | 10.05 / 12.30 | 14.55 | no |
| 2 | KES | 1,950.00 | 32.50 | 48.75 | 1,998.75 | 1,950.00 | 325.00 | 1,306.50 / 1,599.00 | 1,891.50 | n/a |
| 3 | USD | 30.00 | 0.50 | 0.75 | 30.75 | 30.00 | 5.00 | 20.10 / 24.60 | 29.10 | no (equal to cap) |
| 4 | USD | 31.00 | 0.52 | 0.78 | 31.78 | 31.00 | 5.20 | 20.77 / 25.42 | 30.07 | yes |
| 5 | USD | 10.00 | 0.17 | 0.25 | 10.25 | 10.00 | 1.70 | 6.70 / 8.20 | 9.70 | no |
| 6 | KES | 1,000.00 | 16.67 | 25.00 | 1,025.00 | 1,000.00 | 166.70 | 670.00 / 820.00 | 970.00 | n/a |
| 7 | USD | 0.01 | 0.00 | 0.00 | 0.01 | 0.01 | 0.00 | 0.01 / 0.01 | 0.01 | no |

Vectors 3 to 7 assume `TESTNET_RATE_MAX_USD_PER_MINUTE` is 0.50 and `DEPOSIT_MINUTES` is 10 as today. If a constant changes, the test derives expectations from the constant and these rows are regenerated.

Parsing vectors. `"1,950"` KES gives 195000. `"1 950.5"` gives 195050. `"$15"` gives 1500. `"15.555"` gives `too_many_decimals`. `""` gives `empty`. `"-5"` gives `not_a_number`. `"0"` gives `too_small`. `"1000.01"` USD gives `too_large`.

## UI behaviour

* Form with a `MoneyInput` (label "Your rate per hour", hint "For example 15 or 1,950") and a currency `RadioGroup` (USD, KES).
* Results in an `<output>` region. The client announces "{per minute} a minute. You receive {tutor} an hour." through 002's polite announcer 600 ms after typing stops.
* Invalid input shows 002's field error after the field loses focus and keeps the last valid results.
* Server render shows vector 1 (USD 15). On hydration the initial currency follows DR-010 for anonymous visitors, KES (vector 2) when `Intl.DateTimeFormat().resolvedOptions().timeZone` is `Africa/Nairobi`, USD otherwise. The results region reserves its height so the switch adds no layout shift.
* No analytics event is sent from the calculator until 015 adds one to its taxonomy.
