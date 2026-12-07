# Contract: Provisioning and maintenance jobs

## `pnpm demo:provision`

Run inside the API container on the VPS (`docker compose exec api pnpm demo:provision`) or locally. Refuses unless `DEMO_MODE_ENABLED` is true and `DAKIKA_ENV` is `local` or `testnet`.

For `n` in `1..DEMO_PAIRS`.

1. Ensure tutor account `tutor<n>@<DEMO_EMAIL_DOMAIN>` exists (004 `users.createDemo`, role tutor, display name from `seed-profiles.ts`).
2. Ensure student account `student<n>@<DEMO_EMAIL_DOMAIN>` exists (role student).
3. Upsert `demo_accounts` rows with `pair_number = n` and the seed profiles.
4. Apply the tutor seed profile and the demo rate (005 `tutors.upsertDemoProfile`).
5. Ensure the tutor is ready with `DEMO_TUTOR_INBOUND_CKB` inbound (006 `money.ensureTutorReady`).
6. Ensure the student holds `DEMO_STUDENT_BALANCE_CKB` (006 `money.ensureStudentFunded`, treasury used only here).
7. Dry run a one minute payment from student to tutor (006 `money.dryRunRoute`).

Prints a table of pair, tutor ready, student balance, route ok. Exit code 0 only if every pair is ready. Safe to re-run. Writes audit entries `demo.provisioned`.

Run at least three days before judging opens (risk R3), and again after any channel incident.

## `demo.liquidity_check`

| Item | Value |
|---|---|
| Schedule | `5 * * * *` UTC (hourly, leader only), singleton queue |
| Run record | `demo_resets` row with `kind = liquidity_check` |
| Per demo tutor | Skip with `skipped_busy` if 007 reports an active session. Otherwise if `money.tutorLiquidity` remaining covers fewer than `DEMO_TUTOR_REFILL_BELOW_MINUTES` minutes at the tutor's rate, call `money.demoReturnTutorBalance`. Otherwise `ok_no_action` |
| Per demo student | Skip if busy. If spendable balance is below `DEMO_TUTOR_REFILL_BELOW_MINUTES * rate * (1 + HUB_FEE_PPM / 1,000,000)`, call `money.demoRefillStudent(usr, DEMO_STUDENT_BALANCE_CKB)` (gateway kind `hub_refill`, demo payees only, DR-046) |
| Safety | Re-check `isDemoUser` immediately before each money call. Targets come only from `demo_accounts` |
| Failure | `failed` with `error_code`. 012's `demo_liquidity_low` alert fires when a tutor stays below threshold in two consecutive runs |
| Audit | `demo.tutor_refilled`, `demo.student_refilled` with amount and payment reference |

## `demo.nightly_reset`

| Item | Value |
|---|---|
| Schedule | `DEMO_RESET_CRON` (default `0 0 * * *` UTC), leader only |
| Run record | `demo_resets` row with `kind = nightly_reset` (or `manual_reset` from the console). Only one reset runs at a time |
| Per pair, if idle | Call 011's `developers.closeAccount(usrId, actor)` for both demo accounts so no demo key, webhook endpoint or session link survives the night (DR-045, 011/FR-085), reapply seed profiles (005), return all tutor earnings to the hub, refill the student to target, dry run the route |
| Busy pair | Re-enqueued for that pair every 10 minutes until 2 hours after the start of the run, then `skipped_busy` |
| Never | Deletes sessions, ticks, receipts, bookings, deposits, audit entries or accounts (DR-048, 009/FR-044). Touches a non demo account |
| Protected receipts | Before acting, the run records every reference currently returned by `GET /app/demo/payments` plus the references in 016's submission evidence list. After the run each one must still resolve through 007's `sessions.findTickByPaymentHash` to an unchanged amount and tick. Any miss sets status `failed`, so 012's `demo_reset_failed` alert fires (FR-032) |
| Finish | Status per the state rules in data-model.md. Pings 012's `demo_reset` Better Stack heartbeat through `server/src/ops/heartbeat.ts` when status is `succeeded` or `partial`. Audits `demo.reset_completed` |

## Manual operations from the console (012)

| Console action | Calls |
|---|---|
| Refill demo tutor | `refillTutor(usrId, { by })` which runs the tutor and paired student steps of the liquidity check without the threshold, as `kind = manual_refill` |
| Run demo reset | `runReset({ by, trigger: 'operator' })` |
