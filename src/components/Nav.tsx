import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth/session';
import NotificationBell from './NotificationBell';

export default async function Nav() {
  const user = await getCurrentUser();
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="inline-block w-7 h-7 rounded-md bg-gradient-to-br from-brand-500 to-accent-500" />
          <span className="bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent">
            DREAM GATE
          </span>
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/jobs" className="hover:text-brand-600">
            案件を探す
          </Link>
          <Link href="/aspirants" className="hover:text-brand-600">
            志望者を探す
          </Link>
          <Link href="/agencies" className="hover:text-brand-600">
            事務所一覧
          </Link>
          {user ? (
            <>
              <Link href="/messages" className="hover:text-brand-600">
                メッセージ
              </Link>
              <NotificationBell />
              {user.role === 'ADMIN' && (
                <Link href="/admin" className="text-purple-600 hover:underline">
                  管理
                </Link>
              )}
              <Link
                href={user.role === 'AGENCY' ? '/agency' : '/dashboard'}
                className="btn-secondary"
              >
                マイページ
              </Link>
              <form action="/api/auth/logout" method="post">
                <button className="text-slate-500 hover:text-slate-700">
                  ログアウト
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-brand-600">
                ログイン
              </Link>
              <Link href="/signup" className="btn-primary">
                無料登録
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
