# Contract: Abuse reports, blocks and privacy requests

**Owner**: 014 | **Base**: `https://api.dakika.codewitheugene.top` | **Module**: `server/src/safety/`

Shared error envelope and the `X-Request-Id` header (DR-002) apply. Ops endpoints are registered on 012's ops router and use its operator session authentication and permissions.

## Error codes owned by this contract

| HTTP | `type` | `code` | When |
|---|---|---|---|
| 400 | `invalid_request` | `description_length` | Description outside 20 to 5,000 characters |
| 400 | `invalid_request` | `unknown_context` | A context id does not exist or the reporter cannot see it |
| 400 | `invalid_request` | `contact_email_invalid` | Visitor contact email malformed |
| 403 | `permission` | `origin_not_allowed` | Shared code from 001's Origin hook, reused here, not owned by this contract |
| 403 | `permission` | `blocked` | (Later) action refused because of a block |
| 404 | `not_found` | `report_not_found` | Report missing or not the caller's |
| 409 | `conflict` | `invalid_report_transition` | Transition not allowed by the state machine in `data-model.md` |
| 429 | `rate_limited` | `too_many_requests` | Over `REPORT_RATE_LIMIT_PER_HOUR` for a normal category |

## 1. `POST /app/reports`

Auth. Optional session cookie. Origin check. Rate limit `report_submit`.

Request.

```json
{
  "category": "harassment",
  "description": "The other person used abusive language at minute 12 and again at the end.",
  "context": { "session_id": "ses_8f2k...", "booking_id": null, "tutor_id": null },
  "contact_email": null,
  "website": ""
}
```

Rules.

* `category` is one of the ten user facing values. System categories are refused with `invalid_request`.
* `description` is trimmed, 20 to 5,000 characters, stored as plain text.
* `context` ids are optional. For a signed in reporter, a `session_id` or `booking_id` must be one the reporter took part in, else `unknown_context`. For visitors, only `tutor_id` is accepted. `reported_user_id` is resolved server side (the other participant, or the tutor of `tutor_id`).
* `contact_email` is accepted only without a session cookie.
* `website` is a honeypot. If non empty, respond `201` with a dummy reference and store nothing.
* Duplicate submission (same reporter or network address, same description hash, within 10 minutes) returns the existing report with `200`.
* Over the rate limit, normal categories get `429`. Urgent categories are accepted with `burst = true`.

Response `201`.

```json
{
  "id": "rpt_3w9t5c2m8qK7dLp0xZa4Rf",
  "category": "harassment",
  "severity": "normal",
  "status": "received",
  "first_response_due_at": "2026-12-16T10:12:00Z",
  "contact": "support@dakika.codewitheugene.top",
  "created_at": "2026-12-13T10:12:00Z"
}
```

`contact` is `safeguarding@...` for `child_safety` and `immediate_danger`, `privacy@...` for `privacy_concern`, `security@...` is never returned here (vulnerabilities go to the disclosure route), and `support@...` otherwise.

Side effects. Emits internal event `report.created` (never delivered as a webhook, DR-044) `{ "report_id": "rpt_...", "category", "severity", "burst" }` (not a webhook). 012 raises an alert for `severity = urgent` and 010 sends the operator email with subject "Urgent report {rpt_id}" and no description text.

## 2. `GET /app/reports` and `GET /app/reports/{rpt_id}`

Auth. Session cookie. Returns only reports where `reporter_user_id` is the caller.

```json
{
  "data": [
    {
      "id": "rpt_3w9t5c2m8qK7dLp0xZa4Rf",
      "category": "harassment",
      "status": "triaging",
      "created_at": "2026-12-13T10:12:00Z",
      "history": [
        { "status": "received", "at": "2026-12-13T10:12:00Z" },
        { "status": "triaging", "at": "2026-12-13T11:40:00Z" }
      ]
    }
  ],
  "has_more": false
}
```

Cursor pagination with `limit` (default 20, max 50) and `starting_after`. Never includes notes, outcome details beyond the status, the reported user's id, or other reporters.

## 3. Ops endpoints (registered on 012's ops router)

| Method and path | Permission | Purpose |
|---|---|---|
| `GET /ops/reports?status=&severity=&category=&overdue=&limit=&starting_after=` | `reports.read` | Queue, urgent and overdue first |
| `GET /ops/reports/{rpt_id}` | `reports.read` | Full report with events, context links to 007, 008 and 005 ops views |
| `POST /ops/reports/{rpt_id}/assign` | `reports.write` | Body `{ "operator_id": "usr_..." }` |
| `POST /ops/reports/{rpt_id}/transitions` | `reports.write` | Body `{ "to_status": "action_taken", "outcome": "warning_issued", "note": "...", "external_reference": null }` |
| `POST /ops/reports/{rpt_id}/notes` | `reports.write` | Body `{ "note": "..." }` |
| `POST /ops/reports` | `reports.write` | Operator files a report on someone's behalf, `source = operator` |

Rules. Transitions follow `data-model.md`. Every call writes an audit entry through 012 with the `rpt_` id and the action, never note text. Reports whose reported user is an operator require `reports.read_sensitive`, held by the data protection lead role only. Descriptions and notes are returned as plain strings and the console must render them as text, with links not clickable.

## 4. Internal service interface

```ts
interface SafetyService {
  createSystemReport(input: { category: 'self_dealing_suspected' | 'treasury_abuse_suspected'
    | 'account_takeover_suspected'; subjectUserId: string; description: string;
    context?: ReportContext }): Promise<{ id: string }>;           // Later, detection jobs
  hasOpenLegalHold(ref: { sessionId?: string; userId?: string }): Promise<boolean>; // 007, 012 retention
  exportReportsFiledBy(userId: string): Promise<ReportSummary[]>;  // used by legal.exportForUser
  isBlocked(a: string, b: string): Promise<boolean>;               // Later, 007, 008, 011
}
```

## 5. Blocks (Later)

| Method and path | Auth | Purpose |
|---|---|---|
| `POST /app/blocks` | Session, Origin check | Body `{ "session_id": "ses_..." }` or `{ "tutor_id": "tut_..." }`. The other participant or the tutor becomes blocked. Response `201 { "id": "ubk_...", "created_at": "..." }` |
| `GET /app/blocks` | Session | The caller's blocks with display names |
| `DELETE /app/blocks/{id}` | Session, Origin check | Only the blocker. `204` |

Enforcement. 007 (room join and session start), 008 (booking create) and 011 (public API room sessions) call `isBlocked` and refuse with `403 permission blocked`. The blocked user sees "This tutor is not available" or "This session is not available".

## 6. Privacy requests (Later)

| Method and path | Permission | Purpose |
|---|---|---|
| `POST /ops/privacy-requests` | `privacy.write` | Log a request. Body `{ "requester_email", "right", "received_at", "user_id"? }` (`usr_` id). Response id `prq_...`. `due_at` computed per `data-model.md` |
| `GET /ops/privacy-requests?status=&due_before=` | `privacy.read` | List, overdue first |
| `POST /ops/privacy-requests/{id}/transitions` | `privacy.write` | Move through `received`, `verifying`, `in_progress`, `completed`, `refused`, `withdrawn` with notes |
