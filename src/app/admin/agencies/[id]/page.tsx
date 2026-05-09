import Link from 'next/link';
import { notFound } from 'next/navigation';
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
      <Link href="/admin/agencies" className="text-sm text-purple-600 hover:underline">
        ← 一覧に戻る
      </Link>
      <h1 className="text-2xl font-bold mt-2 mb-6">{agency.companyName}</h1>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="md:col-span-2 bg-white rounded-xl border p-5 space-y-2 text-sm">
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
            <div className="text-xs text-gray-500">紹介文</div>
            <div className="whitespace-pre-wrap">{agency.description || '(なし)'}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5">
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
          <thead className="text-xs text-gray-500">
            <tr className="border-b">
              <th className="text-left py-2">タイトル</th>
              <th className="text-left py-2">種別</th>
              <th className="text-left py-2">状態</th>
              <th className="text-left py-2">投稿日</th>
            </tr>
          </thead>
          <tbody>
            {agency.jobs.map((j) => (
              <tr key={j.id} className="border-b last:border-0">
                <td className="py-2">{j.title}</td>
                <td className="py-2">{j.jobType}</td>
                <td className="py-2">{j.status}</td>
                <td className="py-2 text-gray-500">
                  {new Date(j.createdAt).toLocaleDateString('ja-JP')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {agency.jobs.length === 0 && <div className="text-gray-400 text-sm py-4">案件なし</div>}
      </Section>

      <Section title={`レビュー (${agency.reviews.length})`}>
        {agency.reviews.length === 0 ? (
          <div className="text-gray-400 text-sm py-4">レビューなし</div>
        ) : (
          <ul className="space-y-2 text-sm">
            {agency.reviews.map((r) => (
              <li key={r.id} className="border-b pb-2">
                <div className="font-semibold">
                  {'★'.repeat(r.rating)}
                  <span className="text-gray-300">{'★'.repeat(5 - r.rating)}</span>{' '}
                  {r.title}
                </div>
                <div className="text-gray-600 text-xs">{r.body}</div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`決済履歴 (${agency.payments.length})`}>
        <table className="w-full text-sm">
          <thead className="text-xs text-gray-500">
            <tr className="border-b">
              <th className="text-left py-2">種別</th>
              <th className="text-left py-2">金額</th>
              <th className="text-left py-2">状態</th>
              <th className="text-left py-2">日時</th>
            </tr>
          </thead>
          <tbody>
            {agency.payments.map((p) => (
              <tr key={p.id} className="border-b last:border-0">
                <td className="py-2">{p.type}</td>
                <td className="py-2">¥{p.amount.toLocaleString()}</td>
                <td className="py-2">{p.status}</td>
                <td className="py-2 text-gray-500">
                  {new Date(p.createdAt).toLocaleString('ja-JP')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {agency.payments.length === 0 && (
          <div className="text-gray-400 text-sm py-4">決済なし</div>
        )}
      </Section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex">
      <div className="w-32 text-xs text-gray-500">{k}</div>
      <div className="flex-1">{v}</div>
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
    <section className="bg-white rounded-xl border p-5 mb-6">
      <h2 className="font-semibold mb-3">{title}</h2>
      {children}
    </section>
  );
}
