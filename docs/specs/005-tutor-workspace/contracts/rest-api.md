# App API contract: Tutor workspace

Base `https://api.dakika.codewitheugene.top/app` (DR-005). JSON bodies. Amounts are decimal strings of integer shannons. Times are ISO 8601 UTC. Every response carries `X-Request-Id: req_...` (DR-002). Errors use the shared envelope from `docs/specs/README.md`. State changing requests with an `Origin` outside `APP_ORIGINS` get 001's shared `403 permission / origin_not_allowed`.

```json
{ "error": { "type": "invalid_request", "code": "slug_taken", "message": "That link name is taken. Try amina-maths.", "request_id": "req_..." } }
```

Auth `tutor` means a valid session cookie (004) for a user with role `tutor`. A student or operator gets `403 permission / wrong_role`. No session gets `401 authentication / signed_out`.

Writes from the browser are idempotent by design (state based PATCH and PUT, publish is a no op once published), so no `Idempotency-Key` header is required on the App API.

## Shared shapes

`TutorProfile` (owner view)

```json
{
  "id": "tut_8Qm2...",
  "status": "published",
  "display_name": "Amina K.",
  "subjects": ["Mathematics", "Physics"],
  "rate_per_minute": "2500000000",
  "rate_entry_unit": "hour",
  "currency": "CKB",
  "display_currency": "KES",
  "bio": "Form 3 and 4 maths. KCSE prep.",
  "languages": ["English", "Kiswahili"],
  "time_zone": "Africa/Nairobi",
  "avatar": { "kind": "initials", "initials": "AK", "seed": 7, "url": null },
  "slug": "amina-k",
  "slug_change_available": true,
  "bookings_open": true,
  "availability": { "days": { "mon": [["07:00", "22:00"]], "tue": [["07:00", "22:00"]], "wed": [["07:00", "22:00"]], "thu": [["07:00", "22:00"]], "fri": [["07:00", "22:00"]], "sat": [["07:00", "22:00"]], "sun": [["07:00", "22:00"]] } },
  "late_cancel_policy": "deposit_to_tutor",
  "is_demo": false,
  "wizard_step": 4,
  "version": 6,
  "readiness": { "state": "provisioning", "since": "2026-12-07T09:12:03Z" },
  "rate_bounds": { "min_per_minute": "500000000", "max_per_minute": "5000000000" },
  "links": { "room_url": "https://dakika.codewitheugene.top/r/amina-k", "booking_url": "https://dakika.codewitheugene.top/b/amina-k" }
}
```

`readiness.state` is one of 006's readiness states (`not_started`, `provisioning`, `activating`, `ready`, `low_capacity`, `delayed`, `action_needed`). `rate_bounds` lets the client show limits in the display currency. `links` is null in draft.

`PublicTutorCard`

```json
{
  "id": "tut_8Qm2...",
  "slug": "amina-k",
  "canonical_slug": "amina-k",
  "display_name": "Amina K.",
  "subjects": ["Mathematics", "Physics"],
  "subject": "Mathematics",
  "rate_per_minute": "2500000000",
  "currency": "CKB",
  "display_currency": "KES",
  "bio": "Form 3 and 4 maths. KCSE prep.",
  "languages": ["English", "Kiswahili"],
  "time_zone": "Africa/Nairobi",
  "avatar": { "kind": "initials", "initials": "AK", "seed": 7, "url": null },
  "accepting_sessions": true,
  "ready": true,
  "bookings_open": true,
  "is_demo": false,
  "version": 6,
  "card_version": "2026-12-08T10:00:00Z"
}
```

`accepting_sessions` is true only when 006 readiness is `ready` or `low_capacity`, and `ready` repeats it under the name 003 reads. `subject` is the primary subject. `display_currency` is the tutor's own setting, a default for the link preview only, since visitors see their own currency (FR-031). `card_version` changes whenever any card field changes and keys the preview image cache. No email, user id, policy internals or readiness detail is exposed publicly.

## Endpoints

### `GET /app/tutor/profile`

Auth tutor. Returns the owner view, or `404 not_found / no_profile` if the tutor has not started the wizard. Used for wizard restore (FR-012) and readiness polling (FR-022).

### `PATCH /app/tutor/profile`

Auth tutor. Creates the draft on first call, then updates any subset of fields. Body fields are those in the owner view that are writable (`display_name`, `subjects`, `rate_per_minute`, `rate_entry_unit`, `display_currency`, `bio`, `languages`, `time_zone`, `bookings_open`, `availability`, `late_cancel_policy`, `wizard_step`) plus required `expected_version` (omit only on first create). `display_currency` is forwarded to 004's account settings in the same request and is not stored on the profile.

| Status | When |
|---|---|
| `200` | Saved. Returns the owner view |
| `400 invalid_request` | Codes `name_invalid`, `subjects_invalid`, `rate_out_of_range` (message includes the bounds), `bio_too_long`, `bio_has_link`, `languages_invalid`, `time_zone_invalid`, `availability_invalid`, `policy_invalid` |
| `409 conflict / version_conflict` | `expected_version` is stale. Message "This profile changed in another tab. Reload to see the latest" |
| `403 permission / wrong_role` | Not a tutor |
| `403 permission / demo_account_locked` | Demo account, refused by 013's `assertNotDemo` (FR-057) |

Side effects. Audit entry for rate, policy and availability changes on a published profile. No effect on created sessions or bookings.

### `POST /app/tutor/profile/publish`

Auth tutor. Body `{}`. Validates that all required fields are present and valid, assigns a slug if none, sets `status = published`, then calls 006 `activateTutor(user_id)` (006/FR-010) and 007 `ensureRoom(user_id)`. Repeating it on a published profile returns `200` with the same body and does not call 006 again unless readiness is `not_started`.

| Status | When |
|---|---|
| `200` | Returns the owner view with `links` and `readiness` |
| `400 invalid_request / profile_incomplete` | Lists the missing fields in `message` |
| `503 fiber_unavailable / activation_queue_unavailable` | The profile is published but the activation request could not be queued. Safe to retry. The client shows the "still setting up" copy |

### `GET /app/tutor/slug-availability?slug={candidate}`

Auth tutor. Rate limited to 30 requests a minute per user.

```json
{ "slug": "amina-maths", "available": false, "reason": "taken", "suggestions": ["amina-maths-2", "amina-k-maths", "amina-maths-ke"] }
```

`reason` is one of `taken`, `reserved`, `invalid_format`, null.

### `PUT /app/tutor/slug`

Auth tutor. Body `{ "slug": "amina-maths", "expected_version": 6 }`. Allowed once after publishing.

| Status | When |
|---|---|
| `200` | Returns the owner view. `previous_slug` now redirects |
| `400 invalid_request / slug_invalid` or `slug_reserved` | Pattern or reserved word |
| `409 conflict / slug_taken` | Taken by any current or retired slug |
| `409 conflict / slug_change_used` | The one change was already used |
| `409 conflict / version_conflict` | Stale version |

### `GET /app/tutor/share-kit`

Auth tutor. Published profiles only (`409 conflict / not_published` otherwise). Returns the ShareKit fields from [data-model.md](../data-model.md).

### `GET /app/tutor/home`

Auth tutor. Composes panels. Each panel carries its own `status` so one failing source never fails the page (FR-037).

```json
{
  "readiness": { "status": "ok", "data": { "state": "ready", "since": "2026-12-07T09:14:40Z" } },
  "balance": { "status": "ok", "data": { "withdrawable": "48000000000", "currency": "CKB" } },
  "earned_today": { "status": "ok", "data": { "amount": "12500000000", "currency": "CKB", "from": "2026-12-06T21:00:00Z", "to": "2026-12-07T13:05:11Z" } },
  "upcoming_bookings": { "status": "ok", "data": [ { "id": "bkg_...", "student_display_name": "Brian", "start_at": "2026-12-07T15:00:00Z", "duration_minutes": 45, "deposit_status": "held" } ] },
  "recent_sessions": { "status": "error", "data": null },
  "links": { "room_url": "https://dakika.example/r/amina-k", "booking_url": "https://dakika.example/b/amina-k" }
}
```

Panel `status` is `ok` or `error`. Upcoming bookings come from 008 limited to the next `BOOKING_MAX_LEAD_HOURS`. Recent sessions come from 007 and 009, five most recent, each with `id`, `student_display_name`, `ended_at`, `minutes_paid`, `deposit_minutes`, `tutor_received` and `receipt_url`.

### `GET /app/tutor/students?limit=25&starting_after={cursor}`

Auth tutor. Cursor pagination per `docs/specs/README.md`.

```json
{
  "data": [
    { "student_ref": "Hq3vR9...", "display_name": "Brian", "lessons": 4, "paid_minutes": 162, "total_received": "405000000000", "last_lesson_at": "2026-12-06T16:40:00Z", "missed_bookings": 1, "next_booking": null }
  ],
  "has_more": false,
  "next_cursor": null
}
```

`student_ref` is an opaque per tutor reference (an unprefixed HMAC of the student user id and tutor id), never the student's user id, so the list cannot be used to enumerate accounts.

### `GET /app/tutors/{slug}/public`

Public, no auth. The path in `docs/specs/README.md`, used by 007's room page, 008's booking page and 003's `/og/tutor/[slug]` preview. Rate limited to 120 requests a minute per IP. Returns `PublicTutorCard`. If `{slug}` is a previous slug, `slug` echoes the request and `canonical_slug` is the current one, and the client permanently redirects. Unknown, draft and deleted slugs return `404 not_found / tutor_not_found` with identical timing and body. Response headers include `Cache-Control: public, max-age=30, stale-while-revalidate=300` and `X-Robots-Tag: noindex`.

### Later (US9)

- `PUT /app/tutor/avatar` with `multipart/form-data` field `image`. Errors `image_type_unsupported`, `image_too_large`, `image_too_small`.
- `DELETE /app/tutor/avatar`.
- `GET /app/tutors/{slug}/avatar/{content_hash}.webp`, public, immutable cache.

## Error code summary

| `type` | `code` | Endpoint |
|---|---|---|
| `invalid_request` | `name_invalid`, `subjects_invalid`, `rate_out_of_range`, `bio_too_long`, `bio_has_link`, `languages_invalid`, `time_zone_invalid`, `availability_invalid`, `policy_invalid`, `profile_incomplete`, `slug_invalid`, `slug_reserved` | profile, publish, slug |
| `conflict` | `version_conflict`, `slug_taken`, `slug_change_used`, `not_published` | profile, slug, share kit |
| `authentication` | `signed_out` | all authenticated |
| `permission` | `wrong_role`, `demo_account_locked`, `origin_not_allowed` (001) | all tutor routes |
| `not_found` | `no_profile`, `tutor_not_found` | profile, public card |
| `rate_limited` | `too_many_requests` | slug availability, public card |
| `fiber_unavailable` | `activation_queue_unavailable` | publish |
