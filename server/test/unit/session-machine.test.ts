import { describe, it, expect } from 'vitest'
import { transition, defaultCap, minimumCap, minutesLeft, nextBoundary, type Snapshot } from '../../src/sessions/machine.ts'

const s = (state: Snapshot['state'], pauseReason: Snapshot['pauseReason'] = null, started = false): Snapshot => ({ state, pauseReason, started })

describe('session state machine', () => {
  it('runs the happy path', () => {
    expect(transition(s('created'), { type: 'start_requested' })).toMatchObject({ state: 'preflight', preflight: true })
    expect(transition(s('preflight'), { type: 'preflight_passed' })).toMatchObject({ state: 'running', emit: 'session.started' })
    expect(transition(s('preflight', null, true), { type: 'preflight_passed' })).toMatchObject({ emit: 'session.resumed' })
  })
  it('sends a failed first preflight back to created, a later one to paused', () => {
    expect(transition(s('preflight'), { type: 'preflight_failed', code: 'x' })).toMatchObject({ state: 'created' })
    expect(transition(s('preflight', null, true), { type: 'preflight_failed', code: 'x' })).toMatchObject({ state: 'paused', pauseReason: 'preflight_failed', emit: 'session.paused' })
  })
  it('only resolves pauses by the matching cause', () => {
    expect(transition(s('paused', 'cap_reached', true), { type: 'presence_restored' })).toBeNull()
    expect(transition(s('paused', 'presence_lost', true), { type: 'presence_restored' })).toMatchObject({ state: 'preflight' })
    expect(transition(s('paused', 'low_balance', true), { type: 'resume_requested' })).toBeNull()
    expect(transition(s('paused', 'payment_failed', true), { type: 'resume_requested' })).toMatchObject({ state: 'preflight' })
    expect(transition(s('paused', 'cap_reached', true), { type: 'cap_declined' })).toMatchObject({ state: 'ended', endReason: 'cap_declined' })
  })
  it('rejects ticks of invalid events and keeps ended idempotent', () => {
    expect(transition(s('created'), { type: 'pause', reason: 'presence_lost' })).toBeNull()
    expect(transition(s('ended'), { type: 'end', reason: 'ended_by_tutor' })).toMatchObject({ noop: true })
    expect(transition(s('running', null, true), { type: 'end', reason: 'ended_by_student' })).toMatchObject({ state: 'ended', endReason: 'ended_by_student' })
  })
  it('computes caps, minutes left and boundaries', () => {
    expect(defaultCap(2_500_000_000n, 60, 25000)).toBe(153_750_000_000n)
    expect(minimumCap(2_500_000_000n, 25000)).toBe(2_562_500_000n)
    expect(minutesLeft(10_000n, 2_000n, 3_000n, 1_000n)).toEqual({ minutes: 3, limitedBy: 'balance' })
    const t0 = new Date('2026-01-01T00:00:00Z')
    expect(nextBoundary(t0, 60, new Date('2026-01-01T00:00:59Z')).toISOString()).toBe('2026-01-01T00:01:00.000Z')
    expect(nextBoundary(t0, 60, new Date('2026-01-01T00:01:00Z')).toISOString()).toBe('2026-01-01T00:02:00.000Z')
  })
})
