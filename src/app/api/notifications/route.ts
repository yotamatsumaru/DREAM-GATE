import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { NotificationMarkReadSchema } from '@/lib/validation';

/**
 * GET /api/notifications?unreadOnly=1&limit=20
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const unreadOnly = url.searchParams.get('unreadOnly') === '1';
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '50', 10), 100);

    const where: any = { userId: user.id };
    if (unreadOnly) where.readAt = null;

    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      prisma.notification.count({
        where: { userId: user.id, readAt: null },
      }),
    ]);

    return ok({ items, unreadCount });
  } catch (e) {
    return handleError(e);
  }
}

/**
 * POST /api/notifications  body: { ids?: [], all?: bool }
 * 既読化
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const json = await req.json();
    const data = NotificationMarkReadSchema.parse(json);

    if (data.all) {
      const r = await prisma.notification.updateMany({
        where: { userId: user.id, readAt: null },
        data: { readAt: new Date() },
      });
      return ok({ updated: r.count });
    }

    if (data.ids && data.ids.length > 0) {
      const r = await prisma.notification.updateMany({
        where: { userId: user.id, id: { in: data.ids }, readAt: null },
        data: { readAt: new Date() },
      });
      return ok({ updated: r.count });
    }

    return fail('NO_TARGET', 400);
  } catch (e) {
    return handleError(e);
  }
}
