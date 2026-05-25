import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ShieldCheck,
  LayoutDashboard,
  Building2,
  Users,
  Briefcase,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import ThemeToggle from '@/components/ThemeToggle';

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="bg-gradient-to-r from-purple-700 to-purple-800 text-white shadow-md dark:from-purple-900 dark:to-indigo-900">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              DREAM GATE Admin
            </Link>
            <nav className="hidden sm:flex gap-1 text-sm">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10"
              >
                <LayoutDashboard className="w-4 h-4" />
                ダッシュボード
              </Link>
              <Link
                href="/admin/agencies"
                className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10"
              >
                <Building2 className="w-4 h-4" />
                事務所審査
              </Link>
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10"
              >
                <Users className="w-4 h-4" />
                ユーザー管理
              </Link>
              <Link
                href="/admin/jobs"
                className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10"
              >
                <Briefcase className="w-4 h-4" />
                案件監視
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs opacity-80 hidden sm:block">{user.email}</div>
            <ThemeToggle />
          </div>
        </div>
      </div>
      <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
