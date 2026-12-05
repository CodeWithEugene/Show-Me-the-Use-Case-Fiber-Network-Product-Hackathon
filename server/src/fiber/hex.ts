// The only place bigint and Fiber hex strings convert (constitution II).
const HEX = /^0x(0|[1-9a-f][0-9a-f]*)$/

export function toHex(value: bigint): `0x${string}` {
  if (value < 0n) throw new RangeError('negative value')
  return `0x${value.toString(16)}`
}

export function fromHex(value: string): bigint {
  if (!HEX.test(value)) throw new RangeError(`not a canonical hex quantity`)
  return BigInt(value)
}
