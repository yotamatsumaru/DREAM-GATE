import Link from 'next/link';
import Nav from '@/components/Nav';

export default function BillingDocPage() {
  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <Link href="/docs" className="text-sm text-slate-500 hover:underline">
          ← ドキュメント一覧
        </Link>
        <h1 className="text-3xl font-bold mt-2 mb-6">決済 (Stripe) フロー</h1>

        <div className="card p-6 space-y-4 text-sm leading-relaxed">
          <h2 className="text-lg font-bold">課金モデル</h2>
          <table className="w-full text-xs border">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 text-left">種別</th>
                <th className="p-2 text-left">type</th>
                <th className="p-2 text-left">課金方式</th>
                <th className="p-2 text-left">想定価格</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['事務所サブスク (Basic)', 'SUBSCRIPTION', '月額定額', '¥9,800/月'],
                ['事務所サブスク (Pro)', 'SUBSCRIPTION', '月額定額', '¥29,800/月'],
                ['案件特集掲載', 'JOB_FEATURE', 'ワンタイム', '¥5,000/7日'],
                ['スカウトクレジット', 'SCOUT_CREDIT', 'ワンタイム', '¥500/通'],
              ].map((row) => (
                <tr key={row[0]} className="border-t">
                  {row.map((c, i) => (
                    <td
                      key={i}
                      className={i === 1 ? 'p-2 font-mono' : 'p-2'}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="text-lg font-bold mt-6">決済フロー</h2>
          <pre className="bg-slate-900 text-slate-100 p-4 rounded text-xs overflow-x-auto">
{`[Agency UI] /agency/billing → POST /api/billing/checkout
            │
            ▼
createCheckoutSession()
  ├─ Stripe Customer 作成 / 取得
  ├─ Stripe Checkout Session 作成
  └─ Payment レコード PENDING 作成
            │
            ▼ session.url へリダイレクト
[Stripe Hosted Checkout] → 決済完了
            │
            ▼ /billing/success
            │ (並行)
            ▼
POST /api/billing/webhook
  Event: checkout.session.completed
            │
            ▼
onCheckoutCompleted()
  ├─ Payment.status = SUCCEEDED
  ├─ AgencyProfile.subscriptionPlan = 'BASIC'
  ├─ AgencyProfile.subscriptionStatus = 'ACTIVE'
  └─ Notification 作成`}
          </pre>

          <h2 className="text-lg font-bold mt-6">処理する Webhook イベント</h2>
          <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
            <li>
              <code>checkout.session.completed</code>: 初回決済成功時
            </li>
            <li>
              <code>invoice.paid</code>: サブスク継続更新（Payment 履歴追加）
            </li>
            <li>
              <code>invoice.payment_failed</code>: 支払失敗 →{' '}
              <code>PAST_DUE</code>
            </li>
            <li>
              <code>customer.subscription.updated/deleted</code>: 状態同期
            </li>
          </ul>

          <h2 className="text-lg font-bold mt-6">MVP デモ動作</h2>
          <p className="text-slate-700">
            <code>STRIPE_SECRET_KEY</code> が <code>sk_test_dummy</code> または
            未設定の場合、実際の Stripe を呼ばず{' '}
            <code>/billing/success?session_id=demo_...</code> へ即遷移します。
            これにより本番キー無しでも UI フローを通しでデモ可能です。
          </p>

          <p className="text-xs text-slate-500 mt-6">
            詳細は <code>/docs/BILLING.md</code> および{' '}
            <code>src/lib/stripe/</code> を参照。
          </p>
        </div>
      </main>
    </>
  );
}
