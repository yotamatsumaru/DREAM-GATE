import Link from 'next/link';
import Nav from '@/components/Nav';
import { prisma } from '@/lib/prisma';
import { RankBadge } from '@/components/RankBadge';
import { getCurrentUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function AspirantsListPage({
  searchParams,
}: {
  searchParams: { rank?: string; prefecture?: string };
}) {
  const user = await getCurrentUser();
  // 公開志望者のみリスト
  const aspirants = await prisma.aspirantProfile.findMany({
    where: {
      isPublic: true,
      ...(searchParams.rank ? { rank: searchParams.rank } : {}),
      ...(searchParams.prefecture ? { prefecture: searchParams.prefecture } : {}),
    },
    include: { skills: { include: { category: true } } },
    orderBy: { totalScore: 'desc' },
    take: 60,
  });

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">志望者を探す</h1>
          {user?.role !== 'AGENCY' && (
            <p className="text-xs text-slate-500">
              ※ 詳細閲覧・スカウトは事務所アカウントのみ
            </p>
          )}
        </div>

        <form className="card p-4 mb-6 flex flex-wrap gap-3" action="/aspirants">
          <select
            name="rank"
            defaultValue={searchParams.rank ?? ''}
            className="input w-auto"
          >
            <option value="">ランク: すべて</option>
            {['S', 'A', 'B', 'C', 'D'].map((r) => (
              <option key={r} value={r}>
                Rank {r}
              </option>
            ))}
          </select>
          <input
            name="prefecture"
            defaultValue={searchParams.prefecture}
            placeholder="都道府県"
            className="input w-auto"
          />
          <button className="btn-primary">絞り込み</button>
        </form>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {aspirants.length === 0 && (
            <div className="card p-6 text-slate-500 text-sm col-span-3">
              該当する志望者がいません
            </div>
          )}
          {aspirants.map((a) => (
            <div key={a.id} className="card p-4">
              <div className="flex items-center justify-between">
                <b>{a.displayName}</b>
                <RankBadge rank={a.rank} />
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {a.prefecture} / Score {a.totalScore}
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {a.skills
                  .sort((x, y) => y.finalScore - x.finalScore)
                  .slice(0, 3)
                  .map((s) => (
                    <span
                      key={s.id}
                      className="badge bg-slate-100 text-slate-700 text-[10px]"
                    >
                      {s.category.code} {s.finalScore}
                    </span>
                  ))}
              </div>
              {a.bio && (
                <p className="text-xs text-slate-600 mt-2 line-clamp-2">{a.bio}</p>
              )}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
