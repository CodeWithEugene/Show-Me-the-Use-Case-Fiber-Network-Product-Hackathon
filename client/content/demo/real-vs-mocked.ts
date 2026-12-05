// Mirrors docs/5. solution/08-real-vs-mocked-and-assumptions.md (DR-047). Change both together.
export const REAL_VS_MOCKED: Array<[capability: string, status: string, production: string]> = [
  ['Per minute payments between tutor and student', 'Real, Fiber testnet, fnn 0.10.1, routed through the Dakika hub', 'Same on mainnet'],
  ['Hold invoice deposits, settle and cancel', 'Real, Fiber testnet', 'Same'],
  ["Hub routing fee as Dakika's revenue", 'Real if spike D2 passes, otherwise a separate fee invoice', 'Same'],
  ['Inbound liquidity for tutors', 'Real, hub opens a channel toward each tutor', 'Same, plus the official Fiber LSP'],
  ['Tutor and student Fiber nodes', 'Real, hosted by us (option B, custodial on testnet) or by CKB KeyWay (option A)', "Non custodial, keys on the user's device"],
  ['Email login', 'Real', 'Same'],
  ['Presence, pause, resume, cap, end', 'Real', 'Same'],
  ['Receipts with payment references', 'Real, verifiable against node records', 'Same, with PDF and tax exports'],
  ['Video call', "Real embedded call, or presence only with the pair's own call tool", 'Same'],
  ['Student top up by card, bank or M-Pesa', 'Mocked. Testnet CKB sent from our treasury, labelled on screen', 'Licensed on ramp partner'],
  ['Tutor withdrawal to M-Pesa', 'Mocked, labelled on screen', 'Licensed VASP partner (for example Kotani Pay or Yellow Card, to be approached)'],
  ['Prices in USD and KES', 'Simulated using a fixed demo exchange rate for testnet CKB, labelled', 'Stablecoin (RUSD) settlement with live FX for KES'],
  ['Stablecoin settlement', 'Stretch. Real only if RUSD is obtained in time', 'RUSD by default'],
  ['Pilot sessions', 'Real people, testnet money. No real money moves', 'Real money after licensing'],
]
