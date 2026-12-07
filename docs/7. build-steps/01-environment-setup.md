# Environment setup

Step by step, from zero to a funded hub node and a local development network. Commands assume Ubuntu 24.04 on the VPS and macOS or Linux on laptops. Fiber details come from the v0.10.1 docs (installer, Docker image and public nodes guide).

## 1. Accounts and registrations (day 1, product lead)

1. Register every team member on the CKBoost campaign (Telegram handles and emails) at https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450. Needs a CKB testnet wallet (JoyID works) and a little testnet CKB from https://faucet.nervos.org/.
2. Join the Build on CKB Telegram group (https://t.me/+FpFa74ubID4xNzg0). Ask for the preparation week recordings, the technical setup instructions, extra testnet CKB (we need about 45,000) and RUSD.
3. Create the GitHub repository (this one) and add teammates.
4. Hosting accounts are ready (Vercel Pro, Cloudflare for `codewitheugene.top`). Create the VPS and an email sending account (Resend) for sign in codes. The product lives at `dakika.codewitheugene.top`.

## 2. Laptop tools (each developer)

| Tool | Version | Purpose |
|---|---|---|
| Node.js | 26.14.0 (Active LTS) | Web app, API, scripts |
| pnpm | 12.26.0, installed directly (Node 26 no longer bundles Corepack) | Workspace package manager |
| Docker Desktop or Docker Engine | current | Local Fiber nodes |
| fiber-forge | `npx @truthixify/fiber-forge` 0.4.x | One command local CKB chain plus Fiber nodes with channels |
| jq, curl | any | RPC testing |
| A CKB testnet wallet (JoyID) | | Faucet claims, CKBoost |

Local Fiber network for development.

```bash
npx @truthixify/fiber-forge up trio
```

This starts a CKB dev chain and three Fiber nodes with channels to `CHANNEL_READY` and opens a web GUI. Use the three nodes as student, hub and tutor. Check that fiber-forge runs fnn 0.10.1 (or pin its Fiber image) so local behaviour matches testnet.

## 3. VPS (day 1, Fiber engineer)

Recommended size. 4 vCPU, 8 GB RAM, 80 GB SSD, Ubuntu 24.04, in a region close to Nairobi and Europe.

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install docker.io docker-compose-v2 ufw jq curl
sudo ufw default deny incoming
sudo ufw allow 22/tcp
sudo ufw enable
```

Only SSH is open. The API is published through a Cloudflare Tunnel (section 3a), so ports 80 and 443 stay closed. The hub dials out to the public Fiber nodes, so its peer port 8228 stays closed too unless we later want other nodes to dial in. Fiber RPC port 8227 is never opened. WSS for browser Fiber nodes is not needed in the MVP.

## 3a. Domains, Cloudflare Tunnel and Vercel (day 1)

> **Changed on 7 December.** The API is at `dakika-api.codewitheugene.top`, not `api.dakika.codewitheugene.top`, because Cloudflare's free certificate does not cover two levels of subdomain. The tunnel is called `dakika` and its config is `server/infra/cloudflared/config.yml`. Local development no longer uses fiber-forge, it runs real nodes on the public testnet with `server/infra/fiber/nodes.sh`. See `10-build-log.md`.

| Host | Purpose |
|---|---|
| `dakika.codewitheugene.top` | Web app on Vercel Pro |
| `api.dakika.codewitheugene.top` | API and WebSockets on the VPS through a Cloudflare Tunnel |

Web app on Vercel (from `client/`, with the Vercel CLI that is already installed).

```bash
cd client
vercel link
vercel domains add dakika.codewitheugene.top
vercel --prod
```

Add the DNS record Vercel asks for in the Cloudflare dashboard for `dakika.codewitheugene.top` (a specific record overrides the zone's wildcard).

API through a Cloudflare Tunnel (on the VPS, with `cloudflared`).

```bash
cloudflared tunnel login
cloudflared tunnel create dakika-api
cloudflared tunnel route dns dakika-api api.dakika.codewitheugene.top
```

Point the tunnel's ingress at the API (for example `http://localhost:8080`) and at Umami for `stats.dakika.codewitheugene.top` in `~/.cloudflared/config.yml`, then install it as a service with `sudo cloudflared service install`. WebSockets work through the tunnel.

Email out. Add Resend's SPF, DKIM and DMARC records for `dakika.codewitheugene.top` in Cloudflare and send from `noreply@dakika.codewitheugene.top`.

Email in. Turn on Cloudflare Email Routing for `support@`, `privacy@`, `security@`, `safeguarding@` and `hello@dakika.codewitheugene.top` and forward them to the team inbox before any page shows these addresses (DR-053 in `docs/specs/decisions.md`).

Analytics. Route `stats.dakika.codewitheugene.top` through the same tunnel to the self hosted Umami container (DR-041).

## 4. Hub node (day 1)

Create the data directory and key. The key file holds a raw CKB private key in hex.

```bash
mkdir -p /srv/dakika/fiber/hub/ckb
openssl rand -hex 32 > /srv/dakika/fiber/hub/ckb/key
chmod 600 /srv/dakika/fiber/hub/ckb/key
```

Run the pinned image. On first start the image copies the bundled testnet config to `/fiber/config.yml`.

```bash
docker run -d --restart unless-stopped \
  --name dakika-hub \
  -e FIBER_SECRET_KEY_PASSWORD='<strong password from the team vault>' \
  -e RUST_LOG='info' \
  -v /srv/dakika/fiber/hub:/fiber \
  nervos/fiber:v0.10.1
```

Check it.

```bash
docker exec -it dakika-hub fnn-cli info
```

Confirm the version is 0.10.1 and note the pubkey. Record the hub's funding address (derive it from the key with CCC, or read it from the node's default funding lock script in `node_info`) and fund it from the faucet with several claims.

In `/srv/dakika/fiber/hub/config.yml`, keep `rpc.listening_addr` on localhost for the hub and restart. Announcing a public address is optional and only needed if port 8228 is opened later. The API reaches the hub RPC through the Docker network (see section 6).

Back up `/srv/dakika/fiber/hub` while the node is stopped before any config change. Never restore old channel data after new payments.

## 5. Connect the hub to the public testnet nodes (day 1)

Testnet public nodes (from fiber.world network resources).

| Name | Pubkey | TCP address |
|---|---|---|
| bottle | `02b6d4e3ab86a2ca2fad6fae0ecb2e1e559e0b911939872a90abdda6d20302be71` | `/dns4/bottle.fiber.channel/tcp/8119/p2p/QmXen3eUHhywmutEzydCsW4hXBoeVmdET2FJvMX69XJ1Eo` |
| bracer | `0291a6576bd5a94bd74b27080a48340875338fff9f6d6361fe6b8db8d0d1912fcc` | `/dns4/bracer.fiber.channel/tcp/8119/p2p/QmbKyzq9qUmymW2Gi8Zq7kKVpPiNA1XUJ6uMvsUC4F3p89` |

From inside the hub container (RPC on localhost).

```bash
docker exec dakika-hub curl -s -X POST http://127.0.0.1:8227 -H 'Content-Type: application/json' -d '{
 "jsonrpc":"2.0","id":1,"method":"connect_peer",
 "params":[{"address":"/dns4/bottle.fiber.channel/tcp/8119/p2p/QmXen3eUHhywmutEzydCsW4hXBoeVmdET2FJvMX69XJ1Eo"}]}'

docker exec dakika-hub curl -s -X POST http://127.0.0.1:8227 -H 'Content-Type: application/json' -d '{
 "jsonrpc":"2.0","id":2,"method":"open_channel",
 "params":[{"pubkey":"02b6d4e3ab86a2ca2fad6fae0ecb2e1e559e0b911939872a90abdda6d20302be71","funding_amount":"0x174876e800","public":true}]}'
```

`0x174876e800` is 1,000 CKB. Repeat for bracer. Poll `list_channels` until both are `ChannelReady`. If the container image lacks curl, run the same requests from another container on the same Docker network, or use `fnn-cli` (`docker exec -it dakika-hub fnn-cli`).

These public channels are optional for Dakika's own two hop payments, but they make the hub visible on the network dashboard and prove interoperability.

## 6. User nodes, the pre created node pool (option B, day 2 spike)

Each tutor and student gets their own Fiber node in a container on the private Docker network `dakika-net`, with no published ports. The API never holds the Docker socket or node keys. An operator script on the VPS keeps a pool of ready, unassigned nodes (`NODE_POOL_MIN_SPARE`, see `docs/specs/constants.md`), and the API claims one from the pool when a user signs up. Details are in `docs/specs/006-money-layer`.

```bash
docker network create dakika-net
docker network connect dakika-net dakika-hub
pnpm --dir server ops:node-pool   # tops the pool up to NODE_POOL_MIN_SPARE, run by a timer on the VPS
```

What the pool script does for each new node, shown manually.

```bash
NODE_ID=pool-001
mkdir -p /srv/dakika/fiber/users/$NODE_ID/ckb
openssl rand -hex 32 > /srv/dakika/fiber/users/$NODE_ID/ckb/key
docker run -d --restart unless-stopped --network dakika-net \
  --name fnn-$NODE_ID \
  -e FIBER_SECRET_KEY_PASSWORD='<per node secret from the vault>' \
  -v /srv/dakika/fiber/users/$NODE_ID:/fiber \
  nervos/fiber:v0.10.1
```

Then the node's `config.yml` sets `rpc.listening_addr` to `0.0.0.0:8227` (reachable only inside `dakika-net`, never published), it restarts, and it connects to the hub by the hub's container address on port 8228.

Option A (CKB KeyWay hosted nodes) is evaluated in the same spike. See `04-spikes-and-decisions.md`.

## 7. Treasury wallet (day 1)

A testnet CKB address controlled by the API (key in the vault, never in git), funded from the faucet. It funds the hub, tutor inbound channels (via the hub) and mock student top ups. Set alerts when it drops below 5,000 CKB.

## 8. Environment variables and constants

Every named constant, environment variable and secret is listed once in [`docs/specs/constants.md`](../specs/constants.md), grouped by the feature that owns it. `server/.env.example` and `server/src/config.ts` mirror that registry. Secrets (node key passwords, treasury key, encryption key, session secret, provider keys) live in the team vault and in a root only env file on the VPS, never in git.

Demo accounts are created with `pnpm --dir server demo:provision` and kept liquid by scheduled jobs (see `docs/specs/013-demo-mode-and-judge-experience`).

## 9. Hosting the web app

Deploy the web app to Vercel Pro at `dakika.codewitheugene.top` and publish the API on the VPS through the Cloudflare Tunnel at `api.dakika.codewitheugene.top` (section 3a). TLS is handled by Vercel and Cloudflare. No cross origin isolation headers are needed in the MVP, because there is no browser Fiber node.

## 10. Smoke test checklist (end of day 2)

1. Hub reports 0.10.1 and has `ChannelReady` channels to bottle and bracer.
2. A tutor demo node and a student demo node exist, each with a ready channel to or from the hub.
3. A manual invoice from the tutor node is paid from the student node through the hub, and `get_invoice` shows `Paid`.
4. A dry run reports the hub fee as expected.
5. `GET /health` is reachable from the internet and RPC port 8227 is not (check with an external port scan).
