# Contract: Fiber infrastructure

## Hosted topology (`server/infra/docker-compose.yml`)

| Service | Image | Networks | Published ports | Restart | Health check |
|---|---|---|---|---|---|
| `api` | `dakika-api:<git sha>` built from `server/Dockerfile` | `dakika-net`, `egress` | none | `unless-stopped` | `GET http://localhost:8080/livez` every 15 s |
| `db` | `postgres:18.7` | `dakika-net` | none | `unless-stopped` | `pg_isready` every 10 s |
| `dakika-hub` | `nervos/fiber:v0.10.1@sha256:<digest recorded day 1>` | `dakika-net`, `egress` | none | `unless-stopped` | none (checked by the API version probe) |
| `tunnel` | `cloudflare/cloudflared@sha256:<digest recorded day 1>` running `tunnel run --token $TUNNEL_TOKEN` | `egress`, `dakika-net` | none | `unless-stopped` | `cloudflared tunnel info` is not used, the external uptime monitor covers it |
| `fnn-<user ref>` | same image and digest as the hub | `dakika-net` only | none | `unless-stopped` | API version probe |

* `dakika-net` is `internal: true`. Containers on it alone have no internet route.
* `egress` is a normal bridge network for services that must reach the internet (public Fiber peers, CKB RPC, Resend, Sentry, Cloudflare).
* User node containers are created by the node provider in 006 with labels `dakika.role=user-node` and `dakika.user=<usr id>`, never by Compose, and never by `deploy.sh`.
* Volumes. `db` uses `/srv/dakika/postgres:/var/lib/postgresql`. Hub uses `/srv/dakika/fiber/hub:/fiber`. User nodes use `/srv/dakika/fiber/users/<ref>:/fiber`.
* Every service uses the `json-file` log driver with `max-size: 20m` and `max-file: 14`.
* The tunnel's public hostname `api.dakika.codewitheugene.top` routes to `http://api:8080` (configured in the Cloudflare dashboard for the remotely managed tunnel).

## Hub configuration (`server/infra/fiber/hub.md`)

* `rpc.listening_addr` is `0.0.0.0:8227`, reachable only on `dakika-net`.
* The hub dials out to the public testnet nodes bottle and bracer with `connect_peer` (addresses in `docs/7. build-steps/01-environment-setup.md` section 5). No announced public address and no published peer port in the MVP.
* User nodes connect to the hub at `/dns4/dakika-hub/tcp/8228/p2p/<hub peer id>` over `dakika-net`.
* Changing hub config follows stop, back up (`fiber-backup.sh dakika-hub`), change, start, verify.

## Firewall (`server/infra/firewall.sh`)

```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw --force enable
```

Docker published ports bypass UFW, which is why no service publishes a port. `port-check.yml` is the external proof.

## External port check (`.github/workflows/port-check.yml`)

* Schedule every 6 hours and on manual dispatch.
* `nmap -Pn -p 1-65535 --open -oG - $VPS_IP`.
* Passes only if the set of open ports is exactly `{22}`.
* On failure, posts "Dakika port check failed, open ports <list>" to the team Telegram chat and fails the run (GitHub notifies watchers).

## RPC transport (`server/src/fiber/rpc.ts`)

```ts
export type NodeRef = { kind: 'hub' } | { kind: 'user'; ref: string } // ref from 006's node provider
export type AllowedMethod = typeof ALLOWED_METHODS[number]

export async function rpcCall<S extends z.ZodTypeAny>(
  node: NodeRef,
  method: AllowedMethod,
  params: unknown[],
  result: S,
  opts?: { timeoutMs?: number; idempotencyTag?: string },
): Promise<z.infer<S>>
// Throws FiberRpcError { code, message, data } for JSON-RPC errors
// Throws FiberUnavailableError { reason: 'unreachable' | 'timeout' | 'http_status' | 'version_mismatch' }
// Rejects synchronously (TypeError) for a method not in ALLOWED_METHODS
```

* Resolves the node URL through a resolver registered by 006 (`setNodeUrlResolver`). The hub uses `FIBER_HUB_RPC_URL`.
* Refuses any node that the usability registry marks unusable, except for `node_info` itself.
* Logs one line per call with `fiber_method`, `node`, `duration_ms`, `outcome` (`ok`, `rpc_error`, `unavailable`) and the JSON-RPC error code. Never logs params or results. The redaction list also covers `payment_preimage`.

## Allow list (`server/src/fiber/allowlist.ts`)

```ts
export const ALLOWED_METHODS = [
  'node_info', 'list_peers', 'connect_peer',
  'open_channel', 'accept_channel', 'list_channels', 'update_channel', 'shutdown_channel', 'abandon_channel',
  'new_invoice', 'parse_invoice', 'get_invoice', 'settle_invoice', 'cancel_invoice',
  'send_payment', 'get_payment',
] as const
```

Adding a method needs a pull request that names the gateway operation that uses it. 006 may use a subset.

## Hex conversion (`server/src/fiber/hex.ts`)

```ts
export function toHex(value: bigint): `0x${string}`   // non negative, lower case, '0x0' for zero
export function fromHex(value: string): bigint        // accepts only ^0x(0|[1-9a-f][0-9a-f]*)$
```

Property tests cover round trips for random values up to `2^64 - 1` and reject upper case, missing prefix and leading zeros.

## Version check (`server/src/fiber/version.ts`)

```ts
export async function checkNode(node: NodeRef): Promise<NodeUsability>
export function isUsable(node: NodeRef): boolean
export function usabilitySnapshot(): NodeUsability[]
export function onUsabilityChange(cb: (u: NodeUsability) => void): void // 012 raises alerts
// NodeUsability = { node: NodeRef; version: string | null; pubkey: string | null;
//                   usable: boolean; reason: 'ok' | 'version_mismatch' | 'unreachable'; checkedAt: Date }
```

* Called for the hub and every user node known to 006 during start (before `listen`), and by 012's health probe every `HEALTH_PROBE_SECONDS`.
* `usable` is true only when `node_info` answers and `version === config.FIBER_VERSION` exactly (string compare, no prefix match, so `0.10.1-rc1` fails).
* The API starts even when the hub is unusable. Payment entry points check `isUsable` and throw `fiber_unavailable` or `fiber_version_mismatch`.

## Local network (fiber-forge)

* `npx @truthixify/fiber-forge@0.4.x up trio` starts a CKB dev chain and three nodes with ready channels.
* The README shows how to pin fiber-forge's Fiber image to `nervos/fiber:v0.10.1`.
* `server/scripts/forge-env.sh` reads fiber-forge's node list and writes `FIBER_HUB_RPC_URL` and the local node map used by `NODE_PROVIDER=forge` into `server/.env`.
* The same version check runs, so a fiber-forge node on another version is refused with a message pointing at the README section.
