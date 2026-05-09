import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const items = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  const unread = items.filter((n) => !n.readAt).length;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="flex justify-between items-end mb-6">
        <h1 className="text-2xl font-bold">通知</h1>
        <span className="text-sm text-gray-500">
          未読 {unread} / 全 {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center text-gray-400">
          通知はまだありません。
        </div>
      ) : (
        <ul className="divide-y bg-white rounded-xl border">
          {items.map((n) => (
            <li key={n.id} className={!n.readAt ? 'bg-pink-50/40' : ''}>
              <Link
                href={n.linkUrl || '#'}
                className="block p-4 hover:bg-gray-50"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{n.title}</div>
                    <div className="text-sm text-gray-600 mt-1">{n.body}</div>
                    <div className="text-xs text-gray-400 mt-2">
                      {new Date(n.createdAt).toLocaleString('ja-JP')} ・{' '}
                      <span className="text-pink-600">{n.type}</span>
                    </div>
                  </div>
                  {!n.readAt && (
                    <span className="text-xs px-2 py-0.5 bg-pink-500 text-white rounded-full">
                      NEW
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
