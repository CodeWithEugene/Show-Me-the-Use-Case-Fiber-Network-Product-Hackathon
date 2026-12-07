#!/bin/sh
# Brings the whole Dakika backend up on this machine, safe to rerun: Fiber nodes, Postgres, API, tunnel.
# Usage: server/infra/up.sh [status|down|restart-api]. Logs go to server/tmp/. See docs/deployment.md.
set -eu
SERVER="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$SERVER/tmp"; mkdir -p "$TMP"
TUNNEL_ID=65eb236f-dc3c-4f55-864a-40c6961cb06b
alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }

case "${1:-up}" in
up)
  "$SERVER/infra/fiber/nodes.sh" up "${FIBER_POOL_NODES:-8}"
  (cd "$SERVER" && pnpm -s db:up >/dev/null && echo "postgres up")
  if alive "$TMP/api.pid"; then echo "api already up"; else
    (cd "$SERVER" && nohup node --env-file-if-exists=.env src/main.ts >> "$TMP/api.log" 2>&1 & echo $! > "$TMP/api.pid"); echo "api started"; fi
  if alive "$TMP/tunnel.pid"; then echo "tunnel already up"; else
    nohup cloudflared tunnel --config "$SERVER/infra/cloudflared/config.yml" run "$TUNNEL_ID" > "$TMP/tunnel.log" 2>&1 & echo $! > "$TMP/tunnel.pid"; echo "tunnel started"; fi
  sleep 8
  "$0" status ;;
restart-api)
  # Stop every API process (not only the one in the pid file), wait until they exit, then start one.
  for p in $(pgrep -f "node --env-file-if-exists=.env src/main.ts" || true); do kill "$p"; done
  i=0; while pgrep -f "node --env-file-if-exists=.env src/main.ts" >/dev/null && [ $i -lt 40 ]; do sleep 1; i=$((i + 1)); done
  pgrep -f "node --env-file-if-exists=.env src/main.ts" >/dev/null && { echo "old api did not stop"; exit 1; }
  (cd "$SERVER" && nohup node --env-file-if-exists=.env src/main.ts >> "$TMP/api.log" 2>&1 & echo $! > "$TMP/api.pid")
  i=0; until curl -s -m 2 localhost:8080/livez >/dev/null || [ $i -ge 60 ]; do sleep 1; i=$((i + 1)); done
  printf 'api '; curl -s -m 5 localhost:8080/livez || printf 'DOWN'; echo ;;
status)
  printf 'local api    '; curl -s -m 5 localhost:8080/livez || printf 'DOWN'; echo
  printf 'public api   '; curl -s -m 10 https://dakika-api.codewitheugene.top/livez || printf 'DOWN'; echo
  printf 'public site  '; curl -s -m 10 https://dakika.codewitheugene.top/api/livez || printf 'DOWN'; echo
  "$SERVER/infra/fiber/nodes.sh" status | cut -c1-60 ;;
down)
  for p in tunnel api; do alive "$TMP/$p.pid" && kill "$(cat "$TMP/$p.pid")" && echo "$p stopped"; done
  "$SERVER/infra/fiber/nodes.sh" down; echo "nodes stopped (postgres left running)" ;;
esac
