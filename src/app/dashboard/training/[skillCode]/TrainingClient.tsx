'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Dumbbell,
  Loader2,
  Play,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';

type Session = {
  id: string;
  drillType: string;
  score: number | null;
  improvement: number | null;
  createdAt: string;
};

const DRILL_BY_CODE: Record<string, Array<{ type: string; label: string; description: string }>> = {
  VOCAL: [
    { type: 'PITCH_HOLD', label: 'ピッチホールド', description: '基音を10秒キープ' },
    { type: 'SCALE_REPS', label: 'スケール反復', description: 'ドレミファソを5往復' },
  ],
  DANCE: [
    { type: 'ISO_BASIC', label: 'アイソレーション基礎', description: '頭・胸・腰の独立運動' },
    { type: 'COUNT_8X3', label: '8カウントx3', description: '基本ステップ反復' },
  ],
  ACTING: [
    { type: 'EMOTION_SWITCH', label: '感情切替', description: '喜→怒→哀→楽 5秒ずつ' },
    { type: 'LINE_REPLACE', label: '台詞置換', description: '同じ台詞を3トーンで' },
  ],
  MC: [
    { type: 'TONGUE_TWISTER', label: '早口言葉', description: '5種を連続で' },
    { type: 'PITCH_30S', label: '30秒スピーチ', description: '話速・滑舌を採点' },
  ],
  VISUAL: [
    { type: 'LIGHTING_TEST', label: 'ライティングテスト', description: '逆光/順光の使い分け' },
    { type: 'POSE_VARIETY', label: 'ポーズ多様化', description: '5種の姿勢を撮影' },
  ],
  SNS: [
    { type: 'HOOK_3S', label: '3秒フック', description: '冒頭3秒の引き' },
    { type: 'TEMPLATE_15S', label: '15秒テンプレ', description: '起承転結を15秒で' },
  ],
};

export default function TrainingClient({ skillCode }: { skillCode: string }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [latestFeedback, setLatestFeedback] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const r = await fetch(`/api/training?category=${skillCode}`);
    const j = await r.json();
    if (j.ok) setSessions(j.data.sessions);
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, [skillCode]);

  const drills = DRILL_BY_CODE[skillCode] || [];

  async function start(type: string) {
    setSubmitting(type);
    setLatestFeedback(null);
    const r = await fetch('/api/training', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        categoryCode: skillCode,
        drillType: type,
        durationSec: 60,
      }),
    });
    const j = await r.json();
    if (j.ok) {
      setLatestFeedback(j.data.aiFeedback);
      await load();
    }
    setSubmitting(null);
  }

  // Build mini sparkline path
  const orderedScores = [...sessions]
    .filter((s) => s.score != null)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((s) => s.score!);
  const sparkW = 320;
  const sparkH = 80;
  const path = orderedScores.length
    ? orderedScores
        .map((s, i) => {
          const x = (i / Math.max(1, orderedScores.length - 1)) * sparkW;
          const y = sparkH - (s / 100) * sparkH;
          return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
        })
        .join(' ')
    : '';

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/training"
          className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          練習トップに戻る
        </Link>
        <h1 className="text-2xl font-bold mt-1 inline-flex items-center gap-2 text-slate-900 dark:text-white">
          <Dumbbell className="w-6 h-6 text-sky-500" />
          {skillCode} 練習
        </h1>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {drills.map((d) => (
          <div key={d.type} className="card p-4">
            <div className="font-bold text-slate-900 dark:text-white">{d.label}</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{d.description}</p>
            <button
              onClick={() => start(d.type)}
              disabled={submitting === d.type}
              className="btn-primary mt-3 !py-1.5 !px-3 text-sm"
            >
              {submitting === d.type ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              開始
            </button>
          </div>
        ))}
      </div>

      {latestFeedback && (
        <div className="card p-4 bg-sky-50 dark:bg-sky-900/10 border-sky-200 dark:border-sky-800/50">
          <div className="text-xs font-bold text-sky-700 dark:text-sky-300">AIコーチ</div>
          <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{latestFeedback}</p>
        </div>
      )}

      {/* Trend */}
      {orderedScores.length > 1 && (
        <div className="card p-5">
          <h2 className="font-bold mb-2 text-slate-900 dark:text-white">伸びグラフ</h2>
          <svg width={sparkW} height={sparkH} className="text-sky-500">
            <path d={path} stroke="currentColor" strokeWidth={2} fill="none" />
            {orderedScores.map((s, i) => {
              const x = (i / Math.max(1, orderedScores.length - 1)) * sparkW;
              const y = sparkH - (s / 100) * sparkH;
              return <circle key={i} cx={x} cy={y} r={3} fill="currentColor" />;
            })}
          </svg>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            最古 {orderedScores[0]} → 最新 {orderedScores[orderedScores.length - 1]}
          </div>
        </div>
      )}

      {!loading && sessions.length > 0 && (
        <div className="card p-5">
          <h2 className="font-bold mb-2 text-slate-900 dark:text-white">セッション履歴</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {sessions.slice(0, 20).map((s) => {
              const trend =
                s.improvement == null ? null : s.improvement > 0 ? 'up' : s.improvement < 0 ? 'down' : 'flat';
              return (
                <li key={s.id} className="py-2 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{s.drillType}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                      {new Date(s.createdAt).toLocaleString('ja-JP')}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2">
                    <span className="font-bold tabular-nums">{s.score}</span>
                    {trend === 'up' && (
                      <span className="text-emerald-600 inline-flex items-center text-xs">
                        <TrendingUp className="w-4 h-4" />+{s.improvement}
                      </span>
                    )}
                    {trend === 'down' && (
                      <span className="text-rose-600 inline-flex items-center text-xs">
                        <TrendingDown className="w-4 h-4" />
                        {s.improvement}
                      </span>
                    )}
                    {trend === 'flat' && (
                      <span className="text-slate-400 inline-flex items-center text-xs">
                        <Minus className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
