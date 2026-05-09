import { notFound } from 'next/navigation';
import Link from 'next/link';
import Nav from '@/components/Nav';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { matchAspirantToJob } from '@/lib/matching/recommend';
import { jsonField } from '@/lib/api';
import ApplyButton from './ApplyButton';

export default async function JobDetail({ params }: { params: { id: string } }) {
  const job = await prisma.job.findUnique({
    where: { id: params.id },
    include: {
      agency: {
        select: {
          id: true,
          companyName: true,
          description: true,
          trustScore: true,
          trustBadge: true,
          verificationStatus: true,
          prefecture: true,
        },
      },
    },
  });
  if (!job) notFound();

  const user = await getCurrentUser();
  let match: { total: number; reasons: string[] } | null = null;
  if (user?.role === 'ASPIRANT' && user.aspirantProfile) {
    const m = await matchAspirantToJob(user.aspirantProfile.id, job.id);
    if (m) match = { total: m.total, reasons: m.reasons };
  }

  const requiredSkills = jsonField<{ code: string; minScore: number }[]>(
    job.requiredSkills,
    [],
  );

  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Link href="/jobs" className="text-sm text-slate-500 hover:underline">
          ← 案件一覧へ
        </Link>

        <section className="card p-6">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>{job.agency.companyName}</span>
            {job.agency.verificationStatus === 'APPROVED' && (
              <span className="badge bg-green-100 text-green-800">審査済事務所</span>
            )}
          </div>
          <h1 className="text-3xl font-bold mt-2">{job.title}</h1>

          <div className="flex flex-wrap gap-2 mt-4">
            <span className="badge bg-brand-100 text-brand-700">{job.genre}</span>
            <span className="badge bg-slate-100 text-slate-700">{job.jobType}</span>
            {job.prefecture && (
              <span className="badge bg-slate-100 text-slate-700">{job.prefecture}</span>
            )}
            {job.gender && job.gender !== 'ANY' && (
              <span className="badge bg-slate-100 text-slate-700">{job.gender}</span>
            )}
            {job.minRank && (
              <span className="badge bg-purple-100 text-purple-800">
                最低 Rank {job.minRank}
              </span>
            )}
            {(job.minAge || job.maxAge) && (
              <span className="badge bg-slate-100 text-slate-700">
                {job.minAge ?? '?'}-{job.maxAge ?? '?'} 歳
              </span>
            )}
          </div>

          {match && (
            <div className="card p-4 mt-4 bg-brand-50 border-brand-200">
              <div className="flex items-center justify-between">
                <span className="font-bold">あなたとのマッチ度</span>
                <span className="text-2xl font-bold text-brand-600">
                  {match.total} / 100
                </span>
              </div>
              <ul className="text-sm text-slate-600 mt-2 space-y-0.5">
                {match.reasons.map((r, i) => (
                  <li key={i}>・ {r}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6">
            <h2 className="font-bold mb-2">案件内容</h2>
            <p className="whitespace-pre-wrap text-slate-700">{job.description}</p>
          </div>

          {requiredSkills.length > 0 && (
            <div className="mt-6">
              <h2 className="font-bold mb-2">必須スキル</h2>
              <div className="flex flex-wrap gap-2">
                {requiredSkills.map((s) => (
                  <span key={s.code} className="badge bg-slate-100 text-slate-700">
                    {s.code} ≥ {s.minScore}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(job.compensationMin || job.compensationMax) && (
            <div className="mt-6">
              <h2 className="font-bold mb-2">報酬</h2>
              <div className="text-slate-700">
                ¥{(job.compensationMin ?? 0).toLocaleString()} 〜 ¥
                {(job.compensationMax ?? 0).toLocaleString()}
              </div>
            </div>
          )}

          <div className="mt-8 flex gap-3">
            {user?.role === 'ASPIRANT' ? (
              <ApplyButton jobId={job.id} />
            ) : (
              <Link href="/login" className="btn-primary">
                ログインして応募する
              </Link>
            )}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-bold mb-2">事務所について</h2>
          <div className="text-sm text-slate-500">
            {job.agency.companyName} ({job.agency.prefecture})　Trust Score:{' '}
            {job.agency.trustScore}
          </div>
          {job.agency.description && (
            <p className="mt-2 text-slate-700 text-sm">{job.agency.description}</p>
          )}
        </section>
      </main>
    </>
  );
}
