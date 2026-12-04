# Environment setup

Step by step, from zero to a funded hub node and a local development network. Commands assume Ubuntu 24.04 on the VPS and macOS or Linux on laptops. Fiber details come from the v0.10.1 docs (installer, Docker image and public nodes guide).

## 1. Accounts and registrations (day 1, product lead)

1. Register every team member on the CKBoost campaign (Telegram handles and emails) at https://ckboost.netlify.app/campaign/0x279c0e333974713deec12ddb210bb787ae07ae54b884cbc141d26fe9f03ca450. Needs a CKB testnet wallet (JoyID works) and a little testnet CKB from https://faucet.nervos.org/.
2. Join the Build on CKB Telegram group (https://t.me/+FpFa74ubID4xNzg0). Ask for the preparation week recordings, the technical setup instructions, extra testnet CKB (we need about 45,000) and RUSD.
3. Create the GitHub repository (this one) and add teammates.
4. Create accounts for hosting (Vercel or Fly.io), the VPS provider, a domain (for example `dakika.app` or a subdomain) and an email sending service for login codes.

## 2. Laptop tools (each developer)

| Tool | Version | Purpose |
|---|---|---|
| Node.js | 20 or later | Web app, API, scripts |
| pnpm | 9 or later | Workspace package manager |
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
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 8228/tcp
sudo ufw enable
```

Port 8228 is the hub's peer to peer port. Fiber RPC port 8227 is never opened. WSS on 443 for the hub is only needed later if browser Fiber nodes are added (see the Fiber WSS guide), so the MVP does not need it.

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
  -p 8228:8228 \
  nervos/fiber:v0.10.1
```

Check it.

```bash
docker exec -it dakika-hub fnn-cli info
```

Confirm the version is 0.10.1 and note the pubkey. Record the hub's funding address (derive it from the key with CCC, or read it from the node's default funding lock script in `node_info`) and fund it from the faucet with several claims.

In `/srv/dakika/fiber/hub/config.yml`, set the hub's announced address so peers can reach it (the public IP or DNS on port 8228), keep `rpc.listening_addr` on localhost for the hub, and restart. The API reaches the hub RPC through the Docker network (see section 6).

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

## 6. User nodes (option B, day 2 spike)

Each tutor and student gets a container on a private Docker network, no published ports.

```bash
docker network create dakika-net
docker network connect dakika-net dakika-hub
```

Per user (done by the node provider code, shown here manually).

```bash
USER_ID=tutor-demo-1
mkdir -p /srv/dakika/fiber/users/$USER_ID/ckb
openssl rand -hex 32 > /srv/dakika/fiber/users/$USER_ID/ckb/key
docker run -d --restart unless-stopped --network dakika-net \
  --name fnn-$USER_ID \
  -e FIBER_SECRET_KEY_PASSWORD='<per user secret from the vault>' \
  -v /srv/dakika/fiber/users/$USER_ID:/fiber \
  nervos/fiber:v0.10.1
```

Then edit that node's `config.yml` so `rpc.listening_addr` is `0.0.0.0:8227` (reachable only inside `dakika-net`, never published), restart, and connect it to the hub by the hub's container address on port 8228.

Option A (CKB KeyWay hosted nodes) is evaluated in the same spike. See `04-spikes-and-decisions.md`.

## 7. Treasury wallet (day 1)

A testnet CKB address controlled by the API (key in the vault, never in git), funded from the faucet. It funds the hub, tutor inbound channels (via the hub) and mock student top ups. Set alerts when it drops below 5,000 CKB.

## 8. Environment variables (`.env.example`)

```bash
DATABASE_URL=postgres://dakika:change-me@db:5432/dakika
APP_URL=https://dakika.example
API_URL=https://api.dakika.example
SESSION_SECRET=change-me
APP_ENCRYPTION_KEY=change-me-32-bytes-hex
EMAIL_PROVIDER_API_KEY=change-me
FIBER_HUB_RPC_URL=http://dakika-hub:8227
FIBER_VERSION=0.10.1
FIBER_CURRENCY=Fibt
NODE_PROVIDER=docker            # or keyway
KEYWAY_API_KEY=                 # if NODE_PROVIDER=keyway
TREASURY_PRIVATE_KEY=change-me  # testnet only, from the vault
CKB_RPC_URL=https://testnet.ckbapp.dev/
TICK_SECONDS=60
DEMO_TICK_SECONDS=15
DEPOSIT_MINUTES=10
NO_SHOW_GRACE_MINUTES=10
DEMO_NO_SHOW_GRACE_MINUTES=2
BOOKING_MAX_LEAD_HOURS=12
HUB_FEE_PPM=25000
STUDENT_MAX_FEE_RATE=30
TLC_EXPIRY_LIMIT_MS=172800000
TUTOR_INBOUND_CKB=3000
DEMO_TUTOR_INBOUND_CKB=6000
TUTOR_ONCHAIN_RESERVE_CKB=200
TESTNET_RATE_MAX_USD_PER_MINUTE=0.50
DEMO_USD_PER_CKB=0.01
DEMO_KES_PER_USD=129   # placeholder, set from a current published rate and label it as a demo rate
```

The KES rate above is a placeholder. Set it from a current published rate on the day and label it as a demo rate in the interface.

## 9. Hosting the web app

Deploy the web app to Vercel or Fly.io and the API on the VPS behind Caddy with automatic HTTPS. Point `api.` and the app domain at the right places. No cross origin isolation headers are needed in the MVP, because there is no browser Fiber node.

## 10. Smoke test checklist (end of day 2)

1. Hub reports 0.10.1 and has `ChannelReady` channels to bottle and bracer.
2. A tutor demo node and a student demo node exist, each with a ready channel to or from the hub.
3. A manual invoice from the tutor node is paid from the student node through the hub, and `get_invoice` shows `Paid`.
4. A dry run reports the hub fee as expected.
5. `GET /health` is reachable from the internet and RPC port 8227 is not (check with an external port scan).
