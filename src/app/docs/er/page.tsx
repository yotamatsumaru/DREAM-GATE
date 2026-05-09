import Link from 'next/link';
import Nav from '@/components/Nav';

export default function ErDocPage() {
  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <Link href="/docs" className="text-sm text-slate-500 hover:underline">
          ← ドキュメント一覧
        </Link>
        <h1 className="text-3xl font-bold mt-2 mb-6">データベース ER 図</h1>

        <div className="card p-6 space-y-4 text-sm leading-relaxed">
          <p>
            DREAM GATE は <b>11 テーブル</b> で構成。 中核は{' '}
            <code>User → AspirantProfile / AgencyProfile</code> の 1:1 と、
            スキル/案件/応募/スカウト/決済の 5 系統。
          </p>

          <h2 className="text-lg font-bold mt-4">主要テーブル</h2>
          <table className="w-full text-xs border">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 text-left">テーブル</th>
                <th className="p-2 text-left">役割</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['User', '認証 (email + passwordHash + role)'],
                ['AspirantProfile', '志望者の基本情報・ランク・公開設定'],
                ['AgencyProfile', '事務所の基本情報・審査・サブスク状態'],
                ['SkillCategory', 'スキルマスタ (VOCAL / DANCE / ACTING ...)'],
                ['AspirantSkill', '志望者×カテゴリのスコア (self/verified/final)'],
                ['SkillEvaluation', '評価員/AI/オーディションからの個別評価'],
                ['Job', '案件・オーディション情報'],
                ['Application', '志望者→案件の応募'],
                ['Scout', '事務所→志望者のスカウト'],
                ['Payment', 'Stripe 決済履歴'],
                ['AgencyReview', '事務所への口コミ (信頼性 trustScore の入力)'],
                ['Notification / Message / AuditLog / Session / Favorite', '補助テーブル'],
              ].map(([n, d]) => (
                <tr key={n} className="border-t">
                  <td className="p-2 font-mono">{n}</td>
                  <td className="p-2 text-slate-600">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="text-lg font-bold mt-6">設計のポイント</h2>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            <li>
              <b>スキルの 3 層モデル</b>: <code>selfScore</code>(自己申告) →{' '}
              <code>verifiedScore</code>(第三者集計) →{' '}
              <code>finalScore</code>(ベイズ的混合)
            </li>
            <li>
              <b>事務所信頼性</b>: <code>verificationStatus</code> (運営審査) と{' '}
              <code>trustScore</code> (口コミ集計) で詐欺事務所を排除
            </li>
            <li>
              <b>応募とスカウトの非対称性</b>:
              応募は志望者発、スカウトは事務所発。どちらも Message でスレッド化
            </li>
            <li>
              <b>決済の二系統</b>: サブスク (継続) + ワンタイム (案件特集 /
              スカウトクレジット)
            </li>
            <li>
              <b>SQLite → PostgreSQL 互換</b>: 本番 RDS PostgreSQL 15
              にそのまま移行可能。enum は String で表現
            </li>
          </ul>

          <p className="text-xs text-slate-500 mt-6">
            完全な ER 図 (Mermaid) は GitHub の{' '}
            <code>/docs/ER_DIAGRAM.md</code> を参照。
          </p>
        </div>
      </main>
    </>
  );
}
