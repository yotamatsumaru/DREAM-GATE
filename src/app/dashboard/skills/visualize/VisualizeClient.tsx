'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Scale,
  RefreshCw,
  Trophy,
  Activity,
} from 'lucide-react';
import SkillRadarChart from '@/components/skill/SkillRadarChart';
import SkillDetailCard from '@/components/skill/SkillDetailCard';
import SkillTimeline, { TimelinePoint } from '@/components/skill/SkillTimeline';
import { RankBadge } from '@/components/RankBadge';

type Skill = {
  code: string;
  name: string;
  selfScore: number;
  verifiedScore: number;
  finalScore: number;
  weight: number;
  evaluationCount: number;
};

type Category = {
  code: string;
  name: string;
  description: string | null;
  weight: number;
};

type StatsResp = {
  profile: { rank: string; totalScore: number; rankUpdatedAt: string };
  skills: Skill[];
  categories: Category[];
  stats: {
    globalAverages: Record<string, number>;
    rankAverages: Record<string, number>;
    percentile: number;
    rankPercentile: number;
    strengthCodes: string[];
    weaknessCodes: string[];
    overclaimCodes: string[];
    balanceIndex: number;
    summary: string;
    trendByCode: Record<string, 'up' | 'down' | 'flat'>;
  };
  timeline: TimelinePoint[];
};

export default function VisualizeClient() {
  const [data, setData] = useState<StatsResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState<'NONE' | 'GLOBAL' | 'RANK'>(
    'GLOBAL',
  );

  async function load() {
    setLoading(true);
    try {
      const r = await fetch('/api/skills/stats', { cache: 'no-store' });
      const j = await r.json();
      if (j.ok) setData(j.data);
      else setErr(j.error || 'failed');
    } catch (e: any) {
      setErr(e.message ?? 'failed');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="py-12 text-center text-slate-500 dark:text-slate-400">
        読み込み中...
      </div>
    );
  }
  if (err || !data) {
    return (
      <div className="py-12 text-center text-red-500 dark:text-red-400">
        {err ?? 'データを取得できませんでした'}
      </div>
    );
  }

  const codeToName: Record<string, string> = Object.fromEntries(
    data.categories.map((c) => [c.code, c.name]),
  );

  const radarData = data.categories.map((c) => {
    const s = data.skills.find((x) => x.code === c.code);
    return { label: c.name, value: s?.finalScore ?? 0, code: c.code };
  });
  const compareData =
    compareMode === 'GLOBAL'
      ? data.categories.map((c) => ({
          label: c.name,
          value: data.stats.globalAverages[c.code] ?? 0,
          code: c.code,
        }))
      : compareMode === 'RANK'
        ? data.categories.map((c) => ({
            label: c.name,
            value: data.stats.rankAverages[c.code] ?? 0,
            code: c.code,
          }))
        : undefined;

  const summaryLines = data.stats.summary.split('\n').filter(Boolean);

  return (
    <div className="space-y-6">
      {/* ヘッダ */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-brand-500" />
            スキル可視化
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            あなたの実力を多角的にグラフ化し、強み・伸びしろを把握できます。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="btn-secondary !py-1.5 !px-3 text-sm"
            disabled={loading}
            aria-label="再読み込み"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            />
            更新
          </button>
          <Link
            href="/dashboard/skills"
            className="btn-secondary !py-1.5 !px-3 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            編集に戻る
          </Link>
        </div>
      </div>

      {/* サマリー: ランク + パーセンタイル + バランス */}
      <section className="grid md:grid-cols-4 gap-4">
        <div className="card p-5 md:col-span-2 bg-gradient-to-br from-brand-50 to-accent-400/10 dark:from-brand-500/10 dark:to-accent-500/10 border-brand-200 dark:border-brand-500/30">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              総合評価
            </span>
            <RankBadge rank={data.profile.rank} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-5xl font-extrabold text-brand-700 dark:text-brand-300 tabular-nums">
              {data.profile.totalScore}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              / 1000
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            最終更新:{' '}
            {new Date(data.profile.rankUpdatedAt).toLocaleString('ja-JP')}
          </p>
        </div>

        <StatTile
          icon={<Trophy className="w-4 h-4" />}
          label="全体パーセンタイル"
          value={`上位 ${100 - data.stats.percentile}%`}
          sub={`同ランク内: 上位 ${100 - data.stats.rankPercentile}%`}
          color="emerald"
        />
        <StatTile
          icon={<Scale className="w-4 h-4" />}
          label="バランス指数"
          value={`${data.stats.balanceIndex} / 100`}
          sub={
            data.stats.balanceIndex >= 75
              ? 'オールラウンド型'
              : data.stats.balanceIndex < 40
                ? '一芸特化型'
                : 'バランス型'
          }
          color="purple"
        />
      </section>

      {/* レーダーチャート + サマリー */}
      <section className="grid md:grid-cols-5 gap-6">
        <div className="card p-5 md:col-span-3">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-500" />
              スキルレーダー
            </h2>
            <div
              className="inline-flex rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 text-xs"
              role="tablist"
              aria-label="比較対象切替"
            >
              {(
                [
                  ['NONE', '比較なし'],
                  ['GLOBAL', '全体平均'],
                  ['RANK', `${data.profile.rank}ランク内`],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => setCompareMode(v)}
                  className={`px-3 py-1.5 transition-colors ${
                    compareMode === v
                      ? 'bg-brand-500 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                  role="tab"
                  aria-selected={compareMode === v}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-center">
            <SkillRadarChart
              data={radarData}
              compare={compareData}
              size={360}
              primaryLabel="あなた"
              compareLabel={
                compareMode === 'RANK'
                  ? `${data.profile.rank}ランク平均`
                  : '全体平均'
              }
            />
          </div>
        </div>

        {/* サマリーコメント + 強み・伸びしろ */}
        <div className="card p-5 md:col-span-2 space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand-500" />
              AI コーチコメント
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
              {summaryLines.map((line, i) => (
                <li key={i} className="leading-relaxed">
                  {line}
                </li>
              ))}
            </ul>
          </div>

          {data.stats.strengthCodes.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                強み
              </h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {data.stats.strengthCodes.map((c) => (
                  <span
                    key={c}
                    className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    {codeToName[c]}
                  </span>
                ))}
              </div>
            </div>
          )}
          {data.stats.weaknessCodes.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 rotate-180" />
                伸びしろ
              </h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {data.stats.weaknessCodes.map((c) => (
                  <span
                    key={c}
                    className="badge bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                  >
                    {codeToName[c]}
                  </span>
                ))}
              </div>
            </div>
          )}
          {data.stats.overclaimCodes.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-rose-700 dark:text-rose-400 inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                自己申告と検証スコアの乖離
              </h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {data.stats.overclaimCodes.map((c) => (
                  <span
                    key={c}
                    className="badge bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                  >
                    {codeToName[c]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* スキル詳細カード一覧 */}
      <section>
        <h2 className="text-lg font-bold mb-3 text-slate-900 dark:text-white">
          カテゴリ別 詳細
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.skills.map((s) => (
            <SkillDetailCard
              key={s.code}
              name={s.name}
              description={
                data.categories.find((c) => c.code === s.code)?.description
              }
              selfScore={s.selfScore}
              verifiedScore={s.verifiedScore}
              finalScore={s.finalScore}
              evaluationCount={s.evaluationCount}
              weight={s.weight}
              trend={data.stats.trendByCode[s.code] ?? 'flat'}
              isStrength={data.stats.strengthCodes.includes(s.code)}
              isWeakness={data.stats.weaknessCodes.includes(s.code)}
            />
          ))}
        </div>
      </section>

      {/* タイムライン */}
      <section>
        <SkillTimeline
          points={data.timeline}
          categories={data.categories.map((c) => ({
            code: c.code,
            name: c.name,
          }))}
        />
      </section>

      {/* CTA */}
      <section className="card p-5 bg-gradient-to-r from-brand-500 to-accent-500 text-white border-transparent">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-lg">スコアアップのコツ</h3>
            <p className="text-sm opacity-90 mt-1">
              証跡動画をアップロードすると AI が自動採点。評価件数が増えるほど信頼度が上がり、検証スコアが finalScore に強く反映されます。
            </p>
          </div>
          <Link
            href="/dashboard/skills"
            className="btn bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur"
          >
            証跡をアップロード
          </Link>
        </div>
      </section>
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  color: 'emerald' | 'purple' | 'brand';
}) {
  const palette = {
    emerald:
      'from-emerald-50 to-emerald-100/60 border-emerald-200 dark:from-emerald-500/10 dark:to-emerald-500/5 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    purple:
      'from-purple-50 to-purple-100/60 border-purple-200 dark:from-purple-500/10 dark:to-purple-500/5 dark:border-purple-500/30 text-purple-700 dark:text-purple-300',
    brand:
      'from-brand-50 to-brand-100/60 border-brand-200 dark:from-brand-500/10 dark:to-brand-500/5 dark:border-brand-500/30 text-brand-700 dark:text-brand-300',
  }[color];
  return (
    <div className={`card p-5 bg-gradient-to-br ${palette}`}>
      <div className="text-xs inline-flex items-center gap-1 opacity-80">
        {icon}
        {label}
      </div>
      <div className="text-2xl font-bold mt-1 tabular-nums">{value}</div>
      {sub && <div className="text-xs opacity-70 mt-0.5">{sub}</div>}
    </div>
  );
}
