import Link from 'next/link';
import {
  Briefcase,
  Users,
  Building2,
  MessageCircle,
  ShieldCheck,
  UserCircle2,
  LogOut,
  LogIn,
  Sparkles,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';

export default async function Nav() {
  const user = await getCurrentUser();
  return (
    <header
      className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-30
                 dark:bg-slate-950/80 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-sm">
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent dark:from-brand-400 dark:to-accent-400">
            DREAM GATE
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2 text-sm">
          <Link
            href="/jobs"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-700 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-brand-400"
          >
            <Briefcase className="w-4 h-4" />
            <span>案件を探す</span>
          </Link>
          <Link
            href="/aspirants"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-700 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-brand-400"
          >
            <Users className="w-4 h-4" />
            <span>志望者</span>
          </Link>
          <Link
            href="/agencies"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-700 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-brand-400"
          >
            <Building2 className="w-4 h-4" />
            <span>事務所</span>
          </Link>

          {user ? (
            <>
              <Link
                href="/messages"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-700 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-brand-400"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="hidden sm:inline">メッセージ</span>
              </Link>
              <NotificationBell />
              {user.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-purple-700 hover:bg-purple-50 dark:text-purple-300 dark:hover:bg-purple-500/10"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span className="hidden sm:inline">管理</span>
                </Link>
              )}
              <ThemeToggle />
              <Link
                href={user.role === 'AGENCY' ? '/agency' : '/dashboard'}
                className="btn-secondary !py-1.5 !px-2.5 text-sm"
              >
                <UserCircle2 className="w-4 h-4" />
                <span className="hidden sm:inline">マイページ</span>
              </Link>
              <form action="/api/auth/logout" method="post">
                <button
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="ログアウト"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <>
              <ThemeToggle />
              <Link
                href="/login"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-700 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-brand-400"
              >
                <LogIn className="w-4 h-4" />
                <span>ログイン</span>
              </Link>
              <Link href="/signup" className="btn-primary !py-1.5 !px-3 text-sm">
                無料登録
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
