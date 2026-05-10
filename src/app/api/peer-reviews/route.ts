/**
 * GET /api/peer-reviews
 *   - Returns 3 random peer attempts to review (anonymized)
 *   - Plus my pending stats (have I earned the right to be reviewed?)
 *
 * POST /api/peer-reviews
 *   Body: { targetAttemptId, scoreVocal?, scoreDance?, ..., comment? }
 *   - Save a peer review
 *   - When 3+ reviews exist for an attempt, aggregate and feed back into SkillEvaluation
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { aggregatePeerScores, recordTrialEvaluation } from '@/lib/skill/trial';

export async function GET() {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;

    // Already-reviewed attempt ids by me
    const mine = await prisma.peerReview.findMany({
      where: { reviewerId: aId },
      select: { targetAttemptId: true },
    });
    const reviewedIds = new Set(mine.map((m) => m.targetAttemptId));

    // Find candidate attempts (not mine, not already reviewed)
    const candidates = await prisma.challengeAttempt.findMany({
      where: {
        aspirantId: { not: aId },
        status: { in: ['AI_SCORED', 'HUMAN_REVIEWED'] },
        id: { notIn: Array.from(reviewedIds) },
      },
      include: { challenge: true },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    // Pick 3 random with anonymization
    const shuffled = candidates.sort(() => Math.random() - 0.5).slice(0, 3);
    const anon = shuffled.map((a) => ({
      id: a.id,
      challenge: {
        title: a.challenge.title,
        categoryCode: a.challenge.categoryCode,
        description: a.challenge.description,
      },
      mediaUrl: a.mediaUrl,
      mediaType: a.mediaType,
      anonId: `アイドル候補 #${a.id.slice(-4)}`,
    }));

    // My own reviewer stats
    const myReviewCount = await prisma.peerReview.count({ where: { reviewerId: aId } });

    return ok({ candidates: anon, myReviewCount });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const body = await req.json();

    const targetAttemptId: string = body.targetAttemptId;
    if (!targetAttemptId) return fail('MISSING_TARGET', 400);

    const target = await prisma.challengeAttempt.findUnique({
      where: { id: targetAttemptId },
      include: { challenge: true },
    });
    if (!target) return fail('NOT_FOUND', 404);
    if (target.aspirantId === aId) return fail('CANNOT_REVIEW_OWN', 400);

    // Save review (upsert by unique key)
    const review = await prisma.peerReview.upsert({
      where: {
        reviewerId_targetAttemptId: { reviewerId: aId, targetAttemptId },
      },
      create: {
        reviewerId: aId,
        targetAttemptId,
        scoreVocal: body.scoreVocal ?? null,
        scoreDance: body.scoreDance ?? null,
        scoreActing: body.scoreActing ?? null,
        scoreMc: body.scoreMc ?? null,
        scoreVisual: body.scoreVisual ?? null,
        scoreSns: body.scoreSns ?? null,
        comment: body.comment ?? null,
      },
      update: {
        scoreVocal: body.scoreVocal ?? null,
        scoreDance: body.scoreDance ?? null,
        scoreActing: body.scoreActing ?? null,
        scoreMc: body.scoreMc ?? null,
        scoreVisual: body.scoreVisual ?? null,
        scoreSns: body.scoreSns ?? null,
        comment: body.comment ?? null,
      },
    });

    // Aggregate when ≥3 reviews
    const reviews = await prisma.peerReview.findMany({
      where: { targetAttemptId },
    });
    if (reviews.length >= 3) {
      const agg = aggregatePeerScores(reviews);
      // Feed each non-null axis back into SkillEvaluation
      for (const [code, score] of Object.entries(agg)) {
        if (score == null) continue;
        await recordTrialEvaluation({
          aspirantId: target.aspirantId,
          categoryCode: code,
          score,
          source: 'PEER',
          comment: `[Peer x${reviews.length}] ${target.challenge.title}`,
          recalc: false,
        });
      }
      // Final recalc once
      const { recalcAspirantSkills } = await import('@/lib/skill/scoring');
      await recalcAspirantSkills(target.aspirantId);
    }

    return ok({ review, reviewCount: reviews.length });
  } catch (err) {
    return handleError(err);
  }
}
