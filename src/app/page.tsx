import Link from 'next/link';
import {
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Briefcase,
  Building2,
  Mic2,
  Award,
  Search,
  CheckCircle2,
  Crown,
} from 'lucide-react';
import Nav from '@/components/Nav';

export default function HomePage() {
  return (
    <>
      <Nav />
      <main>
        {/* Hero */}
        <section
          className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-accent-400/10
                     dark:from-slate-900 dark:via-slate-950 dark:to-purple-950/30"
        >
          <div className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-30">
            <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-brand-300 blur-3xl dark:bg-brand-500/30" />
            <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-accent-400 blur-3xl dark:bg-accent-500/30" />
          </div>

          <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-28">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 mb-3 dark:text-brand-400">
              <Sparkles className="w-4 h-4" />
              マッチングを超えた「アイドル版 paiza」
            </p>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight text-slate-900 dark:text-white">
              スキルでつながる、
              <br />
              次世代アイドルマッチング
            </h1>
            <p className="mt-6 text-lg text-slate-600 max-w-2xl dark:text-slate-300">
              アイドル志望者と事務所を、安全かつ効率的に結びます。
              スキルの可視化・育成・案件機会を一体化した、
              アイドルの &quot;キャリアプラットフォーム&quot; です。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup?role=ASPIRANT" className="btn-primary">
                <Mic2 className="w-4 h-4" />
                志望者として登録する
              </Link>
              <Link href="/signup?role=AGENCY" className="btn-secondary">
                <Building2 className="w-4 h-4" />
                事務所として登録する
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  Icon: Target,
                  title: '実力の公平評価',
                  desc: 'スキルを 0-100 で可視化',
                },
                {
                  Icon: ShieldCheck,
                  title: '安全性担保',
                  desc: '審査制で詐欺事務所ゼロ',
                },
                {
                  Icon: Search,
                  title: '即戦力発掘',
                  desc: '推薦エンジンで効率化',
                },
                {
                  Icon: Sparkles,
                  title: '継続的供給',
                  desc: 'スカウト + 案件で活躍機会',
                },
              ].map(({ Icon, title, desc }) => (
                <div key={title} className="card p-4">
                  <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400 mb-2" />
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {title}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 dark:text-slate-400">
                    {desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* For Aspirants */}
        <section className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Mic2 className="w-7 h-7 text-brand-600 dark:text-brand-400" />
            志望者の課題を解決します
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-6">
              <h3 className="font-bold text-lg mb-3 text-slate-800 dark:text-slate-100">
                これまでの課題
              </h3>
              <ul className="space-y-2 text-slate-600 text-sm list-disc pl-5 dark:text-slate-300">
                <li>自分に合う事務所が分からない</li>
                <li>詐欺・ブラック事務所のリスク</li>
                <li>歌・ダンス等のスキル証明が難しい</li>
                <li>オーディション情報が分散している</li>
              </ul>
            </div>
            <div className="card p-6 border-brand-200 bg-brand-50/50 dark:border-brand-500/30 dark:bg-brand-500/10">
              <h3 className="font-bold text-lg mb-3 text-brand-700 dark:text-brand-300 inline-flex items-center gap-2">
                <Award className="w-5 h-5" />
                DREAM GATE が提供する価値
              </h3>
              <ul className="space-y-2 text-slate-700 text-sm dark:text-slate-200">
                {[
                  'スキルの見える化と正当評価（スコア / ランク）',
                  '審査制で安全な事務所のみ掲載',
                  '案件・オーディションへ直接応募',
                  '自分に合う事務所からのスカウト',
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 mt-0.5 shrink-0" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* For Agencies */}
        <section className="bg-slate-100 dark:bg-slate-900/60">
          <div className="max-w-6xl mx-auto px-4 py-16">
            <h2 className="text-2xl md:text-3xl font-bold mb-8 text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Building2 className="w-7 h-7 text-accent-600 dark:text-accent-400" />
              事務所の課題を解決します
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-bold text-lg mb-3 text-slate-800 dark:text-slate-100">
                  これまでの課題
                </h3>
                <ul className="space-y-2 text-slate-600 text-sm list-disc pl-5 dark:text-slate-300">
                  <li>原石の発見が非効率（SNS頼り）</li>
                  <li>スクリーニングコストが高い</li>
                  <li>継続的な人材確保が難しい</li>
                  <li>即戦力人材が常に不足している</li>
                </ul>
              </div>
              <div className="card p-6 border-accent-400/40 bg-accent-400/10 dark:border-accent-500/30 dark:bg-accent-500/10">
                <h3 className="font-bold text-lg mb-3 text-accent-600 dark:text-accent-400 inline-flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  DREAM GATE が提供する価値
                </h3>
                <ul className="space-y-2 text-slate-700 text-sm dark:text-slate-200">
                  {[
                    'スキルスコアで一次スクリーニング不要',
                    'マッチ度の高い人材を自動推薦',
                    '志望者プールから常時スカウト可能',
                    '案件公開 + サブスクで柔軟な集客',
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-accent-600 dark:text-accent-400 mt-0.5 shrink-0" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center text-slate-900 dark:text-white">
            事務所向け料金プラン
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Free',
                price: '¥0',
                features: ['案件 1件まで', 'スカウト 月5通'],
              },
              {
                name: 'Basic',
                price: '¥9,800/月',
                highlight: true,
                features: ['案件 10件', 'スカウト 月100通', 'マッチング推薦'],
              },
              {
                name: 'Pro',
                price: '¥29,800/月',
                features: [
                  '案件無制限',
                  'スカウト無制限',
                  '優先表示',
                  '専任サポート',
                ],
              },
            ].map((p) => (
              <div
                key={p.name}
                className={`card p-6 ${
                  p.highlight
                    ? 'border-brand-500 ring-2 ring-brand-200 dark:ring-brand-500/30'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-xl text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    {p.highlight && (
                      <Crown className="w-5 h-5 text-brand-500" />
                    )}
                    {p.name}
                  </h3>
                  {p.highlight && (
                    <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                      おすすめ
                    </span>
                  )}
                </div>
                <div className="text-2xl font-bold mb-4 text-slate-900 dark:text-white">
                  {p.price}
                </div>
                <ul className="text-sm text-slate-600 dark:text-slate-300 space-y-1.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <footer className="bg-slate-900 text-slate-300 py-8 dark:bg-black dark:text-slate-400 border-t border-slate-800">
          <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-gradient-to-br from-brand-500 to-accent-500 text-white">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              © 2026 DREAM GATE Project Team
            </div>
            <div className="flex gap-4">
              <Link href="/jobs" className="hover:text-white inline-flex items-center gap-1">
                <Briefcase className="w-4 h-4" />案件
              </Link>
              <Link href="/aspirants" className="hover:text-white inline-flex items-center gap-1">
                <Users className="w-4 h-4" />志望者
              </Link>
              <Link href="/agencies" className="hover:text-white inline-flex items-center gap-1">
                <Building2 className="w-4 h-4" />事務所
              </Link>
              <Link href="/docs" className="hover:text-white">ドキュメント</Link>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
