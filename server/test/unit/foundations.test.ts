import { describe, it, expect } from 'vitest'
import { feeFromPpm, parseShannons, ckbToShannons, shannonsToCkbString, sub } from '../../src/shared/money.ts'
import { toDisplay, fromDisplay, formatMoney, defaultDisplayCurrency } from '../../src/shared/money-display.ts'
import { newId, isId, parseId, ID_PREFIXES } from '../../src/shared/ids.ts'
import { toHex, fromHex } from '../../src/fiber/hex.ts'
import { setEncryptionKeys, sealSecret, openSecret } from '../../src/platform/crypto.ts'
import { parseConfig } from '../../src/config.ts'
import { isAllowedMethod } from '../../src/fiber/allowlist.ts'

const rates = { usdPerCkb: '0.01', kesPerUsd: '129.25' }
const rand64 = () => BigInt.asUintN(64, BigInt(Math.floor(Math.random() * 2 ** 53)) * 2048n + BigInt(Math.floor(Math.random() * 2048)))

describe('money', () => {
  it('rounds fees up', () => {
    expect(feeFromPpm(2_500_000_000n, 25_000n)).toBe(62_500_000n)
    expect(feeFromPpm(1n, 25_000n)).toBe(1n)
    expect(feeFromPpm(0n, 25_000n)).toBe(0n)
  })
  it('parses only canonical decimal strings', () => {
    expect(parseShannons('2500000000')).toBe(2_500_000_000n)
    for (const bad of ['01', '-1', '1.5', '1e3', ' 1', 2500, '9223372036854775808']) expect(() => parseShannons(bad)).toThrow()
  })
  it('converts CKB exactly', () => {
    expect(ckbToShannons('25')).toBe(2_500_000_000n)
    expect(ckbToShannons('0.5')).toBe(50_000_000n)
    expect(shannonsToCkbString(62_500_000n)).toBe('0.625')
    expect(() => sub(1n, 2n)).toThrow()
  })
})

describe('display formatter', () => {
  it('matches the worked example, $0.25 a minute is 25 CKB', () => {
    expect(toDisplay(2_500_000_000n, 'USD', rates).minor).toBe(25n)
    expect(formatMoney(2_500_000_000n, { display: 'USD', rates, perMinute: true })).toBe('$0.25 a minute')
    expect(toDisplay(2_500_000_000n, 'KES', rates).minor).toBe(3231n) // 0.25 * 129.25 = 32.3125
  })
  it('round trips display to shannons', () => {
    expect(fromDisplay(1500n, 'USD', rates, 'down')).toBe(150_000_000_000n)
    for (let i = 0; i < 200; i++) {
      const minor = BigInt(Math.floor(Math.random() * 1e7))
      expect(toDisplay(fromDisplay(minor, 'USD', rates, 'half_up'), 'USD', rates).minor).toBe(minor)
    }
  })
  it('defaults currency by role and zone (DR-010)', () => {
    expect(defaultDisplayCurrency({ role: 'tutor', timeZone: null })).toBe('KES')
    expect(defaultDisplayCurrency({ role: null, timeZone: 'Africa/Nairobi' })).toBe('KES')
    expect(defaultDisplayCurrency({ role: null, timeZone: 'Europe/London' })).toBe('USD')
  })
})

describe('ids', () => {
  it('has 22 random characters after a registered prefix', () => {
    const id = newId('ses')
    expect(id).toMatch(/^ses_[0-9A-Za-z]{22}$/)
    expect(isId('ses', id)).toBe(true)
    expect(isId('usr', id)).toBe(false)
    expect(() => parseId('usr', 'usr_short')).toThrow()
  })
  it('keeps prefixes short and unique', () => {
    for (const p of Object.keys(ID_PREFIXES)) expect(p).toMatch(/^[a-z]{2,4}$/)
  })
})

describe('fiber hex', () => {
  it('round trips random values to 2^64 - 1', () => {
    expect(toHex(2_500_000_000n)).toBe('0x9502f900')
    expect(toHex(25_000_000_000n)).toBe('0x5d21dba00')
    expect(toHex(0n)).toBe('0x0')
    for (let i = 0; i < 500; i++) { const v = rand64(); expect(fromHex(toHex(v))).toBe(v) }
    expect(fromHex(toHex(2n ** 64n - 1n))).toBe(2n ** 64n - 1n)
  })
  it('rejects non canonical hex', () => {
    for (const bad of ['0xABC', 'abc', '0x01', '0x', '-0x1']) expect(() => fromHex(bad)).toThrow()
  })
  it('refuses methods outside the allow list', () => {
    expect(isAllowedMethod('send_payment')).toBe(true)
    expect(isAllowedMethod('backup')).toBe(false)
  })
})

describe('secret encryption', () => {
  const k1 = 'a'.repeat(64), k2 = 'b'.repeat(64)
  it('detects tampering and wrong row binding', () => {
    setEncryptionKeys(k1, 1)
    const sealed = sealSecret(Buffer.from('preimage'), 'dep_1')
    expect(openSecret(sealed, 'dep_1').toString()).toBe('preimage')
    expect(() => openSecret(sealed, 'dep_2')).toThrow()
    const bad = Buffer.from(sealed); bad[20]! ^= 1
    expect(() => openSecret(bad, 'dep_1')).toThrow()
  })
  it('opens secrets sealed with the previous key during rotation', () => {
    setEncryptionKeys(k1, 1)
    const old = sealSecret(Buffer.from('x'), 'a')
    setEncryptionKeys(k2, 2, k1)
    expect(openSecret(old, 'a').toString()).toBe('x')
  })
})

describe('config', () => {
  const base = { DATABASE_URL: 'postgres://x', SESSION_SECRET: 'c'.repeat(64), APP_ENCRYPTION_KEY: 'd'.repeat(64), DEMO_SIGNIN_CODE: '424242' }
  it('accepts local defaults', () => expect(parseConfig(base).config?.TICK_SECONDS).toBe(60))
  it('refuses retired names', () => expect(parseConfig({ ...base, LATE_CANCEL_HOURS: '2' }).problems[0]).toMatch(/retired, use LATE_CANCEL_WINDOW_HOURS/))
  it('pins fnn 0.10.1 on testnet and refuses local only settings', () => {
    const p = parseConfig({ ...base, DAKIKA_ENV: 'testnet', FIBER_VERSION: '0.9.0-rc7', NODE_PROVIDER: 'forge', EMAIL_TRANSPORT: 'file' }).problems.join('\n')
    expect(p).toMatch(/FIBER_VERSION must be 0.10.1/)
    expect(p).toMatch(/forge is local only/)
    expect(p).toMatch(/file is local only/)
  })
  it('locks mainnet', () => expect(parseConfig({ ...base, DAKIKA_ENV: 'mainnet' }).problems.join()).toMatch(/locked/))
})
