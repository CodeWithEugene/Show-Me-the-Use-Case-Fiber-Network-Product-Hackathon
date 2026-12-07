# Analysis report: 012 Operator console

Consistency pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/012-operator-console`, `SPECIFY_FEATURE_NO_PERSIST=1`) against `docs/specs/decisions.md`, `docs/specs/constants.md`, the master map and constitution v1.1.x. No `.specify/extensions.yml` exists, so no hooks ran.

## Findings before alignment

| Severity | Count | Main items |
|---|---|---|
| HIGH | 4 | Product metrics computed in 012 against DR-042. No `GET /app/public/stats` contract for 003. `/ops/reports`, `/ops/research` and `/ops/metrics/product` not hosted. No operator end action for 007 |
| MEDIUM | 6 | No `deposit_needs_review` alert rule (DR-024). No `deposits_sweep` and `reconciliation_run` heartbeats. No key revoke or endpoint disable for 011. Hard coded low liquidity threshold. Wrong 008 method name (`operatorRetryDecision`). Stale "requested" wording |
| LOW | several | Missing DR-038, DR-040 and DR-041 citations |

## What changed

* `contracts/metrics.md` covers operational metrics only, adds the `operationalMetrics` export for 013 and 015, and the public stats contract (no auth, cached 60 seconds, zero before the first paid minute, failure fallback).
* New FR-044 to FR-049. Public stats, hosting the reports and research pages and the product metrics panel from 015, operator end through 007's `endSession`, the 011 developer view and actions, and a shared ops router mount.
* The `deposit_needs_review` rule and two forwarded heartbeats driven by 001's `jobStatus()` are added. The low liquidity threshold uses `TUTOR_INBOUND_LOW_MINUTES`. Three new operator action kinds are added. Bad origins return 001's `origin_not_allowed`.
* New tasks T063 to T070, placed in their story phases.

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder. The operator can never choose a deposit outcome (FR-040).

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 49 |
| FRs with at least one task | 49 of 49 |
| Tasks | 70 (T001 to T070) |

## Cross feature items

012's pause action depends on 007 adding `pauseByOperator`. 008 must expose `resolutionStats` with a `needs_review` count. These are tracked in `docs/specs/analysis-report.md`.
