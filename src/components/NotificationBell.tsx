'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const r = await fetch('/api/notifications?limit=20', { cache: 'no-store' });
      const j = await r.json();
      if (j.ok) {
        setItems(j.data.items);
        setUnread(j.data.unreadCount);
      }
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  async function markAllRead() {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ all: true }),
    });
    await load();
  }

  async function markRead(id: string) {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: [id] }),
    });
    await load();
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="通知"
        className="relative p-2 rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900
                   dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white bg-pink-500 rounded-full min-w-[18px] ring-2 ring-white dark:ring-slate-950">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-200 z-40
                     dark:bg-slate-900 dark:border-slate-800 dark:shadow-2xl"
        >
          <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-800">
            <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              通知
            </span>
            <button
              onClick={markAllRead}
              className="text-xs text-pink-600 hover:underline dark:text-pink-400"
            >
              すべて既読
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-400 dark:text-slate-500">
                通知はありません
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((n) => (
                  <li key={n.id}>
                    <Link
                      href={n.linkUrl || '/notifications'}
                      onClick={() => markRead(n.id)}
                      className={`block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                        !n.readAt ? 'bg-pink-50/40 dark:bg-pink-500/10' : ''
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="font-medium text-sm text-slate-900 dark:text-slate-100">
                          {n.title}
                        </div>
                        {!n.readAt && (
                          <span className="w-2 h-2 rounded-full bg-pink-500 mt-1.5 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-600 truncate mt-0.5 dark:text-slate-400">
                        {n.body}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 dark:text-slate-500">
                        {new Date(n.createdAt).toLocaleString('ja-JP')}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border-t border-slate-200 px-4 py-2 text-center dark:border-slate-800">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs text-pink-600 hover:underline dark:text-pink-400"
            >
              すべての通知を見る →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
