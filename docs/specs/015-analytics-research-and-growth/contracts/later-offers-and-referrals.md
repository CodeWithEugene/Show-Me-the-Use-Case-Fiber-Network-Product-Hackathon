# Founding tutor offer and referrals (Later) contract

Specified for the roadmap. Not built for the hackathon. The offer waives the student's 2.5 percent fee for the founding tutor's sessions. Tutors still receive 100 percent of their rate, so G4 holds and no constitution change is needed (DR-015).

## Founding tutor offer

### Service exported to 006 and to fee display screens

```ts
interface FeeWaivers {
  activeWaiver(tutorId: string, at: Date): Promise<{ endsAt: Date } | null>
}
```

Mechanism. When a waiver starts, 015 asks 006 to set the hub's channel toward that tutor to `tlc_fee_proportional_millionths` 0 for the waiver period, and to restore `HUB_FEE_PPM` when it ends or is revoked. The student's payments then carry no Dakika routing fee in that tutor's sessions. 006 calls `activeWaiver` at session creation so 007 freezes a zero fee with the rate and the receipt shows it. The tutor's rate is unchanged. Fee lines in 005, 007 and 008 show "Dakika fee waived until {date}" when a waiver is active.

### Ops API

| Method and path | Purpose | Errors |
|---|---|---|
| `GET /ops/offers/founding` | List enrolments with dates and remaining slots | |
| `POST /ops/offers/founding` `{ "email": "..." }` | Enrol a tutor manually | `409 conflict offer_full`, `409 conflict past_cutoff`, `404 not_found account_not_found`, `400 invalid_request not_a_tutor` |
| `DELETE /ops/offers/founding/{usr_id}` | Revoke | `404 not_found` |

Automatic enrolment job. Runs on `tutor.ready`, enrols if before `FOUNDING_TUTOR_CUTOFF_DATE` and under `FOUNDING_TUTOR_LIMIT`. Sets `waiver_starts_at` on the tutor's first paid `session_ended`.

## Referrals

### Attribution

* Link format `https://dakika.codewitheugene.top/tutors?ref={code}` where `code` is a 10 character base62 HMAC of the referrer's user id with `SESSION_SECRET`.
* The landing page stores `{ code, seen_at }` in `localStorage` (first party, no cookie) and clears it after `REFERRAL_ATTRIBUTION_DAYS`.
* 004's `POST /app/auth/signup` accepts an optional `referral_code` (requested change to 004's contract when built). 015 resolves the code and creates a `pending` referral for tutor signups only.
* The `ref` query value is stripped before any analytics page view.

### App API

| Method and path | Auth | Purpose |
|---|---|---|
| `GET /app/referrals` | Tutor | Own link, rules and list of referrals with status (referred tutors shown by first name only) |

### Ops API

| Method and path | Purpose |
|---|---|
| `GET /ops/referrals?status=` | Review list including rejected and flagged |
| `POST /ops/referrals/{id}/reject` | Reject with `operator_rejected` |

Rules. Qualification on the referred tutor's `tutor_activated` fact. Reward once. `REFERRAL_MAX_REWARDS` per referrer. Self referral and accounts sharing a payment account (006 read) are rejected automatically.
