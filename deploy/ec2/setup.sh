#!/usr/bin/env bash
# =====================================================================
# DREAM GATE - AWS EC2 (Amazon Linux 2023) 初期セットアップ
# =====================================================================
# 想定: t3.small 以上、Amazon Linux 2023、Public IPv4 付与済み
# 実行: ec2-user で SSH ログインしてから
#   curl -s https://raw.githubusercontent.com/<owner>/<repo>/genspark_ai_developer/deploy/ec2/setup.sh | bash
# もしくは手動で配置 → bash deploy/ec2/setup.sh
# =====================================================================
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/your-org/dream-gate.git}"
APP_DIR="${APP_DIR:-/home/ec2-user/dream-gate}"
NODE_VERSION="${NODE_VERSION:-20.20.0}"
BRANCH="${BRANCH:-main}"

echo "==> [1/8] OS パッケージ更新"
sudo dnf update -y
sudo dnf install -y git tar gzip make gcc nginx

echo "==> [2/8] nvm + Node.js ${NODE_VERSION}"
if [[ ! -d "$HOME/.nvm" ]]; then
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
fi
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"
nvm install "$NODE_VERSION"
nvm alias default "$NODE_VERSION"

echo "==> [3/8] PM2 / pnpm 導入"
npm install -g pm2 pnpm

echo "==> [4/8] アプリ clone"
if [[ ! -d "$APP_DIR/.git" ]]; then
  git clone "$REPO_URL" "$APP_DIR"
fi
cd "$APP_DIR"
git fetch --all
git checkout "$BRANCH"
git pull origin "$BRANCH"

echo "==> [5/8] 依存関係 + ビルド"
npm ci
[[ -f .env.production ]] && cp .env.production .env || cp deploy/ec2/.env.production.example .env
npx prisma generate
npm run build

echo "==> [6/8] PM2 起動"
pm2 start deploy/ec2/ecosystem.config.js
pm2 save
pm2 startup systemd -u ec2-user --hp /home/ec2-user | tail -1 | sudo bash || true

echo "==> [7/8] Nginx リバースプロキシ"
sudo cp deploy/ec2/nginx.conf /etc/nginx/conf.d/dreamgate.conf
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl restart nginx

echo "==> [8/8] firewalld (任意)"
sudo systemctl is-enabled firewalld 2>/dev/null && {
  sudo firewall-cmd --permanent --add-service=http
  sudo firewall-cmd --permanent --add-service=https
  sudo firewall-cmd --reload
} || true

echo ""
echo "==================================================================="
echo "  完了！  http://<EC2 Public IP>/  にアクセスして確認してください。"
echo "  SSL 化 (Let's Encrypt):"
echo "    sudo dnf install -y certbot python3-certbot-nginx"
echo "    sudo certbot --nginx -d dreamvision.space -d www.dreamvision.space"
echo "==================================================================="
