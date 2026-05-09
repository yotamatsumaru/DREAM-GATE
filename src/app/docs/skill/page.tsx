import Link from 'next/link';
import Nav from '@/components/Nav';

export default function SkillDocPage() {
  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <Link href="/docs" className="text-sm text-slate-500 hover:underline">
          ← ドキュメント一覧
        </Link>
        <h1 className="text-3xl font-bold mt-2 mb-6">
          スキル評価アルゴリズム
        </h1>

        <div className="card p-6 space-y-4 text-sm leading-relaxed">
          <p>
            DREAM GATE のコアバリュー「<b>実力の公平評価</b>」を担うロジック。
            自己申告だけでは公平性が確保できないため、第三者評価で補正する
            <b>2 層スコアリング</b>を採用しています。
          </p>

          <h2 className="text-lg font-bold mt-4">3 つのスコア</h2>
          <table className="w-full text-xs border">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 text-left">名前</th>
                <th className="p-2 text-left">範囲</th>
                <th className="p-2 text-left">役割</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                <td className="p-2 font-mono">selfScore</td>
                <td className="p-2">0-100</td>
                <td className="p-2">本人の自己申告</td>
              </tr>
              <tr className="border-t">
                <td className="p-2 font-mono">verifiedScore</td>
                <td className="p-2">0-100</td>
                <td className="p-2">第三者評価の集計値（IQR 外れ値除外 + ソース重み）</td>
              </tr>
              <tr className="border-t">
                <td className="p-2 font-mono">finalScore</td>
                <td className="p-2">0-100</td>
                <td className="p-2">ベイズ的混合で算出される最終スコア</td>
              </tr>
            </tbody>
          </table>

          <h2 className="text-lg font-bold mt-6">ソース別重み</h2>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            <li>
              <code>AUDITION</code> (×1.5): 実オーディションは最も信頼度が高い
            </li>
            <li>
              <code>HUMAN</code> (×1.0): 評価員のレビュー
            </li>
            <li>
              <code>AI</code> (×0.6): AI 自動採点は参考程度
            </li>
          </ul>

          <h2 className="text-lg font-bold mt-6">finalScore の式</h2>
          <pre className="bg-slate-900 text-slate-100 p-4 rounded text-xs overflow-x-auto">
{`評価ゼロ:
  finalScore = selfScore × 0.5            // 自己申告ペナルティ

評価あり (n 件):
  confidence = 1 - exp(-n / 5)            // 件数による信頼度
  finalScore = (1 - confidence) × (selfScore × 0.5)
             + confidence × verifiedScore`}
          </pre>

          <h2 className="text-lg font-bold mt-6">ランク付与</h2>
          <p className="text-slate-700">
            カテゴリ重み付き平均で <code>totalScore</code> (0-1000) を算出し、
            S / A / B / C / D の 5 段階ランクを付与します。
          </p>
          <table className="w-full text-xs border mt-2">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 text-left">Rank</th>
                <th className="p-2 text-left">totalScore</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['S', '850 以上'],
                ['A', '700 - 849'],
                ['B', '550 - 699'],
                ['C', '350 - 549'],
                ['D', '0 - 349'],
              ].map(([r, s]) => (
                <tr key={r} className="border-t">
                  <td className="p-2 font-mono">{r}</td>
                  <td className="p-2">{s}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="text-xs text-slate-500 mt-6">
            詳細は <code>/docs/SKILL_ALGORITHM.md</code> および{' '}
            <code>src/lib/skill/scoring.ts</code> を参照。
          </p>
        </div>
      </main>
    </>
  );
}
