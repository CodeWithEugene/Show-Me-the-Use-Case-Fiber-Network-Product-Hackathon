#!/bin/sh
# Local Fiber nodes on public testnet: hub on RPC 8300, pool nodes on 8301..(8300+N). P2P on 8400+.
# Usage: nodes.sh up [N=4] | down | status.  Data and keys live in <repo>/.fiber (gitignored).
# Needs .fiber/bin/fnn (fnn v0.10.1 from github.com/nervosnetwork/fiber/releases).
set -eu
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)/.fiber"
FNN="$ROOT/bin/fnn"
N="${2:-4}"
# A .fiber folder whose nodes now run elsewhere must never start here: two copies of one key corrupt channel state.
if [ -f "$ROOT/MOVED_TO_VPS" ] && [ "${1:-status}" = up ]; then cat "$ROOT/MOVED_TO_VPS"; exit 1; fi
[ -f "$ROOT/password" ] || (umask 077; openssl rand -hex 24 > "$ROOT/password")
case "${1:-status}" in
up)
  i=0
  while [ "$i" -le "$N" ]; do
    d="$ROOT/node$i"; rpc=$((8300 + i)); p2p=$((8400 + i))
    if [ ! -d "$d" ]; then
      mkdir -p "$d/ckb"; (umask 077; openssl rand -hex 32 > "$d/ckb/key")
      sed -e "s|/ip4/0.0.0.0/tcp/8228|/ip4/127.0.0.1/tcp/$p2p|" -e "s|127.0.0.1:8227|127.0.0.1:$rpc|" \
          -e "s|announce_listening_addr: true|announce_listening_addr: true\n  announce_private_addr: true|" "$ROOT/bin/config/testnet/config.yml" > "$d/config.yml"
    fi
    if ! curl -s -m 2 -o /dev/null "http://127.0.0.1:$rpc"; then
      FIBER_SECRET_KEY_PASSWORD="$(cat "$ROOT/password")" RUST_LOG=info nohup "$FNN" -c "$d/config.yml" -d "$d" >> "$d/fnn.log" 2>&1 &
      echo $! > "$d/pid"; echo "node$i started, rpc $rpc"
    else echo "node$i already up, rpc $rpc"; fi
    i=$((i + 1))
  done ;;
down) for p in "$ROOT"/node*/pid; do kill "$(cat "$p")" 2>/dev/null || true; done ;;
status)
  for d in "$ROOT"/node*; do
    rpc=$(sed -n 's/.*listening_addr: "127.0.0.1:\([0-9]*\)".*/\1/p' "$d/config.yml")
    printf '%s rpc %s ' "$(basename "$d")" "$rpc"
    curl -s -m 3 "http://127.0.0.1:$rpc" -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"node_info","params":[]}' | head -c 400 || printf 'down'
    echo
  done ;;
esac
