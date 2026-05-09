import Link from 'next/link';
import Nav from '@/components/Nav';

export default function MatchDocPage() {
  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <Link href="/docs" className="text-sm text-slate-500 hover:underline">
          ← ドキュメント一覧
        </Link>
        <h1 className="text-3xl font-bold mt-2 mb-6">
          マッチング / 推薦アルゴリズム
        </h1>

        <div className="card p-6 space-y-4 text-sm leading-relaxed">
          <p>
            志望者と案件の <b>適合度を 0-100 点で算出</b>する中核ロジック。
            応募・スカウト・おすすめ表示の全てで利用されます。
          </p>

          <h2 className="text-lg font-bold mt-4">スコア構成 (合計 100 点)</h2>
          <table className="w-full text-xs border">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 text-left">サブスコア</th>
                <th className="p-2 text-left">配点</th>
                <th className="p-2 text-left">内容</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['スキル適合度', '50', '要件スキル毎の達成率の平均'],
                ['属性適合度', '20', '年齢/性別/エリア/希望ジャンル'],
                ['ランク適合度', '15', '案件 minRank との差分（オーバースペック減点）'],
                ['信頼性ボーナス', '10', '事務所 trustScore 比例'],
                ['活動意欲ボーナス', '5', 'isOpenToScout でブースト'],
              ].map(([n, p, d]) => (
                <tr key={n} className="border-t">
                  <td className="p-2">{n}</td>
                  <td className="p-2 font-mono">{p}</td>
                  <td className="p-2 text-slate-600">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="text-lg font-bold mt-6">推薦エンジン</h2>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            <li>
              <b>志望者向け</b>: <code>GET /api/recommend/jobs</code> →
              公開中案件 200 件をスコアリングし上位 20 件返却
            </li>
            <li>
              <b>事務所向け</b>: <code>GET /api/recommend/aspirants?jobId=...</code> →
              公開志望者 totalScore 上位 500 件をスコアリングし上位 30 件返却
            </li>
          </ul>

          <h2 className="text-lg font-bold mt-6">説明性 (reasons)</h2>
          <p className="text-slate-700">
            ブラックボックス感を減らすため、各マッチに「人が読める理由」を付与:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
            <li>"要件スキルを高水準で満たしています"</li>
            <li>"属性条件 (年齢/性別/エリア) が完全一致"</li>
            <li>"求人最低ランク B を満たしています"</li>
            <li>"信頼度の高い事務所です"</li>
          </ul>

          <p className="text-xs text-slate-500 mt-6">
            詳細は <code>/docs/MATCHING_ALGORITHM.md</code> および{' '}
            <code>src/lib/matching/match.ts</code> を参照。
          </p>
        </div>
      </main>
    </>
  );
}
