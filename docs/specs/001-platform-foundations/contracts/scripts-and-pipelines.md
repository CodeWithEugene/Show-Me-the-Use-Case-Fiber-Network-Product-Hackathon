# Contract: Scripts and pipelines

## Root scripts (`package.json`)

| Script | Does |
|---|---|
| `pnpm install` | Installs both packages from the lockfile. Fails on a Node or pnpm version mismatch |
| `pnpm dev:all` | Starts the local Postgres (`docker compose -f server/infra/docker-compose.dev.yml up -d`), the API (`pnpm --filter server dev`) and the client (`pnpm --filter client dev`) |
| `pnpm lint` | ESLint in both packages, copy check, public env check |
| `pnpm typecheck` | `tsc --noEmit` in both packages |
| `pnpm test` | Vitest in both packages |

## Server scripts (`server/package.json`)

| Script | Does | Allowed environments |
|---|---|---|
| `pnpm dev` | `node --watch --env-file=.env src/main.ts` piped to `pino-pretty` | local |
| `pnpm start` | `node --import ./instrument.mjs src/main.ts` | all |
| `pnpm test` | Unit and database tests | local, test, CI |
| `pnpm test:fiber` | Integration tests against fiber-forge (`test/fiber`) | local, CI nightly |
| `pnpm db:generate` | `drizzle-kit generate` | local |
| `pnpm db:migrate` | `node src/db/migrate.ts` with the migrate lock | all |
| `pnpm db:seed` | Runs registered seed steps | local, test only |
| `pnpm openapi:generate` | Writes `server/openapi.json` | local, CI |
| `pnpm env:check [file]` | Validates an env file against the schema without starting | all |
| `pnpm smoke [base url]` | Runs smoke steps, default `SMOKE_BASE_URL` | all |
| `pnpm forge:env` | Runs `scripts/forge-env.sh` | local |
| `pnpm jobs:run <name> [payload json]` | Enqueues one run of a registered job now and waits for it (for manual triggers and quickstarts) | all |

## Client scripts (`client/package.json`)

| Script | Does |
|---|---|
| `pnpm dev` | `next dev` on port 3000 |
| `pnpm build` | `check-public-env` then `next build` |
| `pnpm start` | `next start` |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Playwright (flows owned by 007 and 013) |
| `pnpm lint` | ESLint and `check-copy` |
| `pnpm lhci` | `lhci autorun` |

## Smoke runner

```ts
// server/scripts/smoke.ts
export function registerSmokeStep(step: {
  name: string                 // for example 'platform.livez', 'sessions.three_paid_minutes'
  owner: string                // feature number
  hostedSafe: boolean          // false for steps that need seeded local data
  run: (ctx: { baseUrl: string; log: (msg: string) => void }) => Promise<void>
}): void
```

Output is a table of step, owner, result and duration. Exit code is 0 only when every selected step passed. Platform steps in `server/scripts/smoke/platform.ts`.

| Step | Checks |
|---|---|
| `platform.livez` | `GET /livez` is 200 with `{ "status": "ok" }` and an `X-Request-Id` matching `^req_[0-9A-Za-z]{22}$` |
| `platform.envelope` | `GET /app/__does_not_exist` is 404 with the envelope and `code` `route_not_found` |
| `platform.health` | `GET /health` is 200 and reports every node version equal to `FIBER_VERSION` (shape from 012) |
| `platform.tls` | On hosted runs the certificate for `api.dakika.codewitheugene.top` is valid for at least 14 more days |
| `platform.cors` | A preflight from `APP_ORIGINS[0]` is allowed and one from `https://evil.example` is refused |

Feature steps (sign in, top up, a short session with three paid minutes, receipt, deposit no-show) are registered by 004, 006, 007, 008 and 009, and the demo path by 013.

## CI (`.github/workflows/ci.yml`)

Triggers. `pull_request` and `push` to `main`. Concurrency cancels superseded runs per branch.

| Job | Runs | Needs |
|---|---|---|
| `lint` | `pnpm lint` | |
| `typecheck` | `pnpm typecheck` | |
| `test-client` | `pnpm --filter client test` | |
| `test-server` | Postgres 18.7 service, `pnpm --filter server db:migrate`, `pnpm --filter server test`, `pnpm --filter server exec drizzle-kit check`, `db:generate` must produce no new file | |
| `openapi-drift` | `pnpm --filter server openapi:generate` then `git diff --exit-code server/openapi.json` | |
| `build-client` | `pnpm --filter client build` | |
| `lighthouse` | `pnpm --filter client start` in the background then `pnpm --filter client lhci` | `build-client` |
| `secret-scan` | gitleaks over the pushed commit range with `.gitleaks.toml` | |

Branch protection on `main`. All jobs required, one approving review, linear history, no force pushes.

## Nightly (`.github/workflows/nightly.yml`)

| Job | Runs |
|---|---|
| `fiber-integration` | Installs fiber-forge, `up trio` pinned to `nervos/fiber:v0.10.1`, `pnpm forge:env`, `pnpm test:fiber` |
| `hosted-smoke` | `pnpm smoke https://api.dakika.codewitheugene.top` with `hostedSafe` steps only |

Failures post to the team Telegram chat.

## Deploy (`server/scripts/deploy.sh`, run on the VPS as the deploy user)

```
deploy.sh <git ref> [--outage-fix "<reason>"] [--yes]
```

1. Refuses if `/srv/dakika/FROZEN` exists and `--outage-fix` is missing.
2. `git fetch` and `git checkout --detach <ref>` in `/srv/dakika/repo`.
3. `docker compose build api` with `GIT_SHA=<sha>`, tags `dakika-api:<sha>`, records the currently running tag as previous.
4. Reads `sessions.active` from `http://api:8080/health` inside the network. If above zero, prints the count and asks for confirmation unless `--yes`.
5. Runs `docker compose run --rm api node src/db/migrate.ts`. On failure stops, leaves the old API running, records `smoke: "failed"` and exits 1.
6. `docker compose up -d --no-deps api`, waits for the health check.
7. `pnpm smoke` against the public URL with `hostedSafe` steps.
8. Appends the deploy record (data model) to `/srv/dakika/deploys.log`.

The script only ever names the `api` service. A unit test greps the script and fails if it mentions `hub`, `fnn-` or `dakika-hub`.

`rollback.sh` retags the previous image as current, runs `docker compose up -d --no-deps api`, runs the smoke test and appends a `rollback` record. Migrations are not reversed.

## Client deploy

Vercel project rooted at `client/`, production branch `main`, custom domain `dakika.codewitheugene.top` (DNS in Cloudflare as Vercel instructs). Preview deployments for pull requests. Environment variables per the configuration contract.

## Freeze (DR-050)

1. Feature freeze at 12:00 Nairobi on Thursday 17 December. Only fixes merge to `main` from then on, and every merge still deploys as usual.
2. Full freeze at submission. The tag `v1.0.0-hackathon` is pushed, the operator runs `touch /srv/dakika/FROZEN` on the VPS, and production deploys from `main` are turned off in the Vercel project settings. `deploy.sh` then needs `--outage-fix`.
3. Work after submission continues in the separate `dakika` repository with its own `next` deployment, because GitHub cannot fork a repository into the same account. The submitted repository and deployment stay as tagged through February 2027, apart from recorded outage fixes.

## Backups

| Script | Schedule | Behaviour |
|---|---|---|
| `server/infra/backup/pg-backup.sh` | Host cron `0 1 * * *` UTC | `pg_dump -Fc` to `/srv/dakika/backups/db/`, deletes files older than 14 days, pings the backup heartbeat on success, exits non zero on failure |
| `server/infra/backup/pg-restore.sh <dump> [--target-db name]` | Manual | Restores into a new database (default `dakika_restore`). Refuses to overwrite `dakika` unless `--replace-live` is given and confirmed |
| `server/infra/backup/fiber-backup.sh <container>` | Manual, before any node change | Refuses if the container is running. Copies the data directory with a timestamp and prints the restore warning |
