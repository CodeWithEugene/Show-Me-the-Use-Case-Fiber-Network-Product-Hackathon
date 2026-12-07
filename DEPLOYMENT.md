# Deployment

How Dakika is deployed and how to change, restart or check it. Written for AI agents and people picking up this repository. Read all of it before touching anything live. Last verified 7 December 2026.

## What runs where

| Part | Where | Address |
|---|---|---|
| Web app (`client/`, Next.js) | Vercel project `dakika`, team `eugene-gabriel` | https://dakika.codewitheugene.top |
| API and WebSockets (`server/`) | The founder's Mac, port 8080, published by Cloudflare tunnel `dakika` | https://dakika-api.codewitheugene.top |
| Postgres | Docker on the same Mac, port 5433 | local only |
| Fiber nodes, fnn 0.10.1 | The same Mac. Hub RPC 8300, pool nodes 8301 to 8304, P2P 8400 to 8404 | local only, public testnet |

```
browser ──> dakika.codewitheugene.top (Vercel)
              │  /api/*  proxied by client/app/api/[...path]/route.ts
              ▼
            dakika-api.codewitheugene.top (Cloudflare tunnel "dakika") ──> localhost:8080 API ──> nodes on 127.0.0.1:8300-8304
browser ──> wss://dakika-api.codewitheugene.top/ws/... (WebSockets go direct, a proxy route cannot carry them)
```

There is no VPS yet. If the Mac sleeps or restarts, the site still loads but the demo says it cannot reach Dakika. Buying a VPS costs money, so ask the owner first.

## Deploy the web app

Pushing to `main` on GitHub deploys `client/` to production automatically. The Vercel project's Root Directory is set to `client`. Nothing else is needed.

To deploy without a push, run the CLI from the **repository root**, not from `client/`. The project's root directory is applied to the folder you upload, so a deploy from `client/` looks for `client/client` and fails.

```bash
vercel deploy --prod
```

Production environment variables on Vercel.

| Name | Value | Why |
|---|---|---|
| `API_PROXY_TARGET` | `https://dakika-api.codewitheugene.top` | Where the `/api` proxy route sends requests (server side only) |
| `NEXT_PUBLIC_WS_URL` | `wss://dakika-api.codewitheugene.top` | WebSockets connect straight to the API host |

Change them with `vercel env rm NAME production` then `vercel env add NAME production`, and redeploy. `NEXT_PUBLIC_*` values are baked in at build time.

Check a deployment with `vercel ls dakika`, and read a failed build with `vercel inspect <deployment url> --logs`.

## Deploy or restart the backend

One command brings everything up and is safe to rerun. It starts only what is not already running, then prints a status check.

```bash
server/infra/up.sh
```

```bash
server/infra/up.sh status
```

`server/infra/up.sh down` stops the tunnel, the API and the nodes, and leaves Postgres running.

After changing server code, restart only the API.

```bash
server/infra/up.sh restart-api
```

It stops every running API process and waits for it to exit before starting the new one. A plain `kill` can leave the old process serving with the old settings.

The API runs migrations on start. Logs are in `server/tmp/api.log`, `server/tmp/tunnel.log` and `.fiber/node<N>/fnn.log`.

## Email

Sign in codes go out through Brevo's transactional API, the same provider and verified sender the codewitheugene.top portfolio uses. The template is `server/src/notifications/templates.ts` (HTML and plain text), the sender is `server/src/notifications/email.ts`.

| Setting in `server/.env` | Value |
|---|---|
| `EMAIL_TRANSPORT` | `brevo` (or `file`, which writes emails to `server/tmp/mail` and sends nothing) |
| `EMAIL_PROVIDER_API_KEY` | The Brevo API key. Secret, never commit it |
| `EMAIL_FROM` | `Dakika <eugene@codewitheugene.top>`. Must be a verified sender or on a domain authenticated in Brevo |
| `EMAIL_FROM` note | Currently `Dakika <noreply@codewitheugene.top>`. The whole `codewitheugene.top` domain is authenticated in Brevo, so any address on it can send |
| `EMAIL_REPLY_TO` | An inbox someone reads. `codewitheugene.top` has no MX record, so no address on it can receive mail, replies included |

Restart the API after changing them. Demo accounts never receive email, they use the published demo code. Every send is recorded in the `email_messages` table, and a failure is logged as `email_send_failed` with Brevo's reason, for example an unverified sender.

## Verify after any change

1. `server/infra/up.sh status` shows `{"status":"ok"}` three times and five nodes on version 0.10.1.
2. `pnpm --dir server test` and `pnpm --dir server test:db` pass, plus `pnpm --dir client lint`.
3. `pnpm --dir server smoke walkin 2` passes (about 90 seconds). For a change near bookings or deposits, run `smoke all 2` (about 12 minutes). These move real testnet money between the demo accounts.
4. Open https://dakika.codewitheugene.top/demo/live and run one paid minute.

## Rules that are easy to break

* **Never expose Fiber RPC.** Node RPC listens on 127.0.0.1 only. The tunnel publishes only `localhost:8080`. Never add an ingress rule for ports 8300 to 8304 or 5433.
* **Never delete or overwrite `.fiber/`.** It holds the node keys and channel state. Losing it loses the channels and their testnet funds. Stop a node before copying its folder, and never restore an old copy over a node that has made newer payments.
* **Always pass the tunnel config.** `~/.cloudflared/config.yml` belongs to a different project's tunnel (`ahadi`). Every `cloudflared` command for Dakika must use `--config server/infra/cloudflared/config.yml` and tunnel id `65eb236f-dc3c-4f55-864a-40c6961cb06b`, or DNS routes land on the wrong tunnel.
* **Keep hostnames one level deep.** Cloudflare's free certificate covers `*.codewitheugene.top` only. A name like `api.dakika.codewitheugene.top` fails TLS.
* **Do not swap the proxy route for a Next rewrite.** A rewrite forwards Cloudflare's own `cf-connecting-ip` header to a Cloudflare host, and Cloudflare answers 403, which the site shows as 502.
* **Pin fnn 0.10.1.** The API refuses nodes on any other version.
* **Secrets stay local.** `server/.env` (session and encryption keys) and `.fiber/password` are gitignored. Never commit them or paste them anywhere.
* **Ask before anything outward facing that is new.** New domains, buying a VPS, deleting deployments or DNS records, and rotating keys need the owner's approval. Routine deploys of reviewed code to the existing setup do not.

## Fresh machine or VPS

Follow "Run it yourself" in [README.md](README.md) to install fnn, start and fund the nodes, and provision the demo pairs. Then do the following.

1. Set `APP_URL`, `API_URL` and `APP_ORIGINS` in `server/.env` as on the current machine (the public site first, then `http://localhost:3000`).
2. Copy `~/.cloudflared/65eb236f-dc3c-4f55-864a-40c6961cb06b.json` from the current machine, or create a new tunnel and point `dakika-api.codewitheugene.top` at it.

```bash
cloudflared tunnel --config server/infra/cloudflared/config.yml route dns --overwrite-dns <tunnel id> dakika-api.codewitheugene.top
```

3. Run `server/infra/up.sh`. Moving the existing nodes means stopping them and copying `.fiber/` across. New nodes mean new funding and new channels.

## Common problems

| Symptom | Cause | Fix |
|---|---|---|
| Vercel build says "No Next.js version detected" | Project Root Directory is not `client` | Set it in the Vercel project settings, or deploy the CLI from the repository root |
| Site loads, demo says it cannot reach Dakika | API or tunnel down, usually the Mac slept | `server/infra/up.sh` |
| `/api/...` returns 502 from Cloudflare | Tunnel down, or a proxy that forwards `cf-*` headers | Check `up.sh status`, keep the proxy route |
| API exits at start with a leader lock message | Another API process holds the lock | `kill $(cat server/tmp/api.pid)`, wait 5 seconds, run `up.sh` |
| Payments fail with no route | A node's view of the network is stale after sleep | The API reconnects to the hub on its own. If it persists, restart that node with `nodes.sh down` then `nodes.sh up 4` |
| Nobody receives sign in codes | `EMAIL_TRANSPORT` is still `file`, or the key or sender is wrong | Check `grep email_send_failed server/tmp/api.log` and the `email_messages` table |
| A demo student runs out of money | Judges spent it, there is no automatic refill yet | Rerun `pnpm --dir server demo:provision` |

More background is in [docs/7. build-steps/09-deploy-and-operations-runbook.md](docs/7.%20build-steps/09-deploy-and-operations-runbook.md) and [docs/7. build-steps/10-build-log.md](docs/7.%20build-steps/10-build-log.md).
