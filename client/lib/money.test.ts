import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatMoney, toShannons, scaled } from './money.ts'

const rates = { usd_per_ckb: '0.01', kes_per_usd: '129.25', label: 'Demo rate', network: 'testnet' }

test('scaled parses decimals', () => {
  assert.equal(scaled('0.01'), 10000n)
  assert.equal(scaled('129.25'), 129250000n)
})

test('formats a minute at the demo rate', () => {
  assert.equal(formatMoney('2500000000', 'USD', rates), '$0.25')
  assert.equal(formatMoney('2500000000', 'KES', rates).replace(/\s/, ' '), 'KES 32.31')
  assert.equal(formatMoney('2500000000', 'CKB', rates), '25 CKB')
})

test('sub-cent fees never show as zero', () => {
  assert.equal(formatMoney('62500000', 'USD', rates), '$0.0063')
  assert.equal(formatMoney('0', 'USD', rates), '$0.00')
})

test('typed amounts round trip to shannons', () => {
  assert.equal(toShannons('5', 'USD', rates), 50000000000n)
  assert.equal(toShannons('25', 'CKB', rates), 2500000000n)
  assert.equal(toShannons('abc', 'USD', rates), null)
  assert.equal(toShannons('1.5.2', 'USD', rates), null)
})
