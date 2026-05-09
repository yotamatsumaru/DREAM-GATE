import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminAgenciesPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const status = searchParams.status || 'ALL';
  const where = status === 'ALL' ? {} : { verificationStatus: status };

  const agencies = await prisma.agencyProfile.findMany({
    where,
    include: { user: { select: { email: true, isActive: true } } },
    orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }],
  });

  const tabs = [
    { key: 'ALL', label: '全て' },
    { key: 'PENDING', label: '審査待ち' },
    { key: 'APPROVED', label: '承認済' },
    { key: 'REJECTED', label: '却下' },
    { key: 'SUSPENDED', label: '停止中' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">事務所審査</h1>

      <div className="flex gap-2 mb-4">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key === 'ALL' ? '/admin/agencies' : `/admin/agencies?status=${t.key}`}
            className={`px-3 py-1.5 rounded-full text-sm ${
              status === t.key
                ? 'bg-purple-600 text-white'
                : 'bg-white border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th className="text-left p-3">事務所</th>
              <th className="text-left p-3">所在地</th>
              <th className="text-left p-3">プラン</th>
              <th className="text-left p-3">Trust</th>
              <th className="text-left p-3">審査状態</th>
              <th className="text-left p-3">登録日</th>
              <th className="text-left p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {agencies.map((a) => (
              <tr key={a.id} className="border-t hover:bg-gray-50">
                <td className="p-3">
                  <div className="font-semibold">{a.companyName}</div>
                  <div className="text-xs text-gray-400">{a.user.email}</div>
                </td>
                <td className="p-3">{a.prefecture}</td>
                <td className="p-3">{a.subscriptionPlan}</td>
                <td className="p-3">
                  <span
                    className={`font-bold ${
                      a.trustScore >= 70
                        ? 'text-green-600'
                        : a.trustScore >= 40
                          ? 'text-yellow-600'
                          : 'text-red-600'
                    }`}
                  >
                    {a.trustScore}
                  </span>
                  {a.trustBadge && (
                    <span className="ml-1 text-xs text-amber-600">
                      [{a.trustBadge}]
                    </span>
                  )}
                </td>
                <td className="p-3">
                  <StatusBadge status={a.verificationStatus} />
                </td>
                <td className="p-3 text-xs text-gray-500">
                  {new Date(a.createdAt).toLocaleDateString('ja-JP')}
                </td>
                <td className="p-3">
                  <Link
                    href={`/admin/agencies/${a.id}`}
                    className="text-purple-600 hover:underline text-sm"
                  >
                    詳細
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {agencies.length === 0 && (
          <div className="p-8 text-center text-gray-400">該当する事務所はいません</div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const m: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    APPROVED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
    SUSPENDED: 'bg-gray-300 text-gray-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs ${m[status] || 'bg-gray-100'}`}>
      {status}
    </span>
  );
}
