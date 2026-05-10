import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Dumbbell, ArrowLeft } from 'lucide-react';
import Nav from '@/components/Nav';
import { getCurrentUser } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const DRILLS: Array<{ code: string; name: string; description: string }> = [
  { code: 'VOCAL', name: '歌唱', description: 'ピッチホールド・スケール反復・カラオケ風採点' },
  { code: 'DANCE', name: 'ダンス', description: '8カウント反復・アイソレーション基礎・ミラー' },
  { code: 'ACTING', name: '演技', description: '台詞シャドーイング・感情切替・台詞置換' },
  { code: 'MC', name: 'トーク', description: '早口言葉・30秒スピーチ・即興言い換え' },
  { code: 'VISUAL', name: 'ルックス', description: 'ライティング検出・身だしなみ自己採点' },
  { code: 'SNS', name: 'SNS', description: '3秒フック練習・縦動画構成テンプレ' },
];

export default async function TrainingHubPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ASPIRANT' || !user.aspirantProfile) redirect('/agency');

  const skills = await prisma.aspirantSkill.findMany({
    where: { aspirantId: user.aspirantProfile.id },
    include: { category: true },
  });
  const myMap = new Map(skills.map((s) => [s.category.code, s.finalScore]));

  return (
    <>
      <Nav />
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div>
          <Link
            href="/dashboard"
            className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            ダッシュボードに戻る
          </Link>
          <h1 className="text-2xl font-bold mt-1 inline-flex items-center gap-2 text-slate-900 dark:text-white">
            <Dumbbell className="w-6 h-6 text-sky-500" />
            AIコーチ練習
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            軸ごとの反復ドリル。練習結果は時系列でグラフ化され、30日後の伸びが見えます。
          </p>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {DRILLS.map((d) => {
            const score = myMap.get(d.code) ?? 0;
            return (
              <Link
                key={d.code}
                href={`/dashboard/training/${d.code}`}
                className="card p-4 hover:border-sky-300 hover:shadow"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="badge bg-slate-100 dark:bg-slate-800">{d.code}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    現在 {score}
                  </span>
                </div>
                <div className="font-bold text-slate-900 dark:text-white">{d.name}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {d.description}
                </p>
              </Link>
            );
          })}
        </div>
      </main>
    </>
  );
}
