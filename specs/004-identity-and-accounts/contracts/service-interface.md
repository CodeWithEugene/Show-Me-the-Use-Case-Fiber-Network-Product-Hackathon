# Internal service interface contract

What `server/src/auth/index.ts` exports to other server features, and the functions 004 expects other features to provide. Other features never query 004's tables directly (master map, Data ownership).

## Exported by 004

```ts
type Role = 'tutor' | 'student' | 'operator'

interface UserSummary {
  id: string                 // usr_...
  role: Role
  status: 'active' | 'suspended' | 'deletion_scheduled' | 'deleted'
  displayName: string        // "Deleted user" after deletion
  displayCurrency: 'USD' | 'KES' // DR-010, formatted by 006's formatter through 001's shared module
  timeZone: string           // IANA
  language: string
  paysForMinor: boolean
  learnerName: string | null   // child's first name only (DR-035)
  developer: boolean
  internal: boolean
}

// Fastify preHandlers
requireUser(): preHandlerHookHandler                    // sets request.user: UserSummary, 401 otherwise
requireRole(...roles: Role[]): preHandlerHookHandler    // 403 role_required
requireOperator(): preHandlerHookHandler                // 403 operator_required, used by every /ops route (012)
requireDeveloper(): preHandlerHookHandler               // 403 developer_required, used by 011 key screens

// WebSocket upgrade (007)
authenticateUpgrade(request): Promise<{ userId: string; embedLinkId?: string } | null>
// accepts __Secure-dakika_session or the partitioned __Host-dakika_embed cookie (FR-054).
// embedLinkId is set only for an embed session, so 007 can enforce 011's isEmbedAllowed(embedLinkId, origin)
isSessionValid(sessionId: string): Promise<boolean>     // for periodic socket checks

// Reads
getUser(id: string): Promise<UserSummary | null>
getUsers(ids: string[]): Promise<UserSummary[]>
getEmailForNotification(id: string): Promise<string | null>   // only 010 may call, returns the address while deletion is scheduled, null after deletion

// Display currency (DR-010), read by 005, 006, 009 and 010, written by 004's settings and by 005's onboarding
getDisplayCurrency(userId: string): Promise<'KES' | 'USD'>
setDisplayCurrency(userId: string, currency: 'KES' | 'USD', actor: string): Promise<void>

// Support actions (012)
suspendUser(id: string, reason: string, actor: string): Promise<void>
unsuspendUser(id: string, actor: string): Promise<void>
setInternal(id: string, internal: boolean, actor: string): Promise<void>

// Deletion registry
registerEraser(owner: string, fn: (userId: string) => Promise<void>): void
registerExporter(owner: string, fn: (userId: string) => Promise<unknown>): void
registerDeletionBlocker(owner: string, fn: (userId: string) => Promise<Blocker[]>): void

interface Blocker { code: string; message: string }
```

## Expected from other features

| Feature | Provides | Used for |
|---|---|---|
| 001 | `newId('usr')`, `AppError` and the envelope, `isAllowedOrigin`, client address helper, logger redaction list, `registerJob`, `publish(tx, ...)`, enabled locales | Ids, errors, Origin check, rate limits, jobs, events, language list |
| 005 | `exportForUser`, `eraseForUser` (profile text, slug released) | US5 |
| 006 | `exportForUser`, `eraseForUser` (close payment account), deletion blockers `withdrawal_pending` and `balance_not_zero` | US5 |
| 007 | deletion blocker `session_in_progress`, `exportForUser` (sessions without other party's email) | US5 |
| 008 | deletion blocker `deposit_held`, `exportForUser` | US5 |
| 009 | `exportForUser` (receipts), the `RECORD_RETENTION_YEARS` constant (DR-036) | US5, FR-042 |
| 010 | `sendCode` (purposes `sign_in`, `email_change`, `deletion`, returning `sent`, `suppressed` or `unavailable`), `sendSecurityNotice` (kinds `email_changed` and `email_change_address_taken`, which have no domain event), the `account_deletion` notice sent from 010's own subscription to `account.deletion_scheduled` (DR-030, DR-031), suppression of `DEMO_EMAIL_DOMAIN` (DR-045), `getCodeDeliveryStatus` (Later), `exportForUser`, `eraseForUser` | Codes, notices, FR-010, FR-031, FR-041 |
| 011 | `exportForUser` (key prefixes, endpoints, no secrets), `eraseForUser` (revoke keys, disable endpoints) | US5 |
| 012 | `audit.write(entry)`, `alerts.raise(kind, detail)` | FR-033, FR-043, FR-051 |
| 013 | `DemoAccounts` implementation (see below) registered when `DEMO_MODE_ENABLED` is true | US6 |
| 014 | `recordSignupAgreement(tx, ...)`, `carryOverFromWaitlist(tx, userId, waitlistSignupId)`, `recordPolicyAcceptance(tx, { userId, slug: 'api-terms', version, captureMethod: 'developer_access' })` (DR-034), `exportForUser` (acceptances and consents), `onUserDeleted(tx, userId)`, `ConsentService.record` for operator recorded parental pilot consent, the `SignupAgreement` client component and the API Terms acceptance checkbox | FR-013, FR-014, FR-018, FR-035, FR-049, FR-050, US5 |
| 015 | `waitlistSignupIdForEmail(email)` for the consent carry over, `eraseForUser` (delete analytics facts, unlink waitlist and research participant) | FR-014, US5 |

## Demo hook implemented by 013

```ts
interface DemoAccounts {
  isDemoEmail(email: string): Promise<boolean>     // no email is sent for these in /auth/start
  isDemoUser(userId: string): Promise<boolean>     // restrictions in FR-045
  fixedCodeMatches(email: string, code: string): boolean  // constant time compare inside 013
}
registerDemoAccounts(impl: DemoAccounts): void     // default implementation returns false everywhere
```
