'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Radio,
  Loader2,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

type Audition = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  scheduledAt: string;
  roomCode: string;
  _count: { performers: number; votes: number };
};

export default function AuditionsClient() {
  const [auditions, setAuditions] = useState<Audition[]>([]);
  const [mySignups, setMySignups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState<Record<string, boolean>>({});

  async function load() {
    setLoading(true);
    const r = await fetch('/api/live-auditions');
    const j = await r.json();
    if (j.ok) {
      setAuditions(j.data.auditions);
      setMySignups(j.data.mySignups || []);
    }
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function signup(id: string) {
    setSigning((p) => ({ ...p, [id]: true }));
    const r = await fetch(`/api/live-auditions/${id}/signup`, { method: 'POST' });
    const j = await r.json();
    if (j.ok) {
      setMySignups((p) => [...p, id]);
    } else {
      alert('参加登録に失敗しました');
    }
    setSigning((p) => ({ ...p, [id]: false }));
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
          <Radio className="w-6 h-6 text-rose-500" />
          ライブオーディション
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          視聴者と事務所スカウターが同時に採点する即興オーディション。上位は自動でスカウト候補リストに昇格します。
        </p>
      </div>

      <div className="card p-4 bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/50">
        <div className="text-xs inline-flex items-center gap-2 text-amber-700 dark:text-amber-300">
          <AlertCircle className="w-4 h-4" />
          現在は事前登録フェーズ。本番ライブ配信は WebRTC (LiveKit) を別途接続予定です。
        </div>
      </div>

      {loading ? (
        <div className="card p-8 flex items-center justify-center text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          読み込み中
        </div>
      ) : auditions.length === 0 ? (
        <div className="card p-8 text-center text-slate-500 dark:text-slate-400">
          現在予定されているオーディションはありません。
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {auditions.map((a) => {
            const joined = mySignups.includes(a.id);
            return (
              <div key={a.id} className="card p-5">
                <div className="flex items-center justify-between">
                  <span
                    className={`badge ${
                      a.status === 'LIVE'
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300'
                    }`}
                  >
                    {a.status === 'LIVE' ? '🔴 LIVE' : 'SCHEDULED'}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {a._count.performers}名参加
                  </span>
                </div>
                <h3 className="font-bold mt-2 text-slate-900 dark:text-white">{a.title}</h3>
                {a.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {a.description}
                  </p>
                )}
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(a.scheduledAt).toLocaleString('ja-JP')}
                </div>

                <div className="mt-4">
                  {joined ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 text-sm font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      参加登録済み
                    </span>
                  ) : (
                    <button
                      onClick={() => signup(a.id)}
                      disabled={signing[a.id]}
                      className="btn-primary !py-1.5 !px-3 text-sm"
                    >
                      {signing[a.id] ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Radio className="w-4 h-4" />
                      )}
                      パフォーマーとして参加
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
