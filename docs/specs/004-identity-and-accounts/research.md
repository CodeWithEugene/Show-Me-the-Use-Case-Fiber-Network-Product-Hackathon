# Identity and accounts research

Decisions for `plan.md`. Each records Decision, Rationale and Alternatives considered. Sources are the docs in `docs/`, the master map in `docs/specs/README.md`, the tech stack note `docs/_research/notes/H-tech-stack-2026-12.md` and Modern Web Guidance guides retrieved on 4 December 2026.

## R1. Build our own email code sign in rather than use an auth library or provider

**Decision**: Implement codes and sessions in `server/src/auth` with `node:crypto`, Drizzle and Fastify plugins.

**Rationale**: The flow is small (two endpoints and a session table). The docs fix exact behaviour (F01 limits, enumeration safety, lockout, demo hook, deletion that keeps payment records) that libraries would need to be bent to. The constitution prefers the smallest complete change and forbids unnecessary dependencies. CKB KeyWay's email login (spike D1 option A) only matters if D1 picks it, and even then Dakika needs its own session for the App API.

**Alternatives considered**: Auth.js email provider (magic links, adapter tables that do not match our ownership map, Next side sessions while our API is a separate Fastify origin). Better Auth and Lucia style libraries (extra schema and abstractions for one flow). Hosted providers such as Clerk or Auth0 (personal data leaves our VPS, cost, a third party in the Data Protection Act processing chain, crypto free copy harder to control).

## R2. Six digit codes rather than magic links

**Decision**: Numeric codes of `SIGNIN_CODE_LENGTH` digits, typed or pasted, valid for `SIGNIN_CODE_TTL_MINUTES`.

**Rationale**: F01 specifies codes. Codes work when the email is read on a different device from the browser (common with shared devices and parents reading on their own phone). Corporate and webmail link scanners pre fetch links and can burn single use magic links, which codes avoid. Codes also allow the WebOTP style one time code autofill.

**Alternatives considered**: Magic links (scanner problem, cross device problem). Passkeys (excellent and phishing resistant but need a first sign in method and device support, Later). SMS codes (cost, SIM swap risk, phone numbers are personal data the privacy section avoids).

## R3. Code storage and checking

**Decision**: Generate codes with `crypto.randomInt(0, 10 ** SIGNIN_CODE_LENGTH)` zero padded. Store `HMAC-SHA256(SESSION_SECRET, purpose + ":" + email + ":" + code)`. Compare with `timingSafeEqual`. Accept any unexpired unused code for the email and purpose, and on success mark all live codes for that email and purpose consumed.

**Rationale**: Follows the H note ("store email sign in codes as an HMAC with `SESSION_SECRET`, with an attempt limit and a short expiry"). Binding purpose and email into the HMAC stops a sign in code being replayed as an email change or deletion code. Accepting any live code handles slow email delivery without weakening security, because total guesses are capped per email (R4), not per code.

**Alternatives considered**: Plain SHA-256 (a database leak allows brute forcing a 6 digit space instantly). Argon2 (pointless for a 10 minute secret already protected by attempt limits, and slow). Only newest code valid (users enter the first email that arrives and fail).

## R4. Rate limits and lockout

**Decision**: Two layers. `@fastify/rate-limit` in memory per network address on `/app/auth/*` (`SIGNIN_IP_MAX_REQUESTS_PER_HOUR`, keyed on the client address from 001's `http-security.ts`, which reads `CF-Connecting-IP` from the Cloudflare Tunnel). A Postgres `sign_in_throttles` row per normalised email holding request timestamps for the window, failed attempt count and `locked_until`, updated with `SELECT ... FOR UPDATE` inside the request transaction.

**Rationale**: Per address limits stop bulk enumeration and email bombing cheaply. Per email limits and lockout must survive restarts and deploys, and must hold when guesses come from many addresses. One VPS means the in memory address store is consistent.

**Alternatives considered**: All in memory (lockout resets on deploy). All in Postgres (extra writes for every anonymous request, unnecessary for address limits). Captcha on the email form (hurts accessibility and the 2 minute onboarding goal, the constitution forbids bypassable friction where limits suffice. Can be added later behind a flag if abuse appears).

## R5. Sessions are opaque server side tokens, not JWTs

**Decision**: 32 random bytes encoded base64url in the cookie. Store `SHA-256(token)` in `auth_sessions` with idle and absolute expiry. Touch `last_seen_at` at most once per minute per session to limit writes.

**Rationale**: Sign out everywhere, suspension and deletion require immediate revocation, which stateless JWTs cannot give without a deny list. Hashing the token means a database read leak cannot be replayed. High entropy tokens do not need a slow hash (same reasoning as API keys in the H note).

**Alternatives considered**: JWT in cookie (no revocation, larger cookie, key rotation work). Next.js side sessions (the API is a separate origin and must authorise itself).

## R6. Cookie attributes and domains

**Decision** (binding per DR-006): Cookie name `__Secure-dakika_session`, set by the API, `Domain=dakika.codewitheugene.top`, `Path=/`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Max-Age` equal to the absolute expiry for personal devices and no `Max-Age` for shared devices. The client calls the API with `credentials: "include"`. The API sets CORS to allow only 001's `APP_ORIGINS` with credentials. Every state changing request is checked against the same allow list (R7). Locally the `Domain` attribute is omitted, and browsers treat `http://localhost` as secure, so the same cookie name works in development. The embed uses a separate partitioned cookie designed by 011.

**Rationale**: Threat T8 fixes `HttpOnly`, `Secure`, `SameSite=Lax`. The `Domain` attribute is needed so both the Vercel server components on `dakika.codewitheugene.top` and the API on `api.dakika.codewitheugene.top` receive the cookie, which `__Host-` forbids. `__Secure-` still guarantees the cookie was set over HTTPS. A sibling host under the domain could in theory set a cookie of the same name, so the protections are the server side opaque token (a forged value matches no session) and the Origin allow list on every state changing request. Both hosts are the same site, so `Lax` cookies are sent on the client's fetches.

**Alternatives considered**: `__Host-` cookie on the API host only (rejected by DR-006, because server rendered pages on Vercel could not read the session). `SameSite=Strict` (breaks the first navigation from an email or WhatsApp link into a signed in page, which is the main entry for students).

## R7. Cross site request protection

**Decision**: 001's shared Fastify `onRequest` hook on `/app/*` and `/ops/*` rejects non GET, HEAD and OPTIONS requests when 001's `isAllowedOrigin(request.headers.origin)` is false, with `permission` and 001's shared code `origin_not_allowed`. 004 defines no Origin code or hook of its own. JSON bodies only (001's content type rule). The only exemption is 010's one click unsubscribe `POST /app/unsubscribe` (DR-033), which mailbox providers call without an `Origin` and which can only withdraw with a token signed by 014's consent service.

**Rationale**: `SameSite=Lax` already blocks most cross site POSTs. The Origin check closes the remaining gaps (older browsers, same site subdomains) with one line and no token plumbing.

**Alternatives considered**: Double submit CSRF tokens (more client code for the same protection on modern browsers). Relying on SameSite alone (subdomain attacks remain).

## R8. Account creation is a separate signup step after the code

**Decision**: `POST /app/auth/verify` returns either `signed_in` or `needs_signup` with a signup token (HMAC signed with `SESSION_SECRET`, payload email and expiry, `SIGNUP_TOKEN_TTL_MINUTES`). `POST /app/auth/signup` creates the user, the 014 acceptances and the session in one transaction, guarded by the unique email index.

**Rationale**: No account exists before role and 014's sign up agreement (age attestation, Terms, optional consents) are captured, which the Data Protection Act hand off to 014 needs. 014's `recordSignupAgreement(tx, ...)` and `carryOverFromWaitlist(tx, ...)` run inside the same transaction. A stateless token avoids a pending users table. A replayed token can only create the account once because email is unique, and the loser of a race is signed in to the existing account.

**Alternatives considered**: Create the user at verify and ask for role later (accounts without acceptances, half finished rows to clean up). A database table of pending signups (more state for no benefit).

## R9. Deletion keeps payment records and pseudonymises them

**Decision**: Deletion replaces `email` with `deleted+<usr_id>@invalid`, sets `display_name` to "Deleted user", clears learner name and settings to defaults, revokes sessions, deletes codes and throttles, then calls each owner's `eraseForUser(userId)` (005 profile text, 006 payment account closure, 010 preferences and queued messages, 011 keys and endpoints, 014 non legal consents, 015 waitlist and research links). Sessions, ticks, deposits, receipts, statements, wallet events and the audit log keep the user id for `RECORD_RETENTION_YEARS` (5, owned by 009, pending advocate review per DR-036). A student's testnet balance is forfeited with a clear warning shown before confirmation (DR-036). A yearly job is Later.

**Rationale**: The Data Protection Act allows retention where another law requires it. Kenya's Tax Procedures Act 2015 requires records to be kept for five years, and tutors rely on receipts for tax and lenders (business model doc). Money truth lives in Fiber nodes and receipts must keep reconciling (constitution I), so the rows cannot be deleted. Keeping the internal id but removing every attribute that identifies the person is pseudonymisation and is stated in the privacy notice by 014.

**Alternatives considered**: Hard delete everything (breaks receipts for the counterparty and reconciliation). Keep the account deactivated (does not honour deletion).

## R10. Export is synchronous JSON

**Decision**: `GET /app/account/export` streams one JSON document assembled from this feature and each owner's `exportForUser(userId)` function, with `Content-Disposition: attachment`. A `data_export_requests` row records it.

**Rationale**: Pilot accounts hold little data. A synchronous download avoids a job, storage and an expiring link. JSON is machine readable as the Act's portability right expects.

**Alternatives considered**: Background job plus emailed link (storage of personal data files, link security, more moving parts). CSV per entity in a ZIP (more code, nested data does not fit CSV well).

## R11. Operators are granted by a staff command

**Decision**: `server/scripts/grant-operator.ts --email <email> --grant|--revoke --by <staff email>` run on the VPS. It sets role, marks internal, revokes sessions and writes an audit entry through 012's service.

**Rationale**: No web path to privilege escalation exists. The team is small and has server access already (threat T9 limits server access to the team).

**Alternatives considered**: An ops screen to promote users (an operator compromise could create more operators, and it needs more UI). Environment variable allow list of operator emails (needs a redeploy and does not leave an audit trail).

## R12. Auth screen patterns from Modern Web Guidance

**Decision**: Native `<form method="post">` with `<label for>`. Email input `type="email" autocomplete="username" spellcheck="false" required enterkeyhint="send"`. One code input `type="text" inputmode="numeric" autocomplete="one-time-code" pattern="\d{6}" maxlength="6"`, the hint placed above the input and linked with `aria-describedby`, a monospace font and `letter-spacing` instead of split boxes. Validation feedback only after interaction (`:user-invalid` with `aria-invalid` kept in sync). Buttons say what they do ("Send code", "Sign in", "Create my account"). Confirmations for sign out everywhere and deletion use the native `<dialog>` with `showModal()`. Status messages use one polite live region.

**Rationale**: Guides retrieved with `npx -y modern-web-guidance@latest retrieve <id>` on 4 December 2026.

* `autofill-sign-in-form` (labels, `type="email"`, `autocomplete="username"`, `spellcheck="false"`, clear button labels, keep the form at the top so the keyboard does not hide the button).
* `sms-otp-form` (single input, `type="text"` with `inputmode="numeric"`, `autocomplete="one-time-code"`, hint above the input, never split digits). WebOTP itself is SMS only and does not apply to email codes.
* `forms` and `accessible-error-announcement` (validate after interaction and sync `aria-invalid` with `:user-invalid`).
* `dialog` (native modal dialog, focus handling and platform dismissal).

`verify-email-ownership` covers an Origin Trial (tmp-email-verification) and was gated by Modern Web Guidance. It was not used. A standard code flow is implemented instead. It can be unlocked with `npx modern-web-guidance@latest set-allow-origin-trials` if the team wants to evaluate it later.

**Alternatives considered**: shadcn `InputOTP` with six boxes (breaks autofill and paste, worse for screen readers per the guide). A third party dialog component (native `<dialog>` is enough and is preferred by constitution V).

## R13. Demo account hook

**Decision**: `server/src/auth/demo-hook.ts` exports an interface `DemoAccounts { isDemoEmail(email): Promise<boolean>; isDemoUser(userId): Promise<boolean>; fixedCodeMatches(email, code): boolean }` with a default implementation that returns false. 013 registers its implementation at startup when `DEMO_MODE_ENABLED` is true. `/app/auth/verify` consults it before the normal check and skips email sending in `/start` for demo emails.

**Rationale**: 013 owns the DemoAccount marker and the fixed code (F27). This keeps 004 free of demo data while giving 013 exactly the seam it needs. The fixed code is safe because demo accounts hold only testnet money, and destructive actions are refused for them.

**Alternatives considered**: A demo flag on `users` (13 owns the marker per the ownership map). Pre issued long lived codes in `sign_in_codes` (breaks single use semantics and the lockout model).

## R14. Minors and guardians

**Decision**: All account holders attest they are 18 or over through 014's sign up agreement. A student account may set `pays_for_minor` with a `learner_name` that is the child's first name only, 1 to 40 characters (DR-035). Tutors see 014's minor notice wherever that student appears. Everyone accepted the Safeguarding policy at sign up as part of the Terms, so no extra acceptance gate is added. Parental pilot consent is recorded by an operator through 014 (`parental_consent_minor`). Child profiles with age bands are 014 US8 (Later).

**Rationale**: Section 33 of the Data Protection Act requires parental consent to process a child's data. Making the parent the account holder and collecting only a first name is the minimum that lets real families take part in the pilot. Threat T14 lists parent accounts and safeguarding terms as the mitigation.

**Alternatives considered**: Age gate only and no minors (excludes the school pupil market that Kenyan tutors serve). Child sub accounts with their own sign in (more personal data about children, more consent flows, Later).

## R15. Clearing data on sign out

**Decision**: On sign out the client clears the TanStack Query cache and any in memory state, then navigates home. The API response clears the cookie with a matching `Domain=dakika.codewitheugene.top` and `Path=/`, otherwise the browser keeps it. The response adds only `Clear-Site-Data: "cache"`, as 014's security headers contract states.

**Rationale**: The Modern Web Guidance `privacy` guide recommends `Clear-Site-Data` on logout, but the header only affects the origin that sends it. The session cookie is cleared by `Set-Cookie`, and the API origin holds no other storage. A `Clear-Site-Data: "cookies"` header would also drop every other cookie on the registrable domain, including 011's embed cookie. The client origin keeps no personal data in storage (TanStack Query is in memory), so clearing the cache is enough and keeps visitor level settings such as the analytics opt out of 015. The `"cache"` directive is safe and removes cached account pages.

**Alternatives considered**: A client route handler that returns `Clear-Site-Data: "storage"` (would also wipe the visitor's analytics opt out and language choice, for no gain).

## R16. Developer access requires the API Terms

**Decision**: `POST /app/account/developer` carries an `agreement` object `{ "slug": "api-terms", "version": "<current>" }`. Inside one transaction 004 calls 014's `recordPolicyAcceptance(tx, { userId, slug: "api-terms", version, captureMethod: "developer_access" })` and sets `developer_enabled_at`. 014's errors (`terms_agreement_required`, `policy_version_stale`) pass through unchanged and the capability stays off.

**Rationale**: DR-034 makes the `api_terms` policy owned by 014 a precondition for developer access. Recording the acceptance and the capability in one transaction means no account holds the capability without an accepted version, which 011 relies on before issuing keys.

**Alternatives considered**: Accept the API Terms inside 011's key screen (two places would decide access). Treat the Terms accepted at sign up as enough (rejected by DR-034).

## R17. Which emails are event driven

**Decision**: Following DR-030, 004 calls 010 directly only for emails that have no domain event. Codes for sign in, email change and deletion use `sendCode`. The `email_changed` notice to the old address and the `email_change_address_taken` notice to a taken new address use `sendSecurityNotice`. The `account_deletion` notice is sent by 010 when it consumes `account.deletion_scheduled`, looking up the address through `getEmailForNotification`. Demo accounts receive no email at all because 010 suppresses `DEMO_EMAIL_DOMAIN` (DR-045), and their destructive actions are refused before any email is needed.

**Rationale**: One path per message avoids double sends and keeps 010 the single place that decides whether a message goes out. DR-031 puts all four templates in 010's hackathon scope.

**Alternatives considered**: A direct `sendSecurityNotice` call for the deletion notice as well (a second path for a message that already has an event, forbidden by DR-030). New internal events for email change (no other consumer needs them).
