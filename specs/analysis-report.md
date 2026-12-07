# Cross feature analysis report

The `speckit-analyze` pass over all 16 features, run on 4 December 2026 after every folder was aligned with [`decisions.md`](decisions.md), [`constants.md`](constants.md), the master map in [`README.md`](README.md) and constitution v1.1.1. Each feature's own findings, changes and coverage are in its `analysis.md`.

## Verdict

> **Correction, 7 December.** The verdict below covers internal consistency only. It does not hold for feasibility in the time left. See [`docs/9. critique`](../docs/9.%20critique/README.md), which recommends cutting about 80 percent of the scope to the demo critical path.

**Ready for implementation.** Every feature has a complete spec, plan, research, data model, contracts, quickstart and tasks. No CRITICAL, HIGH or MEDIUM finding remains in any feature. Every functional requirement maps to at least one task, every task line follows the strict Spec Kit format, and the cross feature interfaces agree on names, payloads and ownership. The open items below are product owner decisions and time boxed spikes that the build plan already schedules, not gaps in the specification.

## Coverage (measured from the files)

| # | Feature | User stories | Functional requirements | Success criteria | Tasks | Requirements without a task |
|---|---|---|---|---|---|---|
| 001 | platform-foundations | 8 | 73 | 11 | 107 | 0 |
| 002 | brand-identity-design-system | 8 | 62 | 10 | 72 | 0 |
| 003 | marketing-website | 9 | 42 | 10 | 61 | 0 |
| 004 | identity-and-accounts | 7 | 54 | 11 | 68 | 0 |
| 005 | tutor-workspace | 9 | 58 | 8 | 70 | 0 |
| 006 | money-layer | 10 | 63 | 8 | 91 | 0 |
| 007 | live-sessions | 9 | 128 | 13 | 97 | 0 |
| 008 | bookings-and-deposits | 8 | 53 | 9 | 61 | 0 |
| 009 | receipts-and-statements | 8 | 44 | 9 | 51 | 0 |
| 010 | notifications | 12 | 55 | 10 | 88 | 0 |
| 011 | developer-platform | 9 | 86 | 11 | 100 | 0 |
| 012 | operator-console | 8 | 49 | 8 | 71 | 0 |
| 013 | demo-mode-and-judge-experience | 8 | 32 | 7 | 57 | 0 |
| 014 | trust-safety-and-legal | 11 | 73 | 12 | 127 | 0 |
| 015 | analytics-research-and-growth | 7 | 42 | 8 | 59 | 0 |
| 016 | hackathon-submission-and-demo-video | 13 | 53 | 14 | 71 | 0 |
| | **Total** | 144 | 967 | 159 | 1251 | 0 |

Requirement coverage counts any citation of a requirement in `tasks.md`, including ranges such as "FR-002 to FR-005".

## How the analysis ran

1. **First pass.** Ten authors wrote the 16 folders in parallel from the master map, the authoring guide and the docs. Each validated its spec against the Spec Kit quality checklist.
2. **Consolidation.** About 120 cross feature items raised by the authors were resolved once in `decisions.md` (DR-001 to DR-064) and the constants registry was built from every plan (`constants.md`). The master map, constitution (1.0.0 to 1.1.1), docs and READMEs were updated.
3. **Second pass.** Five reviewers each aligned a disjoint set of folders with the decisions and ran `speckit-analyze` per feature, fixing every CRITICAL, HIGH and MEDIUM finding in place.
4. **Third pass.** Interface mismatches found by reviewers in folders they did not own were relayed to the owning reviewer or fixed by the coordinator, then coverage and task format were checked mechanically across all folders.

## Findings fixed, by theme

| Theme | Examples | Decisions |
|---|---|---|
| Ids and conventions | uuid keys replaced by prefixed text ids, `X-Request-Id`, `/app/*` paths, error `param` and `doc_url`, event envelope `occurred_at` | DR-001 to DR-005, DR-063 |
| Cookies and origins | `__Host-` session cookie replaced by `__Secure-dakika_session` on the shared domain, partitioned embed cookie, one Origin check with `origin_not_allowed` | DR-006, DR-059, DR-064 |
| Money | Display formatter moved to a shared module used by client, emails and receipts, rate frozen at booking, cap includes deposit and fees, one late cancel constant | DR-010 to DR-016 |
| Sessions and deposits | Deposit terminal states `settled` and `released`, fixed reason list, attach with locking, early end billing, G1 exceptions disclosed, demo speed only for demo tutors | DR-020 to DR-029 |
| Notifications, consent, legal | Events only (no direct calls), reminders at 60 and 10 minutes, consent ownership, `/unsubscribe`, API terms, adults only pilot, banner wording, banned word rule without blanket page exemptions | DR-030 to DR-038, DR-061 |
| Platform, ops, demo | Cloudflare Tunnel and no Caddy, self hosted analytics, metrics split, public events only in webhooks, demo accounts never emailed and never hold webhooks, demo liquidity refills, one real versus mocked source, judge guide rule, two step freeze | DR-040 to DR-058, DR-062 |

## Open items before or during the build

### Product owner decisions (`decisions.md`, pending)

| Id | Decision | Default until decided |
|---|---|---|
| PD-01 | Team members and roles | Solo entry by CodeWithEugene with a named outside reviewer |
| PD-02 | Repository visibility for judges | Private, judges invited read only, gitleaks in CI |
| PD-03 | A pilot tutor willing to be filmed | Persona with a "Persona" label |
| PD-04 | Destination inbox for Cloudflare Email Routing | The owner's existing inbox |
| PD-05 | Resend plan and limits | Free tier, demo accounts never emailed |
| PD-06 | Advocate review of policies, retention and the Regulation 26 reading | Drafts labelled for review |
| PD-07 | Kenyan trademark search for "Dakika" | Keep the name, fallbacks recorded |
| PD-08 | VPS provider and backup option | Decided on day 1 |

### Time boxed spikes (`docs/7. build-steps/04-spikes-and-decisions.md`)

| Spike | Question | Fallback already specified |
|---|---|---|
| D1 | CKB KeyWay hosted nodes or our own node pool, and the on chain reserve a receiving node needs | Own node pool (006) |
| D2 | Dakika's fee collected as the hub routing fee | Separate fee invoice every 10 minutes |
| D3 | `cancel_invoice` on a `Received` hold invoice (supported in the v0.10.1 source) | Settle and refund behind the same function (008) |
| D4 | Embedded call provider (Daily Prebuilt first, then JaaS) | "Use your own call" mode with presence only |
| D5 | Testnet RUSD obtained | CKB with USD and KES display |

### Things to verify on real infrastructure

1. The `__Secure-` session cookie with `Domain=dakika.codewitheugene.top` and the partitioned embed cookie, on localhost and on the hosted domains, including Safari.
2. Resend inbox placement for sign in codes on day 1, with Postmark as the fallback.
3. The CKB testnet explorer link format used in the README evidence block.
4. The CKBoost submission quest fields when they open (expected around 11 December).
5. The KES display rate, set from a current published rate on day 1.

## Where to start building

Follow the build order in [`README.md`](README.md) (001, then 004 and 006, then 007, 008 and 009, with 012 and 013 for the demo) and the day plan in [`docs/7. build-steps/03-day-by-day-plan.md`](../docs/7.%20build-steps/03-day-by-day-plan.md). Run `/speckit-implement` per feature against its `tasks.md` and `/speckit-converge` before the feature freeze at 12:00 Nairobi on Thursday 17 December.
