# Analysis of 004 Identity and accounts

**Date**: 2026-12-04 | **Procedure**: `speckit-analyze` (Spec Kit 1.4.7) with `SPECIFY_FEATURE_DIRECTORY=docs/specs/004-identity-and-accounts` and `SPECIFY_FEATURE_NO_PERSIST=1` | **Inputs**: spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md, tasks.md, checked against `docs/specs/decisions.md`, `docs/specs/constants.md`, `docs/specs/README.md` and constitution v1.1.0

The prerequisite check found every artifact. No `.specify/extensions.yml` exists, so no hooks ran.

## Findings before alignment

| ID | Category | Severity | Location | Summary |
|---|---|---|---|---|
| D1 | Constitution and decisions | CRITICAL | spec FR-020, plan, research R6, contracts/app-api-auth.md, quickstart scenario 5, tasks T008, checklist | Session cookie designed as `__Host-dakika_session` with no `Domain`, contrary to DR-006 |
| D2 | Inconsistency | HIGH | data-model.md | `uuid` primary keys on four tables, contrary to DR-001 |
| D3 | Inconsistency | HIGH | spec US5, FR-042, Assumptions, plan, research R9 | Retired `PAYMENT_RECORD_RETENTION_YEARS`, the registry name is `RECORD_RETENTION_YEARS` owned by 009 (DR-036) |
| D4 | Inconsistency | HIGH | spec US3 scenario 2 | Display currency defaulted by time zone, DR-010 sets KES for tutors and USD for students |
| D5 | Coverage | HIGH | spec FR-035, contracts/app-api-account.md, T049 | Developer access without 014's `api_terms` acceptance (DR-034) |
| D6 | Inconsistency | HIGH | contracts/email-templates.md, service-interface.md, app-api-account.md | Deletion notice by direct call although `account.deletion_scheduled` exists (DR-030). Templates marked Later although DR-031 puts them in scope |
| D16 | Coverage | HIGH | tasks vs data-model.md | No explicit `Entity.field` citations for constrained fields |
| D19 | Coverage | HIGH | spec, contracts, tasks | No embed sign in context or partitioned embed cookie, which DR-006 and 011/FR-063 require of 004 |
| D20 | Inconsistency | HIGH | contracts/events.md | `account.created` described as a webhook, DR-044 makes every `account.*` event internal |
| D7 | Inconsistency | MEDIUM | spec US7, FR-047, R14, ui-routes | "First name or nickname" with no first name rule (DR-035) |
| D8 | Underspecification | MEDIUM | spec FR-041, deletion contract | DR-036 forfeiture warning had no requirement, acknowledgement or test |
| D9 | Inconsistency | MEDIUM | contracts/events.md, spec scope | Internal events described as unregistered. DR-044 registers them |
| D10 | Ambiguity | MEDIUM | spec FR-053 | "Shared copy table" undefined. DR-055 fixes `client/messages/en.json` |
| D11 | Inconsistency | MEDIUM | spec Assumptions, checklist | Constants said to live in plan.md and `server/README.md`. DR-014 makes `docs/specs/constants.md` the registry |
| D12 | Inconsistency | MEDIUM | research R7 | Origin exemption pointed at 014's unsubscribe. DR-033 moves it to 010's `POST /app/unsubscribe` |
| D13 | Inconsistency | MEDIUM | plan Project Structure | Flat client paths disagree with tasks and 001's `(app)` and `(ops)` groups |
| D14 | Coverage | MEDIUM | FR-010 | Alert to 012 on failed code send had no task |
| D15 | Coverage | MEDIUM | FR-051 | Account endpoint rate limits and account audit entries had no task |
| D17 | Underspecification | MEDIUM | research R15, contract | Sign out did not say the cookie is cleared with the same `Domain`, and disagreed with 014 on `Clear-Site-Data` |
| D21 | Duplication | MEDIUM | research R7, T010 | 004 defined its own Origin hook and `origin_not_allowed` code, which 001 now owns as a shared hook and code |
| D18 | Inconsistency | LOW | plan | Research decision count stale |

Counts before. CRITICAL 1, HIGH 8, MEDIUM 11, LOW 1.

## Changes made

* Cookie. FR-020, US1, plan, research R6, app-api-auth contract, quickstart scenario 5, T007, T008 and the checklist use `__Secure-dakika_session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Domain=dakika.codewitheugene.top` (omitted on localhost). Protection is the opaque token plus the Origin allow list. Sign out clears with the same `Domain` and sends only `Clear-Site-Data: "cache"`, matching 014's security headers contract (R15, T031).
* Embed sign in. New FR-054, the `auth_sessions.context` and `auth_sessions.session_link_id` fields, an embed section in the auth contract and new task T068. The embed cookie is `__Host-dakika_embed` with `Secure`, `HttpOnly`, `SameSite=None`, `Partitioned`, `Path=/`, bound to the session link and gated by 011's `isEmbedAllowed`.
* Ids. Prefixed `text` keys `usr_`, `sic_`, `aus_`, `adr_`, `dxr_`, stated in T005.
* Retention. `RECORD_RETENTION_YEARS` read from 009's entry. T002 registers exactly the 15 constants listed for 004.
* Display currency. KES for tutors and USD for students in spec, data model, contract, T023 and quickstart.
* Developer access. FR-035, US4, research R16, account contract, service interface, UI, quickstart 7a, T046, T049, T051 require the `api_terms` acceptance in one transaction through 014's `recordPolicyAcceptance` with slug `api-terms` and capture method `developer_access`. Sign up terms do not cover developer use.
* Notifications. Research R17 and FR-001, FR-031, FR-041 state the mechanism per email. `sendCode` for codes, `sendSecurityNotice` for `email_changed` and `email_change_address_taken`, `account_deletion` sent by 010 from `account.deletion_scheduled`. DR-031 scope and DR-045 suppression noted.
* Events. FR-015 and events.md state that `account.created` and the other `account.*` events are internal and never webhooks (DR-044).
* Service interface. `authenticateUpgrade` accepts either cookie and returns `{ userId, embedLinkId? }` so 007 can enforce 011's `isEmbedAllowed` (T033). `getDisplayCurrency` and `setDisplayCurrency` are exported for 005 and 006 (DR-010, T043).
* Origin. R7, T010 and the auth contract reuse 001's shared Origin hook and its `origin_not_allowed` code, with 010's `POST /app/unsubscribe` as the only exemption.
* Minors. `learner_name` is one first name with no digits across spec, data model, contracts, R14, UI, quickstart and T041.
* Forfeiture. FR-041 and US5 require the warning. Contract adds `testnet_balance_forfeit` and `balance_forfeit_acknowledged`. UI adds "I understand". T053, T055, T057 cover it.
* Copy, constants, paths. FR-053 names `client/messages/en.json`. Assumptions point to `docs/specs/constants.md`. Plan uses `(app)` and `(ops)`.
* Coverage. T021 raises the 012 alert. T067 covers account rate limits and audit entries. T008, T010, T019, T020, T023, T043, T047, T049, T054, T055, T060, T068 cite data-model.md fields.

## Final status

All CRITICAL, HIGH and MEDIUM findings are resolved, and D18 too. Remaining LOW. FR-032 escaping relies on React's default escaping with no dedicated task. SC-001 to SC-003 are pilot metrics measured by 015.

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 54 (FR-054 added) |
| FRs with at least one task | 54 (100 percent) |
| Success criteria needing build work | 8 (SC-004 to SC-011), all covered |
| Total tasks | 68 (T001 to T068, T067 and T068 new, existing ids stable) |
| CRITICAL issues remaining | 0 |

## Cross feature issues outside this folder

1. `docs/specs/README.md` should register `sic_`, `aus_`, `adr_`, `dxr_` under DR-004, and its internal event line should say every `account.*` event is internal, `account.created` included (DR-044).
2. 011 should name the embed cookie `__Host-dakika_embed` in its embed contract and confirm `isEmbedAllowed` is callable from 004's sign in.
3. 010 must accept `sendCode` purpose `deletion` and consume `account.deletion_scheduled` and `account.deletion_cancelled` (already in 010's contracts).
4. `client/README.md` still lists `lib/copy.ts` and a flat `app/` tree.
5. `docs/5. solution/05-data-model-and-api.md` keeps the `uuid` user id and short auth paths (T066).
6. 012 says audit entries are kept at least 1 year, while 004 keeps them with payment records for `RECORD_RETENTION_YEARS`. One rule is needed.
