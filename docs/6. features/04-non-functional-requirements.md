# Non functional requirements

Quality targets that apply across features. Each has a way to check it before submission.

| Area | Requirement | How we check |
|---|---|---|
| Correctness of money | Total paid on receipts equals the sum of confirmed ticks and matches node records | Reconciliation job, integration test |
| Correctness of money | No minute is ever paid twice | Unique constraint, retry test |
| Correctness of money | Integers in shannons only, no floating point in money code | Code review, lint rule or test |
| Reliability | Tick success rate of at least 98 percent over the pilot | Operator metrics |
| Reliability | A failed tick never moves the counter and never charges the student | Failure scenario test |
| Reliability | Hub and nodes restart automatically after a crash or reboot | Docker restart policy, manual reboot test |
| Reliability | Database backup daily, node data directory backed up while stopped before risky changes | Runbook |
| Latency | Median tick from start to confirmed under 5 seconds, 95th percentile under 15 seconds | Operator metrics |
| Latency | Pages load in under 2.5 seconds on a mid range Android phone over 4G | Lighthouse mobile run |
| Availability | Hosted app and health endpoint up through January 2027 for judging | Uptime monitor with alerts |
| Security | No Fiber RPC port reachable from the internet | External port scan of the VPS |
| Security | Preimages and node keys never logged or sent to browsers | Log grep, code review |
| Security | Rate limits on login codes and mock top ups | Tests |
| Privacy | Only email and display names stored as personal data | Schema review |
| Accessibility | WCAG 2.2 AA for colour contrast, keyboard access and labels | Automated check plus manual pass |
| Usability | A first time tutor reaches "Ready to get paid" in under 2 minutes of their own time | Timed pilot onboarding |
| Usability | No crypto vocabulary on any user facing screen | Copy review against the word list |
| Observability | Every gateway call logged with method, node, duration and result | Log review |
| Version pinning | Every node reports fnn 0.10.1, enforced at startup | Startup check |
| Honesty | Every mocked action labelled on screen and in the README | Review against the real versus mocked table |
| Documentation | README lets a stranger run the stack locally with fiber-forge in under 30 minutes | Fresh machine test by a teammate |
