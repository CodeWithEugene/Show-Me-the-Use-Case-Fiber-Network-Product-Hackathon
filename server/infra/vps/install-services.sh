#!/bin/sh
# Installs the systemd services that keep the Dakika backend up on the server: the Fiber nodes, the API and the tunnel.
# Run on the server from the repository root: sh server/infra/vps/install-services.sh
set -eu
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
U="$(id -un)"
sudo tee /etc/systemd/system/dakika-fiber.service >/dev/null <<EOF
[Unit]
Description=Dakika Fiber nodes (hub and pool, fnn 0.10.1)
After=network-online.target
Wants=network-online.target
[Service]
Type=oneshot
RemainAfterExit=yes
User=$U
ExecStart=$ROOT/server/infra/fiber/nodes.sh up 8
ExecStop=$ROOT/server/infra/fiber/nodes.sh down
[Install]
WantedBy=multi-user.target
EOF
sudo tee /etc/systemd/system/dakika-api.service >/dev/null <<EOF
[Unit]
Description=Dakika API
After=docker.service dakika-fiber.service
Requires=docker.service
[Service]
User=$U
WorkingDirectory=$ROOT/server
ExecStartPre=/usr/bin/docker compose -f infra/docker-compose.dev.yml up -d --wait
ExecStart=/usr/bin/node --env-file=.env src/main.ts
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
EOF
sudo tee /etc/systemd/system/dakika-tunnel.service >/dev/null <<EOF
[Unit]
Description=Dakika Cloudflare tunnel (publishes the API only)
After=network-online.target dakika-api.service
[Service]
User=$U
ExecStart=/usr/bin/cloudflared tunnel --no-autoupdate --config $ROOT/server/infra/cloudflared/config.yml run
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable dakika-fiber dakika-api dakika-tunnel
echo "installed. start with: sudo systemctl start dakika-fiber dakika-api dakika-tunnel"
