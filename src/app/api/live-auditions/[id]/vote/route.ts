/**
 * POST /api/live-auditions/[id]/vote
 *   Body: { performerId, scoreVocal?, scoreDance?, ..., overall? }
 *   - Records a vote
 *   - Auditions feed AUDITION-source SkillEvaluation when audition ends
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await requireRole('ASPIRANT'); // viewers can vote; we accept any logged-in
    const body = await req.json();
    const performer = await prisma.livePerformer.findUnique({
      where: { id: body.performerId },
    });
    if (!performer || performer.auditionId !== params.id) return fail('NOT_FOUND', 404);

    const vote = await prisma.liveVote.upsert({
      where: { performerId_voterUserId: { performerId: body.performerId, voterUserId: user.id } },
      create: {
        auditionId: params.id,
        performerId: body.performerId,
        voterUserId: user.id,
        voterRole: 'VIEWER',
        scoreVocal: body.scoreVocal ?? null,
        scoreDance: body.scoreDance ?? null,
        scoreActing: body.scoreActing ?? null,
        scoreMc: body.scoreMc ?? null,
        scoreVisual: body.scoreVisual ?? null,
        scoreSns: body.scoreSns ?? null,
        overall: body.overall ?? null,
      },
      update: {
        scoreVocal: body.scoreVocal ?? null,
        scoreDance: body.scoreDance ?? null,
        scoreActing: body.scoreActing ?? null,
        scoreMc: body.scoreMc ?? null,
        scoreVisual: body.scoreVisual ?? null,
        scoreSns: body.scoreSns ?? null,
        overall: body.overall ?? null,
      },
    });
    return ok({ vote });
  } catch (err) {
    return handleError(err);
  }
}
