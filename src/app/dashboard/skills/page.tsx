'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import UploadButton from '@/components/UploadButton';

interface Category {
  id: string;
  code: string;
  name: string;
  description: string | null;
  weight: number;
}
interface MySkill {
  id: string;
  categoryId: string;
  selfScore: number;
  verifiedScore: number;
  finalScore: number;
  evidenceUrl: string | null;
  category: Category;
}

export default function SkillsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [mine, setMine] = useState<MySkill[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [result, setResult] = useState<{ totalScore: number; rank: string } | null>(
    null,
  );

  async function load() {
    const r = await fetch('/api/skills');
    const j = await r.json();
    if (j.ok) {
      setCategories(j.data.categories);
      setMine(j.data.mine);
      const next: Record<string, number> = {};
      const nextEv: Record<string, string> = {};
      for (const m of j.data.mine as MySkill[]) {
        next[m.category.code] = m.selfScore;
        if (m.evidenceUrl) nextEv[m.category.code] = m.evidenceUrl;
      }
      setScores(next);
      setEvidence(nextEv);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function save(code: string) {
    setSaving(code);
    const res = await fetch('/api/skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        categoryCode: code,
        selfScore: scores[code] ?? 0,
        evidenceUrl: evidence[code] || undefined,
      }),
    });
    const j = await res.json();
    setSaving(null);
    if (j.ok) {
      setResult({ totalScore: j.data.totalScore, rank: j.data.rank });
      load();
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">スキル登録</h1>
        <Link href="/dashboard" className="btn-secondary">
          ダッシュボードへ戻る
        </Link>
      </div>

      {result && (
        <div className="card p-4 mb-6 bg-brand-50 border-brand-200">
          <div className="text-sm">再計算しました</div>
          <div className="text-lg font-bold">
            Total Score: {result.totalScore} / 1000　Rank: {result.rank}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {categories.map((cat) => {
          const my = mine.find((m) => m.categoryId === cat.id);
          const v = scores[cat.code] ?? 0;
          return (
            <div key={cat.id} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-bold">{cat.name}</h3>
                  <p className="text-xs text-slate-500">{cat.description}</p>
                </div>
                {my && (
                  <div className="text-sm text-slate-500">
                    最終: <b className="text-brand-600">{my.finalScore}</b> / 検証:{' '}
                    {my.verifiedScore}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={v}
                  onChange={(e) =>
                    setScores({ ...scores, [cat.code]: Number(e.target.value) })
                  }
                  className="flex-1"
                />
                <span className="w-12 text-right font-bold">{v}</span>
              </div>
              <input
                className="input mt-2"
                placeholder="証跡 URL（YouTube・SoundCloud など、任意）"
                value={evidence[cat.code] ?? ''}
                onChange={(e) =>
                  setEvidence({ ...evidence, [cat.code]: e.target.value })
                }
              />
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <UploadButton
                    type="EVIDENCE_VIDEO"
                    accept="video/*,audio/*"
                    label="動画/音声で証跡をアップロード"
                    onComplete={async (a) => {
                      setEvidence({ ...evidence, [cat.code]: a.cdnUrl });
                      // AI 自動採点をキック (デモ可)
                      await fetch('/api/ai/evaluate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          assetId: a.assetId,
                          categoryCode: cat.code,
                        }),
                      });
                    }}
                  />
                  <span className="text-xs text-slate-500">
                    アップロード後、AI が自動採点します
                  </span>
                </div>
                <button
                  onClick={() => save(cat.code)}
                  className="btn-primary"
                  disabled={saving === cat.code}
                >
                  {saving === cat.code ? '保存中...' : '保存して再計算'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
