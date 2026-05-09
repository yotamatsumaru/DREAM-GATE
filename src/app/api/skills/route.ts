import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { SkillUpsertSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';
import { recalcAspirantSkills } from '@/lib/skill/scoring';

/** GET: スキルカテゴリ一覧 + 自分のスキル */
export async function GET() {
  try {
    const user = await requireRole('ASPIRANT');
    const categories = await prisma.skillCategory.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    const mine = await prisma.aspirantSkill.findMany({
      where: { aspirantId: user.aspirantProfile!.id },
      include: { category: true },
    });
    return ok({ categories, mine });
  } catch (err) {
    return handleError(err);
  }
}

/** POST: スキルを登録 / 更新 (selfScore) → 再計算 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole('ASPIRANT');
    const body = await req.json();
    const data = SkillUpsertSchema.parse(body);
    const category = await prisma.skillCategory.findUnique({
      where: { code: data.categoryCode },
    });
    if (!category) return fail('CATEGORY_NOT_FOUND', 404);

    const aspirantId = user.aspirantProfile!.id;
    await prisma.aspirantSkill.upsert({
      where: {
        aspirantId_categoryId: { aspirantId, categoryId: category.id },
      },
      update: {
        selfScore: data.selfScore,
        evidenceUrl: data.evidenceUrl,
      },
      create: {
        aspirantId,
        categoryId: category.id,
        selfScore: data.selfScore,
        evidenceUrl: data.evidenceUrl,
      },
    });

    const result = await recalcAspirantSkills(aspirantId);
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}
