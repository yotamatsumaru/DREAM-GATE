#!/usr/bin/env bash
# =====================================================================
# prisma/schema.prisma を D1 用に変換 (driverAdapters を追加するだけ)
# =====================================================================
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

cat > prisma/d1/schema.prisma <<'EOF'
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

EOF

# 開発スキーマから generator/datasource ブロックを除いた残り (model 群) を append
awk '
  /^generator client/ { skip = 1 }
  /^datasource db/    { skip = 1 }
  skip == 1 && /^}/   { skip = 0; next }
  skip == 1           { next }
  { print }
' prisma/schema.prisma >> prisma/d1/schema.prisma

echo "==> prisma/d1/schema.prisma を生成しました"
