# Analysis: Platform foundations

Consistency review of `spec.md`, `plan.md`, `tasks.md`, `data-model.md`, `research.md`, `contracts/` and `quickstart.md` against `docs/specs/decisions.md` (DR-001 to DR-058), `docs/specs/constants.md`, the master map `docs/specs/README.md` and constitution v1.1.0. Run on 2026-12-04 with the speckit-analyze procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/001-platform-foundations`, `SPECIFY_FEATURE_NO_PERSIST=1`). No extension hooks are registered.

## Findings before changes

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| D1 | Constitution | CRITICAL | spec.md FR-021, plan.md structure, contracts/money-and-time.md, contracts/client-foundation.md, tasks.md T025, T040 | Display conversion was owned by 001 in `client/lib/money.ts` only. Principle II and DR-010 put it in 006's formatter, exported through 001's shared module for the client and server rendered documents | Add the shared formatter slot, make `client/lib/money.ts` a thin wrapper |
| D2 | Constitution | CRITICAL | plan.md Constraints, contracts/scripts-and-pipelines.md Client deploy, spec.md FR-062 | Single freeze after 18 December and "a fork or branch" for later work. Constitution and DR-050 require two steps and a separate repository and deployment | Rewrite as feature freeze plus full freeze, later work in `dakika` with a `next` deployment |
| I1 | Inconsistency | HIGH | spec.md FR-008, research.md R3, contracts/configuration.md | Constants sourced from `docs/5. solution/04-fiber-integration-design.md`. DR-014 makes `docs/specs/constants.md` the single registry | Cite the registry and refuse retired names |
| I2 | Inconsistency | HIGH | contracts/error-envelope.md, spec.md FR-015, tasks.md T028 | Envelope lacked `doc_url` and called `param` a pending request (DR-003) | Add both optional fields as decided |
| I3 | Inconsistency | HIGH | contracts/identifiers.md, tasks.md T026 | Prefix registry missed `eml`, `pev`, `wev`, `sln`, `whd`, `rpt`, `rrn`, `rci`, `rsl` and labelled DR-004 prefixes as requests | One table equal to the master map |
| I4 | Inconsistency | HIGH | contracts/domain-events.md, spec.md FR-041, tasks.md T078, T080, T084 | Catalogue had no internal events and the `webhooks` subscriber took `*`, so internal events could become webhooks (DR-044) | Add `visibility`, list internal events, refuse internal types for `webhooks` |
| C1 | Underspecification | HIGH | spec.md FR-024, contracts/api-conventions.md | No `Origin` check on state changing requests (DR-006), a security attribute with no requirement or task | New FR text, error code, contract section, tasks T105 and T106 |
| I5 | Inconsistency | MEDIUM | contracts/configuration.md, spec.md FR-010, tasks.md T019 | Client settings omitted `NEXT_PUBLIC_UMAMI_ORIGIN`, `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, `NEXT_PUBLIC_SENTRY_ORIGIN`, `NEXT_PUBLIC_CALL_ORIGIN` (DR-016) | Add them with owners |
| I6 | Inconsistency | MEDIUM | spec.md FR-069, US7 scenario 2, contracts/client-foundation.md, tasks.md T090, T093 | Copy check would fail the operator console and "For engineers" sections that DR-038 exempts | Exempt the `ops` namespace and `forEngineers` keys |
| I7 | Inconsistency | MEDIUM | plan.md Complexity Tracking | Rows justified dropping Caddy and adding cloudflared, but the pinned stack now names Cloudflare Tunnel and DR-040 retires Caddy | Remove the Caddy row, keep only the missing cloudflared version |
| I8 | Inconsistency | MEDIUM | contracts/client-foundation.md route groups | Master map routes missing (`/stories/[slug]`, `/waitlist/confirm`, `/design-system`, `/unsubscribe`, `/report`, `/s/[ses_id]`, `/s/[ses_id]/summary`, `/embed/[sln_id]`, `/og/tutor/[slug]`, `/.well-known/security.txt`). `/embed` must not inherit a shell (DR-051) | Complete the table and list routes outside the groups |
| I9 | Inconsistency | MEDIUM | contracts/api-conventions.md, spec.md FR-005 | `/hooks/*` surface from the master map absent. `/v1` CORS left open although DR-052 refuses browser calls | Add `/hooks`, state no CORS on `/v1` |
| I10 | Inconsistency | MEDIUM | quickstart.md Scenario 4, research.md R26, spec.md Assumptions | Cookie named `dakika_session` and described as a suggestion. DR-006 fixes `__Secure-dakika_session` | Use the decided name |
| I11 | Inconsistency | MEDIUM | plan.md Summary and Structure Decision, tasks.md T104 | `client/lib/copy.ts` replacement, `param`, prefixes and uuid listed as open requests though DR-001, DR-003, DR-004 and DR-055 settled them | Cite the decisions, narrow T104 to what is still open |
| A1 | Ambiguity | MEDIUM | spec.md FR-063, SC-003, Key Entities, tasks.md T099, T101, quickstart Scenario 12 | "The freeze" is ambiguous now that there are two | Name feature freeze or full freeze each time |
| G1 | Coverage | MEDIUM | spec.md FR-028 | Log rotation had no task citing it (T051 implements it) | Cite FR-028 on T051 |
| G2 | Coverage | MEDIUM | tasks.md T007, T015, T020, T103, T104 | Tasks with no FR, story or SC reference | Add references |
| G3 | Coverage | MEDIUM | spec.md SC-004 | Deploy time criterion had no task | T103 times the hosted deploys |
| I12 | Inconsistency | LOW | contracts/client-foundation.md | Fonts left to 002 although the pinned stack names them. Testnet banner slot without the DR-037 wording | Name the fonts and the banner sentence |
| I13 | Inconsistency | LOW | spec.md Input line | Quotes Caddy and Fly from the original request | Keep the quote, note in Assumptions that DR-040 supersedes it |

Constrained fields. `DomainEvent.id`, `type`, `version`, `occurred_at`, `data`, `subject_id`, `correlation_id`, `livemode` are cited by T079 and `data` again by T084. `EventDelivery.event_id`, `subscriber`, `delivered_at` are cited by T079 and `subscriber` again by T084. No task states a constraint that contradicts `data-model.md`.

## Changes made

* `spec.md`. FR-005 adds `/hooks`. FR-008 cites `docs/specs/constants.md` and refuses retired names. FR-010 lists the DR-016 client settings. FR-015 adds `doc_url`. FR-021 moves display conversion to 006's formatter through the shared module. FR-024 adds the `Origin` check. FR-041 adds public and internal visibility and `start_at`. FR-062 states the two step freeze. FR-066 names `client/messages/en.json`. FR-069 adds the DR-038 exemptions. US4 and US7 scenarios, FR-063, SC-003, Key Entities and Assumptions updated (cookie, DR-001, Caddy and Fly superseded, pnpm version).
* `plan.md`. Summary, Constraints, Scale, Constitution Check (II, III, VI), post design re-check, source tree (`money-display.ts`, `origin-check.ts`), Structure Decision and Complexity Tracking aligned.
* `research.md`. R3, R7, R9, R20, R22, R23 and R26 aligned with DR-014, DR-003, DR-010, DR-050, DR-038, DR-055 and DR-006.
* `contracts/error-envelope.md`. `doc_url`, `origin_not_allowed`, mapping rule 7.
* `contracts/identifiers.md`. Single registry equal to the master map.
* `contracts/api-conventions.md`. `/hooks` surface, no CORS on `/v1`, `Origin` check section.
* `contracts/domain-events.md`. `visibility`, internal events table, `webhooks` limited to public types, payload naming rules from DR-022.
* `contracts/money-and-time.md`. Display formatter section owned by 006 and exported by 001.
* `contracts/configuration.md`. Registry as constants source, retired names refused, DR-016 client settings.
* `contracts/client-foundation.md`. Complete route groups, routes outside groups, fonts, DR-037 banner, DR-038 exemptions, `client/lib/money.ts` ownership.
* `contracts/scripts-and-pipelines.md`. Freeze section for DR-050.
* `quickstart.md`. Origin and `doc_url` checks, cookie name, money via the shared formatter, freeze wording, copy check exemptions, new Scenarios 15 and 16.
* `tasks.md`. T007, T010, T011, T015, T019, T020, T025, T026, T028, T030, T040, T051, T078, T080, T084, T090, T093, T099, T101, T103, T104 and the strategy updated. New tasks T105 and T106 (Origin check test and hook) and T107 (freeze documentation). Existing ids unchanged.
* `checklists/requirements.md`. Pass 2 note.

## Final status

All CRITICAL, HIGH and MEDIUM findings are fixed inside this folder. The LOW findings I12 and I13 are also fixed. A re-run of the detection passes finds no constitution conflict, no stale decision, no retired constant name and no task format error.

Remaining issues need changes outside this folder.

1. `docs/specs/README.md`, section Constants, still says constants live in `docs/5. solution/04-fiber-integration-design.md` and `server/README.md`. DR-014 makes `docs/specs/constants.md` the registry.
2. `docs/specs/README.md`, API surface table, does not list `/livez` separately from health or the `Origin` check, and the error code `origin_not_allowed` is new. Recommend adding a DR for the `Origin` rejection code.
3. 006 still states that display conversion lives only in `client/lib/money.ts` (`006/plan.md`, `006/research.md`, `006/tasks.md` T019, T020) and its `contracts/ui-routes.md` still names `client/lib/copy.ts`. DR-010 needs the formatter in `server/src/shared/money-display.ts`, re-exported by 001, with `client/lib/money.ts` as a thin wrapper. 006 also uses `NETWORK=testnet` where 001 uses `DAKIKA_ENV`.
4. 004, 011 and 014 must use the `origin_not_allowed` code and the `/app` and `/ops` Origin hook instead of adding their own.
5. `server/README.md` and `docs/7. build-steps/01-environment-setup.md` still mention older Node and pnpm versions (tracked by T104).

## Coverage

| Metric | Before | After |
|---|---|---|
| Functional requirements | 73 | 73 |
| Tasks | 104 | 107 |
| FRs with at least one task | 72 (FR-028 missing) | 73 (100 percent) |
| Tasks with no FR, story or SC | 5 | 0 |
| Buildable success criteria without a task | 1 (SC-004) | 0 |
| CRITICAL issues | 2 | 0 |
