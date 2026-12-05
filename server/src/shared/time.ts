import { z } from 'zod'

export interface Clock { now(): Date }
export const systemClock: Clock = { now: () => new Date() }

/** Tests only. */
export function fixedClock(at: Date | string): Clock & { advance(ms: number): void; set(at: Date | string): void } {
  let t = new Date(at).getTime()
  return { now: () => new Date(t), advance: (ms) => { t += ms }, set: (d) => { t = new Date(d).getTime() } }
}

export const toIso = (d: Date): string => d.toISOString()
export const instantSchema = z.iso.datetime().transform((s) => new Date(s))
