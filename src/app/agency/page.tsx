import { redirect } from 'next/navigation';
import Link from 'next/link';
import Nav from '@/components/Nav';
import { getCurrentUser } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';
import { SUBSCRIPTION_PLANS } from '@/lib/stripe/client';

export default async function AgencyDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'AGENCY' || !user.agencyProfile) redirect('/dashboard');

  const agId = user.agencyProfile.id;
  const [jobs, scouts, applications] = await Promise.all([
    prisma.job.findMany({
      where: { agencyId: agId },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.scout.findMany({
      where: { agencyId: agId },
      include: { aspirant: { select: { displayName: true, rank: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.application.findMany({
      where: { agencyId: agId },
      include: {
        job: { select: { title: true } },
        aspirant: {
          select: { displayName: true, rank: true, totalScore: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ]);

  const profile = user.agencyProfile;
  const planInfo =
    SUBSCRIPTION_PLANS[profile.subscriptionPlan as keyof typeof SUBSCRIPTION_PLANS] ??
    SUBSCRIPTION_PLANS.FREE;

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <section className="card p-6 bg-gradient-to-r from-accent-400/10 to-brand-50">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">事務所ダッシュボード</p>
              <h1 className="text-2xl font-bold">{profile.companyName}</h1>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className={`badge ${
                    profile.verificationStatus === 'APPROVED'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {profile.verificationStatus === 'APPROVED'
                    ? '審査済み'
                    : '審査中'}
                </span>
                <span className="badge bg-slate-100 text-slate-700">
                  Plan: {planInfo.name}
                </span>
                <span className="text-sm text-slate-600">
                  Trust Score: {profile.trustScore}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/agency/jobs/new" className="btn-primary">
                案件を作成
              </Link>
              <Link href="/agency/billing" className="btn-secondary">
                プラン変更
              </Link>
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold">公開中・下書きの案件</h2>
            <Link href="/agency/jobs/new" className="text-sm text-brand-600">
              + 新規作成
            </Link>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {jobs.length === 0 && (
              <div className="card p-6 text-slate-500 text-sm">
                案件がありません。
              </div>
            )}
            {jobs.map((j) => (
              <Link
                key={j.id}
                href={`/agency/jobs/${j.id}`}
                className="card p-4 hover:border-accent-500"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{j.title}</h3>
                  <span
                    className={`badge ${
                      j.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {j.status}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {j.genre} / {j.prefecture ?? '指定なし'} / {j.jobType}
                </div>
              </Link>
            ))}
          </div>
        </section>

        <div className="grid md:grid-cols-2 gap-6">
          <section>
            <h2 className="text-lg font-bold mb-3">送信したスカウト</h2>
            {scouts.length === 0 && (
              <div className="card p-4 text-sm text-slate-500">
                まだスカウトを送信していません
              </div>
            )}
            <div className="space-y-2">
              {scouts.map((s) => (
                <div key={s.id} className="card p-4">
                  <div className="flex items-center justify-between">
                    <b>{s.aspirant.displayName}</b>
                    <span className="badge bg-slate-100 text-slate-700">
                      {s.status}
                    </span>
                  </div>
                  <div className="text-sm text-slate-600 mt-1">{s.subject}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    Rank {s.aspirant.rank} / Match {s.matchScore ?? '-'}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3">受信した応募</h2>
            {applications.length === 0 && (
              <div className="card p-4 text-sm text-slate-500">
                応募はまだありません
              </div>
            )}
            <div className="space-y-2">
              {applications.map((a) => (
                <div key={a.id} className="card p-4">
                  <div className="flex items-center justify-between">
                    <b>{a.aspirant.displayName}</b>
                    <span className="badge bg-slate-100 text-slate-700">
                      {a.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {a.job.title} / Rank {a.aspirant.rank} / Match {a.matchScore ?? '-'}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
