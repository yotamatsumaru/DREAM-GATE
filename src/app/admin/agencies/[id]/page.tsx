import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Star } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import AgencyAdminActions from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminAgencyDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const agency = await prisma.agencyProfile.findUnique({
    where: { id: params.id },
    include: {
      user: true,
      jobs: { orderBy: { createdAt: 'desc' }, take: 10 },
      reviews: { orderBy: { createdAt: 'desc' }, take: 10 },
      payments: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  });
  if (!agency) notFound();

  return (
    <div>
      <Link
        href="/admin/agencies"
        className="inline-flex items-center gap-1 text-sm text-purple-600 hover:underline dark:text-purple-400"
      >
        <ArrowLeft className="w-4 h-4" />
        一覧に戻る
      </Link>
      <h1 className="text-2xl font-bold mt-2 mb-6 text-slate-900 dark:text-white">
        {agency.companyName}
      </h1>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-sm dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200">
          <Row k="法人名" v={agency.legalName || '-'} />
          <Row k="代表者" v={agency.representative || '-'} />
          <Row k="メール" v={agency.user.email} />
          <Row k="所在地" v={`${agency.prefecture} ${agency.address || ''}`} />
          <Row k="電話" v={agency.phone || '-'} />
          <Row k="WebSite" v={agency.websiteUrl || '-'} />
          <Row k="設立年" v={agency.foundedYear?.toString() || '-'} />
          <Row k="従業員" v={agency.employeeCount?.toString() || '-'} />
          <Row k="プラン" v={`${agency.subscriptionPlan} (${agency.subscriptionStatus})`} />
          <Row k="Stripe Customer" v={agency.stripeCustomerId || '-'} />
          <Row k="登録日" v={new Date(agency.createdAt).toLocaleString('ja-JP')} />
          <div className="pt-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">紹介文</div>
            <div className="whitespace-pre-wrap">{agency.description || '(なし)'}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 dark:bg-slate-900 dark:border-slate-800">
          <AgencyAdminActions
            agencyId={agency.id}
            verificationStatus={agency.verificationStatus}
            trustScore={agency.trustScore}
            trustBadge={agency.trustBadge}
            isActive={agency.user.isActive}
            userId={agency.userId}
          />
        </div>
      </div>

      <Section title={`案件 (${agency.jobs.length})`}>
        <table className="w-full text-sm">
          <thead className="text-xs text-slate-500 dark:text-slate-400">
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="text-left py-2">タイトル</th>
              <th className="text-left py-2">種別</th>
              <th className="text-left py-2">状態</th>
              <th className="text-left py-2">投稿日</th>
            </tr>
          </thead>
          <tbody className="text-slate-700 dark:text-slate-200">
            {agency.jobs.map((j) => (
              <tr
                key={j.id}
                className="border-b border-slate-200 last:border-0 dark:border-slate-800"
              >
                <td className="py-2">{j.title}</td>
                <td className="py-2">{j.jobType}</td>
                <td className="py-2">{j.status}</td>
                <td className="py-2 text-slate-500 dark:text-slate-400">
                  {new Date(j.createdAt).toLocaleDateString('ja-JP')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {agency.jobs.length === 0 && (
          <div className="text-slate-400 text-sm py-4 dark:text-slate-500">
            案件なし
          </div>
        )}
      </Section>

      <Section title={`レビュー (${agency.reviews.length})`}>
        {agency.reviews.length === 0 ? (
          <div className="text-slate-400 text-sm py-4 dark:text-slate-500">
            レビューなし
          </div>
        ) : (
          <ul className="space-y-2 text-sm">
            {agency.reviews.map((r) => (
              <li
                key={r.id}
                className="border-b border-slate-200 pb-2 dark:border-slate-800"
              >
                <div className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < r.rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  ))}
                  <span className="ml-2">{r.title}</span>
                </div>
                <div className="text-slate-600 text-xs dark:text-slate-400">
                  {r.body}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`決済履歴 (${agency.payments.length})`}>
        <table className="w-full text-sm">
          <thead className="text-xs text-slate-500 dark:text-slate-400">
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="text-left py-2">種別</th>
              <th className="text-left py-2">金額</th>
              <th className="text-left py-2">状態</th>
              <th className="text-left py-2">日時</th>
            </tr>
          </thead>
          <tbody className="text-slate-700 dark:text-slate-200">
            {agency.payments.map((p) => (
              <tr
                key={p.id}
                className="border-b border-slate-200 last:border-0 dark:border-slate-800"
              >
                <td className="py-2">{p.type}</td>
                <td className="py-2">¥{p.amount.toLocaleString()}</td>
                <td className="py-2">{p.status}</td>
                <td className="py-2 text-slate-500 dark:text-slate-400">
                  {new Date(p.createdAt).toLocaleString('ja-JP')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {agency.payments.length === 0 && (
          <div className="text-slate-400 text-sm py-4 dark:text-slate-500">
            決済なし
          </div>
        )}
      </Section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex">
      <div className="w-32 text-xs text-slate-500 dark:text-slate-400">{k}</div>
      <div className="flex-1 text-slate-800 dark:text-slate-200">{v}</div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-xl border border-slate-200 p-5 mb-6 dark:bg-slate-900 dark:border-slate-800">
      <h2 className="font-semibold mb-3 text-slate-900 dark:text-slate-100">
        {title}
      </h2>
      {children}
    </section>
  );
}
