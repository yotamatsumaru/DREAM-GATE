import Link from 'next/link';
import Nav from '@/components/Nav';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function JobsPage({
  searchParams,
}: {
  searchParams: { genre?: string; prefecture?: string; q?: string };
}) {
  const jobs = await prisma.job.findMany({
    where: {
      status: 'PUBLISHED',
      ...(searchParams.genre ? { genre: searchParams.genre } : {}),
      ...(searchParams.prefecture ? { prefecture: searchParams.prefecture } : {}),
      ...(searchParams.q ? { title: { contains: searchParams.q } } : {}),
    },
    include: {
      agency: {
        select: {
          id: true,
          companyName: true,
          trustScore: true,
          trustBadge: true,
          verificationStatus: true,
        },
      },
    },
    orderBy: { publishedAt: 'desc' },
    take: 50,
  });

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">案件・オーディションを探す</h1>

        <form className="card p-4 mb-6 flex flex-wrap gap-3" action="/jobs">
          <input
            name="q"
            defaultValue={searchParams.q}
            placeholder="キーワード"
            className="input flex-1 min-w-[160px]"
          />
          <select name="genre" defaultValue={searchParams.genre ?? ''} className="input w-auto">
            <option value="">ジャンル: すべて</option>
            <option value="IDOL">IDOL</option>
            <option value="ACTRESS">ACTRESS</option>
            <option value="MODEL">MODEL</option>
            <option value="VOICE">VOICE</option>
            <option value="TALENT">TALENT</option>
          </select>
          <input
            name="prefecture"
            defaultValue={searchParams.prefecture}
            placeholder="都道府県"
            className="input w-auto"
          />
          <button className="btn-primary">検索</button>
        </form>

        <div className="grid md:grid-cols-2 gap-3">
          {jobs.length === 0 && (
            <div className="card p-6 text-slate-500 text-sm col-span-2">
              該当する案件がありません
            </div>
          )}
          {jobs.map((j) => (
            <Link
              key={j.id}
              href={`/jobs/${j.id}`}
              className="card p-5 hover:border-brand-300 hover:shadow"
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{j.agency.companyName}</span>
                {j.agency.verificationStatus === 'APPROVED' && (
                  <span className="badge bg-green-100 text-green-800">審査済</span>
                )}
              </div>
              <h3 className="font-bold mt-1">{j.title}</h3>
              <div className="flex flex-wrap gap-1 mt-2">
                <span className="badge bg-brand-100 text-brand-700">{j.genre}</span>
                <span className="badge bg-slate-100 text-slate-700">{j.jobType}</span>
                {j.prefecture && (
                  <span className="badge bg-slate-100 text-slate-700">{j.prefecture}</span>
                )}
                {j.minRank && (
                  <span className="badge bg-purple-100 text-purple-800">
                    最低 Rank {j.minRank}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                {j.description.slice(0, 100)}
              </p>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
