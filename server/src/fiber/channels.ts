// Channel operations used only inside 006 (wallet module).
import { z } from 'zod'
import { rpcCall } from './rpc.ts'
import { toHex, fromHex } from './hex.ts'
import { serial } from './queue.ts'
import { toGatewayError } from './errors.ts'
import { nodeOf, type AccountInfo } from './accounts.ts'

const hex = z.string().transform((s) => fromHex(s))
export const channelShape = z.object({
  channel_id: z.string(),
  pubkey: z.string(),
  is_public: z.boolean(),
  state: z.object({ state_name: z.string() }).passthrough(),
  local_balance: hex,
  remote_balance: hex,
  offered_tlc_balance: hex,
  received_tlc_balance: hex,
  tlc_fee_proportional_millionths: hex.nullish(),
}).passthrough()
export type FiberChannel = z.infer<typeof channelShape>

async function run<T>(fn: () => Promise<T>): Promise<T> {
  try { return await fn() } catch (e) { throw toGatewayError(e) }
}

export const listChannels = (a: AccountInfo, peerPubkey?: string) =>
  run(() => rpcCall(nodeOf(a), 'list_channels', [peerPubkey ? { pubkey: peerPubkey } : {}], z.object({ channels: z.array(channelShape) }))).then((r) => r.channels)

export const listPeers = (a: AccountInfo) =>
  run(() => rpcCall(nodeOf(a), 'list_peers', [], z.object({ peers: z.array(z.object({ pubkey: z.string() }).passthrough()) }))).then((r) => r.peers.map((p) => p.pubkey))

export const connectPeer = (a: AccountInfo, address: string) =>
  run(() => rpcCall(nodeOf(a), 'connect_peer', [{ address }], z.unknown()))

export const openChannel = (a: AccountInfo, args: { pubkey: string; fundingAmount: bigint; isPublic: boolean; feePpm?: number }) =>
  run(() => serial(a.nodeRef, () => rpcCall(nodeOf(a), 'open_channel', [{
    pubkey: args.pubkey, funding_amount: toHex(args.fundingAmount), public: args.isPublic,
    ...(args.feePpm !== undefined ? { tlc_fee_proportional_millionths: toHex(BigInt(args.feePpm)) } : {}),
  }], z.object({ temporary_channel_id: z.string() })))).then((r) => r.temporary_channel_id)

export const updateChannelFee = (a: AccountInfo, channelId: string, feePpm: number) =>
  run(() => serial(a.nodeRef, () => rpcCall(nodeOf(a), 'update_channel', [{ channel_id: channelId, tlc_fee_proportional_millionths: toHex(BigInt(feePpm)) }], z.unknown())))
