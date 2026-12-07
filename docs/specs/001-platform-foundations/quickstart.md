# Quickstart: validate Platform foundations

Run these scenarios to prove the feature works. Each lists the steps and the expected outcome. Commands run from the repository root unless stated. Hosted scenarios use `https://api.dakika.codewitheugene.top` and `https://dakika.codewitheugene.top`.

## Prerequisites

* Node.js 26.14.0 and pnpm 12.26.0 (`npm install -g pnpm@12.26.0`), Docker with Compose v5.8.1, `jq`, `curl`.
* For hosted scenarios, SSH access to the VPS as the deploy user and access to the team vault.

## Scenario 1. Fresh machine to a passing local smoke test (US1, SC-001)

1. Start a timer. Clone the repository and follow only `README.md`.
2. `pnpm install`
3. `npx @truthixify/fiber-forge@0.4 up trio` (pinned to `nervos/fiber:v0.10.1` as the README explains), then `pnpm --filter server forge:env`.
4. `cp client/.env.example client/.env.local`, then `pnpm --filter server env:check .env`.
5. `pnpm dev:all`, then in another terminal `pnpm --filter server db:migrate` and `pnpm --filter server db:seed`.
6. `pnpm --filter server smoke http://localhost:8080`.

Expected. Every smoke step passes, `http://localhost:3000` renders, sign in works for the seeded operator, tutor and student once 004 has landed, and the timer is under 30 minutes. Running `db:seed` a second time creates nothing new.

## Scenario 2. Configuration fails fast (US1 scenario 3, FR-007)

1. In `server/.env`, delete `SESSION_SECRET` and set `TICK_SECONDS=abc`.
2. `pnpm --filter server dev`.

Expected. The process exits with code 78 before listening and prints exactly two lines, `config: SESSION_SECRET missing` and `config: TICK_SECONDS must be an integer`. No value is printed.

3. Set `DAKIKA_ENV=mainnet` and start again.

Expected. Exit with `config: DAKIKA_ENV mainnet is locked in this release`.

## Scenario 3. Envelope and request id (US2, SC-002)

```bash
curl -si http://localhost:8080/livez
curl -si http://localhost:8080/app/does-not-exist
curl -si -X POST http://localhost:8080/app/__platform/echo -H 'origin: http://localhost:3000' -H 'content-type: application/json' -d '{"amount": 5}'
curl -si -X POST http://localhost:8080/app/__platform/echo -H 'origin: https://evil.example' -H 'content-type: application/json' -d '{"amount": "5"}'
```

Expected.

* `/livez` returns 200, `{"status":"ok"}` and `X-Request-Id: req_` followed by 22 letters or digits.
* The unknown route returns 404 with `{"error":{"type":"not_found","code":"route_not_found",...,"request_id":"req_..."}}` and the same id in the header.
* The echo route (registered only when `DAKIKA_ENV` is `local` or `test`) returns 400 with `code` `amount_invalid` and `param` `amount`, because money must be a decimal string.
* The same route called with a foreign `Origin` returns 403 with type `permission` and code `origin_not_allowed` (DR-006).
* No `/app` error carries `doc_url`. It appears only on `/v1` errors once 011 lands (DR-003).
* The API log contains one JSON line per request with the same `request_id`, the route pattern, status and `duration_ms`, and no request body.

## Scenario 4. Redaction (US2 scenario 5, FR-027)

1. Send `curl -s http://localhost:8080/app/does-not-exist -H 'cookie: __Secure-dakika_session=secret-value' -H 'authorization: Bearer dk_test_abc'`.
2. Run `pnpm --filter server test -- redaction`.

Expected. The log line shows `[redacted]` for the cookie and authorisation headers. The redaction test passes for every field in the list, including `email`, `code`, `preimage` and `payment_preimage`.

## Scenario 5. Money and identifiers (US2 scenario 4, FR-019 to FR-021)

Run `pnpm --filter server test -- money ids hex` and `pnpm --filter client test -- money`.

Expected. Property tests pass for random values from 0 to the maximum, `feeFromPpm(2500000000n, 25000n)` equals `62500000n`, `"007"`, `"-1"`, `"1.5"`, `"1e3"` and the number `5` are rejected, ids with a wrong prefix, 21 characters or a `-` are rejected, and, once 006 has filled the shared display formatter, `client/lib/money.ts` shows 25 CKB as `$0.25` at the demo rate (`DEMO_USD_PER_CKB` 0.01) and a server side call to the same formatter gives the same string.

## Scenario 6. Event bus atomicity and delivery (US5, SC-010)

Run `pnpm --filter server test -- events`.

Expected.

* Publishing inside a transaction that rolls back leaves no `domain_events` row and no pg-boss job.
* Publishing an unknown type or an invalid payload throws before any insert.
* With two test subscribers where one throws twice, the other is delivered at once and the failing one is delivered on its third attempt. `event_deliveries` has exactly one row per subscriber.
* Killing the worker between commit and delivery, then restarting, delivers the event to both subscribers once.

## Scenario 7. Leader election (US5 scenario 4, FR-037)

1. Start two API processes against the same database on ports 8080 and 8081.

Expected. One logs `leader acquired`, the other logs `follower`. Only the leader schedules jobs. Stopping the leader makes the follower log `leader acquired` within 10 seconds.

## Scenario 8. Version pin check (US3, SC-007)

1. With fiber-forge running, set `FIBER_VERSION=0.10.0` in `server/.env` and start the API.

Expected. The API starts, logs each node as `version_mismatch` with the reported version, `GET /health` (once 012 lands) reports them unusable, and any payment entry point returns `fiber_unavailable` with code `fiber_version_mismatch`. `/livez` still returns 200.

2. Restore `FIBER_VERSION=0.10.1`.

Expected. Nodes become usable within one probe interval.

## Scenario 9. RPC boundary lint (US3 scenario 5, FR-049)

1. In any file outside `server/src/fiber`, add `import { rpcCall } from '../fiber/rpc.ts'`.
2. `pnpm lint`.

Expected. Lint fails naming the restricted import. Revert the change.

## Scenario 10. Hosted network exposure (US3 scenario 1, SC-005)

1. Run the `port-check` workflow manually in GitHub Actions.
2. On the VPS run `docker ps --format '{{.Names}} {{.Ports}}'`.

Expected. The workflow passes with only port 22 open. No container shows a published port. `curl -s https://api.dakika.codewitheugene.top/livez` returns `{"status":"ok"}` through the tunnel.

## Scenario 11. CI gates and secret scanning (US4, SC-008)

1. Open a pull request that adds the line `const k = "AKIAIOSFODNN7EXAMPLE"` and a catalogue string containing "wallet".

Expected. `secret-scan` and `lint` (copy check) fail and merging is blocked. Push protection may block the push before CI runs. Remove both and the run goes green in under 10 minutes.

## Scenario 12. Deploy, record and freeze (US4 scenarios 3 and 5, SC-004)

1. On the VPS, `server/scripts/deploy.sh main`.

Expected. Migrations apply, only `api` is recreated (`docker ps` shows the hub and user node containers with unchanged uptime), the smoke test passes, and the last line of `/srv/dakika/deploys.log` has the commit, operator and `"smoke":"passed"`, within 15 minutes.

2. `touch /srv/dakika/FROZEN` then `server/scripts/deploy.sh main`.

Expected. Refused with a message asking for `--outage-fix`. Running with `--outage-fix "test of freeze guard"` records the reason. Remove the marker after the test. The real marker is created only at the full freeze (DR-050).

## Scenario 13. Backup and restore drill (US6, SC-006)

1. `server/infra/backup/pg-backup.sh` then `ls /srv/dakika/backups/db`.
2. `server/infra/backup/pg-restore.sh <latest dump> --target-db dakika_restore`.
3. Start a second API container with `DATABASE_URL` pointing at `dakika_restore` on a spare port inside the network and run the platform smoke steps against it.
4. `server/infra/backup/fiber-backup.sh dakika-hub` while the hub is running.

Expected. A dump exists and the heartbeat was pinged. Restore and smoke pass within 60 minutes. The Fiber backup refuses because the hub is running.

## Scenario 14. Pseudo locale and fallback (US7, SC-009)

Run `pnpm --filter client test -- i18n`.

Expected. Rendering sample screens with the pseudo locale changes every visible string. A key missing from the pseudo catalogue renders the English text. A key missing from `en.json` fails the test. The copy check fails on "wallet" under `wallet.title` and passes on the same word under `ops.nodes.title` and `demo.status.forEngineers.note` (DR-038).

## Scenario 15. Event catalogue visibility (US5, FR-041)

Run `pnpm --filter server test -- event-catalog events`.

Expected. The catalogue lists the 16 public types and the internal types of the master map with matching visibility. Subscribing the `webhooks` subscriber to `account.deleted` throws. Publishing `account.deleted` enqueues no `events.webhooks` job.

## Scenario 16. Constants registry (FR-008)

Run `pnpm --filter server test -- config`.

Expected. Every name and default in `docs/specs/constants.md` matches the configuration schema, and setting the retired `LATE_CANCEL_HOURS` fails start with a message naming `LATE_CANCEL_WINDOW_HOURS`.
