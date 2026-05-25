/**
 * GET /api/training?category=MC
 *   - Recent training sessions for the aspirant
 *
 * POST /api/training
 *   Body: { categoryCode, drillType, durationSec, score? }
 *   - Records a training session, computes improvement from previous
 *   - Small contribution to SkillEvaluation (capped, source=AI/training)
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';
import { mockAiScore, recordTrialEvaluation } from '@/lib/skill/trial';

export async function GET(req: NextRequest) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const url = new URL(req.url);
    const category = url.searchParams.get('category');

    const where: any = { aspirantId: aId };
    if (category) where.categoryCode = category;

    const sessions = await prisma.trainingSession.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return ok({ sessions });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const body = await req.json();

    const seed = `${aId}:${body.drillType}:${Date.now()}`;
    const ai = mockAiScore({
      categoryCode: body.categoryCode,
      difficulty: 1,
      metadataSeed: seed,
    });
    const score = typeof body.score === 'number' ? body.score : ai.score;

    const last = await prisma.trainingSession.findFirst({
      where: { aspirantId: aId, categoryCode: body.categoryCode },
      orderBy: { createdAt: 'desc' },
    });
    const improvement = last?.score != null ? score - last.score : null;

    const session = await prisma.trainingSession.create({
      data: {
        aspirantId: aId,
        categoryCode: body.categoryCode,
        drillType: body.drillType,
        durationSec: body.durationSec ?? 60,
        score,
        improvement,
        metadataJson: JSON.stringify(body.metadata ?? {}),
      },
    });

    // Training contributes mildly to skills via TRAINING source (=AI)
    await recordTrialEvaluation({
      aspirantId: aId,
      categoryCode: body.categoryCode,
      score,
      source: 'TRAINING',
      comment: `[Training] ${body.drillType}`,
    });

    return ok({ session, aiFeedback: ai.feedback, improvement });
  } catch (err) {
    return handleError(err);
  }
}
