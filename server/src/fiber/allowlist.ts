export const ALLOWED_METHODS = [
  'node_info', 'list_peers', 'connect_peer', 'disconnect_peer',
  'open_channel', 'accept_channel', 'list_channels', 'update_channel', 'shutdown_channel', 'abandon_channel',
  'new_invoice', 'parse_invoice', 'get_invoice', 'settle_invoice', 'cancel_invoice',
  'send_payment', 'get_payment',
] as const
export type AllowedMethod = (typeof ALLOWED_METHODS)[number]

const ALLOWED = new Set<string>(ALLOWED_METHODS)
export const isAllowedMethod = (m: string): m is AllowedMethod => ALLOWED.has(m)
