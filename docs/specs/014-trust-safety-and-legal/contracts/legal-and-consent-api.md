# Contract: Policy acceptance and consent API

**Owner**: 014 | **Base**: `https://api.dakika.codewitheugene.top` | **Module**: `server/src/legal/`

All responses use the shared error envelope from `docs/specs/README.md`. Every response carries `X-Request-Id: req_...` (DR-002). App API paths are under `/app/*` (DR-005). Times are ISO 8601 UTC. Validation uses zod shapes exported from `server/src/legal/schemas.ts` and mirrored in `client/lib/legal/schemas.ts`.

## Error codes owned by this contract

| HTTP | `type` | `code` | When |
|---|---|---|---|
| 400 | `invalid_request` | `age_attestation_required` | Sign up agreement without the age attestation |
| 400 | `invalid_request` | `terms_agreement_required` | Sign up agreement without agreement to the Terms |
| 400 | `invalid_request` | `consent_purpose_not_user_managed` | A user tries to change `parental_consent_minor` |
| 400 | `invalid_request` | `api_terms_agreement_required` | Developer access requested without agreeing to the API Terms (returned through 004) |
| 403 | `permission` | `origin_not_allowed` | Shared code from 001's Origin hook, reused here, not owned by this contract |
| 403 | `permission` | `policy_acceptance_required` | (Later) a major version is pending and the action needs it |
| 409 | `conflict` | `policy_version_stale` | Submitted version is not the version in force |
| 429 | `rate_limited` | `too_many_requests` | Limits in `security-headers.md` |

## 1. `GET /app/legal/policies`

Public, no auth, cacheable for 5 minutes (`Cache-Control: public, max-age=300`).

Response `200`.

```json
{
  "data": [
    {
      "slug": "terms",
      "title": "Terms of Service",
      "version": "1.0",
      "effective_at": "2026-12-11T00:00:00Z",
      "material": true,
      "review_status": "draft",
      "acceptance_kind": "accept",
      "url": "https://dakika.codewitheugene.top/legal/terms",
      "upcoming": null
    }
  ]
}
```

`upcoming` is `{ "version", "effective_at", "change_summary" }` when a later version is published with a future effective date.

## 2. Sign up agreement (embedded in 004's account creation)

There is no separate endpoint. 004's account creation request (the verify step for a new email) carries an `agreement` object, and 004's handler calls `legal.recordSignupAgreement` inside the account creation transaction.

Request fragment.

```json
{
  "agreement": {
    "age_attestation": "adult_18_plus",
    "agree_to_terms": true,
    "versions": {
      "terms": "1.0",
      "acceptable-use": "1.0",
      "deposits-and-refunds": "1.0",
      "safeguarding": "1.0",
      "testnet-demo": "1.0",
      "privacy": "1.0",
      "cookies": "1.0"
    },
    "optional_consents": {
      "marketing_email": false,
      "research_participation": false
    },
    "consent_wording_versions": {
      "marketing_email": "marketing_email@1",
      "research_participation": "research_participation@1"
    }
  }
}
```

Rules.

* `age_attestation` must equal `adult_18_plus` and `agree_to_terms` must be `true`, else 400 with the codes above and no account.
* Every slug with acceptance gate `signup` must be present and equal the version in force (`api-terms` is never part of sign up), else 409 `policy_version_stale` with `details.current` listing current versions, and no account.
* Writes one `policy_acceptances` row per slug (`capture_method = signup`) and one `consent_records` row with `action = grant` per optional consent set to `true`. A `false` writes nothing.
* Idempotent on `(user_ref_hash, policy_document_id)`. A retried submission after success returns 004's normal success response.
* Rate limit `signup_agreement` from `security-headers.md`.

## 3. `GET /app/legal/status`

Auth. Session cookie.

Response `200`.

```json
{
  "accepted": [
    { "slug": "terms", "version": "1.0", "kind": "accept", "accepted_at": "2026-12-12T08:03:11Z" }
  ],
  "pending": []
}
```

`pending` (Later) lists `{ "slug", "version", "effective_at", "change_summary" }` for major versions in force that the user has not accepted.

## 4. `POST /app/legal/acceptances` (Later)

Auth. Session cookie. Origin check. For material change acceptance (US7).

Request `{ "versions": { "terms": "2.0" } }`. Response `204`. Errors `policy_version_stale`. Writes rows with `capture_method = material_change`.

## 5. `GET /app/consents`

Auth. Session cookie.

Response `200`.

```json
{
  "data": [
    { "purpose": "marketing_email", "granted": true, "changed_at": "2026-12-12T08:03:11Z", "wording_version": "marketing_email@1" },
    { "purpose": "research_participation", "granted": false, "changed_at": null, "wording_version": "research_participation@1" }
  ]
}
```

`parental_consent_minor` is listed only when a record exists, read only. Named quotes and other research use consents are not here, they live in 015's research registry (DR-032).

## 6. `PUT /app/consents/{purpose}`

Auth. Session cookie. Origin check. `purpose` in `marketing_email`, `research_participation`.

Request `{ "granted": false, "wording_version": "marketing_email@1" }`.

Response `200` with the purpose object as in section 5. If the requested state equals the current state, no row is written and `200` is returned. Rate limit `consent_change`. Errors `consent_purpose_not_user_managed`, `too_many_requests`.

## 7. Unsubscribe (served by 010, DR-033)

This feature serves no unsubscribe endpoint or page. 010 serves the signed out page `https://dakika.codewitheugene.top/unsubscribe?t=...` and the endpoints `GET /app/unsubscribe?t=` and `POST /app/unsubscribe?t=` (RFC 8058 one click, `List-Unsubscribe-Post: List-Unsubscribe=One-Click`). For a link built by this feature, 010 calls `ConsentService.verifyUnsubscribeToken(t)` and then `ConsentService.record` with `action = withdraw` and `capture_method = unsubscribe_link` (page button) or `one_click` (mailbox provider POST).

Link value `t`. `base64url(subject_type "." subject_id "." purpose) "." base64url(HMAC-SHA256(CONSENT_TOKEN_SECRET, subject_type "." subject_id "." purpose ".withdraw"))`. Verified in constant time. It can only withdraw its one purpose (`marketing_email` in the MVP) for its one subject, never grant anything, and repeated use is harmless. A tampered or malformed value makes `verifyUnsubscribeToken` return `null`, and 010 shows its invalid link message. Notification category opt outs that are not consents (for example session summaries) are signed and stored by 010 in its own preferences table.

## 8. Internal service interface (TypeScript)

Exported only from `server/src/legal/index.ts`. Other features call these, never the tables.

```ts
type PolicySlug = 'terms' | 'privacy' | 'cookies' | 'acceptable-use'
  | 'deposits-and-refunds' | 'safeguarding' | 'testnet-demo' | 'api-terms' | 'responsible-disclosure';
type ConsentPurpose = 'marketing_email' | 'research_participation' | 'parental_consent_minor';
type ConsentSubject = { type: 'user' | 'waitlist_signup'; id: string }; // id is usr_... or wls_... (DR-001)

interface LegalService {
  currentPolicies(): Promise<PolicyVersion[]>;
  recordSignupAgreement(tx: Tx, input: {
    userId: string; agreement: SignupAgreement; requestId: string;
    captureMethod: 'signup' | 'demo_seed';
  }): Promise<void>;                      // used by 004 and 013
  recordPolicyAcceptance(tx: Tx, input: {
    userId: string; slug: 'api-terms'; version: string; requestId: string;
    captureMethod: 'developer_access';
  }): Promise<void>;                      // used by 004 when turning on developer access (DR-034)
  hasAcceptedCurrent(userId: string, slug: 'api-terms'): Promise<boolean>; // 004, 011 read check
  assertCurrentAcceptance(userId: string): Promise<void>; // Later, used by 007 and 008
  exportForUser(userId: string): Promise<LegalExport>;    // used by 004 export
  onUserDeleted(tx: Tx, userId: string): Promise<void>;   // used by 004 deletion
}

interface ConsentService {
  isGranted(subject: ConsentSubject, purpose: ConsentPurpose): Promise<boolean>; // 010, 015 at send time
  record(input: { subject: ConsentSubject; purpose: ConsentPurpose; action: 'grant' | 'withdraw';
    wordingVersion: string; captureMethod: CaptureMethod; operatorUserId?: string;
    evidenceNote?: string; requestId?: string }): Promise<void>;                  // 015 waitlist form
  unsubscribeUrl(subject: ConsentSubject, purpose: 'marketing_email'): string;   // 010 and 015 templates, points at /unsubscribe
  verifyUnsubscribeToken(t: string): { subject: ConsentSubject; purpose: ConsentPurpose } | null; // 010's /unsubscribe handlers
  carryOverFromWaitlist(tx: Tx, userId: string, waitlistSignupId: string): Promise<void>; // 004 at sign up
}
```

`LegalExport` contains `acceptances[]` (slug, version, kind, accepted_at), `consents[]` (full history for the user), and `reports_filed[]` (`rpt_` id, category, status, created_at, status history without notes). It never contains reports about the user (FR-062).

`onUserDeleted` sets `user_id` and `subject_id` to NULL where 004 hard deletes, keeps the hashes, and leaves reports under the retention schedule. `recordPolicyAcceptance` refuses a version that is not in force with `policy_version_stale` and a slug whose `acceptance_gate` is not `developer_access`, and is idempotent on `(user_ref_hash, policy_document_id)`.

## 9. Operator recorded consent (MVP script)

`pnpm --filter server legal:record-consent --subject usr_... --purpose parental_consent_minor --action grant --operator usr_... --evidence "Signed form in team drive, folder pilot-consents"`

Writes a `consent_records` row with `capture_method = operator_recorded` and an audit entry through 012. A console form replaces the script later.
