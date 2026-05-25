#!/usr/bin/env bash
# =====================================================================
# DREAM GATE - Cloudflare Pages デプロイスクリプト
# =====================================================================
# 前提: wrangler がインストール済み・ログイン済み
#   npm i -D wrangler @cloudflare/next-on-pages
#   npx wrangler login
#
# 初回のみ:
#   npx wrangler d1 create dreamgate
#   → wrangler.toml の database_id を更新
#   bash prisma/d1/sync.sh
#   npx prisma db push --schema prisma/d1/schema.prisma   # SQL を生成
#   npx wrangler d1 execute dreamgate --file=./d1-init.sql --remote
#
# 通常デプロイ:
#   bash deploy/cloudflare/deploy.sh
# =====================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

echo "==> [1/3] @cloudflare/next-on-pages でビルド"
npx @cloudflare/next-on-pages

echo "==> [2/3] wrangler でデプロイ"
npx wrangler pages deploy .vercel/output/static --project-name=dream-gate

echo "==> [3/3] 完了。Cloudflare Pages 上で動作確認してください。"
