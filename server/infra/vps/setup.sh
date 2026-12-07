#!/bin/sh
# One time setup of a fresh Ubuntu 24.04 ARM server for the Dakika backend. Safe to rerun.
# Run on the server as the default user: sh setup.sh
set -eu
sudo apt-get update -q
sudo DEBIAN_FRONTEND=noninteractive apt-get install -yq ca-certificates curl git rsync docker.io docker-compose-v2 jq
sudo usermod -aG docker "$USER"
# 2 GB of swap, so a spike in one Fiber node cannot get the others killed.
if [ ! -f /swapfile ]; then sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab; fi
if ! node -v 2>/dev/null | grep -q '^v26'; then
  curl -fsSL https://deb.nodesource.com/setup_26.x | sudo -E bash -
  sudo apt-get install -yq nodejs
fi
command -v pnpm >/dev/null || sudo npm install -g pnpm@12.18.0
if ! command -v cloudflared >/dev/null; then
  curl -fsSL -o /tmp/cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64.deb
  sudo dpkg -i /tmp/cloudflared.deb
fi
mkdir -p ~/dakika/.fiber/bin
if [ ! -x ~/dakika/.fiber/bin/fnn ]; then
  curl -fsSL -o /tmp/fnn.tar.gz https://github.com/nervosnetwork/fiber/releases/download/v0.10.1/fnn_v0.10.1-aarch64-linux-portable.tar.gz
  tar -xzf /tmp/fnn.tar.gz -C ~/dakika/.fiber/bin
fi
~/dakika/.fiber/bin/fnn --version
node -v
