import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-purple-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="font-bold flex items-center gap-2">
              🛡️ DREAM GATE Admin
            </Link>
            <nav className="flex gap-4 text-sm">
              <Link href="/admin" className="hover:underline">
                ダッシュボード
              </Link>
              <Link href="/admin/agencies" className="hover:underline">
                事務所審査
              </Link>
              <Link href="/admin/users" className="hover:underline">
                ユーザー管理
              </Link>
              <Link href="/admin/jobs" className="hover:underline">
                案件監視
              </Link>
            </nav>
          </div>
          <div className="text-xs opacity-80">{user.email}</div>
        </div>
      </div>
      <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
