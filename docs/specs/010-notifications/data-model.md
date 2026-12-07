# Data Model: Notifications

Entities owned by 010 per Data ownership in `docs/specs/README.md` (Notification, EmailMessage, NotificationPreference, Template) and EmailSuppression, all listed in the Data ownership table. Other features never write these tables. They call the service in [contracts/internal-service.md](contracts/internal-service.md). Times are `timestamptz` in UTC. Every primary key and every reference to another entity is `text` holding a prefixed public id (DR-001). There are no uuid columns. Users are referenced by their `usr_` id.

## Enumerations

| Enum | Values |
|---|---|
| `notification_kind` | `booking_confirmed`, `booking_cancelled`, `deposit_outcome`, `session_summary`, `welcome`, `tutor_ready`, `money_added`, `withdrawal_sent`, `booking_reminder`, `email_changed`, `api_key_created`, `webhook_failing` |
| `email_template` | `code`, `booking_confirmed`, `deposit_outcome`, `session_summary`, `email_changed_old`, `email_changed_new`, `email_change_address_taken`, `account_deletion`, `waitlist_confirmation` (MVP), `welcome_tutor`, `welcome_student`, `tutor_ready`, `money_added`, `withdrawal_sent`, `booking_reminder`, `api_key_created`, `webhook_failing` (Later) |
| `email_category` | `security`, `money_outcomes`, `waitlist` (mandatory), `account`, `receipts`, `reminders`, `developer` (optional) |
| `email_status` | `queued`, `sending`, `sent`, `delivery_delayed`, `delivered`, `bounced`, `complained`, `failed`, `suppressed`, `skipped` |
| `suppress_reason` (on EmailMessage) | `demo` (demo account or `DEMO_EMAIL_DOMAIN`, DR-045), `reserved_domain`, `suppressed_address`, `preference_off`, `recipient_cap`, `quota_deferred`, `disabled`, `erased` |
| `suppression_reason` (on EmailSuppression) | `hard_bounce`, `complaint`, `manual` |

## Notification (`notifications`)

One in app message for one user.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `ntf_` prefix, 001 id generator | Public id |
| user_id | text | not null, `usr_` id of the recipient (004) | Recipient |
| kind | `notification_kind` | not null | Picks the catalogue entry and its copy keys |
| params | jsonb | not null, validated by the kind's zod schema, at most 4 KB | Ids, amounts as decimal strings with currency, names, times in ISO 8601 UTC. Never emails, secrets or payment references |
| href | text | not null, app relative path starting with `/` | Where activating the item goes |
| source_id | text | not null | `evt_` id, or the direct request id, or `{bkg_id}:{offset}` for reminders |
| created_at | timestamptz | not null, default now | |
| read_at | timestamptz | null until read | Set once. Setting again is a no-op |

Indexes and keys.

* Unique (`user_id`, `kind`, `source_id`). The idempotency guard for FR-003.
* Index (`user_id`, `created_at` desc, `id` desc) for the cursor list.
* Partial index (`user_id`) where `read_at is null` for the unread count.
* Index (`created_at`) for pruning after `NOTIFICATION_RETENTION_DAYS`.

State. `unread` (read_at null) to `read`. No way back. Deleted by pruning or erasure.

## EmailMessage (`email_messages`)

The record of one email to one address. Holds no rendered body, no props and no code.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `eml_` prefix (requested, plan C9) | Also sent as the provider idempotency key and tag |
| idempotency_key | text | not null, unique | `{source_id}:{template}:{recipient}` where recipient is the `usr_` id, or the address hash when there is no user |
| user_id | text | null for code emails to addresses with no account, the taken address notice and the waitlist confirmation | `usr_` id |
| template | `email_template` | not null | |
| category | `email_category` | not null | Copied from the catalogue at creation |
| locale | text | not null, a locale enabled by 001 | Locale actually used |
| to_email | text | null once masked | Plain address, kept until final status plus 7 days, then cleared |
| to_email_masked | text | not null | First character, `***`, then the domain, for example `a***@gmail.com` |
| to_email_hash | text | not null | Keyed HMAC, same function as EmailSuppression |
| source_id | text | not null | Event id or request id (for example `evt_`, `sic_`, `wls_`) |
| payload_ref | jsonb | not null, at most 2 KB | Ids needed to re-render on retry (for example `bkg_id`, `ses_id`, `wls_id`). Never secrets, codes or rendered text. The waitlist confirm link is not stored, so a failed waitlist send is re-requested by 015 rather than retried from this row |
| subject | text | not null, at most 200 characters | Rendered subject. Never contains a code |
| status | `email_status` | not null, default `queued` | See transitions |
| suppress_reason | `suppress_reason` | not null when status is `suppressed` or `skipped`, otherwise null | |
| attempts | int | not null, default 0, at most `EMAIL_SEND_RETRY_LIMIT` | |
| last_error | text | null, at most 300 characters | Plain reason, no addresses, no provider payloads |
| provider_message_id | text | null, unique when present | From the provider's send response |
| bounce_type | text | null, `hard` or `soft` | From delivery events |
| created_at | timestamptz | not null | |
| sent_at | timestamptz | null | Provider accepted |
| delivered_at | timestamptz | null | From delivery events |
| updated_at | timestamptz | not null | |

Indexes.

* Unique `idempotency_key`, unique `provider_message_id`.
* Index (`created_at` desc) for 012's log and pruning after `EMAIL_LOG_RETENTION_DAYS`.
* Index (`to_email_hash`, `created_at`) for the recipient hourly cap.
* Index (`status`, `created_at`) for the daily quota count and failure clustering.
* Index (`source_id`) for `getCodeDeliveryStatus`.

State transitions. Status only moves forward in this order, and a late or duplicate event that would move it backwards is ignored.

```
queued ──► sending ──► sent ──► delivery_delayed ──► delivered
  │           │          │              │
  │           │          └──────────────┴──► bounced | complained   (terminal, provider events)
  │           └──► queued (temporary failure, attempts < limit)
  │           └──► failed (permanent failure, or attempts reached the limit)
  └──► suppressed (guard refused before sending)
  └──► skipped (stale reminder, erased user, booking no longer confirmed)
delivered ──► complained (a complaint can follow delivery)
```

Code emails are created directly in `sending` and end in `sent`, `failed` or `suppressed` before `sendCode` returns.

## NotificationPreference (`notification_preferences`)

One user's choice for one optional email category. Absent row means on. (Later)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| user_id | text | primary key part, `usr_` id (004) | |
| category | `email_category` | primary key part, check category in (`account`, `receipts`, `reminders`, `developer`) | Mandatory categories cannot be stored |
| email_enabled | boolean | not null | |
| updated_at | timestamptz | not null | |
| updated_via | text | not null, `settings` or `unsubscribe_link` or `one_click` | For support questions. Marketing consent is not stored here, it lives in 014's ConsentRecord (DR-032) |

## EmailSuppression (`email_suppressions`)

Addresses that must not receive email. Survives account deletion because it holds no plain address. (Later, except manual entries through 012)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | text | primary key, `sup_` prefix (registration requested under DR-004) | |
| email_hash | text | not null, unique | HMAC-SHA256 of the trimmed, lowercased address with a key derived by HKDF from `APP_ENCRYPTION_KEY`, info `dakika-email-suppression` |
| reason | `suppression_reason` | not null | A complaint blocks everything except code emails. A hard bounce and manual block everything |
| source_email_id | text | null, references `email_messages.id` on delete set null | The message that caused it |
| created_at | timestamptz | not null | |
| created_by | text | not null, `provider` or an operator `usr_` id | |

Removing an entry is an operator action in 012, audited, for example after a user fixes their mailbox.

## Template (code, not a table)

Defined in `server/src/notifications/catalog.ts`. One entry per `email_template` and per `notification_kind`.

| Field | Type | Notes |
|---|---|---|
| id | `email_template` or `notification_kind` | |
| category | `email_category` | Decides whether preferences apply |
| mandatory | boolean | True for `security` and `money_outcomes` |
| channels | set of `email`, `in_app` | |
| trigger | event type or direct request name | See [contracts/events-consumed.md](contracts/events-consumed.md) |
| recipients | rule | For example both participants, or the party who did not cancel |
| params schema | zod schema | Validates `params` and `payload_ref` |
| subject key, preview key, body keys | message catalogue keys | Copy lives in `messages/en.ts` |
| scope | `mvp` or `later` | Later entries are rejected at runtime until enabled, so no half built email ships |

## Relationships

* User (004) 1 to many Notification, EmailMessage, NotificationPreference.
* EmailMessage many to 0 or 1 EmailSuppression (through `to_email_hash` matching `email_hash`, and `source_email_id`).
* Notification and EmailMessage reference source facts by id only (`evt_`, `bkg_`, `ses_`, `dep_`, `key_`, `whe_`), never by foreign key into other features' tables.

## Retention and erasure

| Data | Kept | Erasure (`eraseForUser`) |
|---|---|---|
| Notification | `NOTIFICATION_RETENTION_DAYS` | Deleted |
| EmailMessage | `EMAIL_LOG_RETENTION_DAYS`. `to_email` cleared at final status plus 7 days | `to_email` cleared, `user_id` kept for 012's audit trail, queued rows marked `skipped` with reason `erased` |
| NotificationPreference | Until changed | Deleted |
| EmailSuppression | Indefinitely, hash only | Kept, holds no plain address |
