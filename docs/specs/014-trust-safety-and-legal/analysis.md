# Analysis of 014 Trust, safety and legal

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-04 | **Procedure**: `speckit-analyze` (Spec Kit 1.4.7), `SPECIFY_FEATURE_DIRECTORY=docs/specs/014-trust-safety-and-legal`, `SPECIFY_FEATURE_NO_PERSIST=1`

Checked against `docs/specs/decisions.md`, `docs/specs/constants.md`, `docs/specs/README.md` and constitution v1.1.0. No `.specify/extensions.yml`, so no hooks ran.

## Findings before alignment

| ID | Category | Severity | Location | Summary |
|---|---|---|---|---|
| A1 | Constitution | CRITICAL | spec.md US3, FR-007, FR-010, policy-pages T7 D10 X1 X4, ui-flows section 6 | Banner and policies used "test tokens", a banned word (constitution III, DR-037) |
| A2 | Inconsistency | HIGH | spec.md US4 scenario 4 and FR-056, plan, research R10 R23, security-headers section 4, policy-pages C2, T058 | `__Host-dk_session` against DR-006 |
| A3 | Inconsistency | HIGH | data-model all entities, T008 T009 T011 | uuid keys and `public_id`, against DR-001 |
| A4 | Inconsistency | HIGH | FR-023, plan, R5, legal-and-consent-api section 7, ui-flows section 5, security-headers sections 5 and 6, T079 T081 T084 | 014 served unsubscribe, against DR-033 |
| A5 | Inconsistency | HIGH | FR-020, ConsentRecord.purpose, consent API, R4 | `research_named_quotes` in 014, against DR-032 |
| A6 | Coverage | HIGH | all artifacts | No `api_terms` policy or developer access acceptance (DR-034) |
| A7 | Inconsistency | HIGH | FR-055, US4 scenario 3, R12, security-headers Tier C, C5, ui-flows, T056 | `/embed/rooms/[id]`, room owner allow list, no cookies, against DR-051 and DR-006 |
| A8 | Inconsistency | HIGH | security-headers section 5 | CORS on `/v1` reads, against DR-052 |
| A9 | Inconsistency | MEDIUM | both API contracts | `Request-Id` instead of `X-Request-Id` (DR-002) |
| A10 | Inconsistency | MEDIUM | security-headers | Retired origin env names, no `APP_ORIGINS` (DR-016) |
| A11 | Inconsistency | MEDIUM | plan, R21, ui-flows, policy-pages, T004 T018 T028 | `client/lib/copy.ts` against DR-055 |
| A12 | Inconsistency | MEDIUM | policy-pages D6 | Late cancel threshold an open question, not `LATE_CANCEL_WINDOW_HOURS` (DR-013) |
| A13 | Inconsistency | MEDIUM | Assumptions, R16, retention schedule | Restated retention numbers, no balance forfeiture (DR-036, constants) |
| A14 | Inconsistency | MEDIUM | Assumptions, policy-pages contacts | Mail routing left open although DR-053 decides it |
| A15 | Inconsistency | MEDIUM | US2 scenario 7, FR-027, R6, P11 | Child data not limited to a first name (DR-035) |
| A16 | Inconsistency | MEDIUM | security-headers Tier A, R9 | Umami origin allowed on `/ops` (DR-041) |
| A17 | Constitution | MEDIUM | plan Technical Context | helmet and cors outside the pinned stack with no complexity row |
| A18 | Coverage | MEDIUM | tasks | SC-002, SC-003, SC-008, SC-009 had no task |
| A19 | Inconsistency | MEDIUM | T072, T092 | Direct calls to 010, against DR-030 |
| A23 | Duplication | MEDIUM | legal-and-consent-api, abuse-report-api, T015 | `origin_not_allowed` and the Origin check defined again, although 001 owns the shared hook and code |
| A24 | Inconsistency | MEDIUM | security-headers section 1, T058 | `Clear-Site-Data: "cookies", "storage", "cache"` on sign out would drop the embed cookie and the analytics opt out, and contradicted 004 R15 |
| A25 | Inconsistency | MEDIUM | FR-010, plan | Blanket statement about exemptions instead of DR-038's rule that technical words appear only inside 002's `ForEngineers` sections |
| A26 | Inconsistency | MEDIUM | security-headers Tier C | Embed allow list refused every `http` origin, while 011 accepts `http://localhost` for keys in test mode |
| A27 | Inconsistency | MEDIUM | plan, tasks T021 to T023, T074, T076, T083, T124 | Client paths outside the `(marketing)`, `(app)` and `(ops)` route groups, colliding with 004's `(app)/account/privacy` page |
| A20 | Underspecification | LOW | ConsentRecord checks | Waitlist check loose, prefix not tied to `subject_type` |
| A21 | Underspecification | LOW | incident-response, ui-flows, checklist, data-model | References to a nonexistent "final report" |
| A22 | Style | LOW | abuse-report-api | Example `rpt_` id too short |

Totals before. 1 CRITICAL, 7 HIGH, 16 MEDIUM, 3 LOW.

## Changes made

* A1. DR-037 banner word for word, "test money" everywhere (including "Test keys move only test money"), FR-010 bans the six words, new test T126.
* A2. `__Secure-dakika_session` with `Domain=dakika.codewitheugene.top`, and the exact `APP_ORIGINS` check named as the compensating control.
* A3. Prefixed text ids `pol_`, `pla_`, `cns_`, `rpt_`, `rpe_`, `ubk_`, `prq_`, with `usr_` and `wls_` references and `refHash(id)`.
* A4. 014 provides `unsubscribeUrl(subject, purpose)` and `verifyUnsubscribeToken(t)`, 010 serves `/unsubscribe` and `/app/unsubscribe`, new capture method `one_click`.
* A5. Named quotes removed and pointed to 015's registry. 014 keeps only `research_participation`.
* A6. FR-070, FR-071, US2 scenario 8, `api-terms` slug, `acceptance_gate`, `developer_access` capture, `recordPolicyAcceptance`, `hasAcceptedCurrent`, `ApiTermsAgreement`, sections AT1 to AT9, R26, Scenario 8a, T120 to T123.
* A7. `/embed/[sln_id]`, `frame-ancestors` is only the creating key's allow list (no `'self'`, no room owner list), up to `EMBED_ORIGINS_MAX_PER_KEY`, and the partitioned `__Host-dakika_embed` cookie set by 004 is documented.
* A8. No CORS on `/v1`, never `Access-Control-Allow-Origin: *`.
* A9 to A11. `X-Request-Id`, DR-016 names with `APP_URL`, `API_URL` and `APP_ORIGINS`, `client/messages/en.json`.
* A12. D6 names `LATE_CANCEL_WINDOW_HOURS`, and the spec lists every borrowed constant.
* A13. Retention uses registry constants. FR-072, R27, P9, X6, T11, `legal.deletion.balanceForfeit`, Scenario 8b, T124.
* A14. DR-053 and PD-04 cited, FR-073 traced to T006.
* A15. First name only in FR-027, US2, R6, P11, ui-flows.
* A16. Umami at `stats.dakika.codewitheugene.top` through `NEXT_PUBLIC_UMAMI_ORIGIN`, excluded from `/ops/*`.
* A17. Complexity row added.
* A18. T125 (SC-009), T127 (SC-002, SC-003, SC-008).
* A19. T072 and T092 emit internal events.
* A23. Both API contracts mark `origin_not_allowed` as 001's shared code. T015 and the plan build only CORS and Fetch Metadata on top of 001's Origin hook.
* A24. Sign out sends only `Clear-Site-Data: "cache"`, in the security headers contract and T058, matching 004 R15.
* A25. FR-010, the plan and T126 allow a technical word only inside a 002 `ForEngineers` section, never in a summary or in operative terms.
* A26. Tier C accepts `http://localhost:<port>` only for keys in test mode, as 011 does.
* A27. Pages live at `client/app/(marketing)/legal/...`, `client/app/(marketing)/report/page.tsx`, `client/app/(app)/account/privacy/page.tsx` (shared with 004) and `client/app/(ops)/ops/reports/...`.
* A20 to A22. Checks rewritten, references point to `analysis.md`, example id lengthened.

## Final status

No CRITICAL, HIGH or MEDIUM findings remain in this folder. T001 to T119 keep their ids, T120 to T127 are new, all in the strict format.

| Metric | Before | After |
|---|---|---|
| Functional requirements | 69 | 73 |
| Requirements with tasks | 69 | 73 (100 percent) |
| Success criteria needing work, mapped | 8 of 12 | 12 of 12 |
| Total tasks | 119 | 127 |
| CRITICAL, HIGH, MEDIUM open | 1, 7, 16 | 0, 0, 0 |

Every constrained data-model field is cited by an implementing task (T003, T007, T008, T009, T038, T068, T093, T101, T122), with no contradicting task constraint.

## Remaining cross feature issues

1. `docs/specs/README.md` should register `pol_`, `pla_`, `cns_`, `rpe_`, `ubk_`, `prq_` under DR-004, add `@fastify/helmet` 13.2.0 and `@fastify/cors` 11.4.3 to the pinned stack, and point its Constants paragraph at `docs/specs/constants.md`.
2. DR-034 names the policy `api_terms`, while the slug and route are `api-terms`. Both refer to the same policy. decisions.md could say so.
3. 011 should name the embed cookie `__Host-dakika_embed` and provide the per key allow list read for the embed CSP, and call `isBlocked` once blocks ship.
4. 012 and 004 disagree on audit log retention (at least 1 year against `RECORD_RETENTION_YEARS`).
5. 002 should confirm the F21 banner uses the DR-037 text and export the `ForEngineers` component and banned word check that T126 uses.
6. `constants.md` cuts off the meaning of `REPORT_URGENT_FIRST_RESPONSE_HOURS` ("pilot se").
7. `docs/` should link the incident runbook from the operations runbook (T115), check the real versus mocked table (T116), and update threat T8 if it still says `__Host-`.
8. PD-04 (destination inbox) and PD-06 (advocate review) are still open.
