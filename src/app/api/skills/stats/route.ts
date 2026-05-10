/**
 * GET /api/skills/stats
 * ----------------------
 * 認証ユーザー (ASPIRANT) のスキル統計情報を返す。
 *  - 各カテゴリの自己/検証/最終スコア
 *  - 全体平均 / 同ランク内平均（カテゴリ別）
 *  - 自分の totalScore のパーセンタイル
 *  - 強み・伸びしろ・誇張検知
 *  - サマリーコメント (日本語)
 *  - 評価タイムライン (直近 30 件)
 */

import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';
import {
  buildSummary,
  computeBalanceIndex,
  percentileOf,
  pickOverclaim,
  pickStrengthsAndWeaknesses,
  trendFromEvaluations,
  type SkillSummary,
} from '@/lib/skill/analysis';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await requireRole('ASPIRANT');
    const aspirantId = user.aspirantProfile!.id;

    // 1. カテゴリ + 自分のスキル + 評価
    const [categories, mySkills, myEvaluations, profile] = await Promise.all([
      prisma.skillCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.aspirantSkill.findMany({
        where: { aspirantId },
        include: { category: true },
      }),
      prisma.skillEvaluation.findMany({
        where: { aspirantId },
        include: { category: true },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.aspirantProfile.findUnique({ where: { id: aspirantId } }),
    ]);

    if (!profile) return handleError(new Error('Profile not found'));

    // 2. カテゴリ毎の SkillSummary
    const skills: SkillSummary[] = categories.map((c) => {
      const sk = mySkills.find((s) => s.categoryId === c.id);
      const evalCount = myEvaluations.filter(
        (e) => e.categoryId === c.id,
      ).length;
      return {
        code: c.code,
        name: c.name,
        selfScore: sk?.selfScore ?? 0,
        verifiedScore: sk?.verifiedScore ?? 0,
        finalScore: sk?.finalScore ?? 0,
        weight: c.weight,
        evaluationCount: evalCount,
      };
    });

    // 3. 全体・同ランクの平均 (カテゴリ別) と totalScore 分布
    //    - 公開志望者のみを母集団とする
    const others = await prisma.aspirantProfile.findMany({
      where: { isPublic: true },
      select: {
        id: true,
        rank: true,
        totalScore: true,
        skills: {
          select: { categoryId: true, finalScore: true },
        },
      },
    });

    // 自分自身も母集団に含めて統計を作成 (1人のときに 0除算しないため)
    const allTotalScores = others.map((o) => o.totalScore);

    const globalAverages: Record<string, number> = {};
    const rankAverages: Record<string, number> = {};
    for (const c of categories) {
      const all: number[] = [];
      const inRank: number[] = [];
      for (const o of others) {
        const ms = o.skills.find((s) => s.categoryId === c.id);
        const v = ms?.finalScore ?? 0;
        all.push(v);
        if (o.rank === profile.rank) inRank.push(v);
      }
      globalAverages[c.code] = all.length
        ? Math.round(all.reduce((s, x) => s + x, 0) / all.length)
        : 0;
      rankAverages[c.code] = inRank.length
        ? Math.round(inRank.reduce((s, x) => s + x, 0) / inRank.length)
        : 0;
    }

    // 4. パーセンタイル
    const percentile = percentileOf(allTotalScores, profile.totalScore);
    const rankPercentile = percentileOf(
      others.filter((o) => o.rank === profile.rank).map((o) => o.totalScore),
      profile.totalScore,
    );

    // 5. 強み / 伸びしろ / 誇張
    const { strengths, weaknesses } = pickStrengthsAndWeaknesses(skills);
    const overclaim = pickOverclaim(skills);

    // 6. バランス指数
    const balanceIndex = computeBalanceIndex(skills);

    // 7. トレンド (カテゴリ別)
    const trendByCode: Record<string, 'up' | 'down' | 'flat'> = {};
    for (const c of categories) {
      const evs = myEvaluations
        .filter((e) => e.categoryId === c.id)
        .map((e) => ({ score: e.score, createdAt: e.createdAt }));
      trendByCode[c.code] = trendFromEvaluations(evs);
    }

    // 8. サマリーコメント
    const codeToName = Object.fromEntries(categories.map((c) => [c.code, c.name]));
    const summary = buildSummary({
      rank: profile.rank,
      totalScore: profile.totalScore,
      percentile,
      rankPercentile,
      strengthNames: strengths.map((c) => codeToName[c]),
      weaknessNames: weaknesses.map((c) => codeToName[c]),
      overclaimNames: overclaim.map((c) => codeToName[c]),
      balanceIndex,
      evaluationCountTotal: myEvaluations.length,
    });

    // 9. タイムライン (descending → 表示は ascending を想定)
    const timeline = myEvaluations.map((e) => ({
      id: e.id,
      categoryCode: e.category.code,
      categoryName: e.category.name,
      score: e.score,
      source: e.source as 'HUMAN' | 'AI' | 'AUDITION',
      createdAt: e.createdAt.toISOString(),
    }));

    return ok({
      profile: {
        rank: profile.rank,
        totalScore: profile.totalScore,
        rankUpdatedAt: profile.rankUpdatedAt,
      },
      skills,
      categories: categories.map((c) => ({
        code: c.code,
        name: c.name,
        description: c.description,
        weight: c.weight,
      })),
      stats: {
        globalAverages,
        rankAverages,
        percentile,
        rankPercentile,
        strengthCodes: strengths,
        weaknessCodes: weaknesses,
        overclaimCodes: overclaim,
        balanceIndex,
        summary,
        trendByCode,
      },
      timeline,
    });
  } catch (err) {
    return handleError(err);
  }
}
