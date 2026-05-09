'use client';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

function SignupForm() {
  const params = useSearchParams();
  const initialRole = (params.get('role') as 'ASPIRANT' | 'AGENCY') || 'ASPIRANT';

  const [role, setRole] = useState<'ASPIRANT' | 'AGENCY'>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Aspirant fields
  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState('2002-01-01');
  const [gender, setGender] = useState<'FEMALE' | 'MALE' | 'OTHER'>('FEMALE');
  const [prefecture, setPrefecture] = useState('東京都');

  // Agency fields
  const [companyName, setCompanyName] = useState('');

  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => setRole(initialRole), [initialRole]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const payload: any = { email, password, role, prefecture };
    if (role === 'ASPIRANT') {
      Object.assign(payload, { displayName, birthDate, gender });
    } else {
      Object.assign(payload, { companyName });
    }
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setLoading(false);
    if (!json.ok) {
      setErr(json.error || '登録に失敗しました');
      return;
    }
    window.location.href = role === 'AGENCY' ? '/agency' : '/dashboard';
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-accent-400/10 px-4 py-10">
      <div className="card w-full max-w-md p-8">
        <Link
          href="/"
          className="font-bold text-2xl bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent"
        >
          DREAM GATE
        </Link>
        <h1 className="text-2xl font-bold mt-4 mb-2">新規登録</h1>

        <div className="grid grid-cols-2 gap-2 mb-5">
          <button
            type="button"
            onClick={() => setRole('ASPIRANT')}
            className={`rounded-lg border px-3 py-2 text-sm ${
              role === 'ASPIRANT'
                ? 'border-brand-500 bg-brand-50 text-brand-700'
                : 'border-slate-300'
            }`}
          >
            志望者として登録
          </button>
          <button
            type="button"
            onClick={() => setRole('AGENCY')}
            className={`rounded-lg border px-3 py-2 text-sm ${
              role === 'AGENCY'
                ? 'border-accent-500 bg-accent-400/10 text-accent-600'
                : 'border-slate-300'
            }`}
          >
            事務所として登録
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="label">メールアドレス</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">パスワード（8 文字以上）</label>
            <input className="input" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {role === 'ASPIRANT' ? (
            <>
              <div>
                <label className="label">表示名</label>
                <input className="input" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">生年月日</label>
                  <input className="input" type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                </div>
                <div>
                  <label className="label">性別</label>
                  <select className="input" value={gender} onChange={(e) => setGender(e.target.value as any)}>
                    <option value="FEMALE">女性</option>
                    <option value="MALE">男性</option>
                    <option value="OTHER">その他</option>
                  </select>
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="label">事務所名</label>
              <input className="input" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </div>
          )}

          <div>
            <label className="label">都道府県</label>
            <input className="input" required value={prefecture} onChange={(e) => setPrefecture(e.target.value)} />
          </div>

          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? '登録中...' : '登録する'}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-600">
          すでにアカウントをお持ちの方は{' '}
          <Link href="/login" className="text-brand-600 underline">
            ログイン
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-10">Loading...</div>}>
      <SignupForm />
    </Suspense>
  );
}
