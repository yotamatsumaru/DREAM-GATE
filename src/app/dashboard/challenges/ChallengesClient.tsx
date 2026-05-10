'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, Loader2, Star, ArrowLeft, Filter } from 'lucide-react';

type Challenge = {
  id: string;
  categoryCode: string;
  title: string;
  description: string;
  difficulty: number;
  durationSec: number;
  mediaType: string;
};

const CATEGORY_NAMES: Record<string, string> = {
  VOCAL: '歌唱',
  DANCE: 'ダンス',
  ACTING: '演技',
  MC: 'トーク',
  VISUAL: 'ルックス',
  SNS: 'SNS',
};

export default function ChallengesClient() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [myAttempts, setMyAttempts] = useState<Record<string, number>>({});
  const [myBest, setMyBest] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');

  async function load() {
    setLoading(true);
    const res = await fetch('/api/challenges');
    const j = await res.json();
    if (j.ok) {
      setChallenges(j.data.challenges);
      setMyAttempts(j.data.myAttempts || {});
      setMyBest(j.data.myBestScores || {});
    }
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  const visible = filter === 'ALL' ? challenges : challenges.filter((c) => c.categoryCode === filter);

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
          <Trophy className="w-6 h-6 text-amber-500" />
          軸別チャレンジ
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          動画/音声/画像を提出するとAIが自動採点し、スキル評価に反映されます。
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-slate-500" />
        {['ALL', ...Object.keys(CATEGORY_NAMES)].map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`px-3 py-1 rounded-full text-xs ${
              filter === c
                ? 'bg-brand-500 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {c === 'ALL' ? '全て' : CATEGORY_NAMES[c]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-8 flex items-center justify-center text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          読み込み中
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {visible.map((c) => (
            <Link
              key={c.id}
              href={`/dashboard/challenges/${c.id}`}
              className="card p-4 hover:border-amber-300 hover:shadow"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {CATEGORY_NAMES[c.categoryCode] ?? c.categoryCode}
                </span>
                <span className="inline-flex items-center text-amber-500">
                  {Array.from({ length: c.difficulty }).map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-current" />
                  ))}
                </span>
              </div>
              <div className="font-bold text-slate-900 dark:text-white">{c.title}</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {c.description}
              </p>
              <div className="flex items-center justify-between mt-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {c.durationSec > 0 ? `${c.durationSec}秒` : '画像'}
                </span>
                {myBest[c.id] != null ? (
                  <span className="font-bold text-amber-600">
                    Best {myBest[c.id]} ({myAttempts[c.id]}回)
                  </span>
                ) : (
                  <span className="text-slate-400">未挑戦</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
