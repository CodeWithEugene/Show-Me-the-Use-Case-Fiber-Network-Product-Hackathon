// Copy for the optional "pay the deposit from your own Fiber node" path. It is for people who run fnn,
// so it names Fiber terms on purpose, which is why it lives here and not in app/ (see scripts/check-words.ts).
export const OWN_NODE = {
  choice: 'Pay the deposit from my own Fiber node.',
  choiceHint: 'For people who run fnn. Dakika never holds this money, Fiber keeps it locked until the lesson decides who gets it.',
  title: 'Pay the deposit from your own node',
  body: (by: string | null) => `Pay this hold invoice from your Fiber testnet node${by ? ` before ${by}` : ''}. Your payment stays locked in the channel until the lesson resolves it, so Dakika never holds this money. The booking confirms itself as soon as the payment arrives.`,
  command: (hub: string | null, invoice: string) => `node own-node-pay.mjs http://127.0.0.1:8227 \\\n  '${hub ?? 'ask us for the hub address'}' \\\n  '${invoice}'`,
  scriptName: 'own-node-pay.mjs',
  scriptUrl: 'https://github.com/CodeWithEugene/Show-Me-the-Use-Case-Fiber-Network-Product-Hackathon/blob/main/server/infra/fiber/own-node-pay.mjs',
  scriptHint: 'It connects to the Dakika hub, opens a channel your node funds, and pays. Or do the same by hand with connect_peer, open_channel and send_payment.',
}
