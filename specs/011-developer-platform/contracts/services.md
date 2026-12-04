# Contract: Server service interface

Exported from `server/src/developers/service.ts`. Other features call these instead of reading 011's tables (001/FR-031).

```ts
type Tx = DrizzleTransaction // 001

interface DevelopersService {
  // 007, inside the join transaction for /r/{slug}?link= or /embed/{sln}
  redeemSessionLink(tx: Tx, input: {
    sessionLinkId: string
    studentId: string
    tutorId: string
    sessionId: string          // the session 007 created or the pair's existing open session
  }): Promise<
    | { ok: true; suggestedCapMinutes: number | null; clientReferenceId: string | null; metadata: Record<string, string> }
    | { ok: false; code: 'session_link_in_use' | 'session_link_expired' | 'session_link_completed' | 'session_link_cancelled' | 'session_link_wrong_tutor' | 'session_link_not_found' }
  >

  // 007 room page and embed page, before join, to show state and errors
  getSessionLinkForRoom(sessionLinkId: string): Promise<{ state: SessionLinkState; tutorId: string; roomId: string; expiresAt: string; suggestedCapMinutes: number | null } | null>

  // 007 WebSocket handshake and 004 embed sign in
  isEmbedAllowed(sessionLinkId: string, origin: string): Promise<boolean>

  // 004 on deletion and suspension, 013's nightly reset for demo accounts (requested)
  closeAccount(userId: string, actor: Actor): Promise<void>   // revoke keys, disable endpoints (account_closed), cancel open links
  // actor is { kind: 'user', id } , { kind: 'operator', id } or { kind: 'system', job } . System jobs pass { kind: 'system', job: 'demo_reset' } (013) or { kind: 'system', job: 'account_deletion' } (004). The actor is written to 012's audit log

  // 004 data export and erasure (004 contracts/service-interface.md)
  exportForUser(userId: string): Promise<{ keys: ApiKeyView[]; endpoints: WebhookEndpointView[]; session_links: SessionLinkView[] }>
  eraseForUser(userId: string): Promise<void>                  // closeAccount, then delete idempotency records and delivery logs

  // 012 operator console
  listForOperator(userId: string): Promise<{ keys: ApiKeyView[]; endpoints: (WebhookEndpointView & { failed_24h: number })[] }>
  revokeKey(keyId: string, actor: Actor): Promise<void>
  disableEndpoint(endpointId: string, actor: Actor): Promise<void>
}
```

Rules.

* `redeemSessionLink` locks the link row and is idempotent for the same student and session. 007 stores `session_link_id` on the session (a column requested of 007, see the master map note "Sessions may reference a SessionLink") and copies nothing else.
* `isEmbedAllowed` compares exact serialised origins and returns false for unknown, cancelled, completed or expired links unless the link is `in_use` (a running session continues).
* Every mutating call writes an audit entry through 012 (`api_key.created`, `api_key.revoked`, `webhook_endpoint.created`, `webhook_endpoint.disabled`, `webhook_endpoint.deleted`, `embed_config.updated`, `session_link.created`).

## Events consumed

011 registers the bus subscriber `webhooks` (001/FR-042) for `session.started`, `session.minute_paid`, `session.ended`, `endpoint.test` in the hackathon and the remaining catalogue types later, and the subscriber `developers_links` for `session.ended` to move links from `in_use` to `completed`. Both are idempotent on the `evt_` id.

## Events emitted

Internal events only, never delivered as webhooks (DR-044). `endpoint.test` (dashboard test sends). `api_key.created`, `webhook_endpoint.created` and `developer.first_api_call` (once per account), which 015's facts subscriber records as `api_key_created`, `webhook_endpoint_created` and `first_api_call`. Portal client events (`developer_access_enabled`, `docs_search_used`, `code_sample_copied`, `embed_snippet_copied`) go through 015's `track()` and are named only in 015's taxonomy. `api_reference_tried` is not sent because the reference has no in browser request panel (DR-052).

## Jobs registered (001/FR-036)

| Name | Schedule | Does |
|---|---|---|
| `developers.webhook_deliver` | On demand, `startAfter` per retry | One delivery attempt |
| `developers.session_links_expire` | Every minute | `open` links past `expires_at` become `expired` |
| `developers.idempotency_prune` | Hourly | Delete expired idempotency records and stale `in_progress` rows |
| `developers.webhook_prune` | Daily 02:00 UTC | Delete deliveries older than `WEBHOOK_LOG_RETENTION_DAYS` |
| `developers.keys_expire` (later) | Every minute | Rolled keys past `expires_at` become `expired` |
