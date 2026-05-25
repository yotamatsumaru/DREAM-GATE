import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { MessageCreateSchema } from '@/lib/validation';

/**
 * GET /api/messages?applicationId=... or ?scoutId=...
 * 指定スレッドのメッセージ一覧を返す。
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const applicationId = url.searchParams.get('applicationId') || undefined;
    const scoutId = url.searchParams.get('scoutId') || undefined;

    if (!applicationId && !scoutId) {
      // スレッド一覧モード: ユーザーが参加している application/scout を返す
      const threads = await listThreadsForUser(user.id, user.role);
      return ok({ threads });
    }

    // 認可チェック
    await assertAccess(user.id, user.role, { applicationId, scoutId });

    const messages = await prisma.message.findMany({
      where: { applicationId, scoutId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: {
          select: { id: true, email: true, role: true },
        },
      },
    });

    // 既読マーク（自分以外の送信メッセージ）
    await prisma.message.updateMany({
      where: {
        applicationId,
        scoutId,
        senderId: { not: user.id },
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    return ok({ messages });
  } catch (e) {
    return handleError(e);
  }
}

/**
 * POST /api/messages
 * { applicationId | scoutId, body }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const json = await req.json();
    const data = MessageCreateSchema.parse(json);

    await assertAccess(user.id, user.role, {
      applicationId: data.applicationId,
      scoutId: data.scoutId,
    });

    const message = await prisma.message.create({
      data: {
        applicationId: data.applicationId,
        scoutId: data.scoutId,
        senderId: user.id,
        body: data.body,
      },
    });

    // 相手に通知
    const recipientUserId = await findRecipientUserId(user.id, {
      applicationId: data.applicationId,
      scoutId: data.scoutId,
    });
    if (recipientUserId) {
      await prisma.notification.create({
        data: {
          userId: recipientUserId,
          type: 'MESSAGE',
          title: '新しいメッセージが届きました',
          body: data.body.slice(0, 80),
          linkUrl: data.applicationId
            ? `/messages?applicationId=${data.applicationId}`
            : `/messages?scoutId=${data.scoutId}`,
        },
      });
    }

    return ok({ message });
  } catch (e) {
    return handleError(e);
  }
}

// =====================================================================
// helpers
// =====================================================================

async function assertAccess(
  userId: string,
  role: string,
  ref: { applicationId?: string; scoutId?: string },
) {
  if (ref.applicationId) {
    const app = await prisma.application.findUnique({
      where: { id: ref.applicationId },
      include: {
        aspirant: { include: { user: true } },
        agency: { include: { user: true } },
      },
    });
    if (!app) throw new Error('NOT_FOUND');
    if (
      role === 'ADMIN' ||
      app.aspirant.user.id === userId ||
      app.agency.user.id === userId
    ) {
      return;
    }
    throw new Error('FORBIDDEN');
  }
  if (ref.scoutId) {
    const sc = await prisma.scout.findUnique({
      where: { id: ref.scoutId },
      include: {
        aspirant: { include: { user: true } },
        agency: { include: { user: true } },
      },
    });
    if (!sc) throw new Error('NOT_FOUND');
    if (
      role === 'ADMIN' ||
      sc.aspirant.user.id === userId ||
      sc.agency.user.id === userId
    ) {
      return;
    }
    throw new Error('FORBIDDEN');
  }
}

async function findRecipientUserId(
  senderId: string,
  ref: { applicationId?: string; scoutId?: string },
) {
  if (ref.applicationId) {
    const a = await prisma.application.findUnique({
      where: { id: ref.applicationId },
      include: { aspirant: { include: { user: true } }, agency: { include: { user: true } } },
    });
    if (!a) return null;
    return a.aspirant.user.id === senderId ? a.agency.user.id : a.aspirant.user.id;
  }
  if (ref.scoutId) {
    const s = await prisma.scout.findUnique({
      where: { id: ref.scoutId },
      include: { aspirant: { include: { user: true } }, agency: { include: { user: true } } },
    });
    if (!s) return null;
    return s.aspirant.user.id === senderId ? s.agency.user.id : s.aspirant.user.id;
  }
  return null;
}

async function listThreadsForUser(userId: string, role: string) {
  if (role === 'ASPIRANT') {
    const aspirant = await prisma.aspirantProfile.findUnique({ where: { userId } });
    if (!aspirant) return [];
    const apps = await prisma.application.findMany({
      where: { aspirantId: aspirant.id },
      include: {
        job: { select: { id: true, title: true } },
        agency: { select: { id: true, companyName: true, logoUrl: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    const scouts = await prisma.scout.findMany({
      where: { aspirantId: aspirant.id },
      include: {
        agency: { select: { id: true, companyName: true, logoUrl: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return [
      ...apps.map((a) => ({
        kind: 'application' as const,
        id: a.id,
        title: `応募: ${a.job.title}`,
        partnerName: a.agency.companyName,
        partnerLogo: a.agency.logoUrl,
        last: a.messages[0] || null,
        status: a.status,
        updatedAt: a.updatedAt,
      })),
      ...scouts.map((s) => ({
        kind: 'scout' as const,
        id: s.id,
        title: `スカウト: ${s.subject}`,
        partnerName: s.agency.companyName,
        partnerLogo: s.agency.logoUrl,
        last: s.messages[0] || null,
        status: s.status,
        updatedAt: s.updatedAt,
      })),
    ].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  }

  if (role === 'AGENCY') {
    const agency = await prisma.agencyProfile.findUnique({ where: { userId } });
    if (!agency) return [];
    const apps = await prisma.application.findMany({
      where: { agencyId: agency.id },
      include: {
        job: { select: { id: true, title: true } },
        aspirant: { select: { id: true, displayName: true, avatarUrl: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    const scouts = await prisma.scout.findMany({
      where: { agencyId: agency.id },
      include: {
        aspirant: { select: { id: true, displayName: true, avatarUrl: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return [
      ...apps.map((a) => ({
        kind: 'application' as const,
        id: a.id,
        title: `応募: ${a.job.title}`,
        partnerName: a.aspirant.displayName,
        partnerLogo: a.aspirant.avatarUrl,
        last: a.messages[0] || null,
        status: a.status,
        updatedAt: a.updatedAt,
      })),
      ...scouts.map((s) => ({
        kind: 'scout' as const,
        id: s.id,
        title: `スカウト: ${s.subject}`,
        partnerName: s.aspirant.displayName,
        partnerLogo: s.aspirant.avatarUrl,
        last: s.messages[0] || null,
        status: s.status,
        updatedAt: s.updatedAt,
      })),
    ].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  }

  return [];
}
