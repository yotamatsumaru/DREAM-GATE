import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: { q?: string; role?: string };
}) {
  const q = searchParams.q || '';
  const role = searchParams.role || '';

  const where: any = {};
  if (role) where.role = role;
  if (q) where.email = { contains: q };

  const users = await prisma.user.findMany({
    where,
    include: {
      aspirantProfile: { select: { displayName: true, rank: true, totalScore: true } },
      agencyProfile: {
        select: { companyName: true, verificationStatus: true, trustScore: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">ユーザー管理</h1>

      <form className="flex gap-2 mb-4" method="get">
        <input
          name="q"
          defaultValue={q}
          placeholder="メール検索..."
          className="flex-1 border rounded-lg px-3 py-2 text-sm"
        />
        <select
          name="role"
          defaultValue={role}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          <option value="">全ロール</option>
          <option value="ASPIRANT">志望者</option>
          <option value="AGENCY">事務所</option>
          <option value="ADMIN">運営</option>
        </select>
        <button className="bg-purple-600 text-white px-4 rounded-lg text-sm">
          検索
        </button>
      </form>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th className="text-left p-3">Email</th>
              <th className="text-left p-3">Role</th>
              <th className="text-left p-3">名前 / 会社</th>
              <th className="text-left p-3">Rank / Trust</th>
              <th className="text-left p-3">登録日</th>
              <th className="text-left p-3">状態</th>
              <th className="text-left p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t hover:bg-gray-50">
                <td className="p-3">{u.email}</td>
                <td className="p-3">{u.role}</td>
                <td className="p-3">
                  {u.aspirantProfile?.displayName ||
                    u.agencyProfile?.companyName ||
                    '-'}
                </td>
                <td className="p-3">
                  {u.aspirantProfile && (
                    <>
                      <span className="font-bold">{u.aspirantProfile.rank}</span> ・{' '}
                      {u.aspirantProfile.totalScore}
                    </>
                  )}
                  {u.agencyProfile && (
                    <>
                      Trust: <b>{u.agencyProfile.trustScore}</b>
                    </>
                  )}
                </td>
                <td className="p-3 text-xs text-gray-500">
                  {new Date(u.createdAt).toLocaleDateString('ja-JP')}
                </td>
                <td className="p-3">
                  {u.isActive ? (
                    <span className="text-green-600">有効</span>
                  ) : (
                    <span className="text-red-600">停止</span>
                  )}
                </td>
                <td className="p-3">
                  {u.agencyProfile && (
                    <Link
                      href={`/admin/agencies/${u.agencyProfile ? '' : ''}`}
                      className="text-purple-600 hover:underline text-xs"
                    >
                      事務所詳細
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <div className="p-8 text-center text-gray-400">該当ユーザーなし</div>
        )}
      </div>
    </div>
  );
}
