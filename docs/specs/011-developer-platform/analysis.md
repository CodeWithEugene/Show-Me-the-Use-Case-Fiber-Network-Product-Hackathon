# Analysis report: 011 Developer platform

Consistency pass run on 4 December 2026 with the `speckit-analyze` procedure (`SPECIFY_FEATURE_DIRECTORY=docs/specs/011-developer-platform`, `SPECIFY_FEATURE_NO_PERSIST=1`) against `docs/specs/decisions.md`, `docs/specs/constants.md`, the master map and constitution v1.1.x. No `.specify/extensions.yml` exists, so no hooks ran. The OpenAPI outline parses with PyYAML.

## Findings before alignment

| Severity | Count | Main items |
|---|---|---|
| HIGH | 4 | Quickstart used webhooks on demo accounts (DR-045, DR-029). Nothing enforced that demo accounts cannot register webhooks. Nothing stopped internal events going out as webhooks (DR-044). OpenAPI server URL lacked `/v1` and constrained fields lacked `Entity.field` citations in tasks |
| MEDIUM | 9 | `api_terms` acceptance (DR-034), direct calls to 010 (DR-030), analytics names differing from 015, link expiry wording, the reference "Try it" panel (DR-052), demo speed edge case, link lifetime minimum, missing 008 booking states, DR-038 copy rule |
| LOW | 3 | `origin_not_allowed` reuse (DR-059), shared `source.config.ts` (DR-054), stale "requested" wording |

## What changed

* The quickstart has two parts. Part one uses the demo tutor and student and ends at a browser message from the embed. Part two uses the developer's own accounts and ends at a verified webhook.
* New FR-084 (only public events are delivered), FR-085 (demo accounts get 403 `demo_webhooks_disabled` through 013's guard) and FR-086 (no "Try it" panel on the reference).
* Webhook fan out filters internal events, the OpenAPI servers block is `https://api.dakika.codewitheugene.top/v1`, every constrained field is cited, 015 event names are used, and DR references are added throughout.
* Developer portal copy uses technical words only inside 002's `ForEngineers` sections or `*.engineers.*` keys (FR-026, T073). Bad origins return 001's `origin_not_allowed`. Guides and the changelog use the shared `client/source.config.ts`.
* New tasks T099 (endpoint integration test) and T100 (013's nightly reset calls `closeAccount` for demo accounts).

## Final status

No CRITICAL, HIGH or MEDIUM finding remains inside the folder. The constitution check passes, with one justified exception (an API key secret is shown once to its owner).

## Coverage

| Measure | Value |
|---|---|
| Functional requirements | 86 |
| FRs with at least one task | 86 of 86 |
| Tasks | 100 (T001 to T100) |
| OpenAPI operations | 23, of which 13 are MVP |

## Cross feature items

Items for 004, 007, 008, 013, 014 and 015 were sent to their owners and are tracked in `docs/specs/analysis-report.md`.
