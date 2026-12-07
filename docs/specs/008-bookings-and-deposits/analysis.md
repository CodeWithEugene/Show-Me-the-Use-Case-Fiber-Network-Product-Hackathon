# Analysis report: 008 Bookings and deposits

Pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/008-bookings-and-deposits`, `SPECIFY_FEATURE_NO_PERSIST=1`) against `docs/specs/decisions.md`, `docs/specs/constants.md`, the master map and constitution v1.1.x. No `.specify/extensions.yml` exists, so no hooks ran.

## Findings before alignment

| ID | Severity | Location | Finding | Resolution |
|---|---|---|---|---|
| A1 | HIGH | FR-025, R17, data-model `is_demo` | Demo decided by either participant | Tutor decides through 013's `demoPolicy`, frozen at creation (DR-029) |
| A2 | HIGH | spec, tasks | No refusal of a demo student booking a real tutor | FR-053, error `demo_student_real_tutor`, T059 |
| A3 | HIGH | events, enums, R6 | `operator_release` and `hold_settled_unexpectedly` outside DR-022, no `fee` on released | DR-022 list plus `hold_not_confirmed` (failed bookings only), `fee` "0" on released, anomalies set needs review with no event |
| A4 | HIGH | FR-050, T050 | Operator force release contradicts 012/FR-040 | `resolutionStats` includes `needs_review`. `rerunResolution` is the only operator action and replaces the earlier `operatorRetryDecision`. No operator chosen outcome |
| A5 | MEDIUM | internal-services | `early_end` | `ended_early` |
| A6 | MEDIUM | FR-029, R8 | Alert rule and heartbeat implicit | `deposit_needs_review` and `deposits_sweep` explicit, T060 |
| A7 | MEDIUM | plan, ui, T003 | `client/lib/copy.ts` | `client/messages/en.json` (DR-055) |
| A8 | MEDIUM | Assumptions, FR-002, FR-005, FR-020, T001 | Constants "requested", not by name | Names from `docs/specs/constants.md` (DR-014, DR-025) |
| A9 | MEDIUM | rest-app-api | Placeholder hosts | Real hosts (DR-005) |
| A10 | MEDIUM | plan | "Vercel or Fly.io" | Vercel and the Cloudflare Tunnel |
| A11 | MEDIUM | R17 | One minute demo slots | 2 minutes ahead, then the `BOOKING_SLOT_MINUTES` grid |
| A12 | MEDIUM | UnresolvedDeposit | Missing fields 012 needs | Added |
| A13 | MEDIUM | `booking_actor` | Operator cancel with no flow | Removed |
| A14 | MEDIUM | FR-047, FR-048 | DR-030 not explicit | Stated, T032 asserts it |
| A15 to A18 | LOW | data-model typo, retention, `booking.cancelled` `start_at`, FR-033 fee | Minor drift | Fixed |

## What changed

FR-053 is new. The outcome enum follows DR-022. 008 makes no direct call to 010 except reminders scheduling (DR-030). The services contract adds `deposits.unresolved`, `deposits.resolutionStats` and `deposits.rerunResolution`, plus the `deposits_sweep` heartbeat and the `deposit_needs_review` rule input. Constants use registry names and the real hosts replace placeholders. T001, T003, T019, T030 to T032, T034, T037, T050, T051 and T057 were updated in place, and T059 (demo policy tests) and T060 (`unresolved()` shape and heartbeat tests) were added.

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 53 |
| FRs with at least one task | 53 of 53 |
| Tasks | 60 |

## Cross feature items

007 (deposit state names, `ended_early`, fee return, `attachSession` transaction), 010 (`start_at`, nested payloads, reminder offsets, reason copy), 012 (rule and heartbeat keys) and 006 (poll interval during confirmation) are tracked in `docs/specs/analysis-report.md`.
