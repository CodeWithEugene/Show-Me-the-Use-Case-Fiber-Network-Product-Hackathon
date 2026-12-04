# Current alternatives and why they fail

How a Kenyan tutor and a student abroad handle payment today, and where each option breaks.

## Comparison

| Option | Tutor cost | Time to money | Non payment risk for tutor | No-show protection | Pay only for minutes received | Works from Kenya | Main failure |
|---|---|---|---|---|---|---|---|
| Preply | 33 to 18 percent, 100 percent of trials | Days, then withdrawal fees | Low (prepaid) | Partial, platform rules | No, prepaid lessons | Yes | Cost. A third of income gone |
| italki | about 15 percent (reported, to verify) | Days, withdrawal above about $20 via PayPal or Payoneer (reported, to verify) | Low | Platform rules | No | Yes | Cost and payout friction |
| Cambly | Fixed pay per minute set by the platform (amount to verify) | Weekly | Low | Not applicable | Platform decides | Yes | Tutor cannot set price |
| Upwork | 0 to 15 percent | 5 days after client pays, weekly billing | Medium (hourly protection rules) | No | Roughly, via time tracker | Yes, with M-Pesa withdrawal | Cost, delay, screenshot based time tracking |
| Fiverr | 20 percent flat | 14 days | Low | No | No | Yes | Cost and delay |
| PayPal invoice | about 3 percent conversion plus fees | Instant to days, holds possible | High (chargebacks, non payment) | No | No | Partly, account holds | Holds, freezes, chasing payments |
| Wise or bank transfer | FX margin, transfer fees | 1 to 3 days | High (pay later) | No | No | Yes | Chasing, fees on small amounts |
| WorldRemit, Remitly to M-Pesa | Fees on the sender, FX margin | Minutes to hours | High (pay later) | No | No | Yes | Built for family remittance, not billing |
| Payoneer | Annual fee plus 1.2 to 4 percent | Days | Depends on payer | No | No | Yes | Fees, still needs invoices |
| Calendly with Stripe | Card fees, Stripe availability | 2 to 7 days | Medium (chargebacks) | Prepaid slot | No | Stripe is not available for Kenyan businesses directly, to verify | Hard for a Kenyan tutor to set up, chargebacks |
| Stablecoin transfer (USDT on Tron or similar) | Low | Minutes | High (pay later) | No | No | Yes, informally | Still pay later, still chasing, needs a crypto literate client |

## Patterns in the failures

1. **Everyone is either prepaid or pay later.** Prepaid protects the tutor but forces the student to pay for time not yet received. Pay later protects the student but exposes the tutor. No option settles payment at the pace the service is delivered.
2. **Marketplaces solve trust by taking a large cut.** Their fee pays for discovery plus trust. A tutor with existing students only needs the trust part but still pays for both.
3. **The rails out of Kenya are slow and leaky.** Every hop (platform balance, PayPal, conversion, M-Pesa) adds days and percentage points.
4. **No option handles no-shows fairly for both sides.** Platforms apply blunt rules. Direct arrangements have nothing.
5. **Small amounts are disproportionately expensive.** A $15 lesson paid weekly by transfer loses a large share to fixed fees, which pushes families into prepaying bundles.

## Why a "better database" would not fix it

A startup could build a ledger that records minutes taught and pays out at the end of the day. That is what most platforms already are. The ledger is still a promise from the operator. The student's card payment into it can still be charged back. The tutor still waits for the operator's payout cycle. And the operator still needs a large margin to cover fraud, chargebacks and float.

The fix needs money that actually moves at the pace of the lesson and cannot be pulled back once it has moved. That is the property of a payment channel, which is why this problem belongs on Fiber. See `05-root-causes-and-why-fiber.md`.
