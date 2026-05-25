/**
 * SkillTimeline
 * --------------
 * SkillEvaluation を時系列で並べた折れ線 + 散布グラフ (純 SVG)。
 *  - X 軸: 時間 (古→新)
 *  - Y 軸: スコア (0-100)
 *  - ソース別に色分け (HUMAN / AI / AUDITION)
 *  - カテゴリでフィルタ可能
 */

'use client';

import { useState } from 'react';
import { Activity } from 'lucide-react';

type Source = 'HUMAN' | 'AI' | 'AUDITION';

export type TimelinePoint = {
  id: string;
  categoryCode: string;
  categoryName: string;
  score: number;
  source: Source;
  createdAt: string; // ISO
};

const SOURCE_STYLE: Record<
  Source,
  { color: string; label: string; dot: string }
> = {
  AUDITION: {
    color: 'text-amber-500 dark:text-amber-400',
    dot: 'fill-amber-500 dark:fill-amber-400',
    label: 'オーディション',
  },
  HUMAN: {
    color: 'text-brand-600 dark:text-brand-400',
    dot: 'fill-brand-600 dark:fill-brand-400',
    label: '評価員',
  },
  AI: {
    color: 'text-accent-600 dark:text-accent-400',
    dot: 'fill-accent-600 dark:fill-accent-400',
    label: 'AI',
  },
};

export default function SkillTimeline({
  points,
  categories,
}: {
  points: TimelinePoint[];
  categories: { code: string; name: string }[];
}) {
  const [filter, setFilter] = useState<string>('ALL');

  const filtered =
    filter === 'ALL' ? points : points.filter((p) => p.categoryCode === filter);

  const sorted = [...filtered].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const W = 720;
  const H = 220;
  const PAD_L = 32;
  const PAD_R = 16;
  const PAD_T = 16;
  const PAD_B = 28;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const xMin = sorted.length
    ? new Date(sorted[0].createdAt).getTime()
    : Date.now();
  const xMax = sorted.length
    ? new Date(sorted[sorted.length - 1].createdAt).getTime()
    : Date.now();
  const xSpan = Math.max(1, xMax - xMin);

  function xFor(iso: string) {
    if (sorted.length < 2) return PAD_L + innerW / 2;
    return PAD_L + ((new Date(iso).getTime() - xMin) / xSpan) * innerW;
  }
  function yFor(score: number) {
    return PAD_T + innerH - (Math.max(0, Math.min(100, score)) / 100) * innerH;
  }

  // Y グリッドラベル
  const yTicks = [0, 25, 50, 75, 100];

  // X 軸: 始点 / 終点 / 中央 を表示
  const xTickIsos = sorted.length
    ? sorted.length === 1
      ? [sorted[0].createdAt]
      : [
          sorted[0].createdAt,
          sorted[Math.floor(sorted.length / 2)].createdAt,
          sorted[sorted.length - 1].createdAt,
        ]
    : [];

  // 折れ線パス（同一日付付近で平均化）
  const path = sorted
    .map((p, i) => {
      const x = xFor(p.createdAt).toFixed(1);
      const y = yFor(p.score).toFixed(1);
      return `${i === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ');

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <h3 className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
          <Activity className="w-4 h-4 text-brand-500" />
          評価タイムライン
        </h3>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="input !py-1.5 !text-xs w-auto"
          aria-label="カテゴリで絞り込み"
        >
          <option value="ALL">すべてのカテゴリ</option>
          {categories.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {sorted.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
          まだ評価レコードがありません。<br />
          証跡をアップロードすると AI が自動採点します。
        </div>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto"
            role="img"
            aria-label="スキル評価のタイムライン"
          >
            {/* 横グリッド */}
            <g
              className="text-slate-200 dark:text-slate-700"
              stroke="currentColor"
              strokeWidth={1}
            >
              {yTicks.map((t) => (
                <line
                  key={t}
                  x1={PAD_L}
                  x2={W - PAD_R}
                  y1={yFor(t)}
                  y2={yFor(t)}
                  strokeDasharray={t === 0 || t === 100 ? '' : '2 3'}
                />
              ))}
            </g>
            {/* Y ラベル */}
            <g
              className="fill-slate-400 dark:fill-slate-500"
              fontSize={10}
              textAnchor="end"
            >
              {yTicks.map((t) => (
                <text key={t} x={PAD_L - 6} y={yFor(t) + 3}>
                  {t}
                </text>
              ))}
            </g>

            {/* 折れ線 */}
            {sorted.length > 1 && (
              <path
                d={path}
                fill="none"
                className="text-brand-400 dark:text-brand-500"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeOpacity={0.5}
                strokeLinejoin="round"
              />
            )}

            {/* ドット */}
            <g>
              {sorted.map((p) => {
                const s = SOURCE_STYLE[p.source];
                return (
                  <g key={p.id}>
                    <circle
                      cx={xFor(p.createdAt)}
                      cy={yFor(p.score)}
                      r={5}
                      className={s.dot}
                    />
                    <title>
                      {p.categoryName} / {p.score}点 / {s.label} /{' '}
                      {new Date(p.createdAt).toLocaleString('ja-JP')}
                    </title>
                  </g>
                );
              })}
            </g>

            {/* X ラベル */}
            <g
              className="fill-slate-400 dark:fill-slate-500"
              fontSize={10}
              textAnchor="middle"
            >
              {xTickIsos.map((iso, i) => (
                <text key={i} x={xFor(iso)} y={H - 8}>
                  {new Date(iso).toLocaleDateString('ja-JP', {
                    month: 'numeric',
                    day: 'numeric',
                  })}
                </text>
              ))}
            </g>
          </svg>

          {/* 凡例 */}
          <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
            {(['AUDITION', 'HUMAN', 'AI'] as Source[]).map((src) => (
              <span key={src} className="inline-flex items-center gap-1.5">
                <span
                  className={`inline-block w-2.5 h-2.5 rounded-full ${SOURCE_STYLE[src].color}`}
                  style={{ background: 'currentColor' }}
                />
                <span className="text-slate-600 dark:text-slate-300">
                  {SOURCE_STYLE[src].label}
                </span>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
