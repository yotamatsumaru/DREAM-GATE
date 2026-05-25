/**
 * GET /api/live-auditions
 *   - List scheduled / live auditions
 *
 * POST /api/live-auditions
 *   Admin only: create a new audition
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireRole } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';

export async function GET() {
  try {
    const auditions = await prisma.liveAudition.findMany({
      where: { status: { in: ['SCHEDULED', 'LIVE'] } },
      include: {
        performers: { include: { votes: { take: 1 } } },
        _count: { select: { performers: true, votes: true } },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    const user = await getCurrentUser();
    let mySignups: string[] = [];
    if (user?.aspirantProfile) {
      const performers = await prisma.livePerformer.findMany({
        where: { aspirantId: user.aspirantProfile.id },
        select: { auditionId: true },
      });
      mySignups = performers.map((p) => p.auditionId);
    }

    return ok({ auditions, mySignups });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole('ADMIN');
    const body = await req.json();
    const audition = await prisma.liveAudition.create({
      data: {
        title: body.title,
        description: body.description ?? null,
        hostUserId: user.id,
        scheduledAt: new Date(body.scheduledAt),
      },
    });
    return ok({ audition });
  } catch (err) {
    return handleError(err);
  }
}
