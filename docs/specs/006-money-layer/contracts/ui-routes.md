# UI routes, screens and copy: Money layer

Screen ids from `docs/6. features/03-screens-and-copy.md`. Strings go into `client/messages/en.json` under `wallet.*` keys (next-intl, DR-055). Money variables are formatted by `client/lib/money.ts`, the thin wrapper over this feature's shared formatter (DR-010). Product copy avoids colons and crypto words.

## Routes

| Route | Screen | Access |
|---|---|---|
| `/wallet` | Wallet home (balance, custody line, history) | Signed in tutor or student |
| `/wallet/add` | S6 Add money | Student. Tutors are redirected to `/wallet` |
| `/wallet/withdraw` | S14 Withdraw | Tutor. Students are redirected to `/wallet` |

## Shared elements

- **Testnet banner** (from the shared honesty component owned by 002 and 013). Text exactly as DR-037, "Testnet demo. No real money moves. Payments in this demo are real Fiber Network payments with test money that has no value."
- **Custody note** (`components/money/custody-note.tsx`). During the testnet demo, Dakika hosts your payment account for you. Our roadmap moves control to your own device. Link "What is real in this demo" to `/demo-status`.
- **Demo rate label**. "Demo rate" next to converted amounts, linking to `/demo-status`.
- **Currency switch**. USD or KES, saved to the user's display currency (004 account setting).

## `/wallet`

| Element | Student | Tutor |
|---|---|---|
| Heading | Your money | Your earnings |
| Primary figure | "{available} available" | "{available} available to withdraw" |
| Secondary | "{held} held for bookings" when above zero | n/a |
| Action | Add money | Withdraw to M-Pesa |
| Stale notice (when `live` is false) | Last updated {time}. Live figures are temporarily unavailable. | same |
| History | Money added and withdrawals list | same |
| Empty history | You have not added money yet. | Withdrawals will appear here. |

History row. Icon and words for status (`circle-check` Done, `loader-circle` In progress, `circle-x` Did not complete), "{amount} added" or "{amount} withdrawn to M-Pesa (simulated)", local date and time, payment reference with a copy button for withdrawals. "Show more" loads the next 20.

## S6 Add money (`/wallet/add`)

| Element | Copy |
|---|---|
| Heading | Add money |
| Testnet banner | as above |
| Preset amounts (radio chips) | $5, $10, $20 (or the KES equivalents), each converted to shannons by the money module and clamped to the allowed range |
| Custom amount | Label "Another amount", help "Between {min} and {max}" |
| Limit line | You can add money {n} more times today on the testnet demo. |
| Primary button | Add {amount} |
| Not ready | We are still setting up your payment account. You can add money in a minute. |

Progress view after confirming (survives reload, polls every 2 seconds).

| Stage | Text | Progress value |
|---|---|---|
| `sending` | Sending money to your payment account | 1 of 3 |
| `confirming` | Confirming | 2 of 3 |
| `opening` | Almost ready | 3 of 3 |
| `done` | Done. {amount} added. Your balance is {available}. Button "Back to my lesson" when a `return_to` is present, otherwise "See my money" | complete |
| `failed` | We could not add money right now. Nothing was charged. Please try again. Button "Try again" | n/a |

Errors.

| Code | Message |
|---|---|
| `topup_below_minimum` | The smallest amount you can add is {min}. |
| `topup_above_maximum` | The most you can add at once on the testnet demo is {max}. |
| `topup_daily_limit` | You have reached today's limit for the testnet demo. Try again tomorrow. |
| `treasury_unavailable` | We are refilling the demo. Try again in a little while. |
| `demo_topup_disabled` | Demo accounts are topped up automatically. You do not need to add money. |

`/wallet/add?return_to=/s/{ses_id}` is used by 007 when a session pauses for low balance.

## S14 Withdraw (`/wallet/withdraw`)

| Element | Copy |
|---|---|
| Heading | Withdraw to M-Pesa |
| Testnet banner | as above |
| Available | {available} available |
| Amount | Label "Amount", button "Withdraw all" |
| Phone | Label "M-Pesa phone number", help "For example 0712 345 678", `type="tel"`, `autocomplete="tel"` |
| Primary button | Withdraw {amount} |
| Success | Sent to M-Pesa (simulated). {amount} to {masked phone}. On the testnet demo no real money moves. |
| Failure | We could not complete this withdrawal. Your balance has not changed. |

Errors.

| Code | Message |
|---|---|
| `amount_above_available` | You can withdraw up to {available}. |
| `amount_invalid` | Enter an amount above zero. |
| `phone_invalid` | Enter a Kenyan mobile number, for example 0712 345 678. |
| `hub_unreachable` | Withdrawals are paused for a moment. Please try again shortly. |

## Notices shown elsewhere (content owned here, displayed by 005, 007 and 010)

| Situation | Copy |
|---|---|
| Student channel closed unexpectedly | Some of your money is being returned to your payment account. This can take a few hours. |
| Student balance too low to continue (007 pause) | You have run out of money for this lesson. Add money to continue. |
| Tutor delayed after being ready | We are still setting up your payment account. You can share your links now, and sessions will start once it is ready. |

## Accessibility

- Stage changes and outcomes are written into a `role="status"` element once each.
- Progress uses native `<progress max="3" value="{n}">` with a visible text stage.
- Preset amounts are a `fieldset` with a `legend` "Amount" and radio inputs.
- Status in history uses words and icons, never colour alone.
- All controls at least 44 px, layouts work at 360 px and 200 percent text.
