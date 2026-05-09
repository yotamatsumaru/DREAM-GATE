'use client';
import { useState } from 'react';
import Link from 'next/link';

const GENRES = ['IDOL', 'ACTRESS', 'MODEL', 'VOICE', 'TALENT'];
const SKILL_CODES = ['VOCAL', 'DANCE', 'ACTING', 'MC', 'VISUAL', 'SNS'];

export default function NewJobPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('IDOL');
  const [jobType, setJobType] = useState<'AUDITION' | 'GIG' | 'PERMANENT' | 'TRAINEE'>(
    'AUDITION',
  );
  const [prefecture, setPrefecture] = useState('東京都');
  const [gender, setGender] = useState<'FEMALE' | 'MALE' | 'ANY'>('ANY');
  const [minAge, setMinAge] = useState(15);
  const [maxAge, setMaxAge] = useState(28);
  const [minRank, setMinRank] = useState<'S' | 'A' | 'B' | 'C' | 'D'>('C');
  const [requiredSkills, setRequiredSkills] = useState<Record<string, number>>({});
  const [compMin, setCompMin] = useState(0);
  const [compMax, setCompMax] = useState(0);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const reqArr = Object.entries(requiredSkills)
      .filter(([_, v]) => v > 0)
      .map(([code, minScore]) => ({ code, minScore }));
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        genre,
        jobType,
        prefecture,
        gender,
        minAge,
        maxAge,
        minRank,
        requiredSkills: reqArr,
        compensationMin: compMin || undefined,
        compensationMax: compMax || undefined,
        compensationType: jobType === 'TRAINEE' ? 'TRAINEE' : 'PROJECT',
        status,
      }),
    });
    const j = await res.json();
    setLoading(false);
    if (!j.ok) {
      setErr(j.error || '作成に失敗しました');
      return;
    }
    window.location.href = '/agency';
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">案件を作成</h1>
        <Link href="/agency" className="btn-secondary">
          戻る
        </Link>
      </div>

      <form onSubmit={submit} className="space-y-4 card p-6">
        <div>
          <label className="label">タイトル</label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label">本文</label>
          <textarea className="input min-h-[120px]" required value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">ジャンル</label>
            <select className="input" value={genre} onChange={(e) => setGenre(e.target.value)}>
              {GENRES.map((g) => (<option key={g} value={g}>{g}</option>))}
            </select>
          </div>
          <div>
            <label className="label">案件種別</label>
            <select className="input" value={jobType} onChange={(e) => setJobType(e.target.value as any)}>
              <option value="AUDITION">オーディション</option>
              <option value="GIG">単発案件</option>
              <option value="PERMANENT">専属契約</option>
              <option value="TRAINEE">研修生</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">都道府県</label>
            <input className="input" value={prefecture} onChange={(e) => setPrefecture(e.target.value)} />
          </div>
          <div>
            <label className="label">性別</label>
            <select className="input" value={gender} onChange={(e) => setGender(e.target.value as any)}>
              <option value="ANY">指定なし</option>
              <option value="FEMALE">女性</option>
              <option value="MALE">男性</option>
            </select>
          </div>
          <div>
            <label className="label">最低ランク</label>
            <select className="input" value={minRank} onChange={(e) => setMinRank(e.target.value as any)}>
              {(['S','A','B','C','D'] as const).map((r) => (<option key={r}>{r}</option>))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">年齢下限</label>
            <input className="input" type="number" value={minAge} onChange={(e) => setMinAge(Number(e.target.value))} />
          </div>
          <div>
            <label className="label">年齢上限</label>
            <input className="input" type="number" value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value))} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">報酬下限 (円)</label>
            <input className="input" type="number" value={compMin} onChange={(e) => setCompMin(Number(e.target.value))} />
          </div>
          <div>
            <label className="label">報酬上限 (円)</label>
            <input className="input" type="number" value={compMax} onChange={(e) => setCompMax(Number(e.target.value))} />
          </div>
        </div>

        <div>
          <label className="label">必須スキル (各最低スコア 0-100)</label>
          <div className="grid grid-cols-2 gap-3">
            {SKILL_CODES.map((code) => (
              <div key={code} className="flex items-center gap-2">
                <span className="w-20 text-sm">{code}</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  max={100}
                  value={requiredSkills[code] ?? 0}
                  onChange={(e) =>
                    setRequiredSkills({
                      ...requiredSkills,
                      [code]: Number(e.target.value),
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="label">公開設定</label>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="DRAFT">下書き</option>
            <option value="PUBLISHED">公開</option>
          </select>
        </div>

        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? '作成中...' : '案件を作成する'}
        </button>
      </form>
    </main>
  );
}
