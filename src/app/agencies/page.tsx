import Link from 'next/link';
import Nav from '@/components/Nav';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AgenciesListPage() {
  const agencies = await prisma.agencyProfile.findMany({
    where: { verificationStatus: 'APPROVED' },
    orderBy: { trustScore: 'desc' },
    take: 50,
  });
  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">審査済み事務所一覧</h1>
        <p className="text-slate-600 text-sm mb-6">
          DREAM GATE の審査をクリアした事務所のみを掲載しています。
        </p>
        <div className="grid md:grid-cols-2 gap-3">
          {agencies.length === 0 && (
            <div className="card p-6 text-slate-500 text-sm col-span-2">
              現在、審査済み事務所はありません。
            </div>
          )}
          {agencies.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex items-center justify-between">
                <b className="text-lg">{a.companyName}</b>
                <span className="badge bg-green-100 text-green-800">審査済</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {a.prefecture} / Trust Score {a.trustScore}
              </div>
              {a.description && (
                <p className="text-sm text-slate-600 mt-3 line-clamp-3">
                  {a.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
