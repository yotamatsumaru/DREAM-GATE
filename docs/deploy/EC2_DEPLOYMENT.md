# DREAM GATE - AWS EC2 + RDS PostgreSQL デプロイ手順

## 構成図

```
                ┌──────────────┐
  Users ─HTTPS─▶│ CloudFront   │ (任意 / 静的アセット配信)
                └─────┬────────┘
                      │
                ┌─────▼────────┐
                │  ALB / EC2   │ (t3.small × 1〜)
                │  Nginx + PM2 │
                │  Next.js 14  │
                └─────┬────────┘
                      │
        ┌─────────────┼──────────────┬─────────────┐
        ▼             ▼              ▼             ▼
   RDS PG 15       S3 Bucket    MediaConvert     SES
   (Multi-AZ)    (動画/画像)    (HLS変換)      (メール)
```

## 0. 事前準備

| リソース | 推奨設定 |
|---|---|
| **VPC** | 既存 default VPC でも可 |
| **EC2** | Amazon Linux 2023, t3.small (2vCPU/2GiB), 30GiB gp3 |
| **RDS** | PostgreSQL 15.x, db.t4g.small, 20GiB gp3, Multi-AZ 推奨 |
| **S3** | `dreamgate-media-prod` (Private) + `dreamgate-public-prod` (CloudFront 経由公開) |
| **IAM** | EC2 用 InstanceRole に S3/SES/MediaConvert/RDS access を付与 |
| **Route53** | `dreamvision.space` を管理 |

## 1. RDS PostgreSQL 構築

```bash
# AWS CLI で
aws rds create-db-instance \
  --db-instance-identifier dreamgate-prod \
  --db-instance-class db.t4g.small \
  --engine postgres \
  --engine-version 15.6 \
  --allocated-storage 20 \
  --storage-type gp3 \
  --master-username dreamgate \
  --master-user-password 'CHANGE_ME' \
  --vpc-security-group-ids sg-xxxxx \
  --backup-retention-period 7 \
  --multi-az
```

エンドポイントを確認後、`DATABASE_URL` を組み立てる:
```
postgresql://dreamgate:CHANGE_ME@dreamgate-prod.cluster-xxxxx.ap-northeast-1.rds.amazonaws.com:5432/dreamgate?schema=public&sslmode=require
```

## 2. EC2 セットアップ

```bash
# SSH ログイン後
sudo dnf update -y
git clone https://github.com/your-org/dream-gate.git
cd dream-gate
git checkout genspark_ai_developer
bash deploy/ec2/setup.sh
```

`setup.sh` は以下を自動で行います:
1. Node.js 20.20 (nvm) 導入
2. PM2 + pnpm 導入
3. `npm ci` + `prisma generate` + `npm run build`
4. PM2 で `next start` をクラスタ起動
5. Nginx リバースプロキシ設定 (`/etc/nginx/conf.d/dreamgate.conf`)
6. systemd 連携で再起動時自動起動

## 3. データ移行 (SQLite → PG)

ローカル開発機 (もしくは EC2 上) で:

```bash
DATABASE_URL=postgresql://dreamgate:...@.../dreamgate \
  bash scripts/migrate-to-postgres.sh
```

スクリプトは:
1. `prisma/schema.prisma` を `prisma/postgresql/schema.prisma` (本番版) に差し替え
2. `prisma db push --accept-data-loss` で DDL 適用
3. `scripts/export-sqlite.mjs` で JSON ダンプ
4. `scripts/import-postgres.mjs` で PG に投入
5. 終了時 `trap` で SQLite 版 schema を復元

## 4. SSL (Let's Encrypt)

```bash
sudo dnf install -y certbot python3-certbot-nginx
sudo certbot --nginx -d dreamvision.space -d www.dreamvision.space
sudo systemctl enable certbot-renew.timer
```

## 5. 環境変数

`.env.production` を `deploy/ec2/.env.production.example` から複製し編集。
`JWT_SECRET` は `openssl rand -hex 64` で生成。

## 6. 監視

```bash
pm2 logs --nostream            # アプリログ
pm2 status                      # プロセス状態
sudo tail -f /var/log/nginx/access.log
sudo journalctl -u nginx -f
```

CloudWatch Agent を入れると EC2 メトリクスが取れる:
```bash
sudo dnf install -y amazon-cloudwatch-agent
```

## 7. デプロイ更新フロー

```bash
cd /home/ec2-user/dream-gate
git pull origin main
npm ci
npx prisma generate
# DB マイグレーションがある場合
npx prisma migrate deploy
npm run build
pm2 reload dreamgate-web
```

ゼロダウンタイム切り替えは PM2 cluster の `pm2 reload` を使用。

## 8. ロールバック

```bash
# 直前のリリースにタグ付けしておく
git tag -a release-$(date +%Y%m%d-%H%M) -m 'release'
# 障害時
git checkout release-YYYYMMDD-HHMM
npm ci && npm run build && pm2 reload dreamgate-web
```

## 9. コスト目安 (東京リージョン, 2026年初頭概算)

| 項目 | 月額 (USD) |
|---|---|
| EC2 t3.small × 1 | ~15 |
| RDS db.t4g.small Multi-AZ | ~50 |
| S3 100GB + 転送 | ~5 |
| CloudFront 100GB | ~10 |
| Route53 hosted zone | 0.5 |
| **合計** | **~80-100** |

## 10. トラブルシュート

| 症状 | 対処 |
|---|---|
| `Error: P1001 (DB unreachable)` | RDS の SG に EC2 SG からの 5432 を許可 |
| 502 Bad Gateway | `pm2 logs` で Next.js が起動しているか確認 |
| `prisma db push` で SSL エラー | `?sslmode=require` を URL に付与 |
| メモリ不足 (OOM) | swap 追加 or t3.medium にスケールアップ |
