# Analytics, research and growth data model

Entities owned by 015 (AnalyticsEvent, WaitlistSignup, ResearchParticipant, Referral and OfferEnrollment per Data ownership in `docs/specs/README.md`). Times are `timestamptz` UTC. Primary keys and references are `text` prefixed ids (DR-001), never `uuid`. The prefixes `anf_`, `wls_`, `rsp_` and `rfl_` are requested for the registry in `docs/specs/README.md` (DR-004). Umami's own tables live in the separate `umami` database and are not part of this model.

## analytics_events (AnalyticsEvent)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `anf_` prefix | |
| name | text | not null, one of the server fact names in [contracts/event-taxonomy.md](contracts/event-taxonomy.md) | Check constraint generated from the taxonomy list |
| occurred_at | timestamptz | not null | From the domain event, not arrival time |
| source_event_id | text | not null, unique | The domain event's `evt_` id, or a derived id such as `act_<tutor>_<ses>` for `tutor_activated` |
| user_id | text | null | Internal subject (`usr_`). Never sent outside the database |
| counterpart_user_id | text | null | For pair facts (tutor and student) |
| object_id | text | null | `ses_`, `bkg_`, `dep_`, `key_`, `whe_` |
| audience | enum `audience` (`public`, `demo`, `internal`, `operator`) | not null | From 004 flags and 013 marker at write time |
| props | jsonb | not null, default `{}`, validated against the fact's schema, no strings longer than 40 characters | Enumerated values and small integers only |
| created_at | timestamptz | not null | |

Indexes. `(name, occurred_at)`, `(user_id, name)`, unique `source_event_id`. Rows older than `ANALYTICS_FACT_RETENTION_DAYS` are deleted daily. All rows for a user are deleted by `eraseForUser`.

## waitlist_signups (WaitlistSignup)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `wls_` prefix | |
| email | text | not null, unique, trimmed and lowercased, at most 254 characters | Same normalisation as 004 |
| interest | enum `waitlist_interest` (`tutor`, `student_or_parent`, `developer_or_organisation`, `other`) | not null | |
| country | char(2) | null, ISO 3166-1 alpha-2 from the form list | |
| source_path | text | not null, a route pattern from the master map | Where the form was submitted |
| campaign_source | text | null, one of the allow listed campaign values | |
| consent_wording_version | text | not null | 014's wording version shown, for example `marketing_email@1` |
| status | enum `waitlist_status` (`pending`, `confirmed`) | not null, default `pending` | Marketing consent state lives in 014 |
| confirm_token_hash | bytea | null, 32 bytes, unique | Cleared after confirmation |
| confirm_expires_at | timestamptz | null | `last_confirmation_sent_at + WAITLIST_CONFIRM_TTL_DAYS` |
| last_confirmation_sent_at | timestamptz | null | Resend limit |
| confirmed_at | timestamptz | null | Proof of consent |
| converted_user_id | text | null | `usr_` when an account is created with this email |
| converted_role | enum (`tutor`, `student`) | null | |
| converted_at | timestamptz | null | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Waitlist state machine

```
(new) --submit--> pending
pending --confirm POST with valid token--> confirmed (014 consent grant recorded, capture method waitlist_form)
pending --submit again--> pending (new token if WAITLIST_RESEND_MIN_MINUTES passed)
pending --WAITLIST_PENDING_PURGE_DAYS--> (deleted)
confirmed --014 reports marketing_email withdrawn--> (deleted by the daily clean up)
any --account.created with same email--> same status, converted fields set
```

014's ConsentRecord holds this `wls_` id as its `text` `subject_id` with `subject_type = waitlist_signup` (DR-032).

## research_participants (ResearchParticipant)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `rsp_` prefix | Internal only. The Ops API addresses participants by `code` |
| code | text | not null, unique, `P` followed by two or more digits | Pseudonym used in notes and the results file |
| role | enum `participant_role` (`tutor`, `student`, `parent`) | not null | |
| channel | enum `recruit_channel` (`facebook_group`, `whatsapp_group`, `tiktok_youtube`, `university`, `ckb_community`, `personal_network`, `other`) | not null | From the research plan |
| stage | enum `research_stage` (`contacted`, `interview_scheduled`, `interviewed`, `surveyed`, `concept_tested`, `pilot_invited`, `pilot_scheduled`, `pilot_completed`, `debriefed`, `withdrawn`) | not null | |
| consent_interview | boolean | not null, default false | |
| consent_notes | boolean | not null, default false | Permission to take notes |
| consent_anonymous_quotes | boolean | not null, default false | |
| consent_named_quotes | boolean | not null, default false | Requires `consent_anonymous_quotes` |
| consent_screenshots | boolean | not null, default false | |
| consent_clip | boolean | not null, default false | Video clip for the demo video |
| consent_follow_up | boolean | not null, default false | May be contacted again |
| consent_recorded_at | timestamptz | null, required when any consent is true | |
| consent_method | enum (`verbal_noted`, `written_message`, `form`) | null, required with `consent_recorded_at` | |
| consent_script_version | text | null, required with `consent_recorded_at` | |
| contact | text | null, at most 120 characters | An email or a route such as "WhatsApp via P lead". No phone numbers (validated) |
| notes_location | text | null, at most 120 characters, must not contain `@` or digits runs longer than 6 | A team drive folder label, never notes |
| user_id | text | null, unique | Linked account (`usr_`) |
| pilot_window_start | timestamptz | null | Defaults to `PILOT_WINDOW_START` when linked |
| pilot_window_end | timestamptz | null | Defaults to `PILOT_WINDOW_END` |
| debrief_payment_feel | smallint | null, 1 to 5 | "How did it feel to pay per minute" |
| debrief_confused | boolean | null | |
| debrief_confused_screen | text | null, one of `S1` to `S16` | Screen ids from the copy doc |
| debrief_would_use_again | enum (`yes`, `maybe`, `no`) | null | Repeat intent metric |
| debrief_topup_preference | enum (`card`, `bank`, `mobile_money`, `lightning`, `other`) | null | |
| approved_uses | jsonb | not null, default `[]` | Array of `{ kind: "quote" | "screenshot" | "clip", label: string up to 40, named: boolean }`, validated against consents |
| withdrawn_at | timestamptz | null | |
| version | int | not null, default 1 | Optimistic concurrency, incremented on every update |
| created_by | text | not null | Operator `usr_` |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

Rules. A quote use needs `consent_anonymous_quotes`, a named use needs `consent_named_quotes`, a screenshot needs `consent_screenshots`, a clip needs `consent_clip`. Withdrawal sets `stage = withdrawn`, clears `contact`, `consent_follow_up`, future use consents and `approved_uses` after returning them for removal. A daily job clears `contact` for all rows after `RESEARCH_CONTACT_RETENTION_UNTIL`.

### Stage transitions

Stages move forward in the listed order, may skip steps, and may move to `withdrawn` from any stage. `withdrawn` is terminal.

## referrals (Referral, Later)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `rfl_` prefix | |
| referrer_user_id | text | not null | Tutor |
| referred_user_id | text | not null, unique | A tutor can be referred once |
| attributed_at | timestamptz | not null | Signup time, within `REFERRAL_ATTRIBUTION_DAYS` of link open |
| status | enum `referral_status` (`pending`, `qualified`, `rewarded`, `not_rewarded_cap`, `rejected`) | not null | |
| qualified_at | timestamptz | null | When the referred tutor activated |
| rewarded_at | timestamptz | null | |
| reward_kind | enum (`waiver_month`, `credit`) | null | `waiver_month` while fees are waived, `credit` on mainnet |
| rejected_reason | enum (`self_referral`, `linked_accounts`, `operator_rejected`) | null | |

```
pending --referred tutor activated--> qualified --reward granted--> rewarded
qualified --referrer at REFERRAL_MAX_REWARDS--> not_rewarded_cap
pending | qualified --fraud rule or operator--> rejected
```

## offer_enrollments (OfferEnrollment, Later)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| user_id | text | primary key, `usr_` id of the tutor | One row per tutor, so no own prefix is needed |
| enrolled_at | timestamptz | not null, before `FOUNDING_TUTOR_CUTOFF_DATE` | |
| source | enum (`automatic`, `operator`) | not null | |
| waiver_starts_at | timestamptz | null | First paid session end |
| waiver_ends_at | timestamptz | null | `waiver_starts_at + FOUNDING_TUTOR_WAIVER_MONTHS` |
| revoked_at | timestamptz | null | Operator action |

A count check on insert keeps enrolments at or below `FOUNDING_TUTOR_LIMIT`. The enrolment survives account recreation attempts because it is keyed by the tutor's first account and new accounts are not eligible after the cutoff.

## Relationships

* `analytics_events.user_id`, `research_participants.user_id`, `waitlist_signups.converted_user_id`, `referrals.*_user_id` and `offer_enrollments.user_id` refer to 004's users by id only, with no foreign key cascades. 004's `eraseForUser` hook removes analytics facts, unlinks waitlist and participant records, and leaves referrals pseudonymous.
* Sessions, bookings and deposits are read through 007 and 008 services. No 015 table copies money amounts.
