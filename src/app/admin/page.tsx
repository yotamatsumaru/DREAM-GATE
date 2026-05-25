import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const [
    userCount,
    aspirantCount,
    agencyCount,
    pendingAgency,
    jobCount,
    publishedJob,
    applicationCount,
    scoutCount,
    paymentCount,
    paymentSum,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.aspirantProfile.count(),
    prisma.agencyProfile.count(),
    prisma.agencyProfile.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.job.count(),
    prisma.job.count({ where: { status: 'PUBLISHED' } }),
    prisma.application.count(),
    prisma.scout.count(),
    prisma.payment.count({ where: { status: 'SUCCEEDED' } }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: 'SUCCEEDED' },
    }),
  ]);

  const recentUsers = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: { id: true, email: true, role: true, createdAt: true, isActive: true },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">運営ダッシュボード</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Stat label="総ユーザー" value={userCount} hint={`志望者${aspirantCount} / 事務所${agencyCount}`} />
        <Stat label="審査待ち事務所" value={pendingAgency} alert={pendingAgency > 0} />
        <Stat label="案件" value={jobCount} hint={`公開中 ${publishedJob}`} />
        <Stat label="応募 / スカウト" value={applicationCount + scoutCount} hint={`応募${applicationCount} / スカウト${scoutCount}`} />
        <Stat label="決済件数" value={paymentCount} />
        <Stat label="売上 (累計)" value={`¥${(paymentSum._sum.amount ?? 0).toLocaleString()}`} />
      </div>

      <section className="bg-white rounded-xl border p-4 mb-8">
        <h2 className="font-semibold mb-3">直近の登録ユーザー</h2>
        <table className="w-full text-sm">
          <thead className="text-xs text-gray-500">
            <tr className="border-b">
              <th className="text-left py-2">Email</th>
              <th className="text-left py-2">Role</th>
              <th className="text-left py-2">登録日</th>
              <th className="text-left py-2">状態</th>
            </tr>
          </thead>
          <tbody>
            {recentUsers.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="py-2">{u.email}</td>
                <td className="py-2">{u.role}</td>
                <td className="py-2 text-gray-500">
                  {new Date(u.createdAt).toLocaleString('ja-JP')}
                </td>
                <td className="py-2">
                  {u.isActive ? (
                    <span className="text-green-600">有効</span>
                  ) : (
                    <span className="text-red-600">停止中</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  alert,
}: {
  label: string;
  value: number | string;
  hint?: string;
  alert?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-4 border bg-white ${
        alert ? 'border-orange-400' : 'border-gray-200'
      }`}
    >
      <div className="text-xs text-gray-500">{label}</div>
      <div
        className={`text-2xl font-bold mt-1 ${alert ? 'text-orange-600' : 'text-slate-800'}`}
      >
        {value}
      </div>
      {hint && <div className="text-xs text-gray-400 mt-1">{hint}</div>}
    </div>
  );
}
