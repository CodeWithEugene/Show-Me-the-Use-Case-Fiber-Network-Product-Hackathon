# Data model: Trust, safety and legal

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Date**: 2026-12-04

Entities owned by 014 per the Data ownership table in `docs/specs/README.md` (`PolicyDocument`, `PolicyAcceptance`, `ConsentRecord`, `AbuseReport`), plus the Later entities `UserBlock` and `PrivacyRequest` listed for 014 in the same table. Tables live in PostgreSQL 18.7 through Drizzle. Times are `timestamptz` in UTC. Every primary key is a prefixed public id (prefix plus 22 random URL safe characters) stored as `text`, and every reference to another entity is the referenced entity's prefixed `text` id (DR-001). Prefixes are `pol_` PolicyDocument, `pla_` PolicyAcceptance, `cns_` ConsentRecord, `rpt_` AbuseReport, `rpe_` AbuseReportEvent, `ubk_` UserBlock and `prq_` PrivacyRequest. Only `rpt_` is registered in `docs/specs/README.md` so far, and registering the others under DR-004 is listed in `analysis.md`. No money amounts are stored by this feature.

Other features' entities are referenced by id only and read through their owner's service.

## Shared rules

* Every table is append only or has a defined state machine. None of them is ever updated in bulk by another feature.
* Personal free text (report descriptions, operator notes, evidence notes) is plain text, never HTML, and is redacted from logs (FR-060).
* `subject_ref_hash` and `user_ref_hash` are `HMAC-SHA256(PSEUDONYM_KEY, id)` over the subject's prefixed text id (for example `usr_...` or `wls_...`) as 64 lowercase hex characters, written at insert. They keep evidence linkable after 004 deletes or anonymises a user (FR-063). `PSEUDONYM_KEY` is a new secret held like other secrets (constitution VI).
* `request_id` is the `req_` id of the HTTP request that caused the row (001).

## PolicyDocument (`policy_documents`)

One immutable published version of one policy. Seeded from `server/src/legal/policy-registry.ts`, which is checked against the MDX files in CI (research R1).

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, prefix `pol_` | |
| `slug` | enum `policy_slug` | NOT NULL | `terms`, `privacy`, `cookies`, `acceptable-use`, `deposits-and-refunds`, `safeguarding`, `testnet-demo`, `api-terms`, `responsible-disclosure`. `api-terms` is the `api_terms` policy of DR-034 |
| `version` | text | NOT NULL, matches `^[1-9][0-9]*\.[0-9]+$` | `MAJOR.MINOR` (research R2) |
| `version_major` | integer | NOT NULL, at least 1, equals the major part of `version` | For ordering and material checks |
| `version_minor` | integer | NOT NULL, at least 0 | |
| `title` | text | NOT NULL, 1 to 120 characters | |
| `acceptance_kind` | enum `accept`, `acknowledge`, `none` | NOT NULL, fixed per slug | `accept` for terms, acceptable-use, deposits-and-refunds, safeguarding, testnet-demo, api-terms. `acknowledge` for privacy, cookies. `none` for responsible-disclosure |
| `acceptance_gate` | enum `signup`, `developer_access`, `none` | NOT NULL, fixed per slug | `developer_access` for api-terms (FR-070), `none` for responsible-disclosure, `signup` for every other slug |
| `material` | boolean | NOT NULL | True exactly when `version_minor = 0` |
| `review_status` | enum `draft`, `advocate_reviewed` | NOT NULL | Drives the draft notice (FR-006) |
| `effective_at` | timestamptz | NOT NULL | May be in the future |
| `content_sha256` | char(64) | NOT NULL, lowercase hex | Hash of the MDX body without frontmatter |
| `change_summary` | text | NOT NULL, 1 to 280 characters | Shown on the page and in the change log |
| `published_at` | timestamptz | NOT NULL, default now | |

Indexes and constraints.

* Unique `(slug, version)`.
* Index `(slug, effective_at DESC)` for "version in force" lookups.
* Check `material = (version_minor = 0)`.
* A `BEFORE UPDATE OR DELETE` trigger raises an error, making rows immutable (FR-011).

Derived. The version in force for a slug is the row with the greatest `effective_at` not later than now. Two versions of the same slug may not share an `effective_at`.

## PolicyAcceptance (`policy_acceptances`)

One user accepting or acknowledging one policy version.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, prefix `pla_` | |
| `user_id` | text | NULL, `usr_` id, FK `users.id` ON DELETE SET NULL | NULL only after 004 hard deletes a user |
| `user_ref_hash` | char(64) | NOT NULL | Survives deletion |
| `policy_document_id` | text | NOT NULL, `pol_` id, FK `policy_documents.id` | |
| `kind` | enum `accept`, `acknowledge` | NOT NULL, must equal the document's `acceptance_kind` | |
| `attestation` | enum `adult_18_plus` | NULL. NOT NULL when the document slug is `terms` | Age attestation (FR-013, FR-027) |
| `capture_method` | enum `signup`, `developer_access`, `material_change`, `demo_seed`, `operator_recorded` | NOT NULL | `developer_access` only for the api-terms document (FR-071) |
| `accepted_at` | timestamptz | NOT NULL, default now | |
| `request_id` | text | NOT NULL for `signup`, `developer_access` and `material_change`, NULL for seeds | |

Indexes and constraints.

* Unique `(user_ref_hash, policy_document_id)`, so double submission is idempotent.
* Index `(user_id)`.
* Insert only. No updates or deletes except the retention job.

Validation at insert (service level). The referenced document must be the version in force at `accepted_at`, otherwise `conflict` with code `policy_version_stale` (FR-015).

## ConsentRecord (`consent_records`)

Append only events granting or withdrawing one purpose for one subject (FR-020, FR-021).

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, prefix `cns_` | |
| `subject_type` | enum `user`, `waitlist_signup` | NOT NULL | Waitlist signups are owned by 015 |
| `subject_id` | text | NULL after subject deletion, prefix `usr_` when `subject_type = user` and `wls_` when `waitlist_signup` | User id or 015 waitlist signup id |
| `subject_ref_hash` | char(64) | NOT NULL | |
| `purpose` | enum `consent_purpose` | NOT NULL | `marketing_email`, `research_participation`, `parental_consent_minor`. Named quotes and other research uses live only in 015's research registry (DR-032) |
| `action` | enum `grant`, `withdraw` | NOT NULL | |
| `wording_version` | text | NOT NULL, matches `^[a-z_]+@[0-9]+$` | For example `marketing_email@1`, keyed to the `legal.consent.*` strings in `client/messages/en.json` |
| `capture_method` | enum `signup_form`, `account_privacy`, `waitlist_form`, `unsubscribe_link`, `one_click`, `operator_recorded`, `carried_over` | NOT NULL | `unsubscribe_link` and `one_click` are written by 010's `/unsubscribe` handlers through the consent service (DR-033) |
| `operator_user_id` | text | `usr_` id, NOT NULL when `capture_method = operator_recorded`, else NULL | |
| `evidence_note` | text | NULL, at most 500 characters, NOT NULL when `operator_recorded` | Where the written consent is kept, never its content |
| `created_at` | timestamptz | NOT NULL, default now | |
| `request_id` | text | NULL | |

Indexes and constraints.

* Index `(subject_type, subject_id, purpose, created_at DESC)` for current state.
* Check `purpose <> 'parental_consent_minor' OR capture_method = 'operator_recorded'` in the MVP.
* Check `subject_type <> 'waitlist_signup' OR (purpose = 'marketing_email' AND capture_method IN ('waitlist_form', 'unsubscribe_link', 'one_click'))`. A waitlist subject only ever has marketing consent, written by 015's waitlist flow or withdrawn through an unsubscribe.
* Check `subject_id` prefix agrees with `subject_type`.

Derived. Current state for `(subject, purpose)` is the action of the newest row, or "never given" when no row exists. Never given counts as no consent.

Carry over. When 004 creates a user whose email matches a waitlist signup (015 lookup), the service writes a `carried_over` row for the user mirroring the waitlist subject's current `marketing_email` state (FR-025).

## AbuseReport (`abuse_reports`) and its history (`abuse_report_events`)

A report of a safety, conduct, fraud or privacy concern (FR-038 to FR-048). The events table is part of the same aggregate.

### `abuse_reports`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, prefix `rpt_` | Shown to the reporter as the reference |
| `source` | enum `user`, `visitor`, `system`, `operator` | NOT NULL | |
| `reporter_user_id` | text | `usr_` id, NOT NULL when `source = user`, else NULL, FK `users.id` ON DELETE SET NULL | |
| `reporter_contact_email` | text | NULL, only when `source = visitor`, lowercased, at most 254 characters | Optional |
| `reported_user_id` | text | `usr_` id, NULL, FK `users.id` ON DELETE SET NULL | Resolved server side from context, never trusted from the client |
| `reported_user_ref_hash` | char(64) | NULL | Set with `reported_user_id` |
| `category` | enum `report_category` | NOT NULL | User facing `child_safety`, `immediate_danger`, `harassment`, `inappropriate_content`, `fraud_or_scam`, `impersonation`, `account_compromised`, `payment_problem`, `privacy_concern`, `other`. System only `self_dealing_suspected`, `treasury_abuse_suspected`, `account_takeover_suspected` |
| `severity` | enum `urgent`, `normal` | NOT NULL, derived from category | Urgent for `child_safety`, `immediate_danger`, `account_compromised` |
| `status` | enum `report_status` | NOT NULL, default `received` | See state machine |
| `description` | text | NOT NULL, 20 to 5,000 characters for user and visitor sources | Plain text |
| `context_session_id` | text | NULL, matches `^ses_` | Also used for receipts |
| `context_booking_id` | text | NULL, matches `^bkg_` | |
| `context_tutor_id` | text | NULL, matches `^tut_` | |
| `involves_minor` | boolean | NOT NULL, default false | True for `child_safety`, or set by the operator |
| `legal_hold` | boolean | NOT NULL, default false | Blocks retention deletion of the report and linked session metadata (FR-037) |
| `burst` | boolean | NOT NULL, default false | Accepted beyond the rate limit (FR-045) |
| `assigned_operator_id` | text | NULL, `usr_` id | |
| `outcome` | enum `warning_issued`, `account_suspended`, `session_ended`, `content_removed`, `referred_to_authorities`, `referred_to_support`, `no_violation`, `duplicate` | NULL until `action_taken`, `no_action` or `closed` | |
| `external_reference` | text | NULL, at most 120 characters | For example a police occurrence number |
| `first_response_due_at` | timestamptz | NOT NULL | `created_at` plus `REPORT_URGENT_FIRST_RESPONSE_HOURS` or `REPORT_NORMAL_FIRST_RESPONSE_HOURS` |
| `first_response_at` | timestamptz | NULL | Set on the first transition out of `received` |
| `created_at` | timestamptz | NOT NULL, default now | |
| `updated_at` | timestamptz | NOT NULL | |
| `closed_at` | timestamptz | NULL | |
| `request_id` | text | NULL | |

Indexes. `(status, severity, created_at)` for the queue. `(reporter_user_id, created_at DESC)` for "My reports". `(reported_user_id)`. `(first_response_due_at) WHERE first_response_at IS NULL` for overdue alerts.

Checks. `severity` matches the category mapping. `outcome IS NOT NULL` when `status IN ('action_taken', 'no_action', 'closed')`. `closed_at IS NOT NULL` exactly when `status = 'closed'`. `reporter_contact_email IS NULL OR source = 'visitor'`.

### `abuse_report_events`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, prefix `rpe_` | |
| `report_id` | text | NOT NULL, `rpt_` id, FK `abuse_reports.id` ON DELETE CASCADE | |
| `type` | enum `status_change`, `note`, `assignment` | NOT NULL | |
| `from_status` | enum `report_status` | NULL unless `status_change` | |
| `to_status` | enum `report_status` | NOT NULL when `status_change` | |
| `note` | text | NULL, at most 5,000 characters | Internal, never shown to the reporter |
| `operator_user_id` | text | `usr_` id, NULL for system events | |
| `visible_to_reporter` | boolean | NOT NULL | True only for `status_change` |
| `created_at` | timestamptz | NOT NULL, default now | |

Insert only. Each event is mirrored to 012's audit log with the report id, never the note text.

### State machine (`report_status`)

```
received ──► triaging ──► action_taken ──► closed
                │   └───► no_action ─────► closed
                └───────► escalated_external ──► action_taken
                                         └─────► closed
closed ──► triaging   (reopen, operator only, note required)
```

| From | To | Who | Guard | Side effects |
|---|---|---|---|---|
| (new) | `received` | reporter, system, operator | Validation passes, rate limit or urgent | Set `first_response_due_at`. Urgent raises an alert through 012 and an operator email through 010 within one minute |
| `received` | `triaging` | operator | Assigns self or another operator | Set `first_response_at` |
| `triaging` | `action_taken` | operator | `outcome` set, note required | Any user affecting action is done through 012 operator actions |
| `triaging` | `no_action` | operator | `outcome` in `no_violation`, `duplicate`, `referred_to_support`, note required | |
| `triaging` | `escalated_external` | operator | `external_reference` or note naming the authority | Set `legal_hold = true` |
| `escalated_external` | `action_taken` or `closed` | operator | Outcome set | |
| `action_taken`, `no_action` | `closed` | operator | | Set `closed_at` |
| `closed` | `triaging` | operator | Note required | Clear `closed_at` |

Invalid transitions return `conflict` with code `invalid_report_transition`. A report against an operator (reported user has role `operator`) is visible only to the data protection lead role (012 permission).

## UserBlock (`user_blocks`) (Later)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, prefix `ubk_` | |
| `blocker_user_id` | text | `usr_` id, NOT NULL, FK `users.id` ON DELETE CASCADE | |
| `blocked_user_id` | text | `usr_` id, NOT NULL, FK `users.id` ON DELETE CASCADE | |
| `created_at` | timestamptz | NOT NULL, default now | |

Unique `(blocker_user_id, blocked_user_id)`. Check `blocker_user_id <> blocked_user_id`. Index `(blocked_user_id)`. Effect is two directional (research R24). Only the blocker deletes it.

## PrivacyRequest (`privacy_requests`) (Later)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | PK, prefix `prq_` | |
| `user_id` | text | NULL, `usr_` id, FK `users.id` ON DELETE SET NULL | NULL for former users or non users |
| `requester_email` | text | NOT NULL, lowercased | |
| `right` | enum `access`, `rectification`, `erasure`, `restriction`, `objection`, `portability`, `marketing_restriction` | NOT NULL | |
| `received_at` | timestamptz | NOT NULL | |
| `due_at` | timestamptz | NOT NULL | `received_at` plus 7 days for `access` and `marketing_restriction`, 14 days for `rectification`, `erasure`, `restriction`, `objection`, 30 days for `portability` (research R17) |
| `status` | enum `received`, `verifying`, `in_progress`, `completed`, `refused`, `withdrawn` | NOT NULL | |
| `verified_at` | timestamptz | NULL | Sign in code to the account email |
| `outcome_note` | text | NULL, at most 2,000 characters | |
| `refusal_reason` | text | NOT NULL when `refused` | Sent in writing |
| `closed_at` | timestamptz | NULL | |

Index `(status, due_at)`. An alert fires three days before `due_at` for open requests.

## Retention schedule

Published in the Privacy Notice (FR-065) and applied by the retention job (Later) or manually in the MVP. Owners apply deletion to their own tables, 014 owns the schedule. Periods that are registry constants are named, never restated (`docs/specs/constants.md`).

| Data | Owner | Retention | Purpose and basis | End action |
|---|---|---|---|---|
| Account (email, display name, role, settings, learner first name) | 004 | Life of the account, erased when the deletion runs after `ACCOUNT_DELETION_GRACE_DAYS` | Contract | Delete or anonymise. A student's testnet balance is forfeited (DR-036) |
| Sign in codes | 004 | Until used or expired, deleted within 24 hours | Security | Delete |
| Auth sessions | 004 | Until expiry plus 30 days | Security | Delete |
| Policy acceptances | 014 | Life of the account plus 6 years | Legal claims (contract limitation period) | Delete. Pseudonymised at account deletion |
| Consent records | 014 | Life of the subject plus 6 years | Proof of consent (section 32) | Delete. Pseudonymised at subject deletion |
| Abuse reports, normal | 014 | 2 years after closure | Safety, legal claims | Delete |
| Abuse reports with `involves_minor` or `legal_hold` | 014 | 6 years after closure, or longer while legal proceedings run | Safeguarding, legal claims | Delete after review |
| Privacy requests (Later) | 014 | 3 years after closure | Evidence of compliance | Delete |
| Sessions, ticks, receipts on testnet | 007, 009 | Until the testnet purge on 28 February 2027 | Contract, disputes | Anonymised aggregates kept, rest deleted |
| Payment records (sessions, ticks, deposits, receipts, statements, wallet events) on mainnet | 006, 007, 008, 009 | `RECORD_RETENTION_YEARS` after the record, pending advocate review (DR-036) | Tax and accounting records | Delete |
| Presence events | 007 | 90 days, longer only under a report's `legal_hold` | Disputes about billed minutes (G2), safety | Delete |
| Bookings and deposits | 008 | Same as receipts | Contract | Same as receipts |
| Simulated withdrawal phone number | 006 | 90 days after the simulated withdrawal | Display of the simulated payout | Delete |
| Email logs | 010 | `EMAIL_LOG_RETENTION_DAYS` | Delivery troubleshooting | Delete |
| In app notifications | 010 | `NOTIFICATION_RETENTION_DAYS` | Showing recent activity | Delete |
| API keys and webhook delivery logs | 011 | Keys until revoked plus 1 year (hash only), deliveries `WEBHOOK_LOG_RETENTION_DAYS` | Security, debugging | Delete |
| Audit log | 012 | At least 1 year (012/FR-026), entries about payment records as long as those records, longer under a report's `legal_hold` | Security, accountability | Delete |
| Application logs (redacted) | 001 | 30 days | Operations, security | Delete |
| Device signatures for abuse signals (Later) | 014 | 30 days | Fraud prevention | Delete |
| Analytics facts (no personal data) | 015 | `ANALYTICS_FACT_RETENTION_DAYS` | Product improvement | Delete |
| Waitlist signups | 015 | Unconfirmed for `WAITLIST_PENDING_PURGE_DAYS`. Confirmed until unsubscribed or 12 months after launch | Consent | Delete |
| Research participant contact details | 015 | Until `RESEARCH_CONTACT_RETENTION_UNTIL` unless consent says otherwise | Research consent (015 registry) | Delete. Pseudonym codes and anonymised summaries kept |
| Pilot interview notes | 015 | Outside the repository, 12 months after the pilot unless consent says otherwise | Research consent | Delete. Anonymised summaries kept |
| Database backups | 001 | 14 days rolling | Recovery | Overwritten. Deleted data leaves backups within 14 days |
| CKB testnet transactions and Fiber records on Dakika nodes | 006 | Public chain data cannot be erased. Node data until the testnet purge | Payments | Nodes wiped at the purge. Chain data remains and contains no names |
