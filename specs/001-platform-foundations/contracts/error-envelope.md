# Contract: Error envelope

Applies to every HTTP response with a status of 400 or above on the App API (`/app/*`), public API (`/v1/*`), Ops API (`/ops/*`), health (`/health`) and liveness (`/livez`), and to WebSocket close reasons where a code is sent.

## Shape

```json
{
  "error": {
    "type": "invalid_request",
    "code": "parameter_invalid",
    "message": "The cap must be at least the price of one minute.",
    "param": "cap_amount",
    "request_id": "req_4fT9QeW2mZ8kL0pR7sXyBn",
    "doc_url": "https://dakika.codewitheugene.top/developers/docs/errors#parameter_invalid"
  }
}
```

| Field | Required | Rules |
|---|---|---|
| `type` | yes | One of the nine types below |
| `code` | yes | Stable snake case, registered below or in the owning feature's contract. Never renamed once shipped |
| `message` | yes | Plain language for people. On the App API it never contains channel, node, invoice, wallet, token or hash. It may change wording at any time, clients must branch on `code` |
| `param` | no | Dotted path of the single input field at fault (`cap_amount`, `items.0.amount`). DR-003 |
| `request_id` | yes | Same value as the `X-Request-Id` response header |
| `doc_url` | no | Public API (`/v1/*`) only, filled by 011 as `https://dakika.codewitheugene.top/developers/docs/errors#<code>`. Never sent on `/app`, `/ops` or health. DR-003 |

`Content-Type` is `application/json; charset=utf-8`. Nothing else is in the body.

## Types and HTTP status

| type | HTTP status | When |
|---|---|---|
| `invalid_request` | 400 (413 for body too large, 415 for wrong content type) | Input fails validation or a business rule about the input |
| `authentication` | 401 | No valid session cookie or API key |
| `permission` | 403 | Authenticated but not allowed (wrong role, not a participant, demo restriction) |
| `not_found` | 404 | Resource or route does not exist or is not visible to the caller |
| `conflict` | 409 | State conflict (session already ended, idempotency key reused with a different body) |
| `rate_limited` | 429 | Limit exceeded. `Retry-After` header in seconds is required |
| `payment_failed` | 402 | A Fiber payment was attempted and failed for a known reason |
| `fiber_unavailable` | 503 | The hub or a needed node is unusable (unreachable or wrong version). `Retry-After` is set when a retry time is known |
| `internal` | 500 | Anything unexpected. Message is always "Something went wrong on our side. Please try again." |

## Base code registry (owned by 001)

| code | type | Message (English source, catalogue key `errors.<code>`) |
|---|---|---|
| `parameter_missing` | invalid_request | A required field is missing. |
| `parameter_invalid` | invalid_request | One of the fields is not valid. |
| `id_invalid` | invalid_request | That reference is not valid. |
| `amount_invalid` | invalid_request | That amount is not valid. |
| `body_too_large` | invalid_request | The request is too large. |
| `content_type_unsupported` | invalid_request | The request format is not supported. |
| `route_not_found` | not_found | There is nothing at this address. |
| `resource_not_found` | not_found | We could not find what you were looking for. |
| `method_not_allowed` | invalid_request | This action is not supported here. |
| `authentication_required` | authentication | Please sign in to continue. |
| `permission_denied` | permission | You do not have access to this. |
| `origin_not_allowed` | permission | This request did not come from Dakika. Please reload the page. |
| `rate_limited` | rate_limited | Too many attempts. Please wait a moment and try again. |
| `request_timeout` | internal | This took too long. Please try again. |
| `fiber_unavailable` | fiber_unavailable | Payments are paused while we reconnect. Nobody is being charged. |
| `fiber_version_mismatch` | fiber_unavailable | Payments are paused for maintenance. Nobody is being charged. |
| `internal_error` | internal | Something went wrong on our side. Please try again. |
| `maintenance` | fiber_unavailable | Dakika is being updated. Please try again in a minute. |

Owning features register their own codes in their contracts (for example 007 `cap_too_low`, 004 `code_expired`). Codes are unique across features. The full registry is assembled in `server/src/shared/errors.ts` (`ERROR_CODES`), and a unit test fails on duplicates.

## Server interface

```ts
// server/src/shared/errors.ts
export type ErrorType =
  | 'invalid_request' | 'authentication' | 'permission' | 'not_found' | 'conflict'
  | 'rate_limited' | 'payment_failed' | 'fiber_unavailable' | 'internal'

export class AppError extends Error {
  constructor(
    readonly type: ErrorType,
    readonly code: string,          // must be in ERROR_CODES
    message?: string,               // defaults to the registry message
    readonly options?: { param?: string; docUrl?: string; retryAfterSeconds?: number; cause?: unknown },
  )
}

export const errorEnvelopeSchema: z.ZodType<{ error: {
  type: ErrorType; code: string; message: string; param?: string; request_id: string; doc_url?: string } }>
```

## Mapping rules

1. `AppError` maps directly.
2. zod validation failure maps to `parameter_missing` when the issue is a missing required key, otherwise `parameter_invalid`, with `param` from the first issue path.
3. Fastify `FST_ERR_CTP_BODY_TOO_LARGE` maps to `body_too_large` (413). Unsupported media type maps to `content_type_unsupported` (415). Not found handler maps to `route_not_found`. `@fastify/rate-limit` maps to `rate_limited`.
4. `FiberUnavailableError` from the transport maps to `fiber_unavailable` (or `fiber_version_mismatch`).
5. Anything else maps to `internal_error`, is logged at `error` with the stack and sent to Sentry.
6. Status 5xx responses never include `param` or internal detail.
7. A state changing request whose `Origin` is missing or not in `APP_ORIGINS` maps to `origin_not_allowed` (403), DR-006.

## Client interface

```ts
// client/lib/api.ts
export class ApiError extends Error {
  type: ErrorType; code: string; param?: string; requestId: string; status: number
}
// Every non 2xx response with a valid envelope throws ApiError.
// A response without a valid envelope (for example a Cloudflare error page) throws
// ApiError { type: 'internal', code: 'internal_error', requestId: '' }.

// client/lib/errors.ts
export function errorMessage(t: Translator, e: ApiError): string
// Uses errors.<code> from the catalogue when present, otherwise e.message.
```

Error screens show the request id in small print with a copy button so users can quote it to support.
