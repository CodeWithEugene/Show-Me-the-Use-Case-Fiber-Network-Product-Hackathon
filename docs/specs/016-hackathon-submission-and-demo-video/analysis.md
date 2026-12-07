# Analysis report: 016 Hackathon submission and demo video

Consistency review run on 4 December 2026 against `docs/specs/decisions.md`, `docs/specs/constants.md`, the master map and constitution v1.1.0, using the `speckit-analyze` procedure with `SPECIFY_FEATURE_DIRECTORY=docs/specs/016-hackathon-submission-and-demo-video` and `SPECIFY_FEATURE_NO_PERSIST=1`. No `.specify/extensions.yml` exists, so no hooks ran.

## Findings before changes

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| D1 | Decision | HIGH | US4 sc1, FR-023, research R11 R12 R20, quickstart Q3 to Q6, screenshots, evidence rule 4, T032 T039 | Assumed a public repo. PD-02 is private with read only judges and gitleaks | Private repo, gitleaks gate, hosted fallback files |
| D2 | Decision | HIGH | research R16, T026, FR-020, scene 4 | Pilot references could be published (DR-048) | Demo references only, blur pilot ones |
| D3 | Decision | MEDIUM | spec intro, scenes 4 and 6, T018 | Constants from the docs (DR-014) | Cite the registry |
| D4 | Decision | MEDIUM | end card, FR-013, deck slide 1 | Banner truncated (DR-037) | Full sentence |
| D5 | Decision | MEDIUM | FR-051, plan, ckboost 13, evidence 11, T065 | Real versus mocked from docs (DR-047) | `client/content/demo/real-vs-mocked.ts` |
| D6 | Decision | MEDIUM | US4 sc3, FR-024, Q4, T033 T034 | No DR-049 two window rule | Add it |
| D7 | Terminology | MEDIUM | scene 7, US2 | "cancelled" and "returns the deposit" (DR-021) | "released" |
| D8 | Decision | MEDIUM | actors, data-model, team template, deck 10, T014 T056 | Four person team assumed (PD-01) | Solo default, outside reviewer |
| D9 | Decision | MEDIUM | FR-031, US6, Q7, ops contract, FreezeRecord | Continuation called a fork (DR-050) | `dakika` repo, `next.dakika.codewitheugene.top` |
| D10 | Constitution | MEDIUM | T040, ops contract s1 | Gates after the freeze | Gates in the morning, freeze at 12:00 Nairobi |
| D11 | Inconsistency | MEDIUM | plan, JudgingCheck, video setup, quickstart | `smoke.sh` does not exist | `pnpm smoke https://api.dakika.codewitheugene.top` |
| D12 | Inconsistency | MEDIUM | evidence 4, scene 7 | `api.<domain>` placeholders | Master map hosts |
| D13 | Constant | LOW | team template | Pilot dates against `PILOT_WINDOW_START` and `PILOT_WINDOW_END` | Name the constants |
| C1 | Coverage | HIGH | data-model against tasks | Uncited constrained fields | Cite each |
| C2 | Coverage | MEDIUM | T003 T005 T068 T069 | No trace | Map to FR-022, FR-008, quickstart |
| C3 | Coverage | MEDIUM | tasks.md | No public screenshot task or decisions pass | Add T070 and T071 |

## What changed

spec.md (FR count unchanged at 53, decisions and pending defaults applied, two new edge cases), plan.md, research.md (R11, R12, R16, R17, R20, R23, new R28), data-model.md, all eight contracts, quickstart.md, tasks.md (T001 to T069 kept, eleven updated, T070 and T071 added), checklists/requirements.md.

## Final status

No CRITICAL, HIGH or MEDIUM issue remains. One LOW is kept on purpose, T044 cites OutageEntry fields by column name as the data model writes them. All mandatory items pass.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 53 |
| Success criteria | 14 |
| User stories | 13 (12 hackathon, 1 Later) |
| Tasks | 71 |
| FRs with at least one task | 53 of 53 |
| Unmapped tasks | 0 |
| Uncited constrained fields | 0 |

## Cross feature items

013 must keep listed demo receipts out of the reset and state DR-049 on `/demo-status`. 001 needs a gitleaks CI job. 003 should serve `client/public/submission/`. These are tracked in `docs/specs/analysis-report.md`.
