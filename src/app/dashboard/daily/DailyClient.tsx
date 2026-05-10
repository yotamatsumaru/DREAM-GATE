'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Flame,
  Loader2,
  CheckCircle2,
  Award,
  Trophy,
} from 'lucide-react';

type Task = {
  id: string;
  categoryCode: string;
  title: string;
  description: string;
  taskType: string;
  durationSec: number;
};

type Streak = {
  currentStreak: number;
  bestStreak: number;
  totalDays: number;
  badgesJson: string;
};

const BADGE_LABELS: Record<string, { label: string; emoji: string }> = {
  STREAK_3: { label: '3日連続', emoji: '🔥' },
  STREAK_7: { label: '1週間達成', emoji: '⭐' },
  STREAK_14: { label: '2週間達成', emoji: '🌟' },
  STREAK_30: { label: '1ヶ月達成', emoji: '🏆' },
  STREAK_100: { label: '100日マスター', emoji: '👑' },
};

export default function DailyClient() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [todayDoneIds, setTodayDoneIds] = useState<Set<string>>(new Set());
  const [streak, setStreak] = useState<Streak | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, { score: number; feedback: string }>>({});

  async function load() {
    setLoading(true);
    const r = await fetch('/api/daily-tasks');
    const j = await r.json();
    if (j.ok) {
      setTasks(j.data.tasks);
      setTodayDoneIds(new Set((j.data.todayAttempts || []).map((a: any) => a.taskId)));
      setStreak(j.data.streak);
    }
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function complete(task: Task) {
    setSubmitting((p) => ({ ...p, [task.id]: true }));
    const r = await fetch('/api/daily-tasks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ taskId: task.id }),
    });
    const j = await r.json();
    if (j.ok) {
      setResults((p) => ({
        ...p,
        [task.id]: {
          score: j.data.attempt.score,
          feedback: j.data.aiFeedback,
        },
      }));
      setStreak({
        currentStreak: j.data.streak.currentStreak,
        bestStreak: j.data.streak.bestStreak,
        totalDays: streak?.totalDays ?? 0,
        badgesJson: JSON.stringify(j.data.streak.badges),
      });
      setTodayDoneIds((p) => new Set([...Array.from(p), task.id]));
    }
    setSubmitting((p) => ({ ...p, [task.id]: false }));
  }

  const badges: string[] = streak ? JSON.parse(streak.badgesJson || '[]') : [];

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
          <Flame className="w-6 h-6 text-orange-500" />
          デイリータスク
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          1日3分で終わる小さな試し。継続するほど評価精度が上がります。
        </p>
      </div>

      {/* Streak panel */}
      {streak && (
        <div className="card p-5 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/10 border-orange-200 dark:border-orange-800/50">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                現在のストリーク
              </div>
              <div className="text-3xl font-bold text-orange-600 inline-flex items-center gap-1">
                <Flame className="w-7 h-7" />
                {streak.currentStreak}
                <span className="text-sm font-normal text-slate-500">日</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">最長記録</div>
              <div className="text-3xl font-bold text-amber-600 inline-flex items-center gap-1">
                <Trophy className="w-7 h-7" />
                {streak.bestStreak}
                <span className="text-sm font-normal text-slate-500">日</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">通算挑戦日数</div>
              <div className="text-3xl font-bold text-slate-700 dark:text-slate-200">
                {streak.totalDays}
                <span className="text-sm font-normal text-slate-500"> 日</span>
              </div>
            </div>
          </div>
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {badges.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white dark:bg-slate-900 text-xs font-bold text-amber-700 dark:text-amber-300 shadow-sm"
                >
                  <Award className="w-3.5 h-3.5" />
                  {BADGE_LABELS[b]?.emoji} {BADGE_LABELS[b]?.label ?? b}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="card p-8 flex items-center justify-center text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          読み込み中
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {tasks.map((t) => {
            const done = todayDoneIds.has(t.id);
            const result = results[t.id];
            return (
              <div
                key={t.id}
                className={`card p-4 ${done ? 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50' : ''}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="badge bg-slate-100 dark:bg-slate-800">
                    {t.categoryCode}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t.durationSec > 0 ? `${t.durationSec}秒` : '画像1枚'}
                  </span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white">{t.title}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t.description}
                </p>

                {result && (
                  <div className="mt-2 p-2 rounded bg-white/70 dark:bg-slate-900/40 text-xs">
                    <div className="font-bold text-emerald-700 dark:text-emerald-300">
                      Score: {result.score}
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">{result.feedback}</div>
                  </div>
                )}

                <div className="mt-3">
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 text-sm font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      今日達成済み
                    </span>
                  ) : (
                    <button
                      onClick={() => complete(t)}
                      disabled={submitting[t.id]}
                      className="btn-primary !py-1.5 !px-3 text-sm"
                    >
                      {submitting[t.id] ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Flame className="w-4 h-4" />
                      )}
                      挑戦する
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
