# 決済 (Stripe) フロー

> 実装:
> - [`src/lib/stripe/client.ts`](../src/lib/stripe/client.ts)
> - [`src/lib/stripe/checkout.ts`](../src/lib/stripe/checkout.ts)
> - [`src/lib/stripe/webhook.ts`](../src/lib/stripe/webhook.ts)

## 課金モデル

| 種別 | type | 課金方式 | 想定価格 |
|---|---|---|---|
| 事務所サブスク (Basic) | `SUBSCRIPTION` | 月額定額 | ¥9,800 / 月 |
| 事務所サブスク (Pro)   | `SUBSCRIPTION` | 月額定額 | ¥29,800 / 月 |
| 案件特集掲載          | `JOB_FEATURE`  | ワンタイム | ¥5,000 / 7日 |
| スカウトクレジット    | `SCOUT_CREDIT` | ワンタイム | ¥500 / 通 |

## サブスクリプションフロー

```
[Agency UI] /agency/billing
    │ クリック
    ▼
POST /api/billing/checkout  { type: 'SUBSCRIPTION', plan: 'BASIC' }
    │
    ▼
createCheckoutSession()
  ├─ Stripe Customer 作成 / 取得 (agency.stripeCustomerId)
  ├─ Stripe Checkout Session 作成 (mode: 'subscription')
  └─ Payment レコードを PENDING で作成
    │
    ▼ session.url へリダイレクト
[Stripe Hosted Checkout]
    │ ユーザーが決済完了
    ▼
[redirect] /billing/success?session_id=...
    │
    │ (並行)
    ▼
POST /api/billing/webhook
  Event: checkout.session.completed
    │
    ▼
handleStripeEvent → onCheckoutCompleted
  ├─ Payment.status = SUCCEEDED, paidAt = now
  ├─ AgencyProfile.subscriptionPlan = 'BASIC'
  ├─ AgencyProfile.subscriptionStatus = 'ACTIVE'
  ├─ AgencyProfile.stripeSubscriptionId = sub_xxx
  └─ Notification 作成
```

## ハンドリングする Webhook イベント

| Event | 処理 |
|---|---|
| `checkout.session.completed` | 初回決済成功時。Payment と Agency を更新 |
| `invoice.paid`               | サブスク継続更新。Payment 履歴を追加 |
| `invoice.payment_failed`     | 失敗時。Agency.subscriptionStatus を `PAST_DUE` |
| `customer.subscription.updated` | プラン変更時。状態同期 |
| `customer.subscription.deleted` | 解約時。`FREE` に降格 |

## DB スキーマ連携

```
AgencyProfile
  ├─ stripeCustomerId       (1:1 Stripe Customer)
  ├─ stripeSubscriptionId   (1:1 Stripe Subscription)
  ├─ subscriptionPlan       FREE | BASIC | PRO
  ├─ subscriptionStatus     ACTIVE | INACTIVE | PAST_DUE | CANCELED
  └─ subscriptionEndsAt     period_end の同期コピー

Payment (履歴)
  ├─ stripeSessionId        (Checkout 由来)
  ├─ stripePaymentIntentId  (ワンタイム)
  ├─ stripeInvoiceId        (サブスク継続)
  ├─ status                 PENDING | SUCCEEDED | FAILED | REFUNDED
  └─ paidAt
```

## 開発・MVP デモ

`.env` の `STRIPE_SECRET_KEY` が `sk_test_dummy` のまま、または未設定の場合、
`POST /api/billing/checkout` は実際の Stripe を呼ばず、デモ用の成功画面 URL を返します。
これにより本番キー無しでも UI フローを通しでデモ可能です。

```ts
if (!process.env.STRIPE_SECRET_KEY ||
    process.env.STRIPE_SECRET_KEY === 'sk_test_dummy') {
  return ok({ url: '/billing/success?session_id=demo_...', demo: true });
}
```

## 本番デプロイ手順

1. Stripe Dashboard で Product / Price を作成
   - `price_xxxxx_basic_monthly`
   - `price_xxxxx_pro_monthly`
2. 環境変数を設定
   ```
   STRIPE_SECRET_KEY=sk_live_xxxxx
   STRIPE_WEBHOOK_SECRET=whsec_xxxxx
   STRIPE_PRICE_AGENCY_BASIC=price_xxxxx
   STRIPE_PRICE_AGENCY_PRO=price_xxxxx
   ```
3. Webhook エンドポイント登録
   - URL: `https://<your-domain>/api/billing/webhook`
   - Events: 上記 5 種を選択
4. 売上の確認: `Payment` テーブルを集計 or Stripe Dashboard

## セキュリティ

- Webhook は **必ず署名検証** (`verifyStripeSignature`)
- Customer ID と Agency の紐付けは DB で一意 (`stripeCustomerId @unique`)
- 重複イベント対策: Stripe イベント ID を AuditLog に保存して冪等性を担保 (将来実装)
