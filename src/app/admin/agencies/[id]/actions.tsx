'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AgencyAdminActions({
  agencyId,
  userId,
  verificationStatus,
  trustScore,
  trustBadge,
  isActive,
}: {
  agencyId: string;
  userId: string;
  verificationStatus: string;
  trustScore: number;
  trustBadge: string | null;
  isActive: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [score, setScore] = useState(trustScore);
  const [badge, setBadge] = useState<string>(trustBadge || '');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function call(path: string, body: any) {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = await r.json();
      if (j.ok) {
        setMsg('更新しました');
        router.refresh();
      } else {
        setMsg('エラー: ' + j.error);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 text-sm">
      <div>
        <h3 className="font-semibold text-purple-700 mb-2">審査</h3>
        <div className="text-xs text-gray-500 mb-2">
          現在: <b>{verificationStatus}</b>
        </div>
        <textarea
          placeholder="コメント (任意)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          className="w-full border rounded-lg p-2 text-xs mb-2"
        />
        <div className="flex flex-wrap gap-2">
          <button
            disabled={busy}
            onClick={() =>
              call(`/api/admin/agencies/${agencyId}/verify`, {
                status: 'APPROVED',
                comment: reason,
              })
            }
            className="px-3 py-1.5 bg-green-600 text-white rounded-lg disabled:opacity-50"
          >
            承認
          </button>
          <button
            disabled={busy}
            onClick={() =>
              call(`/api/admin/agencies/${agencyId}/verify`, {
                status: 'REJECTED',
                comment: reason,
              })
            }
            className="px-3 py-1.5 bg-red-600 text-white rounded-lg disabled:opacity-50"
          >
            却下
          </button>
          <button
            disabled={busy}
            onClick={() =>
              call(`/api/admin/agencies/${agencyId}/verify`, {
                status: 'SUSPENDED',
                comment: reason,
              })
            }
            className="px-3 py-1.5 bg-gray-700 text-white rounded-lg disabled:opacity-50"
          >
            利用停止
          </button>
          <button
            disabled={busy}
            onClick={() =>
              call(`/api/admin/agencies/${agencyId}/verify`, {
                status: 'PENDING',
                comment: reason,
              })
            }
            className="px-3 py-1.5 bg-yellow-500 text-white rounded-lg disabled:opacity-50"
          >
            審査保留
          </button>
        </div>
      </div>

      <hr />

      <div>
        <h3 className="font-semibold text-purple-700 mb-2">Trust Score 調整</h3>
        <div className="flex items-center gap-2 mb-2">
          <input
            type="range"
            min={0}
            max={100}
            value={score}
            onChange={(e) => setScore(Number(e.target.value))}
            className="flex-1"
          />
          <span className="w-10 text-right font-bold">{score}</span>
        </div>
        <select
          value={badge}
          onChange={(e) => setBadge(e.target.value)}
          className="w-full border rounded-lg p-2 mb-2 text-xs"
        >
          <option value="">バッジなし</option>
          <option value="BRONZE">BRONZE</option>
          <option value="SILVER">SILVER</option>
          <option value="GOLD">GOLD</option>
        </select>
        <button
          disabled={busy}
          onClick={() =>
            call(`/api/admin/agencies/${agencyId}/trust-score`, {
              trustScore: score,
              trustBadge: badge || null,
              reason,
            })
          }
          className="w-full px-3 py-2 bg-purple-600 text-white rounded-lg disabled:opacity-50"
        >
          Trust Score 更新
        </button>
      </div>

      <hr />

      <div>
        <h3 className="font-semibold text-purple-700 mb-2">ユーザー</h3>
        <div className="text-xs text-gray-500 mb-2">
          {isActive ? '有効' : '停止中'}
        </div>
        <button
          disabled={busy}
          onClick={() =>
            call(`/api/admin/users/${userId}`, {
              isActive: !isActive,
              reason,
            })
          }
          className={`w-full px-3 py-2 rounded-lg text-white disabled:opacity-50 ${
            isActive ? 'bg-red-600' : 'bg-green-600'
          }`}
        >
          {isActive ? 'アカウントを停止' : 'アカウントを有効化'}
        </button>
      </div>

      {msg && <div className="text-xs text-purple-700 mt-2">{msg}</div>}
    </div>
  );
}
