# Root causes and why Fiber fits

## Root causes

| Root cause | Symptom tutors feel |
|---|---|
| Payment and delivery are separated in time | Prepay (student risk) or pay later (tutor risk), never "pay as it happens" |
| Trust between strangers across borders is expensive | Platforms charge 15 to 33 percent to provide it |
| Card and transfer payments can be reversed or held | Chargebacks, PayPal holds and freezes |
| Small cross border payments carry high fixed costs | Weekly or monthly batching, bundles, late payment |
| No neutral mechanism for no-shows | Either the tutor eats the loss or the student is punished by blunt rules |

## The test every Dakika design choice must pass

A Fiber judge will ask "why not M-Pesa, Stripe or a database?" A channel based product only earns its place if it does something those cannot. Research note G set out five conditions. Dakika uses all five.

| Condition | Present in Dakika? | How |
|---|---|---|
| The two sides do not share a trusted operator | Yes | Tutor in Kenya, student abroad, different courts and banks |
| Payments are frequent and small | Yes | One payment per minute, 60 per hour, cents each |
| Value crosses a border or currency | Yes | Student abroad pays a tutor in Kenya |
| One side must be able to claim money without the other side's cooperation | Yes | Each settled minute is final in the tutor's channel and cannot be reversed by the student. In the testnet build Dakika hosts the tutor's node keys, so this holds against the student but not against Dakika. Non custodial keys in the roadmap make it hold against everyone |
| The payment is conditional | Yes | No-show deposits use hold invoices that settle or cancel on a condition |

## Why Fiber specifically, and not other rails

| Rail | Why it does not solve the root causes |
|---|---|
| M-Pesa | Domestic. Cannot be debited by a foreign student at per minute frequency, and a payout every minute costs a fee each time |
| Cards and Stripe | Reversible (chargebacks). Card pricing typically includes a fixed fee per transaction (Stripe's standard US pricing is 2.9 percent plus $0.30, to verify for the relevant market), which makes per minute payments uneconomic. Hard for Kenyan merchants to access |
| PayPal | Reversible, holds, 3 percent plus conversion, no per minute model |
| Stablecoin on a layer 1 chain | Each payment is an on chain transaction with a fee and a confirmation wait. 60 per hour per lesson is wasteful and slow. Still pay later or prepaid |
| Bitcoin Lightning | Close in design, but stablecoins arrive through Taproot Assets and edge node swaps (Tether on Lightning was announced in January 2025 with no public volume data, see research note E section 4.1), and bitcoin is volatile for a tutor's income |
| **Fiber** | Off chain payments in under a few seconds, near zero cost, final once settled, multi hop through a hub, hold invoices for conditional payments, and channels that can carry a stablecoin (RUSD) natively |

## What Fiber does not solve, and how we handle it

| Gap | Handling |
|---|---|
| Students do not hold Fiber balances today | Dakika includes a top up step. Fiat on ramp through a licensed partner in production, mocked and labelled on testnet |
| Tutors need money in shillings | Cash out to M-Pesa through a licensed VASP partner in production, mocked and labelled on testnet |
| A receiver needs inbound liquidity | Dakika's hub opens a channel toward every tutor, so they can receive from the first minute |
| Wallets do not support Fiber | Dakika hosts the nodes behind email login. Users never see channels or keys |
| Price volatility of CKB | Display in USD and KES, settle in RUSD once available. Testnet uses CKB with a labelled demo exchange rate |

## The insight in one line

The product is not "streaming payments". The product is that a lesson and its payment happen at the same time, so neither side ever has to trust the other for more than a minute.
