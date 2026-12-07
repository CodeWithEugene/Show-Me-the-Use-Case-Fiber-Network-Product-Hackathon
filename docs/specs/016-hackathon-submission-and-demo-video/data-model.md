# Data model: Hackathon submission and demo video

016 owns `SubmissionAsset` and its specialisations. They are tracked in Markdown under `docs/8. submission/` (and after the freeze in the continuation repository), not in the database, as `docs/specs/README.md` states. "Fields" below are the columns of the inventory tables in `docs/8. submission/submission/README.md` and the files named per entity. Types are given so the inventory stays consistent and the submission check can validate it.

## Shared types

| Type | Meaning |
|---|---|
| `AssetStatus` | One of `draft`, `ready`, `verified`, `submitted`, `frozen`, `retired` |
| `Role` | One of `P` (product and market), `F` (Fiber and backend), `W` (web), `D` (design and video), as in the day plan. While the entry is solo (PD-01), one person holds every role |
| `UtcTime` | ISO 8601 in UTC, for example `2026-12-18T15:00:00Z` |
| `Url` | Absolute `https://` URL |
| `RepoPath` | Path relative to the repository root |
| `PaymentRef` | `0x` followed by 64 lowercase hex characters (a Fiber payment hash) |
| `TxHash` | `0x` followed by 64 lowercase hex characters (a CKB testnet transaction hash) |

## State transitions for every asset

```
draft ──► ready ──► verified ──► submitted ──► frozen ──► retired
  ▲         │          │
  └─────────┴──────────┘  (a failed check returns the asset to draft)
```

* `draft` to `ready`. The owner says the content is complete with no placeholder tokens.
* `ready` to `verified`. A second teammate runs the check named in `verify` and records the result.
* `verified` to `submitted`. The asset is on CKBoost or linked from it.
* `submitted` to `frozen`. The `v1.0.0-hackathon` tag exists and includes it.
* `frozen` to `retired`. After results, when a newer version exists in the continuation repository. Frozen copies are never edited.

## SubmissionAsset (base)

| Field | Type | Constraints |
|---|---|---|
| `id` | string | Unique, kebab case, for example `video-final`, `shot-04` |
| `kind` | enum | `answer`, `video`, `screenshot`, `readme-block`, `deck`, `evidence-snapshot`, `claim`, `team`, `post`, `funding`, `log` |
| `title` | string | 3 to 80 characters |
| `owner` | `Role` | Required |
| `reviewer` | string | Required, a named person different from the owner. For a solo entry this is an outside reviewer who did not author the asset |
| `status` | `AssetStatus` | Required, follows the transitions above |
| `location` | `RepoPath` or `Url` | Required once `ready` |
| `verify` | string | The quickstart scenario id that proves it, for example `Q3` |
| `due` | `UtcTime` | Required. No due time after `2026-12-18T15:00:00Z` for assets in stories 1 to 11 |
| `notes` | string | Optional |

Index. The inventory table is ordered by `due`, then `id`.

## CkboostField

One quest field. Lives in `contracts/ckboost-fields.md` (contract) and `docs/8. submission/submission/10-ckboost-field-answers.md` (text).

| Field | Type | Constraints |
|---|---|---|
| `quest` | string | Quest title as published, for example "Share project details" |
| `label` | string | Field label exactly as published |
| `source` | `RepoPath` | Draft file and heading the answer comes from |
| `long_text` | string | Plain text, no markdown tables, no emoji, no placeholder tokens |
| `short_text` | string | 600 characters or fewer, required when `long_text` is longer than 600 characters |
| `links` | `Url[]` | Absolute https only |
| `pasted_check` | boolean | True only after the platform text was re-read and matched the draft |

Relationship. Each `CkboostField` maps to exactly one `SubmissionAsset` of kind `answer`. Every published field maps to one row (FR-002).

## VideoCut

| Field | Type | Constraints |
|---|---|---|
| `id` | enum | `video-fallback` (recorded 13 Dec) or `video-final` |
| `runtime_seconds` | integer | At most 285 (4 minutes 45 seconds) |
| `scenes` | integer[] | Must equal the scene ids 1 to 8 of `contracts/video-scenes.md`, in order. `video-fallback` may omit scene 8 detail |
| `resolution` | string | `1920x1080` master, 720p rendition available on the platform |
| `captions_burned_in` | boolean | Must be true |
| `caption_file` | `RepoPath` | `docs/8. submission/submission/video/dakika-demo.en.srt` |
| `music_track` | string or null | Null means no music |
| `music_licence` | string | Required when `music_track` is set. Licence wording and source URL |
| `music_downloaded` | `UtcTime` | Required when `music_track` is set |
| `consent_refs` | string[] | 015 research participant ids for every person shown or quoted by name |
| `primary_url` | `Url` | Unlisted YouTube link |
| `backup_url` | `Url` | Release asset URL on the `v1.0.0-hackathon` release (final cut only), playable by judges with read access |
| `playback_checks` | string[] | Must include `logged-out-laptop`, `logged-out-phone`, `no-claim`, `unlisted` before `verified` |

## Screenshot

| Field | Type | Constraints |
|---|---|---|
| `file` | `RepoPath` | Under `docs/8. submission/submission/screenshots/`, names as in `contracts/screenshots.md` |
| `route` | string | A route from the client route map in `docs/specs/README.md` |
| `state` | string | The state captured, for example "live session, 4 minutes paid" |
| `viewport` | string | `1280x800` desktop or `390x844` phone, before resize |
| `bytes` | integer | Less than 81,920 |
| `width_px` | integer | At least 1,200 for desktop, at least 390 for phone |
| `alt_text` | string | 125 characters or fewer, plain words, describes content and state |
| `user_facing` | boolean | If true, no crypto vocabulary may be visible |
| `privacy_ok` | boolean | True only after the privacy checklist passes |
| `public_url` | `Url` | `https://dakika.codewitheugene.top/submission/screenshots/<file>`, served from `client/public/submission/screenshots/`, loads without a sign in (the repository is private under PD-02) |

## EvidenceItem

A row of the README evidence block or the evidence snapshot.

| Field | Type | Constraints |
|---|---|---|
| `key` | enum | The row keys in `contracts/readme-evidence-block.md` |
| `value` | string | No placeholder tokens. `PaymentRef` or `TxHash` format where the key requires it. A `PaymentRef` comes from a demo account session only, never a pilot session (DR-048) |
| `link` | `Url` or null | Must answer HTTP 200 when present |
| `how_to_verify` | string | One sentence a judge can follow |
| `captured_at` | `UtcTime` | Required for numbers and references, taken from the evidence snapshot |

Constraint. Each numeric `value` in the README, answers and deck equals the same key in `11-evidence-snapshot.md` (FR-021).

## CriterionEvidence

| Field | Type | Constraints |
|---|---|---|
| `criterion` | enum | The nine criteria, exactly as listed in `contracts/scoring-map.md` |
| `evidence` | `Url[]` or `RepoPath[]` | At least two items |
| `self_score` | integer | 1 to 5 |
| `reason` | string | One sentence |
| `action` | string or null | Required when `self_score` is 3 or lower, with owner and due time before the feature freeze, unless `accepted_gap` is set |
| `accepted_gap` | string or null | Written acceptance with reason |

## PitchSlide

| Field | Type | Constraints |
|---|---|---|
| `number` | integer | 1 to 10, plus optional appendix slides A1 onward |
| `title` | string | 60 characters or fewer |
| `message` | string | One sentence the reader should remember |
| `sources` | `RepoPath[]` | At least one for every factual claim |
| `alt_texts` | string[] | One per image on the slide |

## TeamMember and TeamEvidence

| Field | Type | Constraints |
|---|---|---|
| `name` | string | As registered on CKBoost. The PD-01 default is one member, CodeWithEugene |
| `role` | `Role` | One or more |
| `responsibilities` | string | One line |
| `github` | `Url` | Required |
| `merged_prs` | integer | Counted from the repository at the freeze |
| `reviews_given` | integer | Counted from the repository at the freeze |
| `decisions_recorded` | integer | Entries authored in `docs/7. build-steps/04-spikes-and-decisions.md` |

Contact fields (Telegram, email) stay in CKBoost registration and are not copied into the public repository.

## AiAllowanceClaim

| Field | Type | Constraints |
|---|---|---|
| `tool` | string | Vendor and plan |
| `period` | string | Dates covered |
| `receipt_total` | decimal string | In the receipt's currency |
| `currency` | string | ISO 4217 code |
| `fx_rate` | decimal string or null | Required when `currency` is not USD, with its date and source |
| `claimed_usd` | decimal string | The lesser of the converted total and 20.00 |
| `receipt_location` | string | Team vault reference. Never a repository path |
| `redacted` | boolean | Must be true before upload |

## FreezeRecord

| Field | Type | Constraints |
|---|---|---|
| `feature_freeze_at` | `UtcTime` | `2026-12-17T09:00:00Z` (12:00 Nairobi), DR-050 step one |
| `submitted_at` | `UtcTime` | From the confirmation screenshot, at most `2026-12-18T15:00:00Z` as target and before the hard deadline `2026-12-18T23:59:00Z`. Full freeze (DR-050 step two) starts here |
| `tag` | string | `v1.0.0-hackathon` |
| `tag_commit` | string | 40 character SHA, equal to the commit running on the hosted deployment |
| `release_url` | `Url` | Release with the backup video attached |
| `ruleset` | string | Name of the ruleset blocking pushes and tag changes |
| `continuation_repo` | `Url` | The new `dakika` repository (DR-050) |
| `next_deployment` | `Url` | The `next` deployment, `https://next.dakika.codewitheugene.top`, with its own database, Fiber nodes, secrets and Cloudflare Tunnel hostname |

## JudgingCheck and OutageEntry

Lives in the continuation repository (`ops/judging-log.md`, `ops/outage-log.md`).

| Field | Type | Constraints |
|---|---|---|
| `week_of` | date | A Monday from 2026-12-21 to 2027-02-22 |
| `uptime_percent` | decimal | From the uptime monitor |
| `smoke_passed` | boolean | `pnpm smoke https://api.dakika.codewitheugene.top` (001's `server/scripts/smoke.ts`) against the submitted deployment |
| `demo_balance_ok` | boolean | Enough for five judge sessions |
| `renewals_ok` | boolean | Hosting and domain paid through 2027-02-28 |
| `messages_answered` | boolean | All within 24 hours |
| Outage `start`, `end` | `UtcTime` | Required |
| Outage `cause`, `fix` | string | Required. `fix` states whether any submitted file changed (expected no) |

## CommsPost

| Field | Type | Constraints |
|---|---|---|
| `channel` | enum | `nervos-talk`, `build-on-ckb` |
| `text_source` | `RepoPath` | Draft in the continuation repository |
| `approved_by` | string | Team lead name, required before posting |
| `posted_at` | `UtcTime` | Within 24 hours of `submitted_at` |
| `url` | `Url` | Link to the post or message |

## FundingApplication

| Field | Type | Constraints |
|---|---|---|
| `programme` | enum | `spark`, `community-fund-dao`, `advice-session` |
| `milestone` | string | Maps to one roadmap phase in `docs/8. submission/submission/07-roadmap-and-go-to-market.md` |
| `budget_usd` | integer | For `spark`, at most the programme maximum (currently 2,000) |
| `draft_due` | date | Spark 2027-01-15, DAO 2027-03-31, advice session 7 days after results |
| `status` | enum | `draft`, `posted`, `accepted`, `declined` |
