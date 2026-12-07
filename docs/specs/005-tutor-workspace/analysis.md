# Analysis report: 005 Tutor workspace

Pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/005-tutor-workspace`, `SPECIFY_FEATURE_NO_PERSIST=1`) against `docs/specs/decisions.md`, `docs/specs/constants.md`, the master map and constitution v1.1.x. No extension hooks.

## Findings before alignment

| Severity | Count | Main items |
|---|---|---|
| CRITICAL | 0 | |
| HIGH | 4 | Public card path and fields for 003 (now `GET /app/tutors/{slug}/public`, DR-060). Missing `ensureRoom` call to 007 on publish. Demo calls from 013 (`upsertDemoProfile`, `assertNotDemo` edit lock). A call to a 007 function that did not exist |
| MEDIUM and LOW | 8 | `LATE_CANCEL_WINDOW_HOURS` (DR-013), display currency on the User with 006's formatter (DR-010), 22 character ids (DR-001), `X-Request-Id` (DR-002), `client/messages/en.json` (DR-055), Caddy removed (DR-040), shared `origin_not_allowed` (DR-059) |

## What changed

FR-056 to FR-058 and tasks T067 to T070 were added. Existing task ids are unchanged.

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder. The constitution check passes.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 58 |
| FRs with at least one task | 58 of 58 |
| Tasks | 70 |

## Cross feature items

The students list depends on 009's `totalsByStudent` (added as 009 T051).
