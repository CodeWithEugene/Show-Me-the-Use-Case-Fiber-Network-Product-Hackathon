# What is fully working and what is mocked (draft)

Keep this in step with `docs/5. solution/08-real-vs-mocked-and-assumptions.md`. Update the status column on 15 December.

## Statement

Dakika's per minute payments, booking deposits and receipts are real Fiber Network payments on testnet, routed through our own hub node running fnn 0.10.1. Card, bank and M-Pesa top ups and withdrawals are simulated on testnet and labelled in the app, because they require a licensed partner. Prices in USD and KES use a fixed demo exchange rate for testnet CKB. In this build we host users' Fiber nodes, which is custodial. Our production design moves keys to the user's device.

## Table

| Capability | Status |
|---|---|
| Per minute payments from student to tutor through the hub | Real (Fiber testnet) |
| Hold invoice deposits, settle on student no-show, cancel on tutor no-show | Real (Fiber testnet) |
| Dakika fee as the hub's routing fee | {Real, or separate fee invoice, per spike D2} |
| Inbound liquidity for tutors from the hub | Real |
| Tutor and student Fiber nodes | Real, hosted by us {or by CKB KeyWay, per spike D1} |
| Email sign in | Real |
| Presence, pause, resume, cap, end | Real |
| Receipts with payment references, reconciled with node records | Real |
| Video call in the room | {Real embedded call, or presence only with the pair's own call tool, per spike D4} |
| Student top up by card, bank or M-Pesa | Mocked. Student nodes are prefunded from the testnet faucet, then a real channel opens to the hub. Labelled |
| Tutor withdrawal to M-Pesa | Mocked, labelled |
| USD and KES prices | Simulated with a fixed demo exchange rate, labelled |
| Stablecoin (RUSD) settlement | {Real if obtained, otherwise not in this build} |
| Pilot sessions | Real tutors and students, testnet money |
