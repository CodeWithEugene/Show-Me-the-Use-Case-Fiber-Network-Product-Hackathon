# Contract: Demo policy and guard services

Exported from `server/src/demo/policy.ts` and `server/src/demo/maintenance.ts`. Other features call these. 013 never writes their tables.

## Policy

```ts
export type DemoPolicy =
  | { allowed: false; code: 'demo_student_real_tutor' }
  | { allowed: true; demo: boolean; tickSeconds: number; noShowGraceMinutes: number; earliestBookingLeadMinutes: number; label: 'demo_speed' | null }

export async function demoPolicy(tutorId: Id<'usr'>, studentId: Id<'usr'>): Promise<DemoPolicy>
```

| Caller | When | Uses |
|---|---|---|
| 007 `sessions.create` | Before creating a session from a room or booking | Refuse when not allowed. Store `tickSeconds` as `Session.tick_seconds` and `demo` as `Session.demo_speed`. Show `label` |
| 008 `createBooking` | Before creating a hold invoice | Refuse with `demo_student_real_tutor` when not allowed. Store `noShowGraceMinutes` as `Booking.grace_minutes` and `demo` as `Booking.is_demo`. Offer the first start time `earliestBookingLeadMinutes` ahead (2 for a demo tutor per DR-025, `BOOKING_SLOT_MINUTES` otherwise) |

Rules are the matrix in research.md R1. The tutor decides, and the values are frozen at creation (DR-029). When `DEMO_MODE_ENABLED` is false, every pair gets normal values and demo students are still refused with non demo tutors.

## Membership

```ts
export async function isDemoUser(usrId: Id<'usr'>): Promise<boolean>
export async function demoUserIds(): Promise<ReadonlySet<Id<'usr'>>>   // memoised 60 s
export function isDemoEmail(email: string): boolean                    // domain equals DEMO_EMAIL_DOMAIN
export function enabled(): boolean
```

Used by 010 (suppress emails to demo addresses), 012 (population filters, action guards), 015 (exclude demo traffic from analytics where relevant).

## Sign in

```ts
export function acceptsFixedCode(email: string, code: string): boolean
// true only when enabled(), not mainnet, isDemoEmail(email) and the code equals DEMO_SIGNIN_CODE (constant time compare)
```

004 calls this inside its verify step before the normal code check. A false result falls through to 004's normal check and counts toward lockout as usual.

## Guards

```ts
export async function assertNotDemo(usrId: Id<'usr'>, action: DemoLockedAction): Promise<void>
// throws AppError('permission', <code>) for demo accounts
type DemoLockedAction =
  | 'change_email' | 'delete_account' | 'export_data'          // 004, code demo_account_locked
  | 'edit_profile' | 'change_rate' | 'change_slug'             // 005, code demo_account_locked
  | 'mock_topup'                                               // 006, code demo_topup_disabled
  | 'create_webhook_endpoint'                                  // 011, code demo_webhooks_disabled
```

| Owner | Call sites |
|---|---|
| 004 | Email change, account deletion request, data export request |
| 005 | Profile update, rate change, slug change |
| 006 | `POST /app/wallet/topup` |
| 011 | Webhook endpoint creation |

## Maintenance services (used by 012's console)

```ts
export async function liquidityStatus(): Promise<Array<{
  user_id: Id<'usr'>; role: 'tutor' | 'student'; remaining: Shannons; currency: 'CKB'
  minutes_covered: number; below_threshold: boolean; last_refill_at: string | null; last_refill_result: string | null
}>>
export async function refillTutor(usrId: Id<'usr'>, opts: { by: Id<'usr'> }): Promise<Id<'drs'>>
// throws not_demo_account (012 code), demo_pair_busy
export async function runReset(opts: { by?: Id<'usr'>; trigger: 'schedule' | 'operator' }): Promise<Id<'drs'>>
// throws reset_in_progress
export async function lastReset(): Promise<DemoResetSummary | null>
```

## Services 013 needs from other features

| Owner | Function | Purpose |
|---|---|---|
| 004 | `users.createDemo({ email, role, display_name })`, `auth.createSessionForUser(usrId, { method: 'demo' })` | Provisioning and one tap sign in |
| 005 | `tutors.upsertDemoProfile(usrId, seed)` | Provisioning and nightly reset, bypassing the demo lock for this system caller only |
| 006 | `money.ensureTutorReady(usrId, { inboundCkb })`, `money.ensureStudentFunded(usrId, { balanceCkb })` | Provisioning (treasury used only here) |
| 006 | `money.spendableBalance(usrId)`, `money.tutorLiquidity()` | Thresholds |
| 006 | `money.demoReturnTutorBalance(usrId)` | Tutor pays its spendable balance to a hub invoice. Returns `{ amount, payment_hash }` |
| 006 | `money.demoRefillStudent(usrId, target)` | Hub pays an invoice on the student node for `target - balance` over the existing channel, gateway kind `hub_refill`, demo accounts only (DR-046). Returns `{ amount, payment_hash }` |
| 006 | `money.dryRunRoute(studentId, tutorId, amount)` | Confirms a route after reset |
| 006 | `money.invoiceStatusForTutor(tutorId, paymentHash)` | Live payment check (gateway `get_invoice`) |
| 007 | `sessions.activeForTutor(usrId)`, `sessions.hasActiveSession(usrId)` | Pair availability and busy skip |
| 007 | `sessions.recentPaidTicks({ tutorIds, limit })`, `sessions.findTickByPaymentHash(hash)` | Examples and payment check |
| 011 | `developers.closeAccount(usrId, actor)` | Nightly reset revokes demo keys, disables demo endpoints and cancels demo session links (DR-045) |
| 012 | `audit.record`, latest health document, `operationalMetrics`, heartbeat helper (`demo_reset`) | Audit, snapshot, heartbeat |
| 015 | `productMetrics({ from, to, cohort })` | Pilot north star and activated tutors on the snapshot (DR-042) |
