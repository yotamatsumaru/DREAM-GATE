import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';
import MessageThread from '@/components/MessageThread';

export const dynamic = 'force-dynamic';

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: { applicationId?: string; scoutId?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const { applicationId, scoutId } = searchParams;

  // スレッド一覧を取得
  const threads = await getThreadsForUser(user.id, user.role);

  // 選択中スレッド
  let partnerLabel: string | undefined;
  if (applicationId) {
    const a = await prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        job: true,
        aspirant: true,
        agency: true,
      },
    });
    if (a) {
      partnerLabel =
        user.role === 'ASPIRANT'
          ? `${a.agency.companyName} / ${a.job.title}`
          : `${a.aspirant.displayName} / ${a.job.title}`;
    }
  }
  if (scoutId) {
    const s = await prisma.scout.findUnique({
      where: { id: scoutId },
      include: { aspirant: true, agency: true },
    });
    if (s) {
      partnerLabel =
        user.role === 'ASPIRANT'
          ? `${s.agency.companyName} - ${s.subject}`
          : `${s.aspirant.displayName} - ${s.subject}`;
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <h1 className="text-2xl font-bold mb-6">メッセージ</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <aside className="md:col-span-1 border border-gray-200 rounded-xl bg-white max-h-[70vh] overflow-y-auto">
          <div className="px-4 py-3 border-b font-semibold bg-gray-50 rounded-t-xl">
            スレッド一覧 ({threads.length})
          </div>
          {threads.length === 0 ? (
            <div className="p-6 text-sm text-gray-400">
              まだスレッドはありません。
              <br />
              応募やスカウトの受信からスタートしましょう。
            </div>
          ) : (
            <ul className="divide-y">
              {threads.map((t) => {
                const active =
                  (t.kind === 'application' && t.id === applicationId) ||
                  (t.kind === 'scout' && t.id === scoutId);
                const href =
                  t.kind === 'application'
                    ? `/messages?applicationId=${t.id}`
                    : `/messages?scoutId=${t.id}`;
                return (
                  <li key={`${t.kind}-${t.id}`}>
                    <Link
                      href={href}
                      className={`block p-3 hover:bg-pink-50 ${
                        active ? 'bg-pink-50 border-l-4 border-pink-500' : ''
                      }`}
                    >
                      <div className="text-xs text-gray-500">
                        {t.kind === 'application' ? '応募' : 'スカウト'} ・{' '}
                        {t.status}
                      </div>
                      <div className="font-medium text-sm truncate">
                        {t.partnerName}
                      </div>
                      <div className="text-xs text-gray-600 truncate">
                        {t.title}
                      </div>
                      {t.last && (
                        <div className="text-xs text-gray-400 truncate mt-1">
                          {t.last.body}
                        </div>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className="md:col-span-2">
          {applicationId || scoutId ? (
            <MessageThread
              applicationId={applicationId}
              scoutId={scoutId}
              currentUserId={user.id}
              partnerLabel={partnerLabel}
            />
          ) : (
            <div className="border border-gray-200 rounded-xl bg-white p-12 text-center text-gray-400">
              左のリストからスレッドを選択してください。
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

async function getThreadsForUser(userId: string, role: string) {
  if (role === 'ASPIRANT') {
    const aspirant = await prisma.aspirantProfile.findUnique({ where: { userId } });
    if (!aspirant) return [] as any[];
    const apps = await prisma.application.findMany({
      where: { aspirantId: aspirant.id },
      include: {
        job: { select: { id: true, title: true } },
        agency: { select: { id: true, companyName: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    const scouts = await prisma.scout.findMany({
      where: { aspirantId: aspirant.id },
      include: {
        agency: { select: { id: true, companyName: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return [
      ...apps.map((a) => ({
        kind: 'application' as const,
        id: a.id,
        title: a.job.title,
        partnerName: a.agency.companyName,
        last: a.messages[0],
        status: a.status,
        updatedAt: a.updatedAt,
      })),
      ...scouts.map((s) => ({
        kind: 'scout' as const,
        id: s.id,
        title: s.subject,
        partnerName: s.agency.companyName,
        last: s.messages[0],
        status: s.status,
        updatedAt: s.updatedAt,
      })),
    ].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  }

  if (role === 'AGENCY') {
    const agency = await prisma.agencyProfile.findUnique({ where: { userId } });
    if (!agency) return [] as any[];
    const apps = await prisma.application.findMany({
      where: { agencyId: agency.id },
      include: {
        job: { select: { id: true, title: true } },
        aspirant: { select: { id: true, displayName: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    const scouts = await prisma.scout.findMany({
      where: { agencyId: agency.id },
      include: {
        aspirant: { select: { id: true, displayName: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return [
      ...apps.map((a) => ({
        kind: 'application' as const,
        id: a.id,
        title: a.job.title,
        partnerName: a.aspirant.displayName,
        last: a.messages[0],
        status: a.status,
        updatedAt: a.updatedAt,
      })),
      ...scouts.map((s) => ({
        kind: 'scout' as const,
        id: s.id,
        title: s.subject,
        partnerName: s.aspirant.displayName,
        last: s.messages[0],
        status: s.status,
        updatedAt: s.updatedAt,
      })),
    ].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  }
  return [] as any[];
}
