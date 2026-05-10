import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const challenge = await prisma.challenge.findUnique({
      where: { id: params.id },
    });
    if (!challenge) return fail('NOT_FOUND', 404);

    const user = await getCurrentUser();
    let attempts: any[] = [];
    if (user?.aspirantProfile) {
      attempts = await prisma.challengeAttempt.findMany({
        where: {
          aspirantId: user.aspirantProfile.id,
          challengeId: params.id,
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
    }
    return ok({ challenge, attempts });
  } catch (err) {
    return handleError(err);
  }
}
