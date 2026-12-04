# Contract: Session live channel

`wss://api.dakika.codewitheugene.top/ws/sessions/{ses_id}` (`NEXT_PUBLIC_WS_URL`, DR-016). Implemented with @fastify/websocket in `server/src/sessions/presence.ts`, consumed by `client/lib/socket.ts`.

## Connecting

* Auth. The 004 session cookie, or 004's partitioned embed cookie set inside `/embed/[sln_id]`, checked in `preValidation` on the upgrade request through 004's `authenticateUpgrade`.
* Origin. The `Origin` header must equal the app origin (`APP_URL`, one of `APP_ORIGINS`), since the embed frame is itself served from the app origin. Otherwise the upgrade is refused with HTTP 403 and 001's shared code `origin_not_allowed` before the socket opens.
* Embed check. When the connection uses the embed cookie, the client passes `?embed_origin=<host page origin>`, the only query parameter read, and the upgrade is refused with HTTP 403 unless the session's `session_link_id` matches the cookie's link and 011's `isEmbedAllowed(session_link_id, embed_origin)` returns true.
* Participant. The user must be the session's tutor or student. Role comes from the session, never from the client.
* Connections. At most `MAX_CONNECTIONS_PER_PARTICIPANT` per participant per session.

## Frames

UTF-8 JSON text frames, at most 1 KB from the client and 16 KB from the server. Binary frames close the socket with 1003. Every server message has `type`, `session_id`, `version` and `sent_at`. Clients drop any message whose `version` is lower than the last applied version, except `snapshot`, which always replaces local state.

## Client to server

| type | Fields | Rules |
|---|---|---|
| `hello` | `client_time` (ISO, informational), `visibility` (`visible` or `hidden`), `mobile` (boolean from `navigator.userAgentData.mobile` where available) | Sent once after open. The server replies with `snapshot`. `visibility` never affects presence |
| `visibility` | `state` (`visible` or `hidden`) | Sent on `visibilitychange` and `pagehide`. When a mobile connection reported `hidden` last and presence then times out, the pause gets `phone_hint` true (FR-127, DR-028). It never affects presence itself |
| `heartbeat` | `seq` (integer, increasing per connection) | Every `PRESENCE_HEARTBEAT_SECONDS`. More than 2 per second per connection is ignored, more than 10 per second closes with 4408 |

Any other `type` is ignored and counted. Messages that claim a role, presence or state are ignored (FR-072).

The server also sends a WebSocket protocol ping every `PRESENCE_HEARTBEAT_SECONDS`. Browsers answer with a pong automatically. Either signal counts as presence (research R8).

## Server to client

| type | When | Fields |
|---|---|---|
| `snapshot` | On every connect, and after any server side recovery | `session` (SessionView for the role, see `rest-api.md`) |
| `state` | Any state change, pause reason change, preflight start or result | `state`, `pause_reason`, `phone_hint`, `preflight_failure`, `end_reason`, `next_boundary_at`, `deposit` (`state`, `minutes`) |
| `presence` | A participant joins, leaves, times out or returns | `tutor_present`, `student_present`, `changed` (`tutor` or `student`) |
| `tick` | A tick is confirmed paid (both sides) or the deposit settles | `kind` (`minute`, `early_end_bundle`, `deposit`), `seq`, `minutes`, `amount`, `paid_at`, `payment_reference`, `totals` (role filtered, `minutes_paid`, `running_minutes`, `total_paid`, and for the student `total_spent`, `total_fees`, `minutes_left`, `minutes_left_limited_by`), plus `fee` for the student only |
| `retrying` | An attempt failed and another is scheduled | `seq`, `attempt`, `next_attempt_at`, `reason_code` |
| `cap_warning` | Student only, FR-032 | `remaining_amount`, `minutes_left`, `minutes_left_limited_by` (`cap` or `balance`) |
| `ended` | Session ended, and again when finalized | `end_reason`, `ended_by_role`, `finalized` (boolean), `summary_url` (`/s/{ses_id}/summary`), `receipt_url` (`/receipts/{ses_id}`) |
| `error` | A recoverable protocol problem | `code`, `message` |

### Example sequence (walk-in, happy path)

```json
{"type":"snapshot","session_id":"ses_1","version":3,"sent_at":"...","session":{"state":"created","...":"..."}}
{"type":"presence","session_id":"ses_1","version":4,"sent_at":"...","tutor_present":true,"student_present":true,"changed":"tutor"}
{"type":"state","session_id":"ses_1","version":5,"sent_at":"...","state":"preflight","pause_reason":null,"preflight_failure":null,"end_reason":null,"next_boundary_at":null,"deposit":{"state":"none","minutes":0}}
{"type":"state","session_id":"ses_1","version":6,"sent_at":"...","state":"running","pause_reason":null,"preflight_failure":null,"end_reason":null,"next_boundary_at":"2026-12-12T09:01:00Z","deposit":{"state":"none","minutes":0}}
{"type":"tick","session_id":"ses_1","version":7,"sent_at":"...","kind":"minute","seq":1,"minutes":1,"amount":"2500000000","paid_at":"...","payment_reference":"0xab...","totals":{"minutes_paid":1,"running_minutes":1,"total_paid":"2500000000"}}
```

## Close codes

| Code | Meaning | Client behaviour |
|---|---|---|
| 1000 | Normal close (session finalized or page leaving) | Do not reconnect |
| 1001 | Server going away (deploy or restart) | Reconnect |
| 1003 | Binary frame | Do not reconnect, report |
| 4401 | Not signed in or embed token invalid | Redirect to sign in |
| 4403 | Not a participant | Show "This session is private" |
| 4404 | Session not found | Show not found |
| 4408 | Message flood | Reconnect after 10 s |
| 4409 | Too many connections | Show "This session is open in too many tabs" |
| 4410 | Session ended and finalized | Go to summary |

## Reconnect

The client reconnects after 0.5, 1, 2, 4 and then every 4 seconds with jitter, so the first attempts land well inside `PRESENCE_TIMEOUT_SECONDS`. It shows "Reconnecting" in words and an icon after the first failed attempt. Every successful connect starts with `hello` and gets a `snapshot`.

## Delivery guarantees

* At most once per connection, no replay. Snapshots repair any gap.
* Every message describing money (`tick`) is sent only after the database transaction that recorded it has committed.
* Both participants' connections receive each change, filtered by role. Two tabs of the same participant receive identical streams.
* Latency target. A committed change reaches connected clients within 1 s at the 95th percentile.
