'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Users, Loader2, Send, CheckCircle2 } from 'lucide-react';

type Candidate = {
  id: string;
  challenge: { title: string; categoryCode: string; description: string };
  mediaUrl: string | null;
  mediaType: string;
  anonId: string;
};

const AXES: Array<['scoreVocal' | 'scoreDance' | 'scoreActing' | 'scoreMc' | 'scoreVisual' | 'scoreSns', string, string]> = [
  ['scoreVocal', 'VOCAL', '歌唱'],
  ['scoreDance', 'DANCE', 'ダンス'],
  ['scoreActing', 'ACTING', '演技'],
  ['scoreMc', 'MC', 'トーク'],
  ['scoreVisual', 'VISUAL', 'ルックス'],
  ['scoreSns', 'SNS', 'SNS'],
];

export default function PeerReviewsClient() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [myReviewCount, setMyReviewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [scores, setScores] = useState<Record<string, Record<string, number>>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({});

  async function load() {
    setLoading(true);
    const r = await fetch('/api/peer-reviews');
    const j = await r.json();
    if (j.ok) {
      setCandidates(j.data.candidates);
      setMyReviewCount(j.data.myReviewCount);
    }
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  function setScore(targetId: string, key: string, value: number) {
    setScores((prev) => ({
      ...prev,
      [targetId]: { ...(prev[targetId] || {}), [key]: value },
    }));
  }

  async function submit(targetId: string, primaryAxis: string) {
    setSubmitting((p) => ({ ...p, [targetId]: true }));
    const body: any = {
      targetAttemptId: targetId,
      comment: comments[targetId] || '',
    };
    const sc = scores[targetId] || {};
    for (const [k] of AXES) body[k] = sc[k] ?? null;
    // If user only set primary axis ensure at least primary is set
    if (body[primaryAxis] == null) body[primaryAxis] = 50;
    const r = await fetch('/api/peer-reviews', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    if (j.ok) {
      setSubmitted((p) => new Set([...Array.from(p), targetId]));
      setMyReviewCount((c) => c + 1);
    } else {
      alert('レビューの送信に失敗しました');
    }
    setSubmitting((p) => ({ ...p, [targetId]: false }));
  }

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
          <Users className="w-6 h-6 text-emerald-500" />
          ピアレビュー
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          匿名で他の志願者を評価しましょう。3人レビューすると自分の最新挑戦がレビュー対象に上がります。
        </p>
        <div className="mt-2 text-xs text-emerald-700 dark:text-emerald-300 font-bold">
          これまでのレビュー数: {myReviewCount}
        </div>
      </div>

      {loading ? (
        <div className="card p-8 flex items-center justify-center text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          候補を取得中
        </div>
      ) : candidates.length === 0 ? (
        <div className="card p-8 text-center text-slate-500 dark:text-slate-400">
          現在レビュー可能な候補がありません。
          <Link
            href="/dashboard/challenges"
            className="block mt-2 text-brand-600 hover:underline"
          >
            まずは自分でチャレンジに挑戦しましょう →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {candidates.map((c) => {
            const isDone = submitted.has(c.id);
            return (
              <div key={c.id} className="card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="badge bg-slate-100 dark:bg-slate-800">
                      {c.challenge.categoryCode}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                      {c.anonId}
                    </span>
                  </div>
                  {isDone && (
                    <span className="inline-flex items-center text-emerald-600 text-xs gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      レビュー完了
                    </span>
                  )}
                </div>
                <h3 className="font-bold mt-1 text-slate-900 dark:text-white">
                  {c.challenge.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {c.challenge.description}
                </p>

                {c.mediaUrl &&
                  (c.mediaType === 'VIDEO' ? (
                    <video src={c.mediaUrl} controls className="rounded-lg mt-3 max-w-md" />
                  ) : c.mediaType === 'AUDIO' ? (
                    <audio src={c.mediaUrl} controls className="mt-3" />
                  ) : (
                    <img src={c.mediaUrl} alt="" className="rounded-lg mt-3 max-w-md" />
                  ))}

                {!isDone && (
                  <>
                    <div className="grid sm:grid-cols-2 gap-3 mt-4">
                      {AXES.map(([key, code, label]) => (
                        <div key={key}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-slate-700 dark:text-slate-300">{label}</span>
                            <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                              {scores[c.id]?.[key] ?? '—'}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={scores[c.id]?.[key] ?? 50}
                            onChange={(e) => setScore(c.id, key, Number(e.target.value))}
                            className="w-full"
                          />
                        </div>
                      ))}
                    </div>
                    <textarea
                      placeholder="一言コメント（任意）"
                      className="input mt-3"
                      rows={2}
                      value={comments[c.id] || ''}
                      onChange={(e) =>
                        setComments((p) => ({ ...p, [c.id]: e.target.value }))
                      }
                    />
                    <button
                      onClick={() => submit(c.id, `score${c.challenge.categoryCode.charAt(0)}${c.challenge.categoryCode.slice(1).toLowerCase()}`)}
                      disabled={submitting[c.id]}
                      className="btn-primary mt-3"
                    >
                      {submitting[c.id] ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      送信
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
