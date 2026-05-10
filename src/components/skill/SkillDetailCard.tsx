/**
 * SkillDetailCard
 * ----------------
 * 単一スキルの詳細を可視化するカード。
 *  - 最終スコア (大きく表示)
 *  - 自己 / 検証 スコアの内訳バー
 *  - 信頼度ゲージ (評価件数に応じた confidence)
 *  - スコアからのバッジ (S/A/B/C/D 相当)
 *  - 強み・弱みインジケータ
 */

import { ChevronUp, ChevronDown, Minus, ShieldCheck, User2 } from 'lucide-react';

type Trend = 'up' | 'down' | 'flat';

export default function SkillDetailCard({
  name,
  description,
  selfScore,
  verifiedScore,
  finalScore,
  evaluationCount,
  weight,
  trend = 'flat',
  isStrength = false,
  isWeakness = false,
}: {
  name: string;
  description?: string | null;
  selfScore: number;
  verifiedScore: number;
  finalScore: number;
  evaluationCount: number;
  weight: number;
  trend?: Trend;
  isStrength?: boolean;
  isWeakness?: boolean;
}) {
  // 信頼度: 5件で 0.63, 10件で 0.86 となるロジスティック
  const confidence = 1 - Math.exp(-evaluationCount / 5);
  const confidencePct = Math.round(confidence * 100);

  const grade =
    finalScore >= 85
      ? 'S'
      : finalScore >= 70
        ? 'A'
        : finalScore >= 55
          ? 'B'
          : finalScore >= 35
            ? 'C'
            : 'D';

  const TrendIcon =
    trend === 'up' ? ChevronUp : trend === 'down' ? ChevronDown : Minus;
  const trendColor =
    trend === 'up'
      ? 'text-emerald-600 dark:text-emerald-400'
      : trend === 'down'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-slate-400 dark:text-slate-500';

  return (
    <div className="card p-5 relative overflow-hidden">
      {/* バッジ: 強み / 弱み */}
      {isStrength && (
        <span className="absolute top-3 right-3 badge bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          強み
        </span>
      )}
      {isWeakness && !isStrength && (
        <span className="absolute top-3 right-3 badge bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          伸びしろ
        </span>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white">{name}</h3>
          {description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* finalScore + grade */}
      <div className="mt-3 flex items-end gap-3">
        <div
          className={`rank-${grade} w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg`}
          aria-label={`Grade ${grade}`}
        >
          {grade}
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {finalScore}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            / 100
          </span>
          <TrendIcon className={`w-4 h-4 ${trendColor}`} aria-hidden />
        </div>
        <div className="ml-auto text-[11px] text-slate-500 dark:text-slate-400 text-right">
          重み <b className="text-slate-700 dark:text-slate-200">×{weight.toFixed(1)}</b>
          <br />
          評価 <b className="text-slate-700 dark:text-slate-200">{evaluationCount}件</b>
        </div>
      </div>

      {/* 自己 / 検証 内訳バー */}
      <div className="mt-4 space-y-2.5">
        <ScoreBar
          icon={<User2 className="w-3.5 h-3.5" />}
          label="自己申告"
          value={selfScore}
          colorClass="bg-slate-300 dark:bg-slate-600"
        />
        <ScoreBar
          icon={<ShieldCheck className="w-3.5 h-3.5" />}
          label="検証スコア"
          value={verifiedScore}
          colorClass="bg-gradient-to-r from-brand-400 to-accent-500 dark:from-brand-500 dark:to-accent-400"
          emphasized
        />
      </div>

      {/* 信頼度ゲージ */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
          <span>信頼度</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            {confidencePct}%
          </span>
        </div>
        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 dark:from-emerald-500 dark:to-emerald-400 transition-all"
            style={{ width: `${confidencePct}%` }}
          />
        </div>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
          評価件数が増えるほど信頼度が上がります
        </p>
      </div>
    </div>
  );
}

function ScoreBar({
  icon,
  label,
  value,
  colorClass,
  emphasized = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  colorClass: string;
  emphasized?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span
          className={`inline-flex items-center gap-1 ${
            emphasized
              ? 'text-slate-700 dark:text-slate-200 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {icon}
          {label}
        </span>
        <span
          className={`tabular-nums ${
            emphasized
              ? 'text-slate-900 dark:text-white font-bold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {value}
        </span>
      </div>
      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorClass} transition-all`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}
