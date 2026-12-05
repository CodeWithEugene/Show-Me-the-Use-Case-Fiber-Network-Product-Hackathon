// Authenticated encryption for secrets at rest (deposit preimages), with key versions (001 FR-012).
import { createCipheriv, createDecipheriv, randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto'

let keys: Map<number, Buffer> = new Map()
let current = 1

export function setEncryptionKeys(currentHex: string, version: number, previousHex?: string): void {
  keys = new Map([[version, Buffer.from(currentHex, 'hex')]])
  if (previousHex) keys.set(version - 1, Buffer.from(previousHex, 'hex'))
  current = version
}

/** Layout: version (1 byte) | nonce (12) | ciphertext | tag (16). The AAD binds the secret to its row id. */
export function sealSecret(plain: Buffer, aad: string): Buffer {
  const key = keys.get(current)
  if (!key) throw new Error('encryption key not set')
  const nonce = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key, nonce)
  c.setAAD(Buffer.from(aad))
  const body = Buffer.concat([c.update(plain), c.final()])
  return Buffer.concat([Buffer.from([current]), nonce, body, c.getAuthTag()])
}

export function openSecret(sealed: Buffer, aad: string): Buffer {
  const key = keys.get(sealed[0]!)
  if (!key) throw new Error('unknown key version')
  const d = createDecipheriv('aes-256-gcm', key, sealed.subarray(1, 13))
  d.setAAD(Buffer.from(aad))
  d.setAuthTag(sealed.subarray(sealed.length - 16))
  return Buffer.concat([d.update(sealed.subarray(13, sealed.length - 16)), d.final()])
}

export const sha256 = (b: Buffer | string): Buffer => createHash('sha256').update(b).digest()
export const hmac = (key: string, msg: string): Buffer => createHmac('sha256', key).update(msg).digest()
export const safeEqual = (a: Buffer, b: Buffer): boolean => a.length === b.length && timingSafeEqual(a, b)
