# Data model: Tutor workspace

Entities owned by 005 per `docs/specs/README.md` (TutorProfile, ShareKit). Other features read them only through `TutorService` ([contracts/internal-service.md](contracts/internal-service.md)). Amounts are integer shannons. Times are UTC `timestamptz`.

## TutorProfile (table `tutor_profiles`)

Public id prefix `tut_`.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | text | Primary key, `tut_` plus 22 random URL safe characters (001 `newId('tut')`, DR-001) | Exposed in API responses |
| `user_id` | text | Unique, not null, references 004 `users.id` | One profile per tutor account |
| `status` | enum `draft`, `published`, `deleted` | Not null, default `draft` | `deleted` rows are tombstones (see below) |
| `display_name` | text | 2 to 40 characters after trim, at least one letter, no markup or URL | Not null once published |
| `subjects` | text[] | 1 to 3 entries, each 2 to 40 characters | First is the primary subject |
| `rate_per_minute` | bigint | Greater than 0, within the shannon bounds derived in research R-002 at write time | Shannons. Frozen into sessions and bookings by 007 and 008 |
| `rate_entry_unit` | enum `minute`, `hour` | Default `minute` | Which field the edit form shows first |
| `bio` | text | Null or up to 280 characters, plain text | |
| `languages` | text[] | 0 to 5 entries from the language list, default `{English}` | Stored as English language names, for example `Kiswahili` |
| `time_zone` | text | Valid IANA name, default `Africa/Nairobi` | Validated with `Intl.supportedValuesOf('timeZone')` |
| `avatar_kind` | enum `initials`, `photo` | Default `initials` | `photo` only after US9 |
| `avatar_seed` | smallint | 0 to 11, derived from a hash of the slug | Picks one of the accessible initials backgrounds from 002 |
| `slug` | text | Null in draft, unique case insensitive across `slug` and `previous_slug` of every row, matches the slug pattern in research R-004, not reserved | Set on publish |
| `previous_slug` | text | Null or unique as above | Set by the one allowed slug change |
| `slug_changed_at` | timestamptz | Null until the one change | Non null means no further change allowed |
| `bookings_open` | boolean | Not null, default true | "Taking bookings" switch |
| `availability` | jsonb | Validated by `AvailabilitySchema`, default every day `[["07:00","22:00"]]` | Local times in `time_zone`. Each range has start before end, ranges in a day do not overlap, at most 3 per day |
| `late_cancel_policy` | enum `deposit_to_tutor`, `refund` | Not null, default `deposit_to_tutor` | Matches `docs/5. solution/05-data-model-and-api.md` |
| `is_demo` | boolean | Not null, default false | Set only by 013 through `upsertDemoProfile`. Shows the demo marker |
| `wizard_step` | smallint | 1 to 4 | Furthest completed step while `draft` |
| `version` | integer | Not null, default 1, incremented on every update | Optimistic concurrency (FR-049) and link preview cache key |
| `published_at` | timestamptz | Null until published | |
| `created_at`, `updated_at` | timestamptz | Not null | |

### Indexes and constraints

- Unique index on `user_id`.
- Unique index on `lower(slug)` where `slug is not null`, and unique index on `lower(previous_slug)` where `previous_slug is not null`.
- A check that `lower(slug) <> lower(previous_slug)`.
- Cross column uniqueness (a new slug must not equal any other row's `previous_slug`) is enforced in one transaction by `SELECT ... FOR UPDATE` on both indexes before insert or update, plus a retry on unique violation. Concurrent publishes rely on the unique indexes as the final arbiter.
- Check that `status = 'draft' OR (slug IS NOT NULL AND display_name IS NOT NULL AND rate_per_minute IS NOT NULL AND cardinality(subjects) >= 1)`.

### State transitions

```text
(none) --first wizard save--> draft
draft --step saves--> draft (wizard_step increases)
draft --"Create my room" with all required fields valid--> published  (slug assigned, 006 activateTutor requested)
published --edits--> published (version increases, no effect on created sessions or bookings)
published --one slug change--> published (previous_slug set, slug_changed_at set)
draft | published --account deletion (004)--> deleted
```

On `deleted`, every personal field (`display_name`, `subjects`, `bio`, `languages`, `availability`, `rate_per_minute`) is cleared, `user_id` is replaced by a random placeholder so the user row can be erased by 004, and `slug` and `previous_slug` are kept so they stay reserved forever. Deleted rows are never returned by any read except the slug uniqueness check.

### Validation rules from requirements

| Rule | Source |
|---|---|
| Display name 2 to 40, letter required, no markup or URLs, no whole word `dakika`, `support`, `admin`, `operator` | FR-003, research R-005 |
| 1 to 3 subjects | FR-004 |
| Rate within derived testnet or production bounds, whole shannons | FR-005, FR-006, FR-007 |
| Bio at most 280 characters, no links | FR-009 |
| Up to 5 languages | FR-010 |
| IANA time zone | FR-011 |
| Slug pattern, reserved words, uniqueness, one change | FR-016 to FR-020 |
| Availability ranges fit inside a day and do not overlap | FR-042, FR-044 |

### Relationships

- `user_id` to 004 `User` (one to one, role `tutor`).
- 006 `PaymentAccount` is looked up by `user_id`, never stored here.
- 007 `Session` and 008 `Booking` store the tutor's `user_id` and their own frozen copy of rate and policy. They never hold a live reference to the mutable rate.

Display currency is not stored here. It is the user level setting `User.display_currency` owned by 004 (matching `docs/5. solution/05-data-model-and-api.md`), read and written through 004's account service so students and tutors share one setting. The wizard defaults it to KES for new tutors.

## ShareKit (derived, not stored)

Computed by `server/src/tutors/share-kit.ts` from a published TutorProfile and `APP_URL`.

| Field | Type | Value |
|---|---|---|
| `room_url` | string | `{APP_URL}/r/{slug}` |
| `booking_url` | string | `{APP_URL}/b/{slug}` |
| `whatsapp_room_url` | string | `https://wa.me/?text=` plus the encoded room message |
| `whatsapp_booking_url` | string | Same for the booking message |
| `room_message` | string | Message text from `contracts/ui-routes.md` |
| `booking_message` | string | Message text from `contracts/ui-routes.md` |
| `email_signature_html` | string | Escaped HTML with one link |
| `email_signature_text` | string | Plain text version |
| `qr_file_names` | object | `dakika-{slug}-room`, `dakika-{slug}-booking` |

QR images are rendered in the browser from `room_url` and `booking_url`.

## TutorAvatar (Later, US9 only)

Not built in the hackathon. Recorded so the migration path is known.

| Field | Type | Notes |
|---|---|---|
| `profile_id` | text | Primary key, references `tutor_profiles.id` |
| `content_hash` | text | SHA-256 of the stored bytes, used in the image URL |
| `bytes` | bytea | 256 by 256 WebP, metadata stripped, at most 64 KB |
| `created_at` | timestamptz | |

Adding this entity requires adding it to the Data ownership table in `docs/specs/README.md`.
