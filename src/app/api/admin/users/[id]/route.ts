import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { AdminUserToggleSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const admin = await requireRole('ADMIN');
    const data = AdminUserToggleSchema.parse(await req.json());

    const user = await prisma.user.findUnique({ where: { id: params.id } });
    if (!user) return fail('NOT_FOUND', 404);
    if (user.role === 'ADMIN' && !data.isActive) {
      return fail('CANNOT_DEACTIVATE_ADMIN', 400);
    }

    const updated = await prisma.user.update({
      where: { id: params.id },
      data: { isActive: data.isActive },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: data.isActive ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
        target: `User:${params.id}`,
        metadata: JSON.stringify({ reason: data.reason }),
      },
    });

    return ok({ user: { id: updated.id, isActive: updated.isActive } });
  } catch (e) {
    return handleError(e);
  }
}
