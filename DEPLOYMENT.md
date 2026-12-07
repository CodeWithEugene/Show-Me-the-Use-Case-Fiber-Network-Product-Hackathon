# Deployment

How Dakika is deployed and how to change, restart or check it. Written for AI agents and people picking up this repository. Read all of it before touching anything live. Last verified 7 December 2026, after the move to AWS.

## What runs where

| Part | Where | Address |
|---|---|---|
| Web app (`client/`, Next.js) | Vercel project `dakika`, team `eugene-gabriel` | https://dakika.codewitheugene.top |
| API and WebSockets (`server/`) | AWS EC2 `dakika-backend` (t4g.small, eu-north-1, Elastic IP 51.21.112.212), port 8080, published by Cloudflare tunnel `dakika` | https://dakika-api.codewitheugene.top |
| Postgres | Docker on the same server, port 5433 | local only |
| Fiber nodes, fnn 0.10.1 | The same server. Hub RPC 8300, pool nodes 8301 to 8308, all RPC on 127.0.0.1 | RPC local only |
| Hub P2P | Public on the server, so anyone's Fiber node can open a channel to the hub | `/ip4/51.21.112.212/tcp/8400/p2p/QmePwUKTxEyJqt5K8anqy9V38XvA6sMEA43w1Jc6q7UhTX` |

```
browser ──> dakika.codewitheugene.top (Vercel)
              │  /api/*  proxied by client/app/api/[...path]/route.ts
              ▼
            dakika-api.codewitheugene.top (Cloudflare tunnel "dakika") ──> localhost:8080 API ──> nodes on 127.0.0.1:8300-8304
browser ──> wss://dakika-api.codewitheugene.top/ws/... (WebSockets go direct, a proxy route cannot carry them)
other people's Fiber nodes ──> 51.21.112.212:8400 (hub P2P only, AWS security group dakika-vps)
```

The server is reached with `ssh -i ~/.ssh/dakika-aws ubuntu@51.21.112.212`. SSH is open only to the owner's IP in security group `sg-0417269aaf1b5f293`. If the owner's IP changes, add the new one there. AWS CLI access uses the profile `dakika` (`aws login --profile dakika`), never the `default` profile, which belongs to another project.

The founder's Mac still holds a copy of `.fiber/` from before the move, marked with `.fiber/MOVED_TO_VPS`. `nodes.sh up` refuses to start it. Never remove that marker while the server runs those keys.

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

Three systemd services run the backend on the server and start on boot. `dakika-fiber` starts the hub and eight pool nodes, `dakika-api` starts Postgres and the API and restarts it if it exits, `dakika-tunnel` runs the Cloudflare tunnel. They were installed by `server/infra/vps/install-services.sh`, after `server/infra/vps/setup.sh` prepared a fresh Ubuntu 24.04 ARM server.

Ship server code from the repository root on the owner's Mac, then restart the API.

```bash
rsync -az -e "ssh -i $HOME/.ssh/dakika-aws" --exclude node_modules --exclude .fiber --exclude .next --exclude server/tmp --exclude .git --exclude server/.env --exclude docs --exclude specs ./ ubuntu@51.21.112.212:dakika/
```

```bash
ssh -i ~/.ssh/dakika-aws ubuntu@51.21.112.212 'cd dakika && pnpm install --filter "@dakika/server..." --frozen-lockfile && sudo systemctl restart dakika-api'
```

The API runs migrations on start. Read logs with `journalctl -u dakika-api -f` on the server, and node logs in `~/dakika/.fiber/node<N>/fnn.log`. `systemctl status dakika-fiber dakika-api dakika-tunnel` shows all three.

`server/infra/up.sh` is the old way to run everything on one Mac. It still works for a fresh local setup with its own `.fiber/`.

## Email

Sign in codes are sent by SMTP from the mailbox `dakika@medibora.com` on Truehost (`sbg106.truehost.cloud`, port 587, STARTTLS). medibora.com has MX, SPF, DKIM and DMARC records, so mail reaches the inbox. The transport is set up the same way as the MediBora backend's mailer. The template is `server/src/notifications/templates.ts` (HTML and plain text), the sender code is `server/src/notifications/email.ts`.

| Setting in `server/.env` | Value |
|---|---|
| `EMAIL_TRANSPORT` | `smtp`. Also possible are `brevo`, `resend`, or `file`, which writes emails to `server/tmp/mail` and sends nothing |
| `SMTP_HOST`, `SMTP_PORT` | `sbg106.truehost.cloud`, `587` |
| `SMTP_USER` | `dakika@medibora.com`, a mailbox of its own in the medibora.com cPanel, so it can be switched off without touching MediBora |
| `SMTP_PASSWORD` | That mailbox's password. Secret, never commit it. Reset it in cPanel under Email, Email Accounts, Manage |
| `EMAIL_FROM` | `Dakika <dakika@medibora.com>`. Must be the SMTP mailbox, the server only sends as the address that logged in |
| `EMAIL_REPLY_TO` | An inbox someone reads |

Check a new password before restarting, then restart.

```bash
cd server && node --env-file=.env -e 'import("nodemailer").then(async ({default: nm}) => { await nm.createTransport({ host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT, requireTLS: true, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } }).verify(); console.log("ok") })'
```

```bash
server/infra/up.sh restart-api
```

Demo accounts never receive email, they use the published demo code. Every send is recorded in the `email_messages` table, and a failure is logged as `email_send_failed` with the server's reason.

Why not Brevo from codewitheugene.top. That domain's SPF record is `v=spf1 -all` and it has no MX, so Gmail put the codes in spam. The Brevo transport still works if those records are fixed.

## Verify after any change

1. `curl https://dakika-api.codewitheugene.top/health` shows `"status":"ok"`, the hub usable on 0.10.1, and `user_nodes.free` above zero.
2. `pnpm --dir server test` and `pnpm --dir server test:db` pass, plus `pnpm --dir client lint`.
3. On the server, `cd dakika/server && pnpm smoke walkin 2` passes (about 90 seconds). For a change near bookings or deposits, run `smoke all 2` (about 12 minutes). These move real testnet money between the demo accounts.
4. Open https://dakika.codewitheugene.top/demo/live and run one paid minute.

## Rules that are easy to break

* **Never expose Fiber RPC.** Node RPC listens on 127.0.0.1 only. The tunnel publishes only `localhost:8080` and the security group opens only SSH (owner) and the hub's P2P port 8400. Never open ports 8300 to 8308 or 5433.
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
| Site loads, demo says it cannot reach Dakika | API or tunnel down | `sudo systemctl restart dakika-api dakika-tunnel` on the server |
| `/api/...` returns 502 from Cloudflare | Tunnel down, or a proxy that forwards `cf-*` headers | Check `up.sh status`, keep the proxy route |
| API exits at start with a leader lock message | Another API process holds the lock | `kill $(cat server/tmp/api.pid)`, wait 5 seconds, run `up.sh` |
| Payments fail with no route | A node's view of the network is stale after sleep | The API reconnects to the hub on its own. If it persists, restart that node with `nodes.sh down` then `nodes.sh up 4` |
| Nobody receives sign in codes | `EMAIL_TRANSPORT` is still `file`, the SMTP password changed, or `SMTP_USER` is not the mailbox name (Truehost answers `535 Incorrect authentication data`) | Check `grep email_send_failed server/tmp/api.log` and the `email_messages` table |
| A demo student runs out of money | The automatic refill could not keep up | Check `journalctl -u dakika-api | grep refill`, or rerun `pnpm demo:provision` on the server |
| New sign ups wait for a payment account | No free pool node (`user_nodes.free` is 0 on `/health`) | Start another node with `nodes.sh up 9`, fund it with `fund.mjs`, register it with `pnpm pool:register pool=http://127.0.0.1:8309` |

More background is in [docs/7. build-steps/09-deploy-and-operations-runbook.md](docs/7.%20build-steps/09-deploy-and-operations-runbook.md) and [docs/7. build-steps/10-build-log.md](docs/7.%20build-steps/10-build-log.md).
