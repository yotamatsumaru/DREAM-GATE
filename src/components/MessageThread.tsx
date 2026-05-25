'use client';

import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';

type Message = {
  id: string;
  body: string;
  senderId: string;
  createdAt: string;
  readAt: string | null;
  sender?: { id: string; email: string; role: string };
};

export default function MessageThread({
  applicationId,
  scoutId,
  currentUserId,
  partnerLabel,
}: {
  applicationId?: string;
  scoutId?: string;
  currentUserId: string;
  partnerLabel?: string;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const qs = applicationId
    ? `applicationId=${applicationId}`
    : `scoutId=${scoutId}`;

  async function load() {
    try {
      const r = await fetch(`/api/messages?${qs}`);
      const j = await r.json();
      if (j.ok) setMessages(j.data.messages);
      else setErr(j.error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 8000); // 8 秒ポーリング
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId, scoutId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setErr(null);
    try {
      const r = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId, scoutId, body: body.trim() }),
      });
      const j = await r.json();
      if (!j.ok) {
        setErr(j.error);
        return;
      }
      setBody('');
      await load();
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="flex flex-col h-[70vh] border border-slate-200 rounded-xl bg-white shadow-sm
                 dark:bg-slate-900 dark:border-slate-800"
    >
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 rounded-t-xl dark:bg-slate-900/60 dark:border-slate-800">
        <div className="text-sm text-slate-500 dark:text-slate-400">スレッド</div>
        <div className="font-semibold text-slate-900 dark:text-slate-100">
          {partnerLabel ?? '—'}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="text-slate-400 text-sm dark:text-slate-500">
            読み込み中...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-slate-400 text-sm dark:text-slate-500">
            まだメッセージはありません。最初のメッセージを送りましょう。
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap ${
                    mine
                      ? 'bg-pink-500 text-white rounded-br-sm'
                      : 'bg-slate-100 text-slate-800 rounded-bl-sm dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <div>{m.body}</div>
                  <div
                    className={`text-[10px] mt-1 ${
                      mine
                        ? 'text-pink-100'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {new Date(m.createdAt).toLocaleString('ja-JP')}
                    {mine && m.readAt ? ' ・ 既読' : ''}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={send}
        className="border-t border-slate-200 p-3 flex gap-2 bg-white rounded-b-xl
                   dark:bg-slate-900 dark:border-slate-800"
      >
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          placeholder="メッセージを入力..."
          className="flex-1 input text-sm resize-none"
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="btn-primary !px-4 self-stretch"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">送信</span>
        </button>
      </form>
      {err && (
        <div className="px-4 py-2 text-xs text-red-500 dark:text-red-400">
          {err}
        </div>
      )}
    </div>
  );
}
