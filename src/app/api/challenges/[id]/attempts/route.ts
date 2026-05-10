/**
 * POST /api/challenges/[id]/attempts
 *   Body: { mediaUrl?, metadata? }
 *   - Submit a challenge attempt
 *   - Run mock AI scoring → finalScore
 *   - Record SkillEvaluation (source=AI)
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { mockAiScore, recordTrialEvaluation } from '@/lib/skill/trial';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const body = await req.json().catch(() => ({}));

    const challenge = await prisma.challenge.findUnique({ where: { id: params.id } });
    if (!challenge) return fail('NOT_FOUND', 404);

    // 1. Run mock AI scoring
    const seed = `${aId}:${params.id}:${Date.now()}`;
    const ai = mockAiScore({
      categoryCode: challenge.categoryCode,
      difficulty: challenge.difficulty,
      metadataSeed: seed,
    });

    // 2. Persist attempt
    const attempt = await prisma.challengeAttempt.create({
      data: {
        aspirantId: aId,
        challengeId: params.id,
        mediaUrl: body.mediaUrl ?? null,
        mediaType: challenge.mediaType,
        aiScore: ai.score,
        aiFeedback: ai.feedback,
        finalScore: ai.score,
        status: 'AI_SCORED',
        metadataJson: JSON.stringify(body.metadata ?? {}),
      },
    });

    // 3. Hook into SkillEvaluation pipeline
    await recordTrialEvaluation({
      aspirantId: aId,
      categoryCode: challenge.categoryCode,
      score: ai.score,
      source: 'CHALLENGE_AI',
      comment: `[Challenge] ${challenge.title} - ${ai.feedback}`,
    });

    return ok({ attempt });
  } catch (err) {
    return handleError(err);
  }
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const attempts = await prisma.challengeAttempt.findMany({
      where: { aspirantId: aId, challengeId: params.id },
      orderBy: { createdAt: 'desc' },
    });
    return ok({ attempts });
  } catch (err) {
    return handleError(err);
  }
}
