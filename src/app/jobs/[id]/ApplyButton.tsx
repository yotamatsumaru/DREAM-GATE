'use client';
import { useState } from 'react';

export default function ApplyButton({ jobId }: { jobId: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ matchScore?: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setErr(null);
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId, message }),
    });
    const j = await res.json();
    setLoading(false);
    if (!j.ok) {
      setErr(j.error || '応募に失敗しました');
      return;
    }
    setDone({ matchScore: j.data.match?.total });
  }

  if (done) {
    return (
      <div className="card p-4 bg-green-50 border-green-200 w-full">
        <div className="font-bold text-green-700">応募が完了しました</div>
        {done.matchScore != null && (
          <div className="text-sm text-slate-600 mt-1">
            マッチ度: <b>{done.matchScore}</b> / 100
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {!open ? (
        <button onClick={() => setOpen(true)} className="btn-primary">
          この案件に応募する
        </button>
      ) : (
        <div className="card p-4 w-full">
          <label className="label">応募メッセージ（任意）</label>
          <textarea
            className="input min-h-[100px]"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="自己紹介や志望動機をお書きください"
          />
          {err && <p className="text-sm text-red-600 mt-2">{err}</p>}
          <div className="flex gap-2 mt-3">
            <button onClick={submit} disabled={loading} className="btn-primary">
              {loading ? '送信中...' : '応募を確定する'}
            </button>
            <button onClick={() => setOpen(false)} className="btn-secondary">
              キャンセル
            </button>
          </div>
        </div>
      )}
    </>
  );
}
