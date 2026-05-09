import Link from 'next/link';
import Nav from '@/components/Nav';

export default function HomePage() {
  return (
    <>
      <Nav />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-accent-400/10">
          <div className="max-w-6xl mx-auto px-4 py-20 md:py-28">
            <p className="text-sm font-semibold text-brand-600 mb-3">
              マッチングを超えた「アイドル版 paiza」
            </p>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
              スキルでつながる、
              <br />
              次世代アイドルマッチング
            </h1>
            <p className="mt-6 text-lg text-slate-600 max-w-2xl">
              アイドル志望者と事務所を、安全かつ効率的に結びます。
              スキルの可視化・育成・案件機会を一体化した、
              アイドルの "キャリアプラットフォーム" です。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup?role=ASPIRANT" className="btn-primary">
                志望者として登録する
              </Link>
              <Link href="/signup?role=AGENCY" className="btn-secondary">
                事務所として登録する
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                ['実力の公平評価', 'スキルを 0-100 で可視化'],
                ['安全性担保', '審査制で詐欺事務所ゼロ'],
                ['即戦力発掘', '推薦エンジンで効率化'],
                ['継続的供給', 'スカウト + 案件で活躍機会'],
              ].map(([t, s]) => (
                <div key={t} className="card p-4">
                  <div className="text-sm font-bold text-brand-600">{t}</div>
                  <div className="text-xs text-slate-500 mt-1">{s}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* For Aspirants */}
        <section className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8">
            志望者の課題を解決します
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-6">
              <h3 className="font-bold text-lg mb-3 text-slate-800">
                これまでの課題
              </h3>
              <ul className="space-y-2 text-slate-600 text-sm list-disc pl-5">
                <li>自分に合う事務所が分からない</li>
                <li>詐欺・ブラック事務所のリスク</li>
                <li>歌・ダンス等のスキル証明が難しい</li>
                <li>オーディション情報が分散している</li>
              </ul>
            </div>
            <div className="card p-6 border-brand-200 bg-brand-50/50">
              <h3 className="font-bold text-lg mb-3 text-brand-700">
                DREAM GATE が提供する価値
              </h3>
              <ul className="space-y-2 text-slate-700 text-sm list-disc pl-5">
                <li>スキルの見える化と正当評価（スコア / ランク）</li>
                <li>審査制で安全な事務所のみ掲載</li>
                <li>案件・オーディションへ直接応募</li>
                <li>自分に合う事務所からのスカウト</li>
              </ul>
            </div>
          </div>
        </section>

        {/* For Agencies */}
        <section className="bg-slate-100">
          <div className="max-w-6xl mx-auto px-4 py-16">
            <h2 className="text-2xl md:text-3xl font-bold mb-8">
              事務所の課題を解決します
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-bold text-lg mb-3 text-slate-800">
                  これまでの課題
                </h3>
                <ul className="space-y-2 text-slate-600 text-sm list-disc pl-5">
                  <li>原石の発見が非効率（SNS頼り）</li>
                  <li>スクリーニングコストが高い</li>
                  <li>継続的な人材確保が難しい</li>
                  <li>即戦力人材が常に不足している</li>
                </ul>
              </div>
              <div className="card p-6 border-accent-400/40 bg-accent-400/10">
                <h3 className="font-bold text-lg mb-3 text-accent-600">
                  DREAM GATE が提供する価値
                </h3>
                <ul className="space-y-2 text-slate-700 text-sm list-disc pl-5">
                  <li>スキルスコアで一次スクリーニング不要</li>
                  <li>マッチ度の高い人材を自動推薦</li>
                  <li>志望者プールから常時スカウト可能</li>
                  <li>案件公開 + サブスクで柔軟な集客</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center">
            事務所向け料金プラン
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: 'Free', price: '¥0', features: ['案件 1件まで', 'スカウト 月5通'] },
              {
                name: 'Basic',
                price: '¥9,800/月',
                highlight: true,
                features: ['案件 10件', 'スカウト 月100通', 'マッチング推薦'],
              },
              {
                name: 'Pro',
                price: '¥29,800/月',
                features: ['案件無制限', 'スカウト無制限', '優先表示', '専任サポート'],
              },
            ].map((p) => (
              <div
                key={p.name}
                className={`card p-6 ${
                  p.highlight ? 'border-brand-500 ring-2 ring-brand-200' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-xl">{p.name}</h3>
                  {p.highlight && (
                    <span className="badge bg-brand-100 text-brand-700">
                      おすすめ
                    </span>
                  )}
                </div>
                <div className="text-2xl font-bold mb-4">{p.price}</div>
                <ul className="text-sm text-slate-600 space-y-1">
                  {p.features.map((f) => (
                    <li key={f}>✓ {f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <footer className="bg-slate-900 text-slate-300 py-8">
          <div className="max-w-6xl mx-auto px-4 flex flex-wrap justify-between text-sm">
            <div>© 2026 DREAM GATE Project Team</div>
            <div className="flex gap-4">
              <Link href="/jobs">案件</Link>
              <Link href="/aspirants">志望者</Link>
              <Link href="/agencies">事務所</Link>
              <Link href="/docs">ドキュメント</Link>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
