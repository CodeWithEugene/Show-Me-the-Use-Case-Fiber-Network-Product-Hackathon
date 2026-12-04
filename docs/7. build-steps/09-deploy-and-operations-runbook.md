# Deploy and operations runbook

How to deploy, monitor and keep Dakika running through judging (January 2027).

## Deploy

1. Merge to `main`. CI runs tests.
2. The web app in `client/` deploys automatically to Vercel or Fly.io.
3. On the VPS. `cd /srv/dakika/server/infra && git pull && docker compose up -d --build api`.
4. Run `pnpm db:migrate` inside the API container if the schema changed.
5. Run `server/scripts/smoke.sh` against the hosted stack. Do not announce or record until it passes.

Never redeploy the Fiber containers casually. Changing a node image or config can affect channels. Stop, back up the data directory, change, start, verify.

## Monitor

| Check | How | Alert |
|---|---|---|
| App up | Uptime monitor on the home page and `/health` every 5 minutes | Email and Telegram to the team |
| Hub healthy | `/health` shows 0.10.1 and ready channels | Same |
| Payments flowing | Operator page, last successful tick time | Investigate if over an hour during the pilot |
| Treasury | Operator page balance | Below 5,000 CKB |
| Disk and memory | VPS provider graphs | Above 80 percent |
| Unresolved deposits | Operator page | Any hold `Received` 30 minutes past its resolution time |

## Common incidents

| Incident | Fix |
|---|---|
| A node container stopped | `docker start <name>`, check logs, restart policy should handle it |
| Channel not ready after activation | Wait, then check `list_channels`. If stuck for an hour, open a new channel and abandon the old one |
| `Failed to build route` everywhere | Check the hub's peers and channels, check the tutor channel is ready |
| Treasury empty | Faucet claims, ask DevRel |
| Database issue | Restore the latest daily backup |

## Backups

* Database. Daily dump kept for 14 days.
* Fiber data directories. Copy while the node is stopped, before any change. Never restore stale channel data over a node that has made newer payments.
* Secrets. In the team vault, never on laptops in plain text.

## Submission freeze

* From the moment of submission, the submitted repository and deployment are frozen. The organiser said in July that edits during judging "may result in a points reduction or ineligibility".
* Freeze has two steps (DR-050). Feature freeze at 12:00 Nairobi on 17 December, full freeze at submission.
* Tag `v1.0.0-hackathon` before pasting the submission.
* Continue work in a new repository (`dakika`) with a separate `next` deployment, because GitHub cannot fork a repository into the same account and a branch lock blocks new branches.
* Keep the VPS, domain and hosting paid through at least February 2027.
* Only fix outages on the submitted deployment, and record any such fix with a timestamp in case judges ask.
* Follow the incident response runbook in `specs/014-trust-safety-and-legal` for security or data incidents.
* Purge testnet personal data on 28 February 2027 as set in the retention schedule (spec 014).
