# Quickstart for validating identity and accounts

How to prove 004 works, locally and on the hosted testnet deployment. Each scenario lists steps and the expected outcome. Constitution IV says a feature is done only when these pass on the hosted deployment.

## Prerequisites

* Server and client running (`cd server && pnpm dev`, `cd client && pnpm dev`) against a local Postgres with `pnpm db:migrate` applied.
* 010's email sending configured. Locally set the email provider to the development sink so codes are printed to the server log in development only (never in production, where pino redaction applies).
* For the demo scenario, 013's demo accounts provisioned and `DEMO_MODE_ENABLED=true`.
* For time based scenarios locally, shorten constants through the environment, for example `SIGNIN_CODE_TTL_MINUTES=1`, `ACCOUNT_DELETION_GRACE_DAYS=0`.

Variables used below.

```bash
API=https://api.dakika.codewitheugene.top/app      # or http://localhost:<api port>/app
APP=https://dakika.codewitheugene.top              # or http://localhost:<client port>
JAR=$(mktemp)
```

## Automated checks

```bash
cd server && pnpm test -- test/db/auth
cd client && pnpm test:e2e -- tests/e2e/signin.spec.ts tests/e2e/account.spec.ts
```

Expected. All tests pass. The auth suite covers codes, throttles, lockout, sessions, guard, signup race, email change, deletion and the demo hook.

## Scenario 1. New tutor signs up (US1)

1. Open `$APP/` and tap "I teach". You land on `/signin?as=tutor`.
2. Enter a fresh email and tap "Send code".
3. Open the email. Subject is "Your Dakika sign in code" and the code is only in the body.
4. Paste the code with a space in the middle and tap "Sign in".
5. On "Welcome to Dakika", "I teach" is preselected. Enter a name, and in "Before you start" (014) tick "I am 18 or older" and the Terms, tap "Create my account".

Expected. You land on `/tutor/setup`. `GET $API/me` returns role `tutor`. 006 starts payment account provisioning (visible as "Getting your payments ready" once 005 and 006 exist). The 012 audit log shows `auth.signed_in`. No screen mentioned keys, wallets or CKB.

## Scenario 2. No account enumeration (US1, SC-005)

```bash
curl -s -o a.json -w "%{http_code}\n" -H "Origin: $APP" -H 'content-type: application/json' -d '{"email":"registered@example.com"}' $API/auth/start
curl -s -o b.json -w "%{http_code}\n" -H "Origin: $APP" -H 'content-type: application/json' -d '{"email":"nobody-xyz@example.com"}' $API/auth/start
jq 'del(.email,.resend_available_at)' a.json b.json
```

Expected. Both `202`. The two bodies are identical apart from the email and timestamp.

## Scenario 3. Rate limit, cooldown and lockout (US1)

1. Call `/auth/start` twice within a minute for the same email. Second call returns `429 resend_too_soon` with `retry_after_seconds`.
2. Wait for the cooldown, call twice more. The fourth request in the window returns `429 code_requests_exceeded`.
3. Submit 5 wrong codes to `/auth/verify`. Responses count down `attempts_remaining`, the fifth returns `429 email_locked`.
4. Submit the correct code. Still `429 email_locked`.

Expected. Matches F01 criteria 3 and 4. After `SIGNIN_LOCKOUT_MINUTES`, a new code works.

## Scenario 4. Origin check (US2)

```bash
curl -s -w "%{http_code}\n" -H 'Origin: https://evil.example' -H 'content-type: application/json' -d '{"email":"a@example.com"}' $API/auth/start
```

Expected. `403` with `permission origin_not_allowed`.

## Scenario 5. Shared device and sign out everywhere (US2)

1. In browser A, sign in with "This is a shared or borrowed device" ticked. In browser B, sign in normally to the same account.
2. In browser A, inspect the cookie. It is `__Secure-dakika_session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Domain=dakika.codewitheugene.top`, `Path=/`, session lifetime (no expiry). Open a signed in page rendered by the client's server components and confirm it shows the account, which proves the cookie reaches both hosts.
3. Close and reopen browser A. You are signed out.
4. Sign in again in A. In B, open `/account`, tap "Sign out everywhere" and confirm.
5. Reload A.

Expected. A shows the sign in screen. `GET $API/me` with A's old cookie returns `401`.

## Scenario 6. Settings and email change (US3)

1. On `/account`, set "Show amounts in" to KES and time zone to `America/New_York`, save.
2. Change email to a new inbox. Enter the code from the new inbox.

Expected. A new tutor account starts with `display_currency` KES and a new student account with USD (DR-010). After the change `GET /me` shows KES and the new zone. Balances (006) render in KES. The email changes, the old inbox receives "Your Dakika email was changed" with a masked new address, other browsers are signed out.

## Scenario 7. Operator gate (US4)

```bash
cd server && pnpm tsx scripts/grant-operator.ts --email ops@team.example --grant --by lead@team.example
```

Expected. Signing in as that email opens `/ops`. A student opening `/ops` sees "You do not have access" and `GET https://api.dakika.codewitheugene.top/ops` returns `403 operator_required`. The audit log records the grant with the staff email.

## Scenario 7a. Developer access needs the API Terms (US4)

1. On `/account`, try "Turn on developer access" without ticking the API Terms. The button is disabled, and `POST $API/account/developer` with `{}` returns `400 terms_agreement_required`.
2. Tick the API Terms and turn it on.

Expected. `GET $API/me` shows `capabilities.developer` true, and 014 holds an `api_terms` acceptance for the account.

## Scenario 8. Export and deletion (US5)

1. As a tutor with one completed session, tap "Download my data" on `/account/privacy`. A JSON file downloads with `account`, `sessions` and `receipts` sections and no `token`, `hash`, `preimage` or `secret` fields (`grep -iE 'token_hash|preimage|secret|code_hmac' export.json` finds nothing).
2. Tap it again. "You can download again after {time}".
3. As a tutor with a balance above zero, try "Delete my account". The blocker "Withdraw your balance first" is listed.
4. Withdraw (006 mock), then delete and confirm with the code. You are signed out and receive "Your Dakika account will be deleted on {date}", sent by 010 from the `account.deletion_scheduled` event.
4a. As a student with a testnet balance, start deletion. The forfeiture warning is shown and the code step stays disabled until "I understand" is ticked. Calling step 2 without `balance_forfeit_acknowledged` returns `400 balance_forfeit_not_acknowledged`.
5. With `ACCOUNT_DELETION_GRACE_DAYS=0` locally, run the deletion job once.

Expected. `select email, display_name from users where id = 'usr_...'` shows `deleted+usr_...@invalid` and "Deleted user". The student's receipt for the past session shows the same totals with "Deleted tutor". Signing up again with the old email creates a new `usr_` id.

## Scenario 9. Demo accounts (US6)

1. With demo mode on, open `/demo-status` (013), read the demo tutor email and fixed code.
2. Sign in with it in two browsers at once.
3. On `/account`, look for "Sign out everywhere" and "Change email".

Expected. No email is sent, both sign ins work, destructive actions are hidden or refused with "This is a shared demo account. This action is turned off". With demo mode off, the fixed code returns `code_invalid`.

## Scenario 10. Parent paying for a child (US7)

1. Sign up as a student, tick "I'm paying for my child's lessons", enter "Wanjiru". Entering "Wanjiru Kamau" is refused because only a first name is accepted.
2. As the tutor, open the room for this student.

Expected. The tutor sees "Wanjiru" with "Learner is under 18. Parent present or reachable" in the room and on the booking. Turning the flag off on `/account` erases the name (`learner_name` is null).

## Scenario 11. Accessibility pass (FR-052)

1. Complete Scenario 1 with keyboard only.
2. Repeat with VoiceOver or TalkBack. The code sent status and each error are announced.
3. At 360 px wide with the on screen keyboard open, the code field and "Sign in" button stay visible.
4. Run the automated accessibility check in the Playwright suite.

Expected. Zero serious issues. Paste and one time code autofill work in the code field.
