/** POST /api/live-auditions/[id]/signup — aspirant joins as performer */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;

    const audition = await prisma.liveAudition.findUnique({ where: { id: params.id } });
    if (!audition) return fail('NOT_FOUND', 404);
    if (audition.status === 'ENDED') return fail('AUDITION_ENDED', 400);

    const count = await prisma.livePerformer.count({ where: { auditionId: params.id } });
    const performer = await prisma.livePerformer.upsert({
      where: { auditionId_aspirantId: { auditionId: params.id, aspirantId: aId } },
      create: {
        auditionId: params.id,
        aspirantId: aId,
        orderIndex: count,
      },
      update: {},
    });
    return ok({ performer });
  } catch (err) {
    return handleError(err);
  }
}
