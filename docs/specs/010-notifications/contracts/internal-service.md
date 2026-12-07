# Contract: Internal service

Exported from `server/src/notifications/index.ts`. Other features call these functions and never touch 010's tables. Direct calls exist only for messages that no domain event carries (DR-030). Everything else is driven by [events-consumed.md](events-consumed.md). Types use 001's shared shapes (`UserId`, money as `{ amount: string, currency }`, ISO 8601 UTC strings). Every function is idempotent on the id it is given.

## sendCode (004, MVP)

Sends a sign in, email change or deletion confirmation code while the caller waits.

```ts
sendCode(input: {
  sourceId: string            // 004's SignInCode id (sic_), used as the idempotency source
  purpose: 'sign_in' | 'email_change' | 'deletion'
  toEmail: string             // normalised by 004
  userId?: UserId             // absent for a first sign in
  code: string                // plaintext, used in memory only, never stored or logged
  expiresAt: string           // ISO 8601 UTC, shown as "valid for 10 minutes"
  locale?: string             // from the browser on first sign in, else the user's language
}): Promise<
  | { status: 'sent'; emailId: string }
  | { status: 'suppressed'; reason: 'demo' | 'reserved_domain' | 'suppressed_address' | 'disabled' }
  | { status: 'unavailable'; reason: 'provider_error' | 'rate_limited' | 'quota_exhausted' | 'timeout' }
>
```

* Returns within 5 seconds (FR-005). Waits at most 1 second for a rate token.
* A second call with the same `sourceId` returns the first result and sends nothing.
* `suppressed` for a complaint suppressed address is not returned. Codes are still sent to those (FR-009).
* `suppressed` with reason `demo` is returned for demo accounts and any address at `DEMO_EMAIL_DOMAIN` (DR-045).
* `unavailable` means 004 stores no usable code and returns `email_unavailable` (004/FR-010).

## getCodeDeliveryStatus (004, Later with provider events)

```ts
getCodeDeliveryStatus(sourceId: string): Promise<'sent' | 'delivered' | 'bounced' | 'failed' | 'suppressed' | 'unknown'>
```

Lets the verify screen show "We could not deliver to this address" after a hard bounce.

## sendSecurityNotice (004, MVP)

```ts
sendSecurityNotice(input:
  | { kind: 'email_changed'; sourceId: string; userId: UserId; oldEmail: string; newEmail: string }
  | { kind: 'email_change_address_taken'; sourceId: string; toEmail: string; locale?: string }
): Promise<void>
```

Queued, mandatory category `security` (DR-031). `email_changed` produces two EmailMessages (`email_changed_old`, `email_changed_new`) and one Notification. `email_change_address_taken` produces one EmailMessage with no `user_id` and no Notification, and says nothing about the other account, so 004's screen can stay silent about whether the address exists.

The `account_deletion` notice is not a direct call. It is sent on 004's internal events `account.deletion_scheduled` and `account.deletion_cancelled` (DR-030), addressed to the email on file when the event is processed, which is before 004's grace period ends and erasure runs.

## sendWaitlistConfirmation (015, MVP)

```ts
sendWaitlistConfirmation(input: {
  sourceId: string            // 015's WaitlistSignup id (wls_)
  toEmail: string
  confirmUrl: string          // https://dakika.codewitheugene.top/waitlist/confirm?t=..., never stored or logged by 010
  confirmDays: number         // WAITLIST_CONFIRM_TTL_DAYS
  locale?: string
}): Promise<{ status: 'sent' | 'queued' | 'suppressed' | 'unavailable'; emailId?: string }>
```

Template `waitlist_confirmation`, category `waitlist` (DR-031). 010 adds the unsubscribe link and the `List-Unsubscribe` and `List-Unsubscribe-Post` headers from 014's `ConsentService.unsubscribeUrl({ type: 'waitlist_signup', id: sourceId }, 'marketing_email')`. The confirm link holds a secret, so it is never written to EmailMessage or job data. The send is attempted while 015 waits (like `sendCode`, 5 second bound). On `unavailable` 015 keeps the signup pending and asks again later with the same `sourceId`. A second call with a `sourceId` that already reached `sent` sends nothing. Deferred like optional categories when the daily quota is close, so it never competes with sign in codes.

## sendDeveloperNotice (011, Later)

```ts
sendDeveloperNotice(input:
  | { kind: 'api_key_created'; sourceId: string; userId: UserId; keyId: string; keyName: string; keyPrefix: string; createdAt: string }
  | { kind: 'webhook_failing'; sourceId: string; userId: UserId; endpointId: string; endpointUrl: string; lastError: string; disabled: boolean }
): Promise<void>
```

`keyPrefix` is the visible prefix only (for example `dk_test_abc1`), never the secret. `webhook_failing` is limited to one per `endpointId` per 24 hours by an idempotency key of `{endpointId}:{UTC date}`.

## Booking reminders (no direct call)

Reminders are scheduled from `booking.created` and cancelled from `booking.cancelled`, `deposit.settled` and `deposit.released` (DR-026, DR-030). There is no `scheduleBookingReminders` or `cancelBookingReminders` function, so 008 does not call 010 for them. See [events-consumed.md](events-consumed.md).

## Unsubscribe verification (014, used by 010)

010's `/unsubscribe` routes call 014's `ConsentService.verifyUnsubscribeToken(t)`, which returns `{ subject, purpose }` or `null`, and for `marketing_email` record the withdrawal with `ConsentService.record({ subject, purpose: 'marketing_email', action: 'withdraw', captureMethod })`. Tokens are signed by 014 with `CONSENT_TOKEN_SECRET`. 010 holds no unsubscribe key of its own (DR-033).

## eraseForUser and exportForUser (004)

```ts
eraseForUser(userId: UserId): Promise<void>
exportForUser(userId: UserId): Promise<{
  notifications: Array<{ id: string; kind: string; created_at: string; read_at: string | null; text: string }>
  preferences: Array<{ category: string; email_enabled: boolean }>
  emails: Array<{ id: string; template: string; status: string; created_at: string }>
}>
```

Erasure follows the table in [data-model.md](../data-model.md). Export renders notification text in the user's language.

## listEmailMessages, emailStats and suppressAddress (012)

```ts
listEmailMessages(q: { limit?: number; startingAfter?: string; status?: EmailStatus; template?: EmailTemplate; userId?: UserId; emailHash?: string }): Promise<{ data: EmailMessageView[]; has_more: boolean }>
emailStats(windowHours: number): Promise<{ sent: number; delivered: number; bounced: number; complained: number; failed: number; suppressed: number; quota_used: number; quota_limit: number }>
suppressAddress(input: { email: string; reason: 'manual'; operatorId: UserId }): Promise<void>
unsuppressAddress(input: { email: string; operatorId: UserId }): Promise<void>
```

`EmailMessageView` contains every EmailMessage field except `to_email` (only `to_email_masked` is returned). 012 writes the audit entries for operator actions.

## Errors

Functions throw 001's typed errors. `invalid_request` for a payload that fails the catalogue schema, `not_found` for an unknown booking or user, `internal` otherwise. `sendCode` never throws for provider problems. It returns `unavailable`.
