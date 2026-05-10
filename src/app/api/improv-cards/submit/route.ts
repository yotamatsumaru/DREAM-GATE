/**
 * POST /api/improv-cards/submit
 *   Body: { drawId, mediaUrl?, metadata? }
 *   - Submit performance for an improv card
 *   - AI scoring x rarity factor → SkillEvaluation (ACTING)
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { mockAiScore, recordTrialEvaluation } from '@/lib/skill/trial';

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const body = await req.json();

    const draw = await prisma.improvDraw.findUnique({
      where: { id: body.drawId },
      include: { card: true },
    });
    if (!draw || draw.aspirantId !== aId) return fail('NOT_FOUND', 404);

    const seed = `${aId}:${draw.cardId}:${Date.now()}`;
    const ai = mockAiScore({
      categoryCode: 'ACTING',
      difficulty: draw.card.rarity === 'UR' ? 5 : draw.card.rarity === 'SR' ? 4 : 2,
      metadataSeed: seed,
    });
    const finalScore = Math.min(100, Math.round(ai.score * draw.card.scoreFactor));

    await prisma.improvDraw.update({
      where: { id: draw.id },
      data: { score: finalScore },
    });

    // Improv contributes to ACTING (and a smaller bump to MC)
    await recordTrialEvaluation({
      aspirantId: aId,
      categoryCode: 'ACTING',
      score: finalScore,
      source: 'IMPROV',
      comment: `[Improv ${draw.card.rarity}] ${draw.card.title}: ${ai.feedback}`,
      recalc: false,
    });
    await recordTrialEvaluation({
      aspirantId: aId,
      categoryCode: 'MC',
      score: Math.round(finalScore * 0.7),
      source: 'IMPROV',
      comment: `[Improv side-channel] ${draw.card.title}`,
    });

    return ok({ finalScore, feedback: ai.feedback, card: draw.card });
  } catch (err) {
    return handleError(err);
  }
}
