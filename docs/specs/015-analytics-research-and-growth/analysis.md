# Analysis report, 015 Analytics, research and growth

**Date**: 2026-12-04 | **Procedure**: `speckit-analyze` (Spec Kit 1.4.7) with `SPECIFY_FEATURE_DIRECTORY=docs/specs/015-analytics-research-and-growth` and `SPECIFY_FEATURE_NO_PERSIST=1` | **Checked against**: constitution v1.1.0, `docs/specs/decisions.md` (DR-001 to DR-058), `docs/specs/constants.md`, `docs/specs/README.md`

The prerequisite check found `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `contracts/` and `quickstart.md`. No extension hooks are registered.

## Findings before alignment

| ID | Category | Severity | Location | Summary |
|---|---|---|---|---|
| I1 | Inconsistency | HIGH | spec.md Assumptions, plan.md Constitution Check I and Complexity Tracking, research.md R12, contracts/later-offers-and-referrals.md, tasks.md T047 and dependencies | The founding tutor offer was treated as a G4 exception needing a constitution amendment. DR-015 says it waives only the student's fee, tutors keep 100 percent, no amendment |
| I2 | Inconsistency | HIGH | data-model.md all five tables | Primary keys typed `uuid`, and a note justified it by 014's `subject_id`. DR-001 requires `text` prefixed ids |
| I3 | Inconsistency | HIGH | contracts/email-templates.md, contracts/app-api-waitlist.md, tasks.md T025, quickstart.md | Template named `waitlist_confirm` and described as missing from 010. DR-031 names it `waitlist_confirmation` in 010's hackathon scope |
| I4 | Inconsistency | HIGH | spec.md US2 scenario 5, edge cases, FR-017, plan.md, research.md R9, contracts/app-api-waitlist.md, contracts/email-templates.md, tasks.md T028 and T029, quickstart.md scenario 6 | Unsubscribe page and endpoint attributed to 014. DR-033 says `/unsubscribe` is served by 010 using 014's consent service |
| I5 | Inconsistency | HIGH | contracts/event-taxonomy.md server facts | Deposit fact reasons (`late_cancel`, `early_end`, `timely_cancel`, `neither_joined`) did not match the DR-022 list and omitted four reasons |
| C1 | Coverage | HIGH | tasks.md T007, T023, T031, T047 | Constrained fields in data-model.md had no explicit `Entity.field` citation in any implementing task |
| I6 | Inconsistency | MEDIUM | research.md R6, tasks.md T021 | Retired env name `UMAMI_ORIGIN` (DR-016) |
| I7 | Inconsistency | MEDIUM | contracts/event-taxonomy.md `booking_cancelled` | Properties `by` and `timely` are not in the `booking.cancelled` payload, which carries `cancelled_by` (DR-022) |
| I8 | Inconsistency | MEDIUM | contracts/event-taxonomy.md `developer_enabled` | Fact sourced from a direct 004 call rather than a domain event (DR-030, DR-044). 011 internal events are not in the master map |
| I9 | Inconsistency | MEDIUM | spec.md scope and Key Entities, data-model.md, plan.md Complexity Tracking | OfferEnrollment described as missing from the ownership map, though the master map lists it under 015 |
| I10 | Inconsistency | MEDIUM | contracts/ui-routes.md | `/waitlist/confirm` and `/ops/research` described as new route requests, though both are in the master route map |
| I11 | Inconsistency | MEDIUM | contracts/metrics-definitions.md | Operational metric targets restated as numbers instead of 012's constants, and the DR-042 split not stated |
| I12 | Inconsistency | MEDIUM | spec.md Assumptions, tasks.md T002 | Constants sourced from plan.md rather than the registry (DR-014) |
| C2 | Coverage | MEDIUM | tasks.md | SC-003 (confirmation email arrival time) had no task, and no success criteria traceability existed |
| A1 | Ambiguity | LOW | spec.md, research.md R7, contracts/metrics-definitions.md | Activation wording correct in meaning but not phrased as DR-043 |
| I13 | Inconsistency | LOW | spec.md edge cases | Demo speed edge case did not reflect DR-029 (demo speed only for demo tutors) |
| I14 | Inconsistency | LOW | contracts/ops-api.md | Cookie name, Origin allow list and `X-Request-Id` not stated |
| D1 | Duplication | LOW | contracts/event-taxonomy.md | `waitlist_confirmed` is both a client event and a server fact name. Kept, funnels use the fact |
| U1 | Underspecification | LOW | tasks.md T014 | The analytics network assertion lives in `waitlist.spec.ts`. Kept |

Totals before. CRITICAL 0, HIGH 6, MEDIUM 8, LOW 5. No constitution MUST is violated once I1 is read with DR-015.

## Changes made

* **I1**. Spec assumption, FR-036, plan Constitution Check I, research R12, the Later contract, T047 and the dependency notes now say the offer waives only the student's 2.5 percent fee, tutors still receive 100 percent, G4 holds and no amendment is needed (DR-015). Both Complexity Tracking rows about the offer and OfferEnrollment were removed.
* **I2**. Every table uses `text` prefixed ids (`anf_`, `wls_`, `rsp_`, `rfl_`). OfferEnrollment is keyed by the tutor's `usr_` id, so it needs no prefix of its own. The uuid note was replaced by the DR-032 statement that 014 stores the `wls_` id as text.
* **I3**. Renamed to `waitlist_confirmation` everywhere and recorded as 010 hackathon scope (DR-031). `waitlist_update` stays a Later request.
* **I4**. Every unsubscribe reference now points at 010's `/unsubscribe` page and its `POST /app/unsubscribe?t=` one click endpoint, with tokens from `ConsentService.unsubscribeUrl(subject, "marketing_email")`.
* **I5, I7**. Deposit fact reasons follow DR-022 exactly. `booking_cancelled` stores `cancelled_by`, and timeliness is read from the deposit fact. New task T058 tests the reason list.
* **I8**. The `developer_enabled` fact was removed, because the client event `developer_access_enabled` already covers the funnel step. The three 011 facts are marked as requested internal events, never webhooks.
* **I6, I9 to I14, A1, C1, C2**. Retired env name replaced, ownership and route wording corrected, operational targets reference `TICK_SUCCESS_TARGET_PERCENT` and `TICK_LATENCY_P50_TARGET_SECONDS` under DR-042, constants point to `docs/specs/constants.md`, activation phrased as DR-043, the demo speed edge case aligned with DR-029, and the ops contract states the cookie, the Origin check and `X-Request-Id`. T007, T023, T031 and T047 now cite every constrained field as `Entity.field`. T057 covers SC-003 and a success criteria traceability table was added to tasks.md.

## Final status

All HIGH and MEDIUM findings are fixed inside this folder. Two LOW items remain by choice (D1, U1). A re-run of the detection passes finds no retired names, no uuid columns, no 014 owned unsubscribe, no constitution amendment wording and no deposit reasons outside DR-022. Ready for `/speckit-implement` once the cross feature items below land.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 42 |
| Functional requirements with at least one task | 42 (100 percent) |
| Success criteria needing build work | 8 |
| Success criteria with tasks | 8 (100 percent) |
| Total tasks | 59 (T001 to T059, ids stable, T057 to T059 appended) |
| Constrained fields cited as `Entity.field` | every constrained field in data-model.md |
| CRITICAL issues after | 0 |

## Review follow ups (second pass)

| ID | Severity | Summary | Change |
|---|---|---|---|
| R1 | MEDIUM | `help_article_rated` attributed to 003, which has no requirement for it | Marked as 015 owned instrumentation of a 003 page, Later until 003 adds the control |
| R2 | MEDIUM | 003 needs a calculator event and a status link target | Added `fee_calculator_used` and the `status_page` target of `outbound_link_clicked`, wired in T020 |
| R3 | MEDIUM | `api_reference_tried` assumed a Try it panel that the reference does not have (DR-052) | Removed from the taxonomy and T045 |
| R4 | MEDIUM | Developer facts named 011's events loosely | Sources are 011's internal events `api_key.created`, `webhook_endpoint.created` and `developer.first_api_call` (T046, taxonomy) |
| R5 | MEDIUM | 013's public snapshot reads product metrics, not stated here (DR-042) | FR-025 and the metrics contract say 013 reads `productMetrics` for `paid_session_minutes`, `pilot_paid_session_minutes` and `activated_tutors`. New test T059 |
| R7 | MEDIUM | `session_paused` reasons did not match 007's pause reasons | Taxonomy uses exactly `presence_lost`, `cap_reached`, `low_balance`, `payment_failed`, `preflight_failed`, `service_interrupted`, `operator`, tested in T058 |
| R8 | MEDIUM | Founding offer had no mechanism for removing the student fee | 006 sets the hub channel toward the tutor to `tlc_fee_proportional_millionths` 0 for the waiver period and restores `HUB_FEE_PPM` after (contract, research R12, T047) |
| R6 | LOW | Confirm link parameter `token` would show a banned word in the plain text email | Parameter renamed to `t` in research R9 and the confirm page contract |

## Remaining cross feature issues (outside this folder)

1. `docs/specs/README.md` must register the prefixes `anf_`, `wls_`, `rsp_` and `rfl_` (DR-004).
2. 014 and 010 now match DR-033 and DR-032 (`unsubscribeUrl(subject, purpose)`, text `subject_id`, `waitlist_confirmation`, `/unsubscribe` served by 010). Resolved.
3. 003 must add the `fee_calculator_used` and `status_page` call sites, and the "Was this helpful" control before `help_article_rated` ships.
4. 011 must emit `api_key.created`, `webhook_endpoint.created` and `developer.first_api_call`, and the master map's internal event list should include them (DR-044).
5. 012 must expose `operationalMetrics(from, to)` and place `ProductMetricsPanel` on `/ops` (DR-042).
6. 006 must accept the waiver request that sets `tlc_fee_proportional_millionths` 0 on the hub channel toward a founding tutor (Later), and decisions.md DR-015 should record that mechanism.
7. 004 must expose the `internal` and operator flags and the eraser and exporter registries that 015 uses.
8. The Constants section of `docs/specs/README.md` still points at `docs/5. solution/04-fiber-integration-design.md` instead of `docs/specs/constants.md` (DR-014).
