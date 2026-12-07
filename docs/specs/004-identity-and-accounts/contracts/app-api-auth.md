# App API, authentication contract

Base `https://api.dakika.codewitheugene.top/app`. JSON request and response bodies. Every response carries `X-Request-Id: req_...`. Errors use the shared envelope.

```json
{ "error": { "type": "rate_limited", "code": "code_requests_exceeded", "message": "Please wait 4 minutes before asking for another code.", "request_id": "req_..." } }
```

Common rules for every endpoint here.

* State changing requests require an `Origin` that passes 001's `isAllowedOrigin` (the `APP_ORIGINS` list), otherwise `403 permission origin_not_allowed`, the shared code from 001's Origin hook (DR-006). The only exemption on `/app/*` is 010's `POST /app/unsubscribe` (DR-033).
* Per network address limit `SIGNIN_IP_MAX_REQUESTS_PER_HOUR` across `/auth/start`, `/auth/verify` and `/auth/signup`, otherwise `429 rate_limited ip_rate_limited` with a `Retry-After` header.
* Request bodies are validated with zod. Unknown fields are rejected with `400 invalid_request invalid_body`.
* `email` is trimmed and lowercased by the server, at most 254 characters, must contain one `@` with a non empty local part and a domain containing a dot.

## POST /auth/start

Send a sign in code. Auth none.

Request.

```json
{ "email": "amina@example.com" }
```

Response `202`. Always the same shape, whether or not the email has an account, and also for demo emails (which receive no email).

```json
{ "email": "amina@example.com", "resend_available_at": "2026-12-10T09:01:00Z", "expires_in_seconds": 600 }
```

Errors.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | invalid_email | Email fails validation |
| 429 | rate_limited | resend_too_soon | Inside `SIGNIN_RESEND_COOLDOWN_SECONDS`. Body includes `retry_after_seconds` |
| 429 | rate_limited | code_requests_exceeded | More than `SIGNIN_CODE_MAX_REQUESTS` in the window |
| 429 | rate_limited | email_locked | Inside a lockout. Body includes `retry_after_seconds` |
| 503 | internal | email_unavailable | 010 could not send (provider down or daily budget used). No code stored |

Idempotency. Repeating the call inside the cooldown returns `resend_too_soon` and sends nothing, so double taps never send two emails.

## POST /auth/verify

Check a code. Auth none.

Request.

```json
{ "email": "amina@example.com", "code": "042917", "shared_device": false }
```

`code` is stripped of non digits by the server before checking.

Response `200`, existing account. Sets `__Secure-dakika_session`.

```json
{ "status": "signed_in", "user": { "id": "usr_...", "role": "tutor", "status": "active" } }
```

Response `200`, no account yet. No cookie.

```json
{ "status": "needs_signup", "signup_token": "<opaque>", "expires_in_seconds": 900 }
```

Response `200`, account scheduled for deletion. Sets the cookie with a session limited to `/app/account/deletion` and `/app/me`.

```json
{ "status": "deletion_scheduled", "scheduled_for": "2026-12-17T10:00:00Z" }
```

Errors.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | code_invalid | Wrong code. Body includes `attempts_remaining` |
| 400 | invalid_request | code_expired | Only expired codes match. Counts as a failed attempt |
| 429 | rate_limited | email_locked | Lockout active or just triggered |
| 403 | permission | account_suspended | Account suspended |

## POST /auth/signup

Create the account after a `needs_signup` verify. Auth signup token.

Request.

```json
{
  "signup_token": "<opaque>",
  "role": "tutor",
  "display_name": "Amina Otieno",
  "pays_for_minor": false,
  "learner_name": null,
  "time_zone": "Africa/Nairobi",
  "shared_device": false,
  "agreement": {
    "age_attestation": "adult_18_plus",
    "agree_to_terms": true,
    "versions": { "terms": "1.0", "acceptable-use": "1.0", "deposits-and-refunds": "1.0", "safeguarding": "1.0", "testnet-demo": "1.0", "privacy": "1.0", "cookies": "1.0" },
    "optional_consents": { "marketing_email": false, "research_participation": false },
    "consent_wording_versions": { "marketing_email": "marketing_email@1", "research_participation": "research_participation@1" }
  }
}
```

`role` is `tutor` or `student`. `pays_for_minor` and `learner_name` are allowed only for `student`. `agreement` is produced by 014's `SignupAgreement` component and validated by 014 (`014/contracts/legal-and-consent-api.md` section 2), and 004 passes it through unchanged.

Inside one transaction the handler creates the user, calls 014's `recordSignupAgreement(tx, { userId, agreement, requestId, captureMethod: "signup" })`, asks 015 for a waitlist signup with the same email and, if one exists, calls 014's `carryOverFromWaitlist(tx, userId, waitlistSignupId)`, creates the session and publishes `account.created` with 001's `publish(tx, ...)`.

Response `201`. Sets the cookie.

```json
{ "status": "signed_in", "user": { "id": "usr_...", "role": "tutor", "status": "active" } }
```

Errors.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | signup_token_invalid | Token bad or expired. Client restarts at `/signin` |
| 400 | invalid_request | role_invalid | Role not `tutor` or `student` |
| 400 | invalid_request | display_name_invalid | Length or characters |
| 400 | invalid_request | learner_fields_not_allowed | Guardian fields sent for a tutor |
| 400 | invalid_request | age_attestation_required | From 014 |
| 400 | invalid_request | terms_agreement_required | From 014 |
| 409 | conflict | policy_version_stale | From 014, with `details.current` |

An invalid or missing `time_zone` is replaced by the default (`Africa/Nairobi`) rather than failing.

Race. If the email already has an account (a concurrent signup won), the response is `200 signed_in` for that account and nothing else is created.

## POST /auth/signout

Revoke the current session. Auth session. Response `204`, clears the cookie. Without a valid session it still returns `204` and clears the cookie.

## POST /auth/signout-everywhere

Revoke every session of the account. Auth session. Response `204`, clears the cookie.

| Status | type | code | When |
|---|---|---|---|
| 403 | permission | demo_account_restricted | Demo account |

## GET /me

Auth session. Response `200`.

```json
{
  "id": "usr_...",
  "email": "amina@example.com",
  "role": "tutor",
  "status": "active",
  "display_name": "Amina Otieno",
  "display_currency": "KES",
  "time_zone": "Africa/Nairobi",
  "language": "en",
  "capabilities": { "developer": true },
  "pays_for_minor": false,
  "learner_name": null,
  "is_demo": false,
  "internal": false,
  "session": { "shared_device": false, "expires_at": "2027-02-08T09:00:00Z" },
  "pending_email_change": null,
  "deletion_scheduled_for": null
}
```

`401 authentication not_signed_in` when no valid session. Other features add their own fields through their own endpoints, never by extending this one.

## Session cookie

| Attribute | Value |
|---|---|
| Name | `__Secure-dakika_session` |
| Value | 43 character base64url of 32 random bytes |
| Path | `/` |
| Domain | `dakika.codewitheugene.top` (DR-006), omitted only when running on `localhost` |
| HttpOnly | yes |
| Secure | yes |
| SameSite | `Lax` |
| Max-Age | absolute expiry in seconds for personal devices, omitted for shared devices |

Sign out clears the cookie with the same `Domain` and `Path`.

## Embed session cookie (FR-054, DR-006)

`POST /auth/start` and `POST /auth/verify` accept optional `"context": "embed"` and `"session_link": "sln_..."`. With them, 004 checks 011's `isEmbedAllowed(session_link, Origin)` and refuses with `403 permission embed_not_allowed` when false. A successful verify creates an AuthSession with `context = embed` and sets the cookie below instead of `__Secure-dakika_session`.

| Attribute | Value |
|---|---|
| Name | `__Host-dakika_embed` |
| Path | `/` |
| Domain | not set (host only on `api.dakika.codewitheugene.top`) |
| HttpOnly, Secure | yes |
| SameSite | `None` |
| Partitioned | yes, so it lives only in the embedding site's partition |
| Max-Age | until the session link expires |

It authenticates only App API and WebSocket calls for that session link. If the browser blocks it, 011's frame offers "Open in a new tab".

## Authentication failures on other surfaces

| Surface | Behaviour |
|---|---|
| `/app/*` | `401 authentication not_signed_in` or `session_expired`, `403 permission role_required`, `403 permission account_suspended` |
| `/ops/*` | `401` as above, `403 permission operator_required` |
| `wss://api.dakika.codewitheugene.top/ws/sessions/{ses_id}` | Upgrade refused with `401` when the cookie is invalid. A session revoked while the socket is open is closed with code `4401` on the next heartbeat check |
