# Analysis report: 003 Marketing website

Consistency pass run on 2026-12-04 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/003-marketing-website`, `SPECIFY_FEATURE_NO_PERSIST=1`), checked against `docs/specs/decisions.md`, `docs/specs/constants.md`, the master map, constitution v1.1.0 and the contracts of 004, 005, 012, 013 and 015. No `.specify/extensions.yml` exists, so no hooks ran.

## Findings before alignment

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | FR-021, US5, plan, routes /technology, quickstart 11, T038 | Banned words allowed across all of /technology (principle III, DR-038) | 002's `ForEngineers` and `marketing.technology.engineers.*` |
| I1 | Inconsistency | HIGH | US7, FR-028, data-model WaitlistSubmission, integrations, routes, research D16, T047, T048, quickstart 9 | Own waitlist form that differed from 015's, with no double opt in | Place 015's `WaitlistForm`, `/waitlist/confirm` is 015's |
| I2 | Inconsistency | HIGH | research D10, integrations, CtaRef, T008, T024, T038 | `data-umami-event` ignored by 015's loader, event names not in the taxonomy | 015's `track()` with `cta_clicked` and `outbound_link_clicked` |
| I3 | Inconsistency | HIGH | integrations, routes, quickstart 2, CtaRef | `intent=tutor` where 004 accepts `as=tutor` | `/signin?as=tutor&next=/tutor/setup` |
| E1 | Coverage | HIGH | T002, T004 to T007, T014, T021, T022, T036, T047 | No `Entity.field` citations | Cite each field |
| I4 | Inconsistency | HIGH | data-model against content-schema | ogHeadline against ogHeadlineKey, related max, collectedOn rule | Align both and test the rule |
| I5 | Inconsistency | MEDIUM | plan, research D2, routes, content-schema, T001, T013, T052 | `client/messages/en/marketing.json` (DR-055) | `client/messages/en.json`, `marketing` namespace |
| I6 | Inconsistency | MEDIUM | routes footer, FR-003 | Short testnet wording | DR-037 wording |
| I7 | Inconsistency | MEDIUM | research D10 | Analytics in the root layout (DR-041) | Loader in `(marketing)` only |
| I8 | Underspecification | MEDIUM | FR-024, research D15, T044 | Addresses shown before email routing works, `hello@` missing | DR-053 gate |
| I9 | Underspecification | MEDIUM | FR-014, fee-calculator | DR-010 currency default ignored | USD server render, KES for Africa/Nairobi |
| I10 | Inconsistency | MEDIUM | research D14 | Constants from docs | `docs/specs/constants.md` (DR-014) |
| I11 | Duplication | MEDIUM | plan, integrations, T028 | Second real versus mocked renderer | 013's component (DR-047) |
| I12 | Inconsistency | MEDIUM | integrations | Envelope lacks `param`, `doc_url`, `X-Request-Id` | DR-002, DR-003 |
| I13 | Inconsistency | MEDIUM | routes, T053 | Missing disclosure and report links, wrong `/press` note | Fix links |
| I14 | Underspecification | MEDIUM | research D9, seo-and-og | Robots miss private routes | Add disallows and sitemap exclusions |
| I15 | Inconsistency | MEDIUM | SC-009, T059, plan | Single freeze (DR-050) | Feature freeze then recheck before the tag |
| E2 | Coverage | MEDIUM | T001, T053, T057, T059 | Missing or wrong traces | Add traces |
| I16 | Inconsistency | LOW | FR-003, FR-006 | DR-056 and DR-057 not cited | Cite them |
| L1 | Style | LOW | plan Scale/Scope | 13 routes against the map's 16 | Restate |

## What changed

spec.md (FR-001, 003, 006, 007, 014, 021, 024, 028, 040 rewritten, US5 and US7 updated, new no JavaScript waitlist edge case, SC-009, assumptions cite DR-010, 014, 041, 047, 053, 054, 055), plan.md, research.md (D2, D3, D4, D9, D10, D14, D15, D16, D18), data-model.md, contracts routes, integrations, content-schema, fee-calculator and seo-and-og, quickstart.md (scenarios 2, 5, 8, 9, 11, new 12), tasks.md (T001 to T059 kept, citations and fixes in about 30 tasks), checklists/requirements.md.

## Final status

All CRITICAL, HIGH and MEDIUM findings are fixed and every mandatory item passes. No retired names, `lib/copy.ts`, Caddy or bare `Request-Id` remain, and every constrained field is cited.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 42 |
| FRs with at least one task | 42 of 42 |
| Tasks | 59 |
| Unmapped tasks | 0 |

## Cross feature items

012 and 005 need contracts for `GET /app/public/stats` and `GET /app/tutors/{slug}/public`. 013 must use the DR-047 path. 015 lists `help_article_rated` for 003 and has no calculator event or `health` target. 016 asks 003 to serve `client/public/submission/`. These are tracked in `docs/specs/analysis-report.md`.
