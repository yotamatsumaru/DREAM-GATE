'use client';
import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ArrowLeft, Crown } from 'lucide-react';

interface PlanInfo {
  code: 'FREE' | 'BASIC' | 'PRO';
  name: string;
  price: number;
  features: string[];
  highlight?: boolean;
}

const PLANS: PlanInfo[] = [
  {
    code: 'FREE',
    name: 'Free',
    price: 0,
    features: ['案件 1 件まで掲載', 'スカウト 月 5 通'],
  },
  {
    code: 'BASIC',
    name: 'Basic',
    price: 9800,
    features: ['案件 10 件', 'スカウト 月 100 通', 'マッチング推薦エンジン'],
    highlight: true,
  },
  {
    code: 'PRO',
    name: 'Pro',
    price: 29800,
    features: ['案件無制限', 'スカウト無制限', '優先表示', '専任サポート'],
  },
];

export default function BillingPage() {
  const [loading, setLoading] = useState<string | null>(null);

  async function subscribe(plan: 'BASIC' | 'PRO') {
    setLoading(plan);
    const res = await fetch('/api/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'SUBSCRIPTION', plan }),
    });
    const j = await res.json();
    setLoading(null);
    if (j.ok) {
      window.location.href = j.data.url;
    } else {
      alert('決済セッション作成に失敗: ' + j.error);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          プラン変更
        </h1>
        <Link href="/agency" className="btn-secondary">
          <ArrowLeft className="w-4 h-4" />
          戻る
        </Link>
      </div>
      <p className="text-slate-600 mb-6 text-sm dark:text-slate-400">
        ※ MVP デモ環境では Stripe テストキー未設定の場合、ダミー成功画面に遷移します。
      </p>

      <div className="grid md:grid-cols-3 gap-4">
        {PLANS.map((p) => (
          <div
            key={p.code}
            className={`card p-6 flex flex-col ${
              p.highlight
                ? 'border-brand-500 ring-2 ring-brand-200 dark:ring-brand-500/30'
                : ''
            }`}
          >
            <h3 className="text-xl font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              {p.highlight && <Crown className="w-5 h-5 text-brand-500" />}
              {p.name}
            </h3>
            <div className="text-3xl font-bold mt-2 text-slate-900 dark:text-white">
              ¥{p.price.toLocaleString()}
              <span className="text-sm text-slate-500 dark:text-slate-400">
                /月
              </span>
            </div>
            <ul className="text-sm text-slate-600 dark:text-slate-300 mt-4 space-y-1.5 flex-1">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 mt-0.5 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {p.code === 'FREE' ? (
              <button className="btn-secondary mt-6" disabled>
                現在プラン
              </button>
            ) : (
              <button
                className="btn-primary mt-6"
                onClick={() => subscribe(p.code as 'BASIC' | 'PRO')}
                disabled={loading === p.code}
              >
                {loading === p.code ? '処理中...' : 'このプランに加入'}
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
