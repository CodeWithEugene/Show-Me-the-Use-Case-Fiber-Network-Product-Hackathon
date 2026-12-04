# Quickstart for validating analytics, research and growth

How to prove 015 works locally and on the hosted testnet deployment. Each scenario lists steps and expected outcomes.

## Prerequisites

* Server and client running with migrations applied (`cd server && pnpm db:migrate && pnpm dev`, `cd client && pnpm dev`).
* Umami running (`docker compose -f server/infra/docker-compose.yml up -d umami`), a website created in its admin, and `NEXT_PUBLIC_UMAMI_ORIGIN` and `NEXT_PUBLIC_UMAMI_WEBSITE_ID` set in the client environment.
* 010 email sending configured (development sink locally).
* An operator account (004 `scripts/grant-operator.ts`).

```bash
API=https://api.dakika.codewitheugene.top/app      # or the local API
OPS=https://api.dakika.codewitheugene.top/ops
APP=https://dakika.codewitheugene.top
```

## Automated checks

```bash
cd server && pnpm test -- test/db/growth
cd client && pnpm test -- tests/unit/analytics.test.ts && pnpm test:e2e -- tests/e2e/waitlist.spec.ts
```

Expected. All pass, including the privacy filter tests (route patterns, dropped properties, opt out) and the Playwright network assertion.

## Scenario 1. Cookieless page views with route patterns (US1)

1. Open a fresh browser profile with developer tools on the Network tab.
2. Visit `$APP/`, then a tutor room link `$APP/r/<a real slug>?ref=wa`.
3. Inspect requests to `stats.dakika.codewitheugene.top`.
4. Inspect Application, Cookies, for `dakika.codewitheugene.top` and `stats.dakika.codewitheugene.top`.

Expected. Two page view requests. The second carries `url` `/r/[slug]` with no query string. No cookies were set by analytics. In Umami, the Pages report shows `/` and `/r/[slug]`.

## Scenario 2. Taxonomy events and allow lists (US1)

1. On `/`, tap "I teach".
2. Enter an email and tap "Send code".

Expected. Requests for `cta_clicked` with `cta=i_teach`, `placement=hero`, and `signin_started` with `intent=tutor`, `entry=home`, `audience=public`. No request body contains `@`, `usr_`, `ses_` or the slug. Search the captured HAR file.

```bash
grep -E '@|usr_|ses_|bkg_|amina' capture.har | grep stats.   # expect no output
```

## Scenario 3. Opt out signals (US1)

1. In a browser with Global Privacy Control enabled (or `navigator.globalPrivacyControl` true), load `$APP/`.
2. In a normal browser, run `localStorage.setItem("umami.disabled", "1")` and reload.

Expected. No request to `stats.dakika.codewitheugene.top` in either case, and the script is not even downloaded.

## Scenario 4. Analytics outage (US1)

Stop Umami (`docker compose stop umami`) and use the site, sign in and open the tutor home.

Expected. Everything works, no visible error, no console error in a production build.

## Scenario 5. Waitlist double opt-in (US2)

```bash
curl -s -H "Origin: $APP" -H 'content-type: application/json' \
  -d '{"email":"wl-test@example.com","interest":"tutor","source_path":"/waitlist","consent_wording_version":"marketing_email@1","consent":true,"website":""}' \
  $API/waitlist
```

1. Expected `{"status":"check_email"}`. One `waitlist_confirmation` email arrives.
2. Repeat the request immediately. Same response, no second email.
3. Fetch the confirmation link with `curl` (as a scanner would). The record stays `pending`.
4. Open the link in a browser. The token disappears from the address bar. Press "Confirm".

Expected. "You're on the list". `select status from waitlist_signups where email='wl-test@example.com'` returns `confirmed`. Fact `waitlist_confirmed` exists in `analytics_events`.

## Scenario 6. Unsubscribe through 010's page and trap field (US2)

1. Use the unsubscribe link in the confirmation email. It opens 010's `/unsubscribe?t=...` page, which withdraws through 014's consent service (DR-033). Press the button.
2. Run the daily clean up job once (`growth.waitlist_cleanup`).
3. Submit the form with `"website":"spam"`.

Expected. After step 1, 014's `isGranted({type:"waitlist_signup", id}, "marketing_email")` is false. After step 2 the signup row is gone. Step 3 returns `202 check_email` and no row is stored.

## Scenario 7. Conversion (US2)

Sign up through 004 with the confirmed waitlist email as a tutor.

Expected. The waitlist row has `converted_role = tutor`, a `waitlist_converted` fact exists, and 014 holds a `carried_over` marketing consent for the new user.

## Scenario 8. Metrics and activation (US3)

1. Link a pilot tutor and student to research participants (scenario 9).
2. Run two paid sessions between them (007), then one paid session between the tutor and a different student.
3. Open `/ops` as an operator and view the product metrics panel with cohort "Pilot".

Expected. Paid minutes equal the sum of minutes on the three receipts (009). Activated tutors is 1, from the end of the second paid session with the same student (DR-043). The tutor's session with the different student does not activate anyone. Demo and internal accounts are not counted. Tick success rate and latency show "from operational metrics" with a link. Metrics with no data show "No data yet".

## Scenario 9. Research registry and consent rules (US4)

```bash
curl -s -b "$OPERATOR_COOKIE" -H "Origin: $APP" -H 'content-type: application/json' \
  -d '{"role":"tutor","channel":"whatsapp_group","stage":"interviewed","consents":{"interview":true,"notes":true,"anonymous_quotes":true,"named_quotes":false,"screenshots":false,"clip":false,"follow_up":true},"consent_recorded_at":"2026-12-05T10:00:00Z","consent_method":"verbal_noted","consent_script_version":"v1","notes_location":"Team drive / Interviews / P01"}' \
  $OPS/research/participants
```

1. Expected `201` with code `P01`.
2. PATCH with `approved_uses` containing a named quote. Expected `400 use_not_consented`.
3. PATCH with `notes_location` "amina@example.com said she was paid late". Expected `400 notes_location_invalid`.
4. Link to the tutor's account by email, then withdraw the participant.

Expected. After withdrawal, `contact` is null, `remove_from_drafts` lists the approved uses, and audit entries exist for every change.

## Scenario 10. Pilot report export (US4)

```bash
cd server && pnpm tsx scripts/pilot-report.ts --from 2026-12-13 --to 2026-12-15 --cohort pilot > /tmp/pilot.md
grep -E '@|P[0-9]{2}|usr_' /tmp/pilot.md     # expect no output
```

Expected. Markdown tables for metrics, stages and debrief answers, matching the console values, with the testnet money note. Paste into `docs/4. problem/07-research-results.md`.

## Scenario 11. Repository hygiene before submission (SC-007)

```bash
git grep -nE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}' -- docs specs | grep -v -E 'example\.com|@dakika|@users\.noreply'
```

Expected. No participant emails. Interview notes exist only in the team drive.

## Scenario 12. Performance (SC-008)

Run Lighthouse CI on `/` with analytics enabled and disabled.

Expected. LCP difference under 100 ms on the mobile profile.
