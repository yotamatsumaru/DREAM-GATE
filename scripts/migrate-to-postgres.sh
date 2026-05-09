#!/usr/bin/env bash
# =====================================================================
# DREAM GATE - SQLite → PostgreSQL 移行スクリプト
# =====================================================================
# 1. 本番用 schema (prisma/postgresql/schema.prisma) を有効化
# 2. RDS PostgreSQL 上にスキーマを生成 (prisma migrate deploy)
# 3. SQLite から JSON でデータを export → PG に import
#
# 使い方:
#   DATABASE_URL=postgresql://user:pass@host:5432/dreamgate \
#     bash scripts/migrate-to-postgres.sh
# =====================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL is not set" >&2
  exit 1
fi

if [[ "$DATABASE_URL" != postgresql* ]]; then
  echo "ERROR: DATABASE_URL must be a postgresql:// URL" >&2
  exit 1
fi

echo "==> [1/5] バックアップ"
if [[ -f prisma/dev.db ]]; then
  cp prisma/dev.db "prisma/dev.db.bak.$(date +%Y%m%d-%H%M%S)"
  echo "    SQLite DB をバックアップしました"
fi

echo "==> [2/5] PostgreSQL 用 Prisma schema を有効化"
cp prisma/schema.prisma prisma/schema.sqlite.prisma.bak
cp prisma/postgresql/schema.prisma prisma/schema.prisma
trap 'cp prisma/schema.sqlite.prisma.bak prisma/schema.prisma; echo "  schema.prisma を SQLite 版に戻しました"' EXIT

echo "==> [3/5] PostgreSQL にスキーマを反映 (prisma db push)"
npx prisma generate
npx prisma db push --accept-data-loss

echo "==> [4/5] SQLite からデータを export (JSON)"
node scripts/export-sqlite.mjs > /tmp/dreamgate-dump.json
SIZE=$(wc -c < /tmp/dreamgate-dump.json)
echo "    /tmp/dreamgate-dump.json ($SIZE bytes)"

echo "==> [5/5] PostgreSQL へ import"
node scripts/import-postgres.mjs /tmp/dreamgate-dump.json

echo ""
echo "✓ 移行完了"
echo "  - 本番接続: $DATABASE_URL"
echo "  - 元の SQLite DB: prisma/dev.db.bak.*"
echo "  - schema.prisma は SQLite 版に戻されています。本番用に上書きしたい場合:"
echo "      cp prisma/postgresql/schema.prisma prisma/schema.prisma"
