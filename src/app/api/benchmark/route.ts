/**
 * GET /api/benchmark?category=VOCAL
 *   - Returns top 10% anonymous benchmark within rank/global
 *   - For each axis: top10pct average, mySelf, gap, AI advice
 */
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';

export async function GET(_req: NextRequest) {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;
    const me = user.aspirantProfile!;

    const categories = await prisma.skillCategory.findMany({
      orderBy: { sortOrder: 'asc' },
    });

    const allProfiles = await prisma.aspirantProfile.findMany({
      where: { isPublic: true },
      select: {
        id: true,
        rank: true,
        skills: { select: { categoryId: true, finalScore: true } },
      },
    });
    const sameRank = allProfiles.filter((p) => p.rank === me.rank);

    const mySkills = await prisma.aspirantSkill.findMany({
      where: { aspirantId: aId },
      select: { categoryId: true, finalScore: true },
    });
    const myMap = new Map(mySkills.map((s) => [s.categoryId, s.finalScore]));

    const data = categories.map((cat) => {
      const allScores = allProfiles
        .map((p) => p.skills.find((s) => s.categoryId === cat.id)?.finalScore ?? 0)
        .sort((a, b) => b - a);
      const rankScores = sameRank
        .map((p) => p.skills.find((s) => s.categoryId === cat.id)?.finalScore ?? 0)
        .sort((a, b) => b - a);

      const top10AllN = Math.max(1, Math.ceil(allScores.length * 0.1));
      const top10RankN = Math.max(1, Math.ceil(rankScores.length * 0.1));
      const top10AllAvg =
        allScores.slice(0, top10AllN).reduce((s, x) => s + x, 0) / top10AllN;
      const top10RankAvg =
        rankScores.slice(0, top10RankN).reduce((s, x) => s + x, 0) / top10RankN;

      const mine = myMap.get(cat.id) ?? 0;
      const gapAll = mine - Math.round(top10AllAvg);
      const gapRank = mine - Math.round(top10RankAvg);

      let advice = '';
      if (gapRank >= 0) {
        advice = `同ランク上位10%を上回っています。今後は${cat.name}の独自性を磨きましょう。`;
      } else if (gapRank >= -10) {
        advice = `あと${Math.abs(gapRank)}点で同ランク上位10%。チャレンジ提出回数を増やしましょう。`;
      } else {
        advice = `${cat.name}の伸びしろが大きい領域です。デイリー・タスク + AIコーチでの反復が効果的。`;
      }

      return {
        code: cat.code,
        name: cat.name,
        myScore: mine,
        top10AllAvg: Math.round(top10AllAvg),
        top10RankAvg: Math.round(top10RankAvg),
        gapAll,
        gapRank,
        advice,
      };
    });

    return ok({ rank: me.rank, data });
  } catch (err) {
    return handleError(err);
  }
}
