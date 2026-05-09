'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    setLoading(false);
    if (!json.ok) {
      setErr(json.error || 'ログインに失敗しました');
      return;
    }
    const role = json.data.role;
    window.location.href = role === 'AGENCY' ? '/agency' : '/dashboard';
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-accent-400/10 px-4">
      <div className="card w-full max-w-md p-8">
        <Link href="/" className="font-bold text-2xl bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent">
          DREAM GATE
        </Link>
        <h1 className="text-2xl font-bold mt-4 mb-6">ログイン</h1>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">メールアドレス</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">パスワード</label>
            <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? '送信中...' : 'ログイン'}
          </button>
        </form>
        <p className="mt-4 text-sm text-slate-600">
          アカウント未登録の方は{' '}
          <Link href="/signup" className="text-brand-600 underline">
            新規登録
          </Link>
        </p>
      </div>
    </main>
  );
}
