import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Sparkles, Pencil, User, BarChart3 } from 'lucide-react';
import Nav from '@/components/Nav';
import { RankBadge } from '@/components/RankBadge';
import SkillRadarChart from '@/components/skill/SkillRadarChart';
import { getCurrentUser } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';
import { recommendJobsForAspirant } from '@/lib/matching/recommend';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ASPIRANT' || !user.aspirantProfile) redirect('/agency');

  const aspId = user.aspirantProfile.id;
  const [skills, categories, scouts, applications, recs] = await Promise.all([
    prisma.aspirantSkill.findMany({
      where: { aspirantId: aspId },
      include: { category: true },
      orderBy: { finalScore: 'desc' },
    }),
    prisma.skillCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.scout.findMany({
      where: { aspirantId: aspId },
      include: { agency: { select: { companyName: true, trustBadge: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.application.findMany({
      where: { aspirantId: aspId },
      include: { job: { select: { title: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    recommendJobsForAspirant(aspId, 5),
  ]);

  const profile = user.aspirantProfile;

  // レーダーチャート用のデータ (カテゴリ順、未登録は 0)
  const radarData = categories.map((c) => {
    const sk = skills.find((s) => s.categoryId === c.id);
    return { label: c.name, value: sk?.finalScore ?? 0, code: c.code };
  });
  const hasAnySkill = skills.some((s) => s.finalScore > 0);

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Hero */}
        <section className="card p-6 bg-gradient-to-r from-brand-50 to-accent-400/10 dark:from-brand-500/10 dark:to-accent-500/10 border-brand-200 dark:border-brand-500/30">
          <div className="grid md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">ようこそ</p>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {profile.displayName} さん
              </h1>
              <div className="flex items-center gap-3 mt-2">
                <RankBadge rank={profile.rank} />
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  Total Score:{' '}
                  <b className="text-slate-900 dark:text-white">
                    {profile.totalScore}
                  </b>{' '}
                  / 1000
                </span>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                <Link href="/dashboard/skills/visualize" className="btn-primary">
                  <BarChart3 className="w-4 h-4" />
                  スキルを可視化する
                </Link>
                <Link href="/dashboard/skills" className="btn-secondary">
                  <Pencil className="w-4 h-4" />
                  スキルを編集
                </Link>
                <Link href="/dashboard/profile" className="btn-secondary">
                  <User className="w-4 h-4" />
                  プロフィール
                </Link>
              </div>
            </div>
            {/* ミニ レーダーチャート */}
            <div className="flex justify-center">
              {hasAnySkill ? (
                <SkillRadarChart
                  data={radarData}
                  size={220}
                  showLegend={false}
                />
              ) : (
                <div className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">
                  <Sparkles className="w-8 h-8 mx-auto text-brand-400 mb-2" />
                  スキルを登録するとここにレーダーチャートが表示されます
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Skills */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              スキル
            </h2>
            {hasAnySkill && (
              <Link
                href="/dashboard/skills/visualize"
                className="text-xs text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                詳細を可視化
              </Link>
            )}
          </div>
          {skills.length === 0 ? (
            <div className="card p-6 text-slate-500 dark:text-slate-400 text-sm">
              まだスキルが登録されていません。
              <Link
                href="/dashboard/skills"
                className="text-brand-600 dark:text-brand-400 underline ml-1"
              >
                スキルを登録する
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {skills.map((s) => (
                <div key={s.id} className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {s.category.name}
                    </span>
                    <span className="text-2xl font-bold text-brand-600 dark:text-brand-400 tabular-nums">
                      {s.finalScore}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-brand-500 to-accent-500"
                      style={{ width: `${s.finalScore}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    自己: {s.selfScore} / 検証: {s.verifiedScore}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recommended Jobs */}
        <section>
          <h2 className="text-lg font-bold mb-3">あなたへのおすすめ案件</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {recs.length === 0 && (
              <div className="card p-6 text-slate-500 text-sm">
                公開中の案件がありません。
              </div>
            )}
            {recs.map(({ job, match }) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="card p-4 hover:border-brand-300 hover:shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {job.agency.companyName}
                  </span>
                  <span className="badge bg-brand-100 text-brand-700">
                    Match {match.total}
                  </span>
                </div>
                <h3 className="font-bold mt-1">{job.title}</h3>
                <div className="flex flex-wrap gap-1 mt-2">
                  <span className="badge bg-slate-100 text-slate-700">
                    {job.genre}
                  </span>
                  {job.prefecture && (
                    <span className="badge bg-slate-100 text-slate-700">
                      {job.prefecture}
                    </span>
                  )}
                </div>
                <ul className="text-xs text-slate-500 mt-2 space-y-0.5">
                  {match.reasons.slice(0, 2).map((r, i) => (
                    <li key={i}>・ {r}</li>
                  ))}
                </ul>
              </Link>
            ))}
          </div>
        </section>

        {/* Scouts & Applications */}
        <div className="grid md:grid-cols-2 gap-6">
          <section>
            <h2 className="text-lg font-bold mb-3">届いたスカウト</h2>
            <div className="space-y-2">
              {scouts.length === 0 && (
                <div className="card p-4 text-sm text-slate-500">
                  まだスカウトはありません
                </div>
              )}
              {scouts.map((s) => (
                <div key={s.id} className="card p-4">
                  <div className="flex items-center justify-between text-sm">
                    <b>{s.agency.companyName}</b>
                    <span className="text-xs text-slate-500">
                      {new Date(s.createdAt).toLocaleDateString('ja-JP')}
                    </span>
                  </div>
                  <div className="text-sm mt-1">{s.subject}</div>
                  <span className="badge bg-slate-100 text-slate-700 mt-2">
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold mb-3">応募ステータス</h2>
            <div className="space-y-2">
              {applications.length === 0 && (
                <div className="card p-4 text-sm text-slate-500">
                  まだ応募はありません
                </div>
              )}
              {applications.map((a) => (
                <div key={a.id} className="card p-4">
                  <div className="text-sm font-bold">{a.job.title}</div>
                  <div className="flex items-center gap-2 mt-1 text-xs">
                    <span className="badge bg-slate-100 text-slate-700">
                      {a.status}
                    </span>
                    {a.matchScore != null && (
                      <span className="text-slate-500">
                        Match {a.matchScore}
                      </span>
                    )}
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
