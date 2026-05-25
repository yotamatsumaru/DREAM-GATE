/**
 * SkillRadarChart
 * ----------------
 * 純 SVG ベースのレーダーチャート。
 * - 軸数は data.length に応じて可変（典型: 6軸）
 * - 値は 0-100 を想定
 * - 比較系列 (compare) を半透明で重ね描画可能
 * - ダークモード対応（currentColor + Tailwind text-* クラス）
 */

type Datum = { label: string; value: number; code?: string };

export default function SkillRadarChart({
  data,
  compare,
  size = 320,
  primaryColorClass = 'text-brand-500',
  compareColorClass = 'text-slate-400 dark:text-slate-500',
  primaryLabel = 'あなた',
  compareLabel = '全体平均',
  showLegend = true,
}: {
  data: Datum[];
  compare?: Datum[];
  size?: number;
  primaryColorClass?: string;
  compareColorClass?: string;
  primaryLabel?: string;
  compareLabel?: string;
  showLegend?: boolean;
}) {
  const n = data.length;
  if (n < 3) {
    return (
      <div className="text-sm text-slate-500 dark:text-slate-400">
        レーダーチャートには 3 軸以上のデータが必要です
      </div>
    );
  }

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.38;
  const labelRadius = radius + 22;

  // 各軸の角度 (12時方向起点)
  const angles = data.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / n);

  function pointFor(values: number[]): string {
    return values
      .map((v, i) => {
        const r = (Math.max(0, Math.min(100, v)) / 100) * radius;
        const x = cx + r * Math.cos(angles[i]);
        const y = cy + r * Math.sin(angles[i]);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  // グリッドリング (20/40/60/80/100)
  const rings = [20, 40, 60, 80, 100];

  const primaryPoly = pointFor(data.map((d) => d.value));
  const comparePoly = compare ? pointFor(compare.map((d) => d.value)) : null;

  return (
    <div className="inline-flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        role="img"
        aria-label="スキルレーダーチャート"
        className="overflow-visible"
      >
        {/* グリッドリング */}
        <g className="text-slate-200 dark:text-slate-700" stroke="currentColor" fill="none">
          {rings.map((pct) => {
            const r = (pct / 100) * radius;
            const pts = angles
              .map((a) => {
                const x = cx + r * Math.cos(a);
                const y = cy + r * Math.sin(a);
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={pct}
                points={pts}
                strokeWidth={1}
                strokeDasharray={pct === 100 ? '' : '2 3'}
              />
            );
          })}
        </g>

        {/* 軸線 */}
        <g className="text-slate-300 dark:text-slate-700" stroke="currentColor">
          {angles.map((a, i) => {
            const x = cx + radius * Math.cos(a);
            const y = cy + radius * Math.sin(a);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={x.toFixed(1)}
                y2={y.toFixed(1)}
                strokeWidth={1}
              />
            );
          })}
        </g>

        {/* 中心ティック ラベル (50, 100) */}
        <g
          className="fill-slate-400 dark:fill-slate-500"
          fontSize={9}
          textAnchor="middle"
        >
          {[50, 100].map((pct) => {
            const r = (pct / 100) * radius;
            return (
              <text key={pct} x={cx + 4} y={cy - r + 3}>
                {pct}
              </text>
            );
          })}
        </g>

        {/* 比較ポリゴン (背面) */}
        {comparePoly && (
          <polygon
            points={comparePoly}
            className={compareColorClass}
            fill="currentColor"
            fillOpacity={0.18}
            stroke="currentColor"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
        )}

        {/* メインポリゴン */}
        <polygon
          points={primaryPoly}
          className={primaryColorClass}
          fill="currentColor"
          fillOpacity={0.28}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {/* メインの頂点ドット */}
        <g className={primaryColorClass} fill="currentColor">
          {data.map((d, i) => {
            const r = (Math.max(0, Math.min(100, d.value)) / 100) * radius;
            const x = cx + r * Math.cos(angles[i]);
            const y = cy + r * Math.sin(angles[i]);
            return (
              <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={3.5} />
            );
          })}
        </g>

        {/* 軸ラベル */}
        <g
          className="fill-slate-700 dark:fill-slate-200"
          fontSize={11}
          fontWeight={600}
        >
          {data.map((d, i) => {
            const a = angles[i];
            const x = cx + labelRadius * Math.cos(a);
            const y = cy + labelRadius * Math.sin(a);
            // 角度に応じてアンカーを切替
            const anchor =
              Math.abs(Math.cos(a)) < 0.2
                ? 'middle'
                : Math.cos(a) > 0
                  ? 'start'
                  : 'end';
            return (
              <text
                key={i}
                x={x.toFixed(1)}
                y={y.toFixed(1)}
                textAnchor={anchor}
                dominantBaseline="middle"
              >
                {d.label}
                <tspan
                  className="fill-brand-600 dark:fill-brand-400"
                  fontWeight={700}
                >
                  {' '}
                  {d.value}
                </tspan>
              </text>
            );
          })}
        </g>
      </svg>

      {showLegend && (
        <div className="mt-3 flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`inline-block w-3 h-3 rounded-sm ${primaryColorClass}`}
              style={{ background: 'currentColor', opacity: 0.7 }}
            />
            <span className="text-slate-700 dark:text-slate-200">
              {primaryLabel}
            </span>
          </span>
          {compare && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`inline-block w-3 h-3 rounded-sm ${compareColorClass}`}
                style={{
                  background:
                    'repeating-linear-gradient(45deg,currentColor,currentColor 2px,transparent 2px,transparent 4px)',
                  opacity: 0.6,
                }}
              />
              <span className="text-slate-500 dark:text-slate-400">
                {compareLabel}
              </span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
