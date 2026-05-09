# DREAM GATE

> マッチングを超えた「アイドル版 paiza」
> アイドル志望者 × 事務所 マッチング & キャリアプラットフォーム

スキルでつながる次世代アイドルマッチングサービスの **MVP 実装**。

- 🎤 志望者: 自分のスキルをスコア化、案件応募・スカウト受信
- 🏢 事務所: 審査制で信頼性担保、推薦エンジンで即戦力発掘
- 💳 サブスク + 案件特集 + スカウトクレジットの 3 系統課金

---

## 機能ハイライト

| 機能 | 説明 |
|---|---|
| ロール認証 | `ASPIRANT` / `AGENCY` / `ADMIN` を JWT + HTTP-Only Cookie で分離 |
| スキル評価 | 自己申告 + 第三者評価をベイズ的に混合し finalScore を算出 |
| ランクシステム | totalScore (0-1000) → S/A/B/C/D の 5 段階 |
| マッチング | 案件↔志望者の適合度を 5 軸 100 点で算出 + 推薦理由を提示 |
| スカウト | 事務所→志望者のダイレクトオファー、有効期限付き |
| 決済 | Stripe Checkout (サブスク / ワンタイム) + Webhook 同期 |
| 信頼性 | 審査制 + Trust Score でブラック事務所を排除 |

## 技術スタック

| 層 | 技術 |
|---|---|
| フレームワーク | Next.js 14 (App Router) + React 18 + TypeScript 5 |
| スタイル | TailwindCSS 3 |
| DB | Prisma 5 + SQLite (本番は PostgreSQL 15 を想定) |
| 認証 | jose (JWT) + bcryptjs |
| 決済 | Stripe SDK + Webhook 署名検証 |
| バリデーション | Zod |

> 企画書では Next.js 16.x が指定されていましたが、サンドボックスの Node.js 20.19 では Next.js 16 (Node 20.20+ 必須) が動作しないため Next.js 14 で実装しています。本番 EC2 (Node 20.20) では `next@^16` への昇格は package.json のバージョン書き換え + `npm install` のみで完了します。

## クイックスタート

```bash
cd /home/user/webapp
npm install                 # 依存をインストール (済)
npx prisma db push          # スキーマを SQLite に反映 (済)
npx tsx prisma/seed.ts      # サンプルデータ投入 (済)
npm run dev                 # http://localhost:3000
```

### サンプルログイン

| ロール | Email | Password |
|---|---|---|
| 運営 | `admin@dreamgate.jp` | `Passw0rd!` |
| 事務所 (PRO 審査済) | `agency1@dreamgate.jp` | `Passw0rd!` |
| 事務所 (BASIC 審査済) | `agency2@dreamgate.jp` | `Passw0rd!` |
| 事務所 (FREE 審査中) | `agency3@dreamgate.jp` | `Passw0rd!` |
| 志望者 | `みお@example.com` ほか 9 名 | `Passw0rd!` |

## ディレクトリ構成

```
/home/user/webapp
├── prisma/
│   ├── schema.prisma          # 11 テーブル定義
│   └── seed.ts                # サンプルデータ投入
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── page.tsx           # ランディングページ
│   │   ├── login / signup     # 認証 UI
│   │   ├── dashboard          # 志望者ダッシュボード
│   │   ├── agency             # 事務所ダッシュボード
│   │   ├── jobs               # 案件一覧 + 詳細 + 応募
│   │   ├── aspirants          # 志望者一覧
│   │   ├── agencies           # 事務所一覧
│   │   ├── billing            # 決済成功/キャンセル
│   │   ├── docs               # オンラインドキュメント
│   │   └── api/               # JSON API
│   │       ├── auth/          # signup/login/logout/me
│   │       ├── skills/        # スキル登録 + 評価
│   │       ├── jobs/          # 案件 CRUD
│   │       ├── applications/  # 応募
│   │       ├── scouts/        # スカウト
│   │       ├── recommend/     # 推薦エンジン
│   │       └── billing/       # Stripe Checkout + Webhook
│   ├── components/
│   ├── lib/
│   │   ├── prisma.ts          # Prisma クライアント
│   │   ├── api.ts             # API ヘルパー (ok/fail/handleError)
│   │   ├── validation.ts      # Zod スキーマ集
│   │   ├── auth/              # JWT + bcrypt + session
│   │   ├── skill/scoring.ts   # スキル評価アルゴリズム
│   │   ├── matching/          # マッチング・推薦エンジン
│   │   └── stripe/            # Checkout + Webhook
│   └── types/
├── docs/
│   ├── ER_DIAGRAM.md          # ER 図 (Mermaid)
│   ├── SKILL_ALGORITHM.md     # スキル評価仕様
│   ├── MATCHING_ALGORITHM.md  # マッチング仕様
│   └── BILLING.md             # 決済仕様
├── .env / .env.example
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

## データベース ER 図 (要約)

```
User ──1:1── AspirantProfile ──< AspirantSkill >── SkillCategory
   │             │   │                                   ▲
   │             │   ├──< SkillEvaluation >──────────────┘
   │             │   ├──< Application >── Job
   │             │   └──< Scout >─────────┴── AgencyProfile
   └──1:1── AgencyProfile ──< Job >── Application / Scout
                  │
                  ├──< Payment >  (Stripe)
                  └──< AgencyReview >
```

詳細: [docs/ER_DIAGRAM.md](docs/ER_DIAGRAM.md)

## スキル評価ロジック (要約)

```
selfScore (自己申告)
   │
   ├─→ 評価ゼロ: finalScore = selfScore × 0.5    # ペナルティ
   │
   └─→ 評価あり:
         confidence    = 1 - exp(-n / 5)
         verifiedScore = Σ(score × source重み) / Σ重み  (IQR 外れ値除外)
         finalScore    = (1-confidence) × (selfScore × 0.5)
                       + confidence × verifiedScore

totalScore = Σ(finalScore × カテゴリ重み) / Σカテゴリ重み × 10  (0-1000)
rank ∈ {S(850+) | A(700+) | B(550+) | C(350+) | D(0+)}
```

詳細: [docs/SKILL_ALGORITHM.md](docs/SKILL_ALGORITHM.md)

## マッチングスコア (要約)

```
match.total (0-100) =
   skillFit (0-50)       # 要件スキル達成率
 + attributeFit (0-20)   # 年齢/性別/エリア/ジャンル
 + rankFit (0-15)        # minRank との差分（オーバースペック減点）
 + trustBonus (0-10)     # 事務所 trustScore
 + intentBonus (0-5)     # isOpenToScout
```

詳細: [docs/MATCHING_ALGORITHM.md](docs/MATCHING_ALGORITHM.md)

## 決済フロー (要約)

```
Agency UI → POST /api/billing/checkout
         → Stripe Checkout Session 作成 + Payment(PENDING) 保存
         → Stripe Hosted Checkout
         → POST /api/billing/webhook (checkout.session.completed)
         → Payment(SUCCEEDED) + AgencyProfile.subscriptionPlan 更新
```

詳細: [docs/BILLING.md](docs/BILLING.md)

## API 一覧

### 認証
- `POST /api/auth/signup`   新規登録 (志望者 / 事務所)
- `POST /api/auth/login`    ログイン
- `POST /api/auth/logout`   ログアウト
- `GET  /api/auth/me`       自分の情報

### スキル
- `GET  /api/skills`            カテゴリ + 自分のスキル一覧
- `POST /api/skills`            自己申告スコアの登録/更新 → 自動再計算
- `POST /api/skills/evaluate`   第三者評価の付与（事務所/運営）

### 案件
- `GET    /api/jobs`            公開案件検索
- `POST   /api/jobs`            案件作成（事務所）
- `GET    /api/jobs/:id`        案件詳細
- `PATCH  /api/jobs/:id`        案件更新
- `DELETE /api/jobs/:id`        案件削除

### 応募・スカウト
- `GET  /api/applications`  応募一覧
- `POST /api/applications`  応募（志望者）
- `GET  /api/scouts`        スカウト一覧
- `POST /api/scouts`        スカウト送信（事務所）

### 推薦
- `GET /api/recommend/jobs`         志望者向けおすすめ案件
- `GET /api/recommend/aspirants`    事務所向けスカウト候補

### 決済
- `POST /api/billing/checkout`  Stripe Checkout Session 作成
- `POST /api/billing/webhook`   Stripe Webhook 受信

## v2 追加機能 (Production Ready)

| 機能 | エンドポイント / UI | 概要 |
|---|---|---|
| 💬 メッセージング | `/messages`, `/api/messages` | 応募/スカウトのスレッド + 既読管理 + 8 秒ポーリング |
| 🔔 通知 | `/notifications`, `/api/notifications`, `<NotificationBell>` | 未読バッジ + ドロップダウン + 30 秒ポーリング |
| ⬆️ S3 アップロード | `/api/uploads/{presign,complete}`, `<UploadButton>` | 直 PUT presign → CDN 配信 (DEMO mode 対応) |
| 🛡️ Super Admin | `/admin/*` | 事務所審査 / Trust Score 調整 / ユーザー停止 / 監査ログ |
| 🤖 AI 自動採点 | `/api/ai/evaluate`, `lib/ai/evaluator.ts` | GPT-4o で動画/音声採点 → SkillEvaluation 自動連携 |
| 🧪 テスト | `vitest` + `@playwright/test` | 39 unit / 9 e2e |
| ☁️ Cloudflare Pages | `wrangler.toml`, `prisma/d1/` | D1 / Hyperdrive / R2 対応スクリプト |
| 🐘 PostgreSQL 移行 | `scripts/migrate-to-postgres.sh` | SQLite → JSON dump → RDS Postgres 投入 |

### 追加 API 一覧

```
POST   /api/messages              スレッドにメッセージ送信
GET    /api/messages              スレッド一覧 / 個別取得 + 既読化
GET    /api/notifications         通知一覧 + 未読数
POST   /api/notifications         既読化 (ids[] | all)
POST   /api/uploads/presign       S3 PUT presign URL 発行
POST   /api/uploads/complete      Asset を READY に
POST   /api/ai/evaluate           AI 採点ジョブ実行
GET    /api/ai/evaluate           Asset の AI 評価履歴
POST   /api/admin/agencies/:id/verify       審査承認/却下/停止
POST   /api/admin/agencies/:id/trust-score  Trust Score 調整
POST   /api/admin/users/:id                 アカウント有効化/停止
```

## 本番デプロイ

### A. AWS EC2 + RDS PostgreSQL

```bash
# 0. RDS Postgres 構築 (docs/deploy/EC2_DEPLOYMENT.md)
# 1. EC2 セットアップ (Amazon Linux 2023)
bash deploy/ec2/setup.sh
# 2. SQLite → PG データ移行
DATABASE_URL=postgresql://... npm run migrate:pg
# 3. Let's Encrypt SSL
sudo certbot --nginx -d dreamvision.space
```

詳細: [docs/deploy/EC2_DEPLOYMENT.md](docs/deploy/EC2_DEPLOYMENT.md)

### B. Cloudflare Pages + D1 / Hyperdrive

```bash
npm i -D wrangler @cloudflare/next-on-pages
npx wrangler login
npx wrangler d1 create dreamgate    # database_id を wrangler.toml に
bash prisma/d1/sync.sh              # D1 schema 生成
bash deploy/cloudflare/deploy.sh    # ビルド & デプロイ
```

詳細: [docs/deploy/CLOUDFLARE.md](docs/deploy/CLOUDFLARE.md)

## テスト

```bash
npm run test              # vitest (39 unit tests)
npm run test:e2e:install  # 初回のみ
npm run test:e2e          # playwright (9 e2e tests)
```

| 種別 | ファイル | カバレッジ |
|---|---|---|
| unit | `tests/unit/scoring.test.ts` | rank/score/IQR/confidence |
| unit | `tests/unit/matching.test.ts` | 5 軸スコア + reasons |
| unit | `tests/unit/validation.test.ts` | Zod スキーマ全種 |
| e2e  | `tests/e2e/auth.spec.ts` | LP / login / signup |
| e2e  | `tests/e2e/aspirant-flow.spec.ts` | skills/jobs/messages/notifications |
| e2e  | `tests/e2e/agency-flow.spec.ts` | agency dashboard / billing |

## 環境変数

`.env.example` および `deploy/ec2/.env.production.example` を参照。

| Key | 必須 | 用途 |
|---|---|---|
| `DATABASE_URL` | ✓ | SQLite or Postgres |
| `JWT_SECRET` | ✓ | 認証 |
| `STRIPE_SECRET_KEY` |  | 課金 (省略時は demo) |
| `STRIPE_WEBHOOK_SECRET` |  | Webhook |
| `OPENAI_API_KEY` |  | AI 採点 (省略時は demo) |
| `AWS_S3_BUCKET` |  | アップロード (省略時は demo) |
| `AWS_CLOUDFRONT_DOMAIN` |  | 配信 |

## ライセンス

MIT (デモ目的)
