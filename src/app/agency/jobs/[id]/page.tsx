import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import Nav from '@/components/Nav';
import { getCurrentUser } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';
import { recommendAspirantsForJob } from '@/lib/matching/recommend';
import { RankBadge } from '@/components/RankBadge';
import { jsonField } from '@/lib/api';

export default async function AgencyJobDetail({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'AGENCY' || !user.agencyProfile) redirect('/dashboard');

  const job = await prisma.job.findUnique({
    where: { id: params.id },
    include: {
      applications: {
        include: {
          aspirant: {
            select: {
              id: true,
              displayName: true,
              rank: true,
              totalScore: true,
              prefecture: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });
  if (!job) notFound();
  if (job.agencyId !== user.agencyProfile.id) redirect('/agency');

  const recommended = await recommendAspirantsForJob(job.id, 12);
  const requiredSkills = jsonField<{ code: string; minScore: number }[]>(
    job.requiredSkills,
    [],
  );

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/agency" className="text-sm text-slate-500 hover:underline">
            ← ダッシュボード
          </Link>
          <span
            className={`badge ${
              job.status === 'PUBLISHED'
                ? 'bg-green-100 text-green-800'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {job.status}
          </span>
        </div>

        <section className="card p-6">
          <h1 className="text-2xl font-bold">{job.title}</h1>
          <div className="flex flex-wrap gap-2 mt-3 text-xs">
            <span className="badge bg-brand-100 text-brand-700">{job.genre}</span>
            <span className="badge bg-slate-100 text-slate-700">{job.jobType}</span>
            {job.prefecture && (
              <span className="badge bg-slate-100 text-slate-700">
                {job.prefecture}
              </span>
            )}
            {job.minRank && (
              <span className="badge bg-purple-100 text-purple-800">
                最低 Rank {job.minRank}
              </span>
            )}
          </div>
          <p className="mt-4 whitespace-pre-wrap text-slate-700">{job.description}</p>

          {requiredSkills.length > 0 && (
            <div className="mt-4">
              <div className="text-sm font-bold mb-1">必須スキル</div>
              <div className="flex flex-wrap gap-2">
                {requiredSkills.map((s) => (
                  <span key={s.code} className="badge bg-slate-100 text-slate-700">
                    {s.code} ≥ {s.minScore}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section>
          <h2 className="text-lg font-bold mb-3">推薦候補（マッチ度上位）</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommended.length === 0 && (
              <div className="card p-4 text-sm text-slate-500">
                条件に合う志望者がいません
              </div>
            )}
            {recommended.map(({ aspirant, match }) => (
              <div key={aspirant.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <b>{aspirant.displayName}</b>
                  <span className="badge bg-brand-100 text-brand-700">
                    Match {match.total}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <RankBadge rank={aspirant.rank} />
                  <span className="text-xs text-slate-500">
                    {aspirant.prefecture}
                  </span>
                </div>
                <ul className="text-xs text-slate-500 mt-2 space-y-0.5">
                  {match.reasons.slice(0, 2).map((r, i) => (
                    <li key={i}>・ {r}</li>
                  ))}
                </ul>
                <form
                  action="/api/scouts"
                  method="post"
                  className="mt-3"
                  onSubmit={(e) => e.preventDefault()}
                >
                  <button
                    onClick={async () => {
                      const r = await fetch('/api/scouts', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          aspirantId: aspirant.id,
                          jobId: job.id,
                          subject: `「${job.title}」へのスカウトです`,
                          body: `あなたのスキルを拝見し、ぜひお話したくご連絡しました。`,
                        }),
                      });
                      const j = await r.json();
                      alert(j.ok ? 'スカウトを送信しました' : `失敗: ${j.error}`);
                    }}
                    className="btn-primary w-full text-sm"
                  >
                    スカウト送信
                  </button>
                </form>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-3">
            応募者一覧 ({job.applications.length})
          </h2>
          <div className="space-y-2">
            {job.applications.length === 0 && (
              <div className="card p-4 text-sm text-slate-500">
                まだ応募はありません
              </div>
            )}
            {job.applications.map((a) => (
              <div key={a.id} className="card p-4 flex items-center justify-between">
                <div>
                  <b>{a.aspirant.displayName}</b>
                  <div className="text-xs text-slate-500 mt-1">
                    Rank {a.aspirant.rank} / Score {a.aspirant.totalScore} / Match{' '}
                    {a.matchScore ?? '-'}
                  </div>
                </div>
                <span className="badge bg-slate-100 text-slate-700">{a.status}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
