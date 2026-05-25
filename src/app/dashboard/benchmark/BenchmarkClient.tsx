'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, TrendingUp, Loader2 } from 'lucide-react';

type Row = {
  code: string;
  name: string;
  myScore: number;
  top10AllAvg: number;
  top10RankAvg: number;
  gapAll: number;
  gapRank: number;
  advice: string;
};

export default function BenchmarkClient() {
  const [rows, setRows] = useState<Row[]>([]);
  const [rank, setRank] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const r = await fetch('/api/benchmark');
      const j = await r.json();
      if (j.ok) {
        setRows(j.data.data);
        setRank(j.data.rank);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          ダッシュボードに戻る
        </Link>
        <h1 className="text-2xl font-bold mt-1 inline-flex items-center gap-2 text-slate-900 dark:text-white">
          <TrendingUp className="w-6 h-6 text-indigo-500" />
          ベンチマーク
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          同ランク（{rank || '—'}）と全体の上位10%との差分を匿名で比較。
        </p>
      </div>

      {loading ? (
        <div className="card p-8 flex items-center justify-center text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          集計中
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {rows.map((r) => (
            <div key={r.code} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-slate-900 dark:text-white">{r.name}</span>
                <span className="text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {r.myScore}
                </span>
              </div>

              {/* Comparison bars */}
              <div className="space-y-1">
                <BarRow label="自分" value={r.myScore} color="bg-indigo-500" />
                <BarRow
                  label={`同ランク上位10%`}
                  value={r.top10RankAvg}
                  color="bg-amber-400"
                />
                <BarRow
                  label="全体上位10%"
                  value={r.top10AllAvg}
                  color="bg-rose-400"
                />
              </div>

              <div className="mt-3 flex items-center gap-2 text-xs">
                <span
                  className={`badge ${
                    r.gapRank >= 0
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                  }`}
                >
                  vs 同ランク10%: {r.gapRank > 0 ? '+' : ''}
                  {r.gapRank}
                </span>
                <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  vs 全体10%: {r.gapAll > 0 ? '+' : ''}
                  {r.gapAll}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                {r.advice}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BarRow({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600 dark:text-slate-400">{label}</span>
        <span className="tabular-nums text-slate-700 dark:text-slate-300">{value}</span>
      </div>
      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`${color} h-full`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}
