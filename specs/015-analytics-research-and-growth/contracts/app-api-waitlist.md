# App API, waitlist contract

Base `https://api.dakika.codewitheugene.top/app` (DR-005). No authentication. JSON bodies, shared error envelope, `X-Request-Id` on every response, `Origin` must pass 001's `isAllowedOrigin` for POSTs (same hook as 004). Per network address limit `WAITLIST_SIGNUPS_PER_IP_PER_HOUR` on `POST /waitlist`.

## POST /waitlist

Request.

```json
{
  "email": "amina@example.com",
  "interest": "tutor",
  "country": "KE",
  "source_path": "/waitlist",
  "campaign_source": "whatsapp",
  "consent_wording_version": "marketing_email@1",
  "consent": true,
  "website": ""
}
```

* `interest` is `tutor`, `student_or_parent`, `developer_or_organisation` or `other`.
* `country` optional, ISO 3166-1 alpha-2 from the form list.
* `source_path` must be a marketing route pattern from the master map, otherwise stored as `/waitlist`.
* `campaign_source` optional, from the taxonomy allow list, otherwise `other`.
* `consent` must be true.
* `website` is the hidden trap field. A non empty value returns the normal `202` and stores nothing.

Response `202`, identical for every valid submission.

```json
{ "status": "check_email" }
```

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | invalid_email | Email fails validation |
| 400 | invalid_request | consent_required | `consent` not true |
| 400 | invalid_request | interest_invalid | Unknown interest |
| 429 | rate_limited | waitlist_rate_limited | Address limit exceeded. `Retry-After` set |

Side effects. New email, store `pending` with a new confirm token and send `waitlist_confirmation`. An email whose earlier signup was deleted after an unsubscribe is a new email. `pending` email, send a new `waitlist_confirmation` with a new token only if `WAITLIST_RESEND_MIN_MINUTES` passed. `confirmed` email, nothing. Email provider failure leaves the record `pending` and 010 retries sending.

## POST /waitlist/confirm

Request `{ "token": "<43 character base64url>" }`.

Response `200` `{ "status": "confirmed" }`. Idempotent, an already confirmed token's record returns `200 confirmed` while the record exists.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | token_invalid | Unknown token |
| 400 | invalid_request | token_expired | Past `confirm_expires_at` |

In one transaction, sets `confirmed`, clears the token hash, calls 014's `ConsentService.record({ subject: { type: "waitlist_signup", id }, purpose: "marketing_email", action: "grant", wordingVersion, captureMethod: "waitlist_form", evidenceNote: "double opt-in confirmed" })` and writes the fact `waitlist_confirmed`.

## Unsubscribe

Served by 010 with 014's consent service (DR-033). Waitlist emails use `ConsentService.unsubscribeUrl({ type: "waitlist_signup", id }, "marketing_email")`, which points at 010's `/unsubscribe?t=...` page and its `POST /app/unsubscribe?t=...` RFC 8058 one click endpoint. 015 has no unsubscribe endpoint.

## Internal

* `onAccountCreated(event)` sets `converted_user_id`, `converted_role`, `converted_at` for the matching email and writes `waitlist_converted`.
* `eraseForUser(userId)` deletes the signup converted to that user.
* Daily job `growth.waitlist_cleanup` (001's `registerJob`) deletes `pending` rows older than `WAITLIST_PENDING_PURGE_DAYS` and `confirmed` rows for which 014's `isGranted(subject, "marketing_email")` is false.
* `waitlistSignupIdForEmail(email)` returns the id of a confirmed signup for 004's consent carry over at account creation.
* Before any waitlist send, 015 checks `isGranted` and skips the address when it is false.
* `exportForUser(userId)` returns the converted signup without token hashes.
