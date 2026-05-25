import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminJobsPage() {
  const jobs = await prisma.job.findMany({
    include: {
      agency: { select: { companyName: true, verificationStatus: true, trustScore: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">案件監視</h1>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th className="text-left p-3">タイトル</th>
              <th className="text-left p-3">事務所</th>
              <th className="text-left p-3">Trust</th>
              <th className="text-left p-3">種別</th>
              <th className="text-left p-3">状態</th>
              <th className="text-left p-3">応募数</th>
              <th className="text-left p-3">投稿日</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id} className="border-t hover:bg-gray-50">
                <td className="p-3">{j.title}</td>
                <td className="p-3">
                  {j.agency.companyName}
                  {j.agency.verificationStatus !== 'APPROVED' && (
                    <span className="ml-1 text-orange-600 text-xs">
                      ({j.agency.verificationStatus})
                    </span>
                  )}
                </td>
                <td className="p-3">{j.agency.trustScore}</td>
                <td className="p-3">{j.jobType}</td>
                <td className="p-3">{j.status}</td>
                <td className="p-3">{j._count.applications}</td>
                <td className="p-3 text-xs text-gray-500">
                  {new Date(j.createdAt).toLocaleDateString('ja-JP')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
