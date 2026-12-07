# Contract: App API

Base `https://api.dakika.codewitheugene.top/app`. Auth is 004's session cookie unless stated. Errors use the shared envelope, and every response carries `X-Request-Id` with a `req_` id (DR-002). State changing routes check `Origin` against 001's `APP_ORIGINS` allow list (DR-006), except the unsubscribe `POST` noted below. Every route is rate limited with `@fastify/rate-limit` at 60 requests per minute per user (unsubscribe routes at 10 per minute per address). Requests and responses are validated with zod.

## GET /app/notifications (MVP)

Query. `limit` (1 to 50, default 20), `starting_after` (`ntf_` id).

```json
{
  "data": [
    {
      "id": "ntf_7Qm2...",
      "kind": "deposit_outcome",
      "title": "Your deposit was released",
      "body": "Amina did not join. Your deposit has been released back to you.",
      "href": "/bookings/bkg_9Xc...",
      "created_at": "2026-12-10T09:12:44Z",
      "read_at": null
    }
  ],
  "has_more": false
}
```

`title` and `body` are rendered on read in the viewer's language and display currency (FR-036). Newest first, ties broken by id.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | invalid_cursor | `starting_after` is not one of the caller's notifications |
| 401 | authentication | not_signed_in | No valid session |

## GET /app/notifications/unread-count (MVP)

```json
{ "unread": 3 }
```

Cheap enough for a 60 second poll. Sent with `Cache-Control: no-store`.

## POST /app/notifications/{ntf_id}/read (MVP)

No body. Returns `204`. Idempotent, a second call also returns `204`.

| Status | type | code | When |
|---|---|---|---|
| 404 | not_found | notification_not_found | Unknown id or another user's notification (FR-037) |

## POST /app/notifications/read-all (MVP)

Body `{ "before": "2026-12-10T09:15:00Z" }` (optional, the newest `created_at` the client has seen, so items that arrive meanwhile stay unread). Returns `{ "marked": 3 }`.

## GET /app/notification-preferences (Later)

```json
{
  "categories": [
    { "category": "security", "mandatory": true, "email_enabled": true },
    { "category": "money_outcomes", "mandatory": true, "email_enabled": true },
    { "category": "account", "mandatory": false, "email_enabled": true },
    { "category": "receipts", "mandatory": false, "email_enabled": false },
    { "category": "reminders", "mandatory": false, "email_enabled": true },
    { "category": "developer", "mandatory": false, "email_enabled": true }
  ]
}
```

`developer` appears only for accounts with the developer capability.

## PUT /app/notification-preferences (Later)

Body `{ "categories": [{ "category": "receipts", "email_enabled": false }] }`. Returns the GET shape. Writes are upserts, so repeating the request is safe.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | category_mandatory | Tried to change `security` or `money_outcomes` |
| 400 | invalid_request | unknown_category | Not a category |

## GET /app/unsubscribe?t=... (MVP for `marketing_email`, no auth)

Serves the `/unsubscribe` page (DR-033). Verifies `t` with 014's `ConsentService.verifyUnsubscribeToken` and returns `{ "purpose": "marketing_email", "email_masked": "a***@gmail.com", "granted": true }`. Never changes anything, so link scanners are harmless. Sent with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.

## POST /app/unsubscribe?t=... (MVP for `marketing_email`, no auth)

Withdraws the purpose the link names. Accepts an empty body from the page, or `List-Unsubscribe=One-Click` as `application/x-www-form-urlencoded` from a mailbox provider (RFC 8058). For `marketing_email` it calls 014's `ConsentService.record` with `action: 'withdraw'` and `captureMethod` `unsubscribe_link` (page) or `one_click` (form body). Returns `200 { "purpose": "marketing_email", "granted": false }`, also when already withdrawn. The Origin check does not apply, because the request can only withdraw and the one click caller is the mailbox provider.

Later, the same routes accept links whose purpose is a 010 category (`email_category:{category}`, signed by 014 on 010's request) and turn that category off in NotificationPreference with `updated_via` `unsubscribe_link` or `one_click`.

| Status | type | code | When |
|---|---|---|---|
| 400 | invalid_request | invalid_unsubscribe_link | Bad signature, unknown purpose, or a mandatory category |
| 404 | not_found | subject_not_found | The account or waitlist signup was erased |
| 429 | rate_limited | rate_limited | More than 10 requests per minute from one address |

Links in emails. The body link opens `https://dakika.codewitheugene.top/unsubscribe?t=...` and `List-Unsubscribe` points at `https://api.dakika.codewitheugene.top/app/unsubscribe?t=...`, both built from 014's `unsubscribeUrl`. 010 signs nothing itself.
