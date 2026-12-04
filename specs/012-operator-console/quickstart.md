# Quickstart: validate the operator console and observability

Local runs use 001's local stack (`pnpm dev:all`, fiber-forge, seed). Hosted runs use `https://api.dakika.codewitheugene.top` and `https://dakika.codewitheugene.top/ops`. Create an operator first with `docker compose exec api pnpm ops:grant-operator you@example.com` (hosted) or `pnpm --filter server ops:grant-operator you@example.com` (local).

## Scenario 1. Public health (US1, SC-001)

```bash
curl -s -w '\n%{http_code} %{time_total}\n' https://api.dakika.codewitheugene.top/health | jq .
curl -sI https://api.dakika.codewitheugene.top/health
```

Expected. 200 in under 1 second, `status` `ok`, `fiber.expected_version` and `fiber.hub.version` both `0.10.1`, ready channel counts split into public peers and users, no ids or emails anywhere in the body (`grep -E 'usr_|ses_|bkg_|@'` finds nothing). `HEAD` returns 200 with no body.

Then on the VPS `docker stop dakika-hub` (only on a non pilot day, after a backup, following the runbook), wait two minutes, and request again.

Expected. 503 with `status` `down` and `fiber.hub.usable` false. A `hub_unusable` alert email and Telegram message arrive. `docker start dakika-hub`, and within two minutes `status` is back to `ok` and a resolved message arrives.

## Scenario 2. Health under load (US1 scenario 4)

```bash
for i in $(seq 1 80); do curl -s -o /dev/null -w '%{http_code}\n' https://api.dakika.codewitheugene.top/health; done | sort | uniq -c
```

Expected. About 60 responses of 200 and the rest 429 with `Retry-After`. The hub's RPC log shows no extra calls during the burst.

## Scenario 3. Overview and nodes (US2, SC-002)

1. Locally, run a short session between the seeded tutor and student so a few minutes are paid.
2. Open `/ops` as the operator on a desktop, then with the browser at 360 px width.

Expected. Open alerts first, hub card shows 0.10.1, node counts match `docker ps`, the treasury figure matches 006's balance, the last paid minutes list shows payment references with copy buttons, and nothing overflows at 360 px. Sign in as the seeded tutor and open `/ops`. The page says it is for the Dakika team, and `GET /ops/overview` returns 403 with code `operator_required`.

## Scenario 4. Live session and pause (US3, SC-007)

1. Start a session between the seeded tutor and student. Open `/ops/sessions`.
2. Press Pause, enter "Testing operator pause in quickstart", confirm. Double tap Confirm quickly.

Expected. The row changes to Paused with reason "Paused by Dakika support" within 5 seconds, no further minute is paid (receipt and ticks list stop growing), both participants see the support pause message, exactly one operator action exists (`GET /ops/users/<operator id>`), and `/ops/audit?subject_id=<ses id>` shows `operator.session_pause` and the `session.paused` event.

3. Start another session and press End with a reason. Expected. The session ends with reason `ended_by_operator`, completed minutes stay on the receipt, and `/ops/audit?subject_id=<ses id>` shows `operator.session_end`.

## Scenario 5. Audit is append only (US4, SC-004)

Run `pnpm --filter server test -- ops/audit`.

Expected. Tests pass that show an entry recorded inside a rolled back transaction does not exist, `UPDATE`, `DELETE` and `TRUNCATE` on `audit_log_entries` fail, a re-delivered domain event yields one audit row, and `details` containing `email`, `code`, `preimage` or `token` are stored as `[redacted]`.

## Scenario 6. Alerts (US5, SC-003)

1. Locally set `TREASURY_LOW_CKB` above the current treasury balance and wait one minute.

Expected. One `treasury_low` alert on `/ops`, one Telegram message and one email. Wait three more minutes. No duplicate alert or message. Restore the setting. After two clean evaluations the alert is resolved and a resolved Telegram message is sent.

2. Set `TELEGRAM_BOT_TOKEN` to an invalid value and repeat.

Expected. Email still arrives, the alert shows on `/ops`, and `notify_failures` records the Telegram error.

3. Run `pnpm --filter server test -- ops/alert-rules` for every rule.

## Scenario 7. External monitors (US5 scenarios 4 and 5, SC-006)

1. In Better Stack, confirm the three monitors and five heartbeats in `contracts/alerts.md` exist and are green. Stop 008's sweep job locally and confirm the `deposits_sweep` heartbeat goes missing.
2. On a non pilot day, stop the tunnel container (`docker compose stop tunnel`) for 6 minutes, then start it.

Expected. Better Stack alerts by email and Telegram within 5 minutes and recovers after restart.

## Scenario 8. Metrics (US6, SC-005)

Run `pnpm --filter server test -- ops/metrics` (seeded data set with known answers for each window and population). Then open `/ops`, select 7 days and Pilot, then Demo.

Expected. Every operational metric equals the expected value in the test fixture, and the response has no product metric (DR-042). Demo sessions appear only under Demo or All. Empty windows show "No data yet". "Show as table" displays the figures in a table. Open `/ops/metrics/product` and see 015's panel inside the ops shell.

Then run the public counter check.

```bash
curl -s -D - https://api.dakika.codewitheugene.top/app/public/stats | grep -i -E 'cache-control|minutes_paid_total'
```

Expected. `Cache-Control: public, max-age=60`, integer counts only, and the same `as_of` on a second call within a minute.

## Scenario 9. Support actions (US7)

On `/ops/users`, search the seeded student by email and open them.

1. Resend code. Expected. The student receives a new code by email, the operator never sees it, and a fourth resend within 10 minutes is refused by 004's rate limit.
2. Disable with a reason. Expected. The student's open browser is signed out, sign in is refused, an active session pauses. Enable. Sign in works again.
3. Try to disable your own operator account. Expected. Refused with `cannot_disable_self`.
4. On a demo tutor (013 provisioned), Refill. Expected. Remaining liquidity rises on `/ops/nodes`. On the seeded non demo tutor the Refill button is not offered and the API refuses with `not_demo_account`.
5. With an overdue held deposit (create one by pausing the resolution job locally), Re-run resolution. Expected. 008's rules settle or release it and the operator had no outcome choice.
6. Send the same action twice with the same `Idempotency-Key` via `curl`. Expected. One operator action, identical responses.
7. On a user with developer access, see their keys (last four characters only) and endpoints. Revoke a key. Expected. A `/v1` call with that key answers 401 `api_key_revoked`, and the action is in the audit log.
8. Open `/ops/reports` and `/ops/research`. Expected. 014's queue and 015's registry render inside the ops shell, and a signed in tutor gets the "This page is for the Dakika team" state.
