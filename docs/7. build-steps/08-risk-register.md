# Risk register

Reviewed at every stand up. Likelihood and impact are low, medium or high.

| # | Risk | Likelihood | Impact | Mitigation | Fallback | Owner |
|---|---|---|---|---|---|---|
| R1 | Not enough testnet CKB for the hub and demo users | Medium | High | Ask DevRel on day 1, claim the faucet daily | Smaller channels, lower demo rates, fewer demo users | P |
| R2 | Fiber testnet instability or public node changes | Medium | High | Own hub, payments never depend on public nodes, retries | Fallback video from day 10 | F |
| R3 | Channel stuck in `AwaitingChannelReady` or `NegotiatingFunding` (known issues) | Medium | Medium | Pre open demo channels days in advance, fund 500 CKB or more | Open a fresh channel, abandon the stuck one | F |
| R4 | KeyWay hosted nodes cannot be driven by our server | Medium | Low | Spike D1 | Option B, own hosted nodes | F |
| R5 | Hold invoice cancel on `Received` does not work | Low | Medium | Spike D3 on day 6 | Settle and refund payment | F |
| R6 | Hub routing fee approach fails | Low | Low | Spike D2 | Separate fee invoice every 10 ticks | F |
| R7 | Not enough tutors for the pilot | Medium | High | Start recruiting on day 1, use personal networks and campuses | Team members' acquaintances who tutor, and say so honestly | P |
| R8 | Video call embed breaks on mobile | Medium | Low | Spike D4 | "Use your own call" mode | W |
| R9 | Scope creep | High | High | Must list is fixed, cut order in the day plan | Cut Shoulds first | All |
| R10 | Accidental crypto words or unlabelled mocks | Medium | Medium | Copy review, banners | Fix before freeze | W |
| R11 | Hosted demo down during judging (January) | Medium | High | Uptime monitor, restart policies, VPS paid through February | Fast restore from backup | F |
| R12 | CKBoost submission bugs or image upload limits | Medium | Medium | Draft offline, compress images under 80 KB, submit by 18:00 Nairobi on 18 December | Contact neon@nervos.community immediately | P |
| R13 | A competitor ships a similar idea | Low | Medium | Pilot evidence and polish as differentiators | Emphasise real users and Fiber depth | P |
| R14 | Repurposing concerns about building on KeyWay | Low | Medium | Ask the organiser, keep the product new and the history clean | Option B | P |
| R15 | Team member unavailable | Medium | Medium | Daily commits, shared docs, no single owner of secrets | Re-assign by role | All |
| R16 | Secrets leaked to git | Low | High | `.env.example` only, secret scanning, review | Rotate keys, testnet only | F |
| R17 | Network drop during an in flight payment force closes a channel (fiber issue 1791) | Low | Medium | Nodes only on the VPS, never on laptops | Reopen channels, pre opened spares | F |
