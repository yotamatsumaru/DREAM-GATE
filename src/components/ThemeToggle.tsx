'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';

type Mode = 'light' | 'dark' | 'system';

function applyTheme(mode: Mode) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = mode === 'dark' || (mode === 'system' && prefersDark);
  root.classList.toggle('dark', dark);
}

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>('system');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = (localStorage.getItem('theme') as Mode | null) ?? 'system';
    setMode(stored);
    setMounted(true);
    // React to OS changes when in 'system' mode
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const cur = (localStorage.getItem('theme') as Mode | null) ?? 'system';
      if (cur === 'system') applyTheme('system');
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  function cycle() {
    const next: Mode = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
    setMode(next);
    localStorage.setItem('theme', next);
    applyTheme(next);
  }

  // Avoid hydration mismatch — render a stable placeholder until mounted
  if (!mounted) {
    return (
      <button
        aria-label="テーマ切替"
        className="p-2 rounded-full text-slate-500"
      >
        <Monitor className="w-5 h-5" />
      </button>
    );
  }

  const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;
  const label =
    mode === 'light' ? 'ライト' : mode === 'dark' ? 'ダーク' : 'システム';

  return (
    <button
      onClick={cycle}
      aria-label={`テーマ切替（現在: ${label}）`}
      title={`テーマ: ${label}`}
      className="p-2 rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900
                 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
    >
      <Icon className="w-5 h-5" />
    </button>
  );
}
