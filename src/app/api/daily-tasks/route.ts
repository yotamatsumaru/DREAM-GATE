/**
 * GET /api/daily-tasks
 *   - Today's task list (rotated by day-of-year)
 *   - My streak
 *   - Today's attempts
 *
 * POST /api/daily-tasks
 *   Body: { taskId, score?, metadata? }
 *   - Submit attempt → record SkillEvaluation, bump streak
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { bumpStreak, mockAiScore, recordTrialEvaluation } from '@/lib/skill/trial';

export async function GET() {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;

    const tasks = await prisma.dailyTask.findMany({
      where: { active: true },
      orderBy: { categoryCode: 'asc' },
    });

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayAttempts = await prisma.dailyTaskAttempt.findMany({
      where: { aspirantId: aId, createdAt: { gte: startOfDay } },
    });

    const streak = await prisma.streak.findUnique({ where: { aspirantId: aId } });

    return ok({
      tasks,
      todayAttempts,
      streak: streak ?? {
        currentStreak: 0,
        bestStreak: 0,
        totalDays: 0,
        badgesJson: '[]',
      },
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const body = await req.json();

    const task = await prisma.dailyTask.findUnique({ where: { id: body.taskId } });
    if (!task) return fail('NOT_FOUND', 404);

    // AI mock or use provided score
    const seed = `${aId}:${task.id}:${Date.now()}`;
    const ai = mockAiScore({
      categoryCode: task.categoryCode,
      difficulty: 1,
      metadataSeed: seed,
    });
    const score = typeof body.score === 'number' ? body.score : ai.score;

    const attempt = await prisma.dailyTaskAttempt.create({
      data: {
        aspirantId: aId,
        taskId: task.id,
        score,
        metadataJson: JSON.stringify(body.metadata ?? {}),
      },
    });

    // Daily tasks contribute (small weight) to SkillEvaluation
    await recordTrialEvaluation({
      aspirantId: aId,
      categoryCode: task.categoryCode,
      score,
      source: 'DAILY',
      comment: `[Daily] ${task.title}`,
    });

    // Streak update
    const streak = await bumpStreak(aId);

    return ok({ attempt, streak, aiFeedback: ai.feedback });
  } catch (err) {
    return handleError(err);
  }
}
