'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Wand2, Loader2, Sparkles, Send } from 'lucide-react';

type Card = {
  id: string;
  title: string;
  scenario: string;
  emotionTag: string | null;
  rarity: string;
  scoreFactor: number;
  durationSec: number;
};

const RARITY_COLOR: Record<string, string> = {
  N: 'from-slate-200 to-slate-300 text-slate-800',
  R: 'from-sky-300 to-blue-400 text-white',
  SR: 'from-fuchsia-400 to-purple-500 text-white',
  UR: 'from-amber-300 via-rose-400 to-fuchsia-500 text-white',
};

export default function ImprovClient() {
  const [drawing, setDrawing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [card, setCard] = useState<Card | null>(null);
  const [drawId, setDrawId] = useState<string | null>(null);
  const [result, setResult] = useState<{ score: number; feedback: string } | null>(null);

  async function draw() {
    setDrawing(true);
    setResult(null);
    const r = await fetch('/api/improv-cards/draw', { method: 'POST' });
    const j = await r.json();
    if (j.ok) {
      setCard(j.data.card);
      setDrawId(j.data.draw?.id ?? null);
    }
    setDrawing(false);
  }

  async function submit() {
    if (!drawId) return;
    setSubmitting(true);
    const r = await fetch('/api/improv-cards/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ drawId }),
    });
    const j = await r.json();
    if (j.ok) {
      setResult({ score: j.data.finalScore, feedback: j.data.feedback });
    }
    setSubmitting(false);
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
          <Wand2 className="w-6 h-6 text-fuchsia-500" />
          即興ガチャ
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          ランダムなシーン制約を引いて、即興で演技してください。レアリティが高いほどスコア倍率UP。
        </p>
      </div>

      {!card && (
        <div className="card p-10 text-center">
          <Sparkles className="w-10 h-10 mx-auto text-fuchsia-400 mb-2" />
          <h2 className="font-bold text-lg text-slate-900 dark:text-white">カードを引く</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            N (60%) / R (25%) / SR (12%) / UR (3%)
          </p>
          <button onClick={draw} disabled={drawing} className="btn-primary mt-4">
            {drawing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            ガチャを引く
          </button>
        </div>
      )}

      {card && (
        <div
          className={`rounded-2xl p-8 bg-gradient-to-br ${RARITY_COLOR[card.rarity]} shadow-xl`}
        >
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-white/30 backdrop-blur text-xs font-bold tracking-wider">
              {card.rarity}
            </span>
            <span className="text-xs font-bold">×{card.scoreFactor.toFixed(1)} 倍率</span>
          </div>
          <h2 className="text-3xl font-extrabold mt-4">{card.title}</h2>
          <p className="text-lg mt-3 leading-relaxed">{card.scenario}</p>
          <div className="text-xs mt-3 opacity-80">
            制限時間: {card.durationSec}秒 / 感情タグ: {card.emotionTag ?? '—'}
          </div>

          {!result && (
            <div className="mt-6 flex gap-2">
              <button
                onClick={submit}
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-white text-fuchsia-600 font-bold inline-flex items-center gap-2 hover:bg-fuchsia-50 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                演技を提出
              </button>
              <button
                onClick={() => {
                  setCard(null);
                  setDrawId(null);
                  setResult(null);
                }}
                className="px-4 py-2 rounded-lg bg-white/20 text-white font-bold hover:bg-white/30"
              >
                引き直す
              </button>
            </div>
          )}

          {result && (
            <div className="mt-6 p-4 rounded-xl bg-white/95 text-slate-900">
              <div className="text-xs font-bold text-slate-500">採点結果</div>
              <div className="text-4xl font-extrabold text-fuchsia-600">{result.score} 点</div>
              <p className="text-sm mt-1 text-slate-700">{result.feedback}</p>
              <button
                onClick={() => {
                  setCard(null);
                  setDrawId(null);
                  setResult(null);
                }}
                className="mt-3 text-xs text-fuchsia-600 underline"
              >
                もう一度引く
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
