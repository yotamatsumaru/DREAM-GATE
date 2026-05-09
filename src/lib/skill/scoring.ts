/**
 * =====================================================================
 * DREAM GATE - スキル評価ロジック
 * =====================================================================
 *
 * 設計思想:
 *   - 自己申告だけでは公平性が担保できない → 第三者評価で補正する。
 *   - スキル毎に「自己申告 (selfScore)」と「検証スコア (verifiedScore)」
 *     の両方を持ち、信頼度に応じて加重平均で finalScore を算出する。
 *   - finalScore × カテゴリ重み の合計を 0-1000 に正規化し totalScore に。
 *   - totalScore に応じて S/A/B/C/D ランクを付与する。
 *
 * 公平性のポイント:
 *   1. 検証スコアが多いほど自己申告の影響を弱める (ベイズ的補正)。
 *   2. 評価員の評価ソース (HUMAN/AI/AUDITION) で重み付けを変える。
 *   3. 異常値 (極端に高い/低い評価) を IQR で除外。
 *
 * =====================================================================
 */

import { prisma } from '@/lib/prisma';

// ---------------------------------------------------------------------
// 型定義
// ---------------------------------------------------------------------
export interface SkillScoreInput {
  selfScore: number;
  evaluations: { score: number; source: 'HUMAN' | 'AI' | 'AUDITION' }[];
}

export interface SkillScoreOutput {
  verifiedScore: number;
  finalScore: number;
  evaluationCount: number;
  confidence: number; // 0-1
}

// ---------------------------------------------------------------------
// 1. 評価ソースごとの重み
// ---------------------------------------------------------------------
const SOURCE_WEIGHT: Record<'HUMAN' | 'AI' | 'AUDITION', number> = {
  AUDITION: 1.5, // 実オーディション結果は最重視
  HUMAN: 1.0,    // 評価員レビュー
  AI: 0.6,       // AI 自動採点（参考程度）
};

// ---------------------------------------------------------------------
// 2. 異常値除外 (IQR フィルタ)
// ---------------------------------------------------------------------
function removeOutliers(values: number[]): number[] {
  if (values.length < 4) return values;
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  return sorted.filter((v) => v >= lo && v <= hi);
}

// ---------------------------------------------------------------------
// 3. verifiedScore の算出（評価員評価の加重平均、外れ値除外あり）
// ---------------------------------------------------------------------
export function computeVerifiedScore(
  evaluations: { score: number; source: 'HUMAN' | 'AI' | 'AUDITION' }[],
): { verifiedScore: number; confidence: number; count: number } {
  if (evaluations.length === 0) {
    return { verifiedScore: 0, confidence: 0, count: 0 };
  }

  // 同一ソース内で外れ値除外
  const bySource: Record<string, number[]> = {};
  for (const e of evaluations) {
    (bySource[e.source] ||= []).push(e.score);
  }
  const cleaned: { score: number; source: 'HUMAN' | 'AI' | 'AUDITION' }[] = [];
  for (const [src, scores] of Object.entries(bySource)) {
    for (const s of removeOutliers(scores)) {
      cleaned.push({ score: s, source: src as any });
    }
  }

  if (cleaned.length === 0) {
    return { verifiedScore: 0, confidence: 0, count: 0 };
  }

  let weightedSum = 0;
  let weightTotal = 0;
  for (const e of cleaned) {
    const w = SOURCE_WEIGHT[e.source];
    weightedSum += e.score * w;
    weightTotal += w;
  }
  const verifiedScore = Math.round(weightedSum / weightTotal);

  // 評価が多いほど confidence ↑（10件で 1.0 に近づくロジスティック）
  const confidence = 1 - Math.exp(-cleaned.length / 5);

  return { verifiedScore, confidence, count: cleaned.length };
}

// ---------------------------------------------------------------------
// 4. finalScore: 自己申告と検証スコアをベイズ的に混合
// ---------------------------------------------------------------------
/**
 * 評価が無いとき → 自己申告 × 0.5（信頼度ペナルティ）
 * 評価が増えるほど検証スコア寄りに収束する。
 *
 * finalScore = (1 - confidence) * selfScore * 0.5
 *            + confidence       * verifiedScore
 */
export function computeFinalScore(input: SkillScoreInput): SkillScoreOutput {
  const { selfScore, evaluations } = input;
  const { verifiedScore, confidence, count } = computeVerifiedScore(evaluations);

  let finalScore: number;
  if (count === 0) {
    // 評価ゼロ → 自己申告に 0.5 のペナルティを掛ける
    finalScore = Math.round(selfScore * 0.5);
  } else {
    finalScore = Math.round(
      (1 - confidence) * (selfScore * 0.5) + confidence * verifiedScore,
    );
  }
  finalScore = Math.max(0, Math.min(100, finalScore));

  return { verifiedScore, finalScore, evaluationCount: count, confidence };
}

// ---------------------------------------------------------------------
// 5. totalScore (0-1000) と Rank 算出
// ---------------------------------------------------------------------
export interface RankResult {
  totalScore: number; // 0-1000
  rank: 'S' | 'A' | 'B' | 'C' | 'D';
  breakdown: { code: string; finalScore: number; weight: number; weighted: number }[];
}

const RANK_THRESHOLDS: { rank: 'S' | 'A' | 'B' | 'C' | 'D'; min: number }[] = [
  { rank: 'S', min: 850 },
  { rank: 'A', min: 700 },
  { rank: 'B', min: 550 },
  { rank: 'C', min: 350 },
  { rank: 'D', min: 0 },
];

export function rankFromTotal(total: number): 'S' | 'A' | 'B' | 'C' | 'D' {
  for (const t of RANK_THRESHOLDS) if (total >= t.min) return t.rank;
  return 'D';
}

export function computeTotalScore(
  skills: { code: string; finalScore: number; weight: number }[],
): RankResult {
  if (skills.length === 0) {
    return { totalScore: 0, rank: 'D', breakdown: [] };
  }
  let weightedSum = 0;
  let weightTotal = 0;
  const breakdown: RankResult['breakdown'] = [];
  for (const s of skills) {
    const weighted = s.finalScore * s.weight;
    weightedSum += weighted;
    weightTotal += s.weight;
    breakdown.push({
      code: s.code,
      finalScore: s.finalScore,
      weight: s.weight,
      weighted,
    });
  }
  // 平均 (0-100) → スケール (0-1000)
  const totalScore = Math.round((weightedSum / weightTotal) * 10);
  return { totalScore, rank: rankFromTotal(totalScore), breakdown };
}

// ---------------------------------------------------------------------
// 6. DB 連動: 志望者のスキルを再計算して保存
// ---------------------------------------------------------------------
export async function recalcAspirantSkills(aspirantId: string) {
  const aspirant = await prisma.aspirantProfile.findUnique({
    where: { id: aspirantId },
    include: {
      skills: { include: { category: true } },
      evaluations: { include: { category: true } },
    },
  });
  if (!aspirant) throw new Error('Aspirant not found');

  // カテゴリ毎に評価をまとめる
  const evalByCategory: Record<string, { score: number; source: any }[]> = {};
  for (const e of aspirant.evaluations) {
    (evalByCategory[e.categoryId] ||= []).push({
      score: e.score,
      source: e.source as any,
    });
  }

  const finalSkills: { code: string; finalScore: number; weight: number }[] = [];

  for (const sk of aspirant.skills) {
    const out = computeFinalScore({
      selfScore: sk.selfScore,
      evaluations: evalByCategory[sk.categoryId] ?? [],
    });
    await prisma.aspirantSkill.update({
      where: { id: sk.id },
      data: {
        verifiedScore: out.verifiedScore,
        finalScore: out.finalScore,
      },
    });
    finalSkills.push({
      code: sk.category.code,
      finalScore: out.finalScore,
      weight: sk.category.weight,
    });
  }

  const result = computeTotalScore(finalSkills);
  await prisma.aspirantProfile.update({
    where: { id: aspirantId },
    data: {
      totalScore: result.totalScore,
      rank: result.rank,
      rankUpdatedAt: new Date(),
    },
  });

  return result;
}
