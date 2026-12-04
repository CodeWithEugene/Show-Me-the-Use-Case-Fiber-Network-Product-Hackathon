# Business model and metrics

The full market and go to market analysis is in `docs/3. what-to-build-research/06-business-model-go-to-market-and-roadmap.md`. This file fixes the numbers the product and the submission will use.

## Pricing

| Item | Price | Who pays | How it is collected |
|---|---|---|---|
| Session fee | 2.5 percent of session value | Student | Hub routing fee on the channel toward the tutor (`tlc_fee_proportional_millionths` = 25,000) |
| Deposit | 10 minutes at the tutor's rate | Student | Hold invoice. Pays for the first 10 minutes if both stay, released otherwise |
| Cash out spread | about 1 percent | Tutor | Through the licensed off ramp partner (production) |
| Tutor Pro (later) | about $5 a month | Tutor | Booking page extras, calendar sync, invoices and tax export |

The tutor sets their own rate and receives the full rate for every minute. The student sees the rate and the 2.5 percent fee before starting.

## Comparison the submission will show

| For a $15 lesson | Preply (33 to 18 percent commission) | PayPal invoice to M-Pesa | Dakika |
|---|---|---|---|
| Tutor receives | $10.05 to $12.30 | about $14.55 after 3 percent conversion, if paid | $15.00 (minus about 1 percent on cash out in production) |
| When | Days, plus withdrawal | Whenever the client pays, holds possible | During the lesson |
| Risk of not being paid | Low | High | At most one minute |

## Unit economics (assumptions, labelled as such)

| Assumption | Value |
|---|---|
| Paid hours per active tutor per week | 10 |
| Average rate | $15 an hour |
| Monthly session value per tutor | about $650 |
| Dakika revenue per tutor per month (2.5 percent plus 1 percent on cash out) | about $23 |
| With Tutor Pro | about $28 |
| Hub liquidity locked per tutor | in production sized to about a week of that tutor's sessions. On testnet 3,000 CKB ($30 at the demo rate), refilled by withdrawals |
| Cost of routing on Fiber | fractions of a cent per minute |

1,000 active tutors would produce roughly $28,000 a month. The wedge is small by design. The venture case is expansion to all paid live time and to agencies (see the roadmap).

## North star and supporting metrics

| Metric | Definition | Hackathon target |
|---|---|---|
| Paid session minutes per week (north star) | Sum of `minutes_paid` plus `deposit_minutes` | 150 or more during the pilot |
| Activated tutors | Tutors with at least one paid session with a returning student | 3 to 5 |
| Tick success rate | Paid ticks divided by attempted ticks | 98 percent or more |
| Median payment latency | Time from tick start to `Paid` on the tutor node | under 5 seconds |
| Tutor onboarding time | Sign up to room link ready | under 2 minutes (excluding channel confirmation) |
| No-show resolutions | Deposits correctly settled or cancelled | 100 percent |
| Student repeat intent | Pilot students saying they would use it again | majority |

These metrics are instrumented from the database and shown on the operator page, so the submission can quote real numbers.
