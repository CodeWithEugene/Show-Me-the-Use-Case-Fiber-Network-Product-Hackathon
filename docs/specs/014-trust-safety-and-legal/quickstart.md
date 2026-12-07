# Quickstart: Validate trust, safety and legal

**Feature**: [spec.md](spec.md) | **Date**: 2026-12-04

A validation guide. Each scenario lists the steps and the expected outcome. Run locally first, then against the hosted stack before the pilot on 13 December and again at the freeze on 17 December.

## Prerequisites

* Local stack running per `server/README.md` and `client/README.md` (server on its dev port, client on its dev port, Postgres migrated with `pnpm db:migrate`, policy registry seeded).
* `server/.env` has `APP_URL`, `APP_ORIGINS`, `CONSENT_TOKEN_SECRET`, `PSEUDONYM_KEY` and the 014 constants from `docs/specs/constants.md`. `client/.env.local` has `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_UMAMI_ORIGIN`, `NEXT_PUBLIC_SENTRY_ORIGIN`, `NEXT_PUBLIC_CALL_ORIGIN`, `CSP_REPORT_URI`.
* An operator account (012) and the demo accounts (013).
* For hosted runs, `APP=https://dakika.codewitheugene.top` and `API=https://api.dakika.codewitheugene.top`.

## Automated checks

```bash
cd server && pnpm test -- legal safety security      # acceptance, consent, tokens, reports, origin, rate limits
cd server && pnpm legal:check-registry                # policy files match the registry, security.txt not expiring
cd client && pnpm test legal-copy                     # G2 and G3 sentences match client/messages/en.json
cd client && pnpm test:e2e legal                      # sign up agreement, report form, consents, disclaimers
cd server && pnpm tsx scripts/check-headers.ts "$APP" && pnpm tsx scripts/check-headers.ts "$API"
```

Expected. Every command exits 0. The header script prints a table with no failed rows.

## Scenario 1. Policies are published (US1)

1. Open `$APP/legal` signed out on a phone sized viewport (360 px).
2. Open each of the nine documents (eight policies including the API Terms, plus Responsible Disclosure).

Expected. Every document shows the draft notice, the testnet notice, version, effective date, last change, "The short version" before the full text, a table of contents, and every required section from `contracts/policy-pages.md`. `/legal/deposits-and-refunds` contains the S7 deposit sentence word for word and names `LATE_CANCEL_WINDOW_HOURS`. `/legal/testnet-demo` shows the DR-037 banner sentence word for word. A search of every page for the words channel, node, invoice, wallet, token and hash finds nothing. Pages render with JavaScript disabled. An automated accessibility scan reports no WCAG 2.2 AA violations.

## Scenario 2. Sign up agreement (US2)

1. Start sign in with a new email, enter the code.
2. Submit "Before you start" with only the Terms box ticked.
3. Tick "I am 18 or older" and submit with "product updates" ticked.
4. Query the database.

```sql
select d.slug, d.version, a.kind, a.attestation, a.capture_method
from policy_acceptances a join policy_documents d on d.id = a.policy_document_id
where a.user_id = :user_id order by d.slug;
select purpose, action, wording_version, capture_method from consent_records where subject_id = :user_id;  -- :user_id is the usr_ text id
```

Expected. Step 2 shows the age error and creates no user. Step 3 creates the user. The first query returns seven rows (five `accept`, two `acknowledge`, no `api-terms` row), with `attestation = adult_18_plus` on `terms`. The second returns one `marketing_email` `grant` row with `capture_method = signup_form`, and no research row.

## Scenario 3. Stale version (US2)

1. Load "Before you start" for a new email.
2. In another terminal, publish Terms 1.1 locally with a past effective date (add the file, registry entry, run the seed).
3. Submit the open form.

Expected. `409 policy_version_stale`, no user created, the form reloads with version 1.1 and the Terms box cleared.

## Scenario 4. Disclaimer coverage (US3)

1. Sign in as the demo student, then the demo tutor.
2. Run `pnpm test:e2e legal-disclaimers`.

Expected. Every route in `client/lib/legal/money-routes.ts` shows the DR-037 disclaimer text and both links, including the extra lines for `/wallet/add` and `/wallet/withdraw`. A downloaded receipt CSV has the disclaimer in its header.

## Scenario 5. Security baseline (US4)

1. `curl -sI "$APP/"`, `curl -sI "$APP/legal/terms"`, `curl -sI "$APP/wallet"` (signed in cookie not needed for headers), `curl -sI "$API/health"`.
2. Fetch `$APP/.well-known/security.txt` and `$API/.well-known/security.txt`.
3. From the browser console on any `*.codewitheugene.top` page other than the app, run a `fetch("$API/app/consents/marketing_email", {method: "PUT", credentials: "include", ...})`. Then from any page run `fetch("$API/v1/...")`.
4a. Sign in and inspect the session cookie in the browser's storage panel.
4. Open an `/embed/[sln_id]` URL in a local HTML page whose origin is not on the allow list of the key that created the session link, then add it to that key's allow list (011) and reload.
5. Open the latest CI run.

Expected. Step 1 shows the headers in `contracts/security-headers.md` for each tier, `frame-ancestors 'none'` everywhere, and no `preload` in HSTS. Step 2 returns the five fields with `Expires` under a year ahead. Step 3 fails with `403 origin_not_allowed`, and the `/v1` call is blocked by the browser because no CORS headers are sent. Step 4a shows `__Secure-dakika_session` with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` and `Domain=dakika.codewitheugene.top`. Step 4 is refused by the browser, then renders after allow listing. Step 5 shows `audit-client`, `audit-server`, `secrets`, `policy-registry` and `copy-guarantees` passing.

## Scenario 6. Report a problem (US5)

1. Signed in as the demo student, finish a session and choose "Report a problem" on the summary. Pick "A child may be at risk", write 30 characters, send.
2. Signed out, open `$APP/report`, pick "Fraud or a scam", add a contact email, send.
3. Send five more normal reports signed out from the same network within an hour.
4. As the operator, open `/ops/reports`, move report 1 to `triaging`, then `action_taken` with outcome `warning_issued` and a note.
5. As the demo student, open `/account/privacy#reports`.

Expected. Step 1 shows emergency numbers before the description, then a `rpt_` reference and a response time within `REPORT_URGENT_FIRST_RESPONSE_HOURS`. The operator alert arrives within one minute and the email subject has no description text. Step 2 returns a reference and the support contact. Step 3 ends with a 429 and the rate limit message. Step 4 writes audit entries without note text. Step 5 shows the status history without the note.

## Scenario 7. Consents and unsubscribe (US6)

1. As the user from Scenario 2, open `/account/privacy` and switch "Product update emails" off.
2. Switch it on again, then trigger a test marketing email from 010 and use its unsubscribe link while signed out (010's `/unsubscribe` page).
3. Tamper one character of the link value and retry.

Expected. Step 1 writes a `withdraw` row and announces the change. Step 2 writes `grant` then `withdraw` (`unsubscribe_link`). Step 3 shows 010's invalid link message and writes nothing, because `verifyUnsubscribeToken` returns `null`. `/account/privacy` lists no named quotes choice (DR-032).

## Scenario 8. Export and deletion hooks (US6, US9)

1. As a user who filed a report and was also reported by another account, request a data export (004).
2. Delete the account (004) and query `policy_acceptances` and `consent_records` for its `user_ref_hash`.

Expected. The export has acceptances, full consent history and reports the user filed, and nothing about the report filed against them. After deletion, rows remain with hashes and without the user id where 004 hard deletes.

## Scenario 8a. API Terms gate for developer access (US2, DR-034)

1. As a signed in tutor, turn on developer access in 004 without ticking the API Terms box, then with it ticked.
2. Query `policy_acceptances` joined to `policy_documents` for `slug = 'api-terms'` and that user.

Expected. Step 1 first refuses with `api_terms_agreement_required` and leaves developer access off, then turns it on. Step 2 returns one row with `capture_method = developer_access` at the version in force.

## Scenario 8b. Deletion warning (US6, DR-036)

1. As the demo student with a test balance, open "Delete my account" from `/account/privacy`.

Expected. The warning says the test balance is lost and payment records are kept as the Privacy Notice explains, before any confirmation.

## Scenario 9. Incident drill (US11)

Run a 30 minute tabletop of "the session secret was committed to the repository" using `contracts/incident-response.md`. Expected. Roles named, the secret rotated in the drill notes, a breach assessment made within the drill, a draft ODPC notification and user notice produced from the templates, and gaps recorded.

## Later scenarios

* Material change (US7). Publish Terms 2.0 in staging. A signed in user gets `403 policy_acceptance_required` on starting a session until they accept. A running session continues.
* Report and end, and blocks (US8). End a staging session with "Report and end" and confirm reason `safety_report`, no further ticks, released deposit before minute 10, and `403 blocked` on rejoining.
* Rights requests and retention (US9). Log a rectification request and see a due date 14 days later with an alert three days before. Run the retention job on seeded old data and confirm only expired rows go.
* Detection (US10). Simulate the self dealing pattern and see one system report per pair per day, with no automatic restriction.
