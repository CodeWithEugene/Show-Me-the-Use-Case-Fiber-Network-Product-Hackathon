# Analysis report: 013 Demo mode and judge experience

Pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/013-demo-mode-and-judge-experience`, `SPECIFY_FEATURE_NO_PERSIST=1`). No extension hooks.

## Findings before alignment

| ID | Severity | Location | Finding | Resolution |
|---|---|---|---|---|
| C1 | HIGH | US2, US6, FR-020, FR-023, FR-024, API, UI, T031, T053 | Curated pilot references published (DR-048) | Removed, demo references only |
| C2 | HIGH | ui-routes, R8, T028, T029 | Wrong real versus mocked path (DR-047) | `client/content/demo/real-vs-mocked.ts`, shared with 003's `/security` |
| C3 | HIGH | maintenance | No protected receipts check across resets | FR-032, T055 |
| C4 | MEDIUM | FR-011, policy contract, T048 | 5 minute demo lead | 2 minutes (DR-025) |
| C5 | MEDIUM | data-model, policy contract, T011, T012 | Field names differ from 007 and 008 | Session demo speed and Booking grace and demo fields aligned |
| C6 | MEDIUM | R11, plan, ui-routes, T003 | `demo.realVsMocked` exemption not granted by 002, copy check said to be 001's | `demo.engineers.*` inside 002's `ForEngineers` (DR-038), 002 owns the check, 001 runs it (DR-061) |
| C7 | MEDIUM | FR-019, R9, T030 | Snapshot ignores the DR-042 split | 012 `operationalMetrics` plus 015 product metrics |
| C8 | MEDIUM | demo-api, T056 | `origin_not_allowed` not reused | 001's 403 code (DR-059) |
| C9 | MEDIUM | FR-016, FR-021, UI | DR-049 judge guide rule and 360 px | Stated |
| C11 | MEDIUM | maintenance | The reset did not revoke demo developer access (DR-045) | Calls 011's `closeAccount` in FR-026 and T041, tested by T057 |
| C12 | MEDIUM | FR-019, R9, demo-api | Snapshot sources did not follow DR-042 | Sources per field. 012 `operationalMetrics` for ticks and latency, 015 product metrics for pilot minutes and activated tutors, demo minutes as 012's labelled raw count |
| C10 | LOW | Assumptions, configuration, freeze edge case, refills | Constants requested, DR-050, DR-046 | Aligned |

## What changed

Pilot references are never published. The real versus mocked source is shared with `/security`. FR-032 (protected receipts check before and after each reset) is new. Refills cite 006's hub refill (DR-046). The nightly reset closes developer access for demo accounts (DR-045). T055 (protected receipts) and T056 (origin check test) were added, and T053 now confirms that no pilot reference is published.

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 32 |
| FRs with at least one task | 32 of 32 |
| Tasks | 57 (T055 to T057 added) |
