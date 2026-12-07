# Internal service contract: TutorService

Exported from `server/src/tutors/service.ts`. Other features call these functions and never read `tutor_profiles` directly (data ownership rule in `docs/specs/README.md`). All amounts are `bigint` shannons. All times are `Date` in UTC.

```ts
type TutorId = `tut_${string}`
type UserId = `usr_${string}`

interface TutorForSession {
  tutorId: TutorId
  tutorUserId: UserId          // payee user, resolved by 006 to a payment account
  displayName: string
  ratePerMinute: bigint        // to be frozen by the caller at creation time
  timeZone: string
  acceptingSessions: boolean   // 006 readiness is ready or low_capacity
  isDemo: boolean              // display marker only. Tick length and demo rules come from 013's demoPolicy
}

interface BookableResult {
  bookable: boolean
  reason: 'ok' | 'bookings_paused' | 'outside_window' | 'not_ready' | 'too_far_ahead'
  nextBookableStart: Date | null   // within BOOKING_MAX_LEAD_HOURS, null if none
}

interface PolicySnapshot {
  lateCancelPolicy: 'deposit_to_tutor' | 'refund'
  ratePerMinute: bigint
  timeZone: string
}

interface TutorService {
  // 007 and 008. Throws NotFound for unknown, draft or deleted slugs. Resolves previous slugs.
  getTutorBySlug(slug: string): Promise<TutorForSession & { canonicalSlug: string }>
  getTutorByUserId(userId: UserId): Promise<TutorForSession>

  // 008. Pure check against bookings_open, availability, readiness and BOOKING_MAX_LEAD_HOURS.
  checkBookable(tutorId: TutorId, startAt: Date, durationMinutes: number, now?: Date): Promise<BookableResult>

  // 008. Copied onto the booking at creation (FR-046).
  getPolicySnapshot(tutorId: TutorId): Promise<PolicySnapshot>

  // 013 (called as tutors.upsertDemoProfile). Creates or resets a published demo tutor with is_demo true through the
  // same validation, bypassing the demo edit lock for this system caller only. Idempotent.
  upsertDemoProfile(userId: UserId, seed: DemoTutorSeed): Promise<TutorId>

  // 012 (called as tutors.onboardingDurations). Seconds from account creation to publish, per tutor.
  onboardingDurations(q: { window: { from: Date; to: Date }; population: 'pilot' | 'demo' | 'all' }): Promise<number[]>

  // 004. Called by account deletion. Tombstones the row, keeps slugs reserved.
  deleteForUser(userId: UserId): Promise<void>

  // 007 room page, 011 embed and public API. Same shape as GET /app/tutors/{slug}/public.
  getPublicCard(slug: string): Promise<PublicTutorCard>
}
```

## Guarantees

- `ratePerMinute` is whatever is stored at the moment of the call. Callers freeze it. A later profile edit never changes a value a caller already froze (FR-048).
- `acceptingSessions` is read from 006 at call time, not cached for more than 5 seconds.
- `checkBookable` treats a lesson as bookable only if `startAt` and `startAt + durationMinutes` both fall inside the same availability range on the tutor's local calendar, `startAt` is in the future and at most `BOOKING_MAX_LEAD_HOURS` ahead, `bookings_open` is true and readiness is `ready` or `low_capacity`.
- All functions are read only except `upsertDemoProfile` and `deleteForUser`.
- Profile, rate and slug edits from the App API call 013's `assertNotDemo(usrId, 'edit_profile' | 'change_rate' | 'change_slug')` first (FR-057).

## Calls this feature makes to other services

| Service | Function | Used for |
|---|---|---|
| 006 MoneyService | `activateTutor(userId)` | Publish (FR-014) |
| 006 MoneyService | `getReadiness(userId)` | Owner view, public card, `acceptingSessions` |
| 006 MoneyService | `getBalance(userId)` | Tutor home balance panel |
| 007 SessionService | `ensureRoom(userId)` | Publish (FR-014) |
| 007 SessionService | `listSessionsForUser(userId, { limit: 5, state: 'ended' })` | Tutor home recent sessions |
| 008 BookingService | `listUpcomingForTutor(userId, until)` | Tutor home upcoming bookings |
| 008 BookingService | `countsByStudentForTutor(userId, studentIds)` | Missed and upcoming per student |
| 009 ReceiptsService | `earnedBetween(tutorUserId, from, to)` | Earned today (FR-036) |
| 009 ReceiptsService | `totalsByStudent(tutorUserId, page)` | Students list (FR-039). Not yet in 009's contract, requested |
| 012 audit | `record(tx, entry)` from `server/src/ops/audit.ts` | Audit of profile changes (FR-055) |
| 013 demo policy | `assertNotDemo(usrId, action)` | Demo edit lock (FR-057) |
| 004 account service | display currency read and write | Wizard step 2 (FR-008) |
| 015 Analytics | `track(event)` | Events in [events.md](events.md) |

The 007, 008, 009, 012 and 013 names above are copied from those features' contracts. The only one still missing on the owner's side is 009's `totalsByStudent`.
