# Analysis report: 009 Receipts and statements

Pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/009-receipts-and-statements`, `SPECIFY_FEATURE_NO_PERSIST=1`). No extension hooks.

## Findings before alignment

| ID | Severity | Location | Finding | Resolution |
|---|---|---|---|---|
| B1 | HIGH | spec | No rule keeping the receipts behind listed demo references through resets (DR-048) | FR-044, T050, quickstart scenario 11 |
| B2 | MEDIUM | internal-services, T028 | Service names differ from 012 (`lastRun`, `openIssues`, `markReviewed`) | Renamed to match |
| B3 | MEDIUM | FR-020, FR-025 | `reconciliation_issue` input and `reconciliation_run` heartbeat implicit | Explicit |
| B4 | MEDIUM | plan, ui, T003 | `client/lib/copy.ts` | `client/messages/en.json` |
| B5 | MEDIUM | plan, rest, events | Fly.io and placeholder hosts | Fixed |
| B6 | MEDIUM | plan principle VII and complexity, Assumptions, data-model | Constants and prefixes "requested" | Registry and DR-004 |
| B7 | LOW | FR-009, FR-014, FR-001, FR-029 | DR-010, DR-021, DR-022 names, history API paths | Stated |

## What changed

FR-044 is new (resets never delete receipts, and retention is the only delete path). FR-001 and FR-029 name `GET /app/sessions/{ses_id}/receipt` and `GET /app/receipts`. FR-009 uses 006's formatter (DR-010). FR-014 uses the DR-021 and DR-022 names. FR-020 and FR-025 make the 012 side explicit. T001, T003, T017, T025, T027, T028 and T048 were updated and T050 was added.

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 44 |
| FRs with at least one task | 44 of 44 |
| Tasks | 50 |
