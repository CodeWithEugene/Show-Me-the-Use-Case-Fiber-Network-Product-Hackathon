# Quickstart: validate demo mode and the judge experience

Local runs use 001's local stack with fiber-forge (`NODE_PROVIDER=forge`, `DEMO_MODE_ENABLED=true`, `DEMO_SIGNIN_CODE` set). Hosted runs use `https://dakika.codewitheugene.top` and `https://api.dakika.codewitheugene.top`.

## Scenario 0. Provision demo pairs (US4)

```bash
docker compose exec api pnpm demo:provision     # hosted
pnpm --filter server demo:provision             # local
```

Expected. A table with three pairs, every tutor "ready", every student balance 2,000 CKB, every route "ok", exit code 0. Running it again changes nothing and exits 0. `DAKIKA_ENV=mainnet` or `DEMO_MODE_ENABLED=false` makes it refuse.

## Scenario 1. The two minute judge path (US1, SC-001)

1. Use a fresh browser profile. Start a timer. Open `/demo`.
2. Tap "Open as the demo tutor". Expected. Tutor home, "Ready to get paid", shared demo banner.
3. Tap "Open as the demo student" in the same window. Expected. A dialog says you are signed in as the demo tutor and suggests a private window. Cancel.
4. Open `/demo` in a private window and tap "Open as the demo student". Expected. The pair's room opens, signed in as the student.
5. Keep the suggested cap and tap Start session. Expected. "Demo speed" on both screens, the first minute paid within 20 seconds, receipt lines with payment references every 15 seconds, timer under 2 minutes at the first paid minute.
6. Close the private window. Expected. Within 15 seconds the tutor sees "Paused, waiting for Brian (demo student) to reconnect" and the minute count stops.

Repeat with three people who did not build Dakika and record times in the pull request.

## Scenario 2. Phone path with the fixed code (US1, FR-003)

On a phone, open `/signin`, enter `student1@demo.dakika.codewitheugene.top` and the code shown on `/demo-status`.

Expected. Signed in without any email being sent (010 logs `suppressed_demo`). Entering the same code for any non demo email fails like a wrong code.

## Scenario 3. Demo status page (US2, SC-004, SC-005)

1. Open `/demo-status` on a phone with scripts off. Expected. Statement, real versus mocked table, the guide with emails and code, and links render.
2. With scripts on. Expected. Live status shows "All systems working" with release 0.10.1, the engineers snapshot shows the hub public key and 7 day figures equal to `/ops` metrics for the same window, and examples list recent demo references.
3. Run `pnpm --filter client test -- real-vs-mocked`. Expected. Passes. Change one status word in `client/content/demo/real-vs-mocked.ts` and it fails. Run `pnpm --dir client check:copy` and expect technical words only under `demo.engineers.*` inside the For engineers section.
4. Run Lighthouse CI on `/demo-status`. Expected. Performance at least 0.9, accessibility 1.0, LCP under 2.5 seconds.

## Scenario 4. Policy matrix and pilot protection (US3, SC-002)

Run `pnpm --filter server test -- demo/policy demo/maintenance-selection`.

Expected. All four pair types in research.md R1 give the stated values. A demo student is refused with a non demo tutor for both sessions and bookings before any money call. Maintenance never selects a non demo account even if one has a `demo` looking email. Values stay frozen when settings change mid session.

Manual check. As a seeded non demo student, start a session with the seeded non demo tutor. Expected. No "Demo speed" label and one minute per 60 seconds. As the demo student, open the non demo tutor's room. Expected. "Demo accounts can only book or pay demo tutors."

## Scenario 5. Locked demo accounts (US3 scenario 6, FR-005)

As the demo tutor, try to edit the profile, change the rate, and change the email. As the demo student, try Add money. With a demo account, try creating a webhook endpoint in the developer portal.

Expected. Each is refused with the shared demo message and nothing changes.

## Scenario 6. Refills and nightly reset (US5, SC-003)

1. Locally set `DEMO_TUTOR_REFILL_BELOW_MINUTES=230` so the tutor is just below threshold after a few demo minutes, and run a short demo session.
2. Trigger `demo.liquidity_check` (`pnpm --filter server jobs:run demo.liquidity_check`).

Expected. A `demo_resets` row with `kind` `liquidity_check`, the tutor `refilled` with an amount and payment reference, the student `refilled` back to 2,000 CKB, no on chain transaction in the treasury history, no new channel.

3. Start a demo session for pair 1 and trigger `demo.nightly_reset`.

Expected. Pairs 2 and 3 are reset. Pair 1 is retried every 10 minutes and reported `skipped_busy` if still in session after 2 hours. Past demo receipts are still there, every reference listed on `/demo-status` before the reset still opens the same receipt, and the run is not `failed` by the protected receipts check (FR-032). The `demo_reset` heartbeat was pinged.

## Scenario 7. Live payment check (US6, SC-006)

```bash
REF=$(curl -s https://api.dakika.codewitheugene.top/app/demo/payments?limit=1 | jq -r '.data[0].payment_reference')
curl -s https://api.dakika.codewitheugene.top/app/demo/payments/$REF | jq .
curl -s https://api.dakika.codewitheugene.top/app/demo/payments/0x$(openssl rand -hex 32) | jq .
curl -s https://api.dakika.codewitheugene.top/app/demo/payments/not-a-ref | jq .
```

Expected. The first answers `status` `paid` with amount and `checked_at` within 3 seconds. The random reference gives `payment_reference_not_in_demo` without any Fiber call in the logs. The malformed one gives `payment_reference_invalid`. A pilot reference also gives `payment_reference_not_in_demo` (DR-048). A burst of 25 checks gives 429 after 20.

## Scenario 8. No-show in minutes (US7, SC-007)

1. As the demo student, open the pair's booking link. Expected. The earliest start time is 2 minutes ahead (DR-025).
2. Book it. As the tutor, join the room at the start time. Do not join as the student.

Expected. Within `DEMO_NO_SHOW_GRACE_MINUTES` plus one minute after the start, the deposit is settled to the tutor and both see the no-show messages. Repeat with only the student joining. The deposit is released back to the student.

## Scenario 9. Demo off (FR-031)

Set `DEMO_MODE_ENABLED=false` and restart locally.

Expected. `/demo` says the demo is not available. One tap sign in and the fixed code are refused. `demo.*` jobs do not run. `/demo-status` still shows the statement, table and live status.
