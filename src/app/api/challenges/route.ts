/**
 * GET /api/challenges?category=VOCAL
 *   - Public list of active challenges (with my attempts count if logged in)
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const category = url.searchParams.get('category');
    const where: any = { active: true };
    if (category) where.categoryCode = category;

    const challenges = await prisma.challenge.findMany({
      where,
      orderBy: [{ categoryCode: 'asc' }, { difficulty: 'asc' }],
    });

    const user = await getCurrentUser();
    let myAttempts: Record<string, number> = {};
    let myBestScores: Record<string, number> = {};
    if (user?.aspirantProfile) {
      const aId = user.aspirantProfile.id;
      const attempts = await prisma.challengeAttempt.findMany({
        where: { aspirantId: aId },
        select: { challengeId: true, finalScore: true },
      });
      for (const a of attempts) {
        myAttempts[a.challengeId] = (myAttempts[a.challengeId] ?? 0) + 1;
        if (a.finalScore != null) {
          myBestScores[a.challengeId] = Math.max(
            myBestScores[a.challengeId] ?? 0,
            a.finalScore,
          );
        }
      }
    }

    return ok({ challenges, myAttempts, myBestScores });
  } catch (err) {
    return handleError(err);
  }
}
