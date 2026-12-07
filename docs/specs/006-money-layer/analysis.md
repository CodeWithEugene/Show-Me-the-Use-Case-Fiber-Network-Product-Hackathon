# Analysis report: 006 Money layer

Pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/006-money-layer`, `SPECIFY_FEATURE_NO_PERSIST=1`). No extension hooks.

## Findings before alignment

| Severity | Count | Main items |
|---|---|---|
| CRITICAL | 2 | Display formatter lived only in `client/lib/money.ts`. It now lives in `server/src/shared/money-display.ts` and is shared with emails and printable receipts (DR-010). The testnet banner used the banned word "tokens" (now the DR-037 text) |
| HIGH | several | `uuid` keys removed (DR-001). Demo only hub refill with its guard and `not_demo_account` error (DR-046). Demo services that 013 calls. Read models renamed to 012's names. `cancelInvoice`, `canReceive`, per node serialisation with 429 backoff, the `money.readiness_changed` signal. Published ports removed (DR-040) |
| MEDIUM | several | `FIBER_CURRENCY` and `DAKIKA_ENV` names (DR-016). The gateway built on 001's transport, hex and version check. Invoice expiry guard. Demo top up refused. Audit names. A deposit poll interval the caller chooses (008 polls once a second during confirmation) |

## What changed

FR-059 to FR-063 and tasks T083 to T091 were added. T091 requests `abandon_channel` and `shutdown_channel` in 001's allow list, which is now done in 001's contract.

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder. The constitution check passes.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 63 |
| FRs with at least one task | 63 of 63 |
| Tasks | 91 |

## Cross feature items

The founding tutor fee waiver (Later) uses `update_channel` to set the hub's channel toward that tutor to a zero fee (DR-015). Spike D3 confirms on testnet that a `Received` hold invoice can be cancelled, which the v0.10.1 source supports.
