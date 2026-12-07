# Contract: Money and time

## Money on the wire

```json
{ "amount": "2500000000", "currency": "CKB" }
```

* Integer shannons as a canonical decimal string matching `^(0|[1-9][0-9]{0,18})$` and at most `9223372036854775807`.
* JSON numbers, signs, decimals, exponents, whitespace and leading zeros are rejected with `invalid_request` and code `amount_invalid`.
* `currency` is `CKB` on testnet (Fiber invoices use currency `Fibt`, which never appears in Dakika's API) and `RUSD` when stablecoin channels exist.
* Field names for money end in `_amount` or are named `amount`, `fee`, `total_*`.

## Server interface (`server/src/shared/money.ts`, exported to the client)

```ts
export type Shannons = bigint & { readonly __unit: 'shannon' }
export type Currency = 'CKB' | 'RUSD'
export const SHANNONS_PER_CKB = 100_000_000n

export function shannons(value: bigint): Shannons             // throws if negative or above max
export function parseShannons(value: unknown, param?: string): Shannons // strict decimal string
export function formatShannons(value: Shannons): string        // canonical decimal string
export const shannonsSchema: z.ZodType<Shannons>               // string in, bigint out
export const moneySchema: z.ZodType<{ amount: Shannons; currency: Currency }>

export function add(...values: Shannons[]): Shannons
export function sub(a: Shannons, b: Shannons): Shannons        // throws AppError internal if result < 0
export function min(a: Shannons, b: Shannons): Shannons
export function max(a: Shannons, b: Shannons): Shannons
export function cmp(a: Shannons, b: Shannons): -1 | 0 | 1
export function mulInt(a: Shannons, n: bigint | number): Shannons // n must be a non negative safe integer
export function feeFromPpm(amount: Shannons, ppm: bigint): Shannons // ceil(amount * ppm / 1_000_000)
export function ckbToShannons(ckb: string): Shannons           // "25" or "0.5", at most 8 fraction digits
export function shannonsToCkbString(value: Shannons): string   // exact, trailing zeros trimmed
```

Rules.

* No function accepts or returns a JavaScript `number` for an amount.
* `feeFromPpm(2_500_000_000n, 25_000n)` is `62_500_000n` (2.5 percent of 25 CKB is 0.625 CKB). Rounding is always up.
* Hex conversion for Fiber is not here. It lives in `server/src/fiber/hex.ts` (`toHex(Shannons): string`, `fromHex(string): Shannons`, strict `0x` lower case, no leading zeros except `0x0`).

## Display formatter (owned by 006, exported by 001)

DR-010 and constitution principle II. Conversion from shannons to display money happens in exactly one formatter. 006 owns its content (rates, rounding, currencies, `toDisplay` and `fromDisplay` signatures). 001 provides the slot and the export path so the browser and server rendered documents share it.

* Source file `server/src/shared/money-display.ts`, written by 006, re-exported from `server/src/shared/index.ts` and therefore from `@dakika/server/shared`.
* `client/lib/money.ts` is a thin client wrapper. It reads the rates from 006's `GET /app/money/rates`, passes them to the shared formatter, and adds nothing else. It is the only client module that turns shannons into display money.
* Server rendered documents (010 emails, 009 printable receipts) import the same formatter from `server/src/shared`.
* Rates are decimal strings from configuration (`DEMO_USD_PER_CKB`, `DEMO_KES_PER_USD` in `docs/specs/constants.md`), labelled as a demo rate by the caller (F07).
* Lint forbids `Number(` and `parseFloat` on values typed `Shannons` in both packages.

## Time on the wire

* Instants are UTC ISO 8601 with milliseconds and `Z`, for example `"2026-12-10T07:30:00.000Z"`. Field names end in `_at`.
* Durations are integers with the unit in the name, for example `tick_seconds`, `grace_minutes`, `expiry_ms`.
* Calendar dates without a time (statements) are `YYYY-MM-DD` with an explicit `time_zone` field when they depend on one.

## Server time interface (`server/src/shared/time.ts`)

```ts
export interface Clock { now(): Date }
export const systemClock: Clock
export function fixedClock(at: Date | string): Clock & { advance(ms: number): void } // tests only
export function toIso(d: Date): string
export const instantSchema: z.ZodType<Date> // ISO string with Z in, Date out
```

Services that depend on time take a `Clock` in their constructor or factory. Browser supplied timestamps are never used for billing or deadlines.

## Client time interface (`client/lib/time.ts`)

```ts
export function formatInstant(iso: string, opts: { locale: string; timeZone?: string; style: 'time' | 'datetime' | 'date' }): string
export function formatRelative(iso: string, nowIso: string, locale: string): string // "in 5 minutes"
export function viewerTimeZone(): string // Intl.DateTimeFormat().resolvedOptions().timeZone
```

Times that matter for bookings show the zone name next to the time (for example "10:30 (Nairobi)").
