# DREAM GATE - Cloudflare Pages デプロイ

## 概要

Cloudflare Pages + Pages Functions で Next.js App Router を実行する構成。
DB は次のいずれかを選択:

- **(A) Cloudflare D1** (SQLite 互換、開発・小規模本番向け) ← 推奨
- **(B) AWS RDS PostgreSQL + Cloudflare Hyperdrive** (大規模本番向け)
- **(C) Neon / Supabase Postgres + edge-compatible adapter**

## 必要なツール

```bash
npm i -D wrangler @cloudflare/next-on-pages
npx wrangler login
```

## (A) D1 を使う場合

### 1. D1 データベース作成

```bash
npx wrangler d1 create dreamgate
# 出力された database_id を wrangler.toml の `database_id` に貼り付け
```

### 2. スキーマ生成 + 投入

```bash
# prisma/schema.prisma を D1 用にコピー (driverAdapters 有効化)
bash prisma/d1/sync.sh

# DDL を SQL ファイルに生成
DATABASE_URL="file:./tmp.db" npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel prisma/d1/schema.prisma \
  --script > d1-init.sql

# D1 に投入
npx wrangler d1 execute dreamgate --file=./d1-init.sql --remote
```

### 3. Prisma Client (D1 driver adapter)

`src/lib/prisma.ts` を D1 環境で使う場合は driver adapter を有効化:

```ts
import { PrismaClient } from '@prisma/client';
import { PrismaD1 } from '@prisma/adapter-d1';

export function getPrisma(env: { DB: D1Database }) {
  const adapter = new PrismaD1(env.DB);
  return new PrismaClient({ adapter });
}
```

App Router からは `globalThis.process.env` ではなく Cloudflare の binding を使う形に書き換える。

### 4. デプロイ

```bash
bash deploy/cloudflare/deploy.sh
# = npx @cloudflare/next-on-pages
#   npx wrangler pages deploy .vercel/output/static --project-name=dream-gate
```

## (B) Hyperdrive + RDS PostgreSQL

```bash
npx wrangler hyperdrive create dreamgate-pg \
  --connection-string="postgresql://dreamgate:pass@host:5432/dreamgate"
```

`wrangler.toml` の `[[hyperdrive]]` を有効化し、Prisma を Postgres モードで使用:

- `prisma/postgresql/schema.prisma` を採用
- `@prisma/adapter-pg` + `pg` を導入

```ts
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

export function getPrisma(env: { DB_HYPERDRIVE: Hyperdrive }) {
  const pool = new Pool({ connectionString: env.DB_HYPERDRIVE.connectionString });
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}
```

## (C) Neon Serverless Postgres (シンプル)

```bash
npm i @neondatabase/serverless @prisma/adapter-neon
```

Neon の WebSocket Pool を使えば edge runtime からでも繋がる。

## 環境変数 (Cloudflare Dashboard)

`wrangler.toml` の `[vars]` か Dashboard → Settings → Environment Variables で:

| Key | 用途 |
|---|---|
| `JWT_SECRET` | Auth |
| `STRIPE_SECRET_KEY` | 決済 |
| `STRIPE_WEBHOOK_SECRET` | Webhook |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Frontend |
| `OPENAI_API_KEY` | AI 採点 |
| `AWS_S3_BUCKET` 系 | アップロード (R2 を使う場合は不要) |

## R2 (S3 代替)

`AWS_S3_BUCKET` の代わりに R2 を使うと出口課金 0 円。
`@aws-sdk/client-s3` のエンドポイントを R2 に向ける:

```ts
new S3Client({
  region: 'auto',
  endpoint: 'https://<account-id>.r2.cloudflarestorage.com',
  credentials: { accessKeyId, secretAccessKey },
});
```

`wrangler.toml` の `[[r2_buckets]]` も活用可能。

## 制約事項 / 注意点

- **Edge runtime 制限**: Node.js API の一部 (`fs`, `child_process` 等) は使えない。
  - `bcryptjs` は OK / `bcrypt` は NG (native binding) → 既に bcryptjs 採用済
  - Stripe の `constructEvent` は `stripe.webhooks.constructEventAsync` を使用
- **長時間処理**: AI 評価のような 30 秒超の処理は Pages Functions では切れる。
  Workers + Queues で非同期化するのがおすすめ。
- **ファイルサイズ**: バンドル合計 25MB 上限。Prisma client が大きい場合は
  `binaryTargets` を `wasm` か `linux-musl-openssl-3.0.x` に絞る。

## 動作確認

```bash
npx wrangler pages dev .vercel/output/static
```

ローカルで `http://localhost:8788` から確認できる。
