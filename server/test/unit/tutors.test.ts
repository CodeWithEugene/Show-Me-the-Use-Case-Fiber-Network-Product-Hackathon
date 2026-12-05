import { describe, it, expect } from 'vitest'
import { slugFromName, slugCheck, validAvailability, validName, validBio } from '../../src/tutors/validate.ts'

describe('tutor validation', () => {
  it('builds slugs from names', () => {
    expect(slugFromName('Amina K.')).toBe('amina-k')
    expect(slugFromName('Zoë Wanjirũ')).toBe('zoe-wanjiru')
    expect(slugFromName('😀')).toMatch(/^tutor-[a-z0-9]{6}$/)
    expect(slugFromName('Admin')).toMatch(/^tutor-/)
  })
  it('checks slug format and reserved words', () => {
    expect(slugCheck('amina-maths')).toBeNull()
    expect(slugCheck('ab')).toBe('invalid_format')
    expect(slugCheck('a--b')).toBe('invalid_format')
    expect(slugCheck('wallet')).toBe('reserved')
  })
  it('rejects overlapping availability', () => {
    const days = { mon: [['07:00', '12:00'], ['11:00', '13:00']], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] }
    expect(() => validAvailability({ days })).toThrow()
    days.mon = [['07:00', '12:00'], ['12:00', '13:00']]
    expect(validAvailability({ days }).days.mon).toHaveLength(2)
  })
  it('rejects bad names and linked bios', () => {
    expect(() => validName('1')).toThrow()
    expect(() => validName('Dakika Support')).toThrow()
    expect(validName('  Amina K. ')).toBe('Amina K.')
    expect(() => validBio('see www.example.com')).toThrow()
  })
})

describe('initials', async () => {
  const { initials } = await import('../../src/tutors/service.ts')
  it('skips punctuation and handles empty names', () => {
    expect(initials('Amina (demo tutor)')).toBe('AD')
    expect(initials('Amina K.')).toBe('AK')
    expect(initials('  ')).toBe('?')
  })
})
