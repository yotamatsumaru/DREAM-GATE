import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { SkillEvaluationSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';
import { recalcAspirantSkills } from '@/lib/skill/scoring';

/** POST: 第三者（事務所/運営/AI）が志望者にスキル評価を付与 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (user.role !== 'AGENCY' && user.role !== 'ADMIN') {
      return fail('FORBIDDEN', 403);
    }

    const body = await req.json();
    const data = SkillEvaluationSchema.parse(body);

    const category = await prisma.skillCategory.findUnique({
      where: { code: data.categoryCode },
    });
    if (!category) return fail('CATEGORY_NOT_FOUND', 404);

    const aspirant = await prisma.aspirantProfile.findUnique({
      where: { id: data.aspirantId },
    });
    if (!aspirant) return fail('ASPIRANT_NOT_FOUND', 404);

    await prisma.skillEvaluation.create({
      data: {
        aspirantId: aspirant.id,
        categoryId: category.id,
        evaluatorId: user.id,
        score: data.score,
        comment: data.comment,
        source: data.source,
      },
    });

    const result = await recalcAspirantSkills(aspirant.id);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}
