# 5. Solution

How Dakika solves the problem in folder 4. This folder is the design anchor for the build. If code and these docs disagree, fix one of them the same day.

| File | What it covers |
|---|---|
| [00-glossary.md](00-glossary.md) | The single vocabulary for docs, code, database and interface |
| [01-solution-overview.md](01-solution-overview.md) | What Dakika is, the four guarantees, principles, MVP scope |
| [02-user-journeys.md](02-user-journeys.md) | Every journey step by step, with edge cases |
| [03-system-architecture.md](03-system-architecture.md) | Components, responsibilities, node hosting options, deployment, data flows |
| [04-fiber-integration-design.md](04-fiber-integration-design.md) | Topology, constants, fee model, exact RPC sequences, guards, failure matrix, liquidity budget |
| [05-data-model-and-api.md](05-data-model-and-api.md) | Entities, session state machine, REST, WebSocket, gateway interface |
| [06-security-trust-and-compliance.md](06-security-trust-and-compliance.md) | Trust model, threats and mitigations, privacy, compliance path |
| [07-business-model-and-metrics.md](07-business-model-and-metrics.md) | Pricing, comparison, unit economics, metrics |
| [08-real-vs-mocked-and-assumptions.md](08-real-vs-mocked-and-assumptions.md) | Honest status of every capability and the assumptions we test |

## The solution in one paragraph

A tutor signs up with email and gets a room link. A student opens it, tops up once, sets a spending cap and starts. Dakika's hub node routes one Fiber payment per minute from the student's node to the tutor's node while both are present, pausing within one tick of a disconnect. Bookings take a 10 minute deposit as a Fiber hold invoice, settled to the tutor on a student no-show or at session start, cancelled on a tutor no-show. Dakika earns 2.5 percent as the hub's routing fee. Every minute appears on a receipt with its payment reference.
