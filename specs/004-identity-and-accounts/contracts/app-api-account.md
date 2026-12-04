# App API, account contract

Base `https://api.dakika.codewitheugene.top/app`. Auth is the session cookie for every endpoint. The common rules in [app-api-auth.md](app-api-auth.md) apply (Origin check, envelope, `X-Request-Id`). Accounts in `deletion_scheduled` status may call only `GET /me`, `GET /account/deletion` and `DELETE /account/deletion`, everything else returns `403 permission account_deletion_scheduled`.

## PATCH /account

Update settings. Any subset of fields.

Request.

```json
{ "display_name": "Amina O.", "display_currency": "KES", "time_zone": "Africa/Nairobi", "language": "en", "pays_for_minor": true, "learner_name": "Wanjiru" }
```

Rules. `display_name` 1 to 60 characters after trim, no control characters. `display_currency` `USD` or `KES` (defaults at sign up are `KES` for tutors and `USD` for students, DR-010). `time_zone` a valid IANA zone. `language` an enabled locale. `pays_for_minor` and `learner_name` only for students. `learner_name` is the child's first name only (DR-035, rules in data-model.md `users.learner_name`). Setting `pays_for_minor` to false erases `learner_name`.

Response `200` with the same body as `GET /me`.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | display_name_invalid, currency_invalid, time_zone_invalid, language_unavailable, learner_name_invalid | Field rule broken. Body has `param` naming the field |
| 403 | permission | role_required | Guardian fields set on a non student |

## POST /account/email-change

Start an email change. Sends an `email_change` code to the new address with `sendCode`, or the "already has an account" notice if taken with `sendSecurityNotice` kind `email_change_address_taken` (010, DR-031). Neither has a domain event, so the direct call is allowed (DR-030).

Request `{ "new_email": "amina.new@example.com" }`. Response `202` `{ "new_email": "amina.new@example.com", "resend_available_at": "...", "expires_in_seconds": 600 }`, identical whether or not the address is taken.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | invalid_email | Fails validation |
| 400 | invalid_request | email_unchanged | Same as current |
| 403 | permission | demo_account_restricted | Demo account |
| 429 | rate_limited | resend_too_soon, code_requests_exceeded, email_locked | Same limits as sign in, keyed on the new address |

## POST /account/email-change/verify

Request `{ "code": "552310" }`. Response `200` with `GET /me` body showing the new email. Revokes all other sessions with reason `email_changed`, sends the `email_changed` security notice to the old address through 010's `sendSecurityNotice` (DR-031). Writes the `account.email_changed` audit entry.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | code_invalid, code_expired | As sign in |
| 409 | conflict | email_taken | The address was registered by someone else after the code was sent |
| 404 | not_found | no_pending_change | Nothing pending |

## POST /account/developer

Turn on the developer capability. Acceptance of 014's `api_terms` policy is required (DR-034).

Request `{ "agreement": { "slug": "api-terms", "version": "1.0" } }`. In one transaction 004 calls 014's `recordPolicyAcceptance(tx, { userId, slug: "api-terms", version, captureMethod: "developer_access" })` and sets `developer_enabled_at`. Response `200` with `GET /me` body. Idempotent, a second call keeps the first timestamp and the first acceptance.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | terms_agreement_required | From 014, `agreement` missing or for another slug. `param` is `agreement` |
| 409 | conflict | policy_version_stale | From 014, with `details.current` |

## GET /account/export

Download personal data. Response `200` `application/json` with `Content-Disposition: attachment; filename="dakika-export-usr_....json"`.

```json
{
  "generated_at": "2026-12-10T09:00:00Z",
  "format_version": 1,
  "account": { "id": "usr_...", "email": "...", "role": "tutor", "display_name": "...", "display_currency": "KES", "time_zone": "Africa/Nairobi", "language": "en", "created_at": "...", "developer_enabled_at": null, "pays_for_minor": false, "learner_name": null },
  "sign_in_sessions": [ { "device_label": "Chrome on Android", "created_at": "...", "last_seen_at": "...", "shared_device": false } ],
  "sections": { "tutor_profile": {}, "payment_account": {}, "sessions": [], "receipts": [], "bookings": [], "notifications": {}, "developer": {}, "policies_and_consents": {}, "research": {} }
}
```

Each section is produced by its owner's `exportForUser`. Secrets are never included.

| Status | type | code | When |
|---|---|---|---|
| 429 | rate_limited | export_too_soon | Inside `DATA_EXPORT_MIN_INTERVAL_HOURS`. Body has `retry_after_seconds` |
| 403 | permission | demo_account_restricted | Demo account |

## GET /account/deletion

Response `200` `{ "status": "none" | "scheduled", "scheduled_for": null | "...", "blockers": [ { "code": "balance_not_zero", "message": "Withdraw your balance of KES 1,250 first." } ], "testnet_balance_forfeit": false }`. Blockers are computed live. `testnet_balance_forfeit` is true for a student with a testnet balance above zero, and the client then shows the forfeiture warning (DR-036). Amounts in messages use 006's formatter in the person's display currency (DR-010).

## POST /account/deletion

Step 1 without `code`. Checks blockers, then sends a `deletion_confirm` code. Request `{}`. Response `202` `{ "resend_available_at": "...", "expires_in_seconds": 600 }`.

Step 2 with `code`. Request `{ "code": "118204", "balance_forfeit_acknowledged": true }`. `balance_forfeit_acknowledged` is required when the student has a testnet balance above zero (DR-036), otherwise `400 invalid_request balance_forfeit_not_acknowledged`. Response `200` `{ "status": "scheduled", "scheduled_for": "..." }`. Revokes all sessions (reason `deletion_scheduled`), clears the cookie and publishes `account.deletion_scheduled`, from which 010 sends the `account_deletion` notice (DR-030).

| Status | type | code | When |
|---|---|---|---|
| 409 | conflict | deletion_blocked | Blockers exist. Body has `blockers` as in GET |
| 409 | conflict | deletion_already_scheduled | Already scheduled |
| 400 | invalid_request | code_invalid, code_expired | Step 2 |
| 403 | permission | demo_account_restricted | Demo account |

Blocker codes. `session_in_progress` (007), `deposit_held` (008), `withdrawal_pending` (006), `balance_not_zero` (006, tutors only).

## DELETE /account/deletion

"Keep my account". Response `200` `{ "status": "cancelled" }`, account returns to `active` and `account.deletion_cancelled` is published. `404 not_found no_deletion_scheduled` when nothing is scheduled.
