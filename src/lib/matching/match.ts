/**
 * =====================================================================
 * DREAM GATE - マッチングアルゴリズム
 * =====================================================================
 *
 * 用途:
 *   1. 志望者 → 案件: ユーザーが見るときの「あなたへのおすすめ」
 *   2. 事務所 → 志望者: スカウト候補の自動推薦
 *   3. 応募/スカウト時の matchScore 算出（0-100）
 *
 * スコア構成（合計 100 点）:
 *   - スキル適合度        : 50 点  (要件スキル毎に達成率を平均)
 *   - 属性適合度          : 20 点  (年齢/性別/エリア/ジャンル)
 *   - ランク適合度        : 15 点  (案件 minRank との差分)
 *   - 信頼性ボーナス      : 10 点  (事務所 trustScore)
 *   - 活動意欲ボーナス    : 5 点   (isOpenToScout など)
 * =====================================================================
 */

export interface AspirantForMatch {
  id: string;
  birthDate: Date;
  gender: string;
  prefecture: string;
  rank: string; // S/A/B/C/D
  totalScore: number;
  isOpenToScout: boolean;
  desiredGenres: string[];
  skills: { code: string; finalScore: number }[];
}

export interface JobForMatch {
  id: string;
  genre: string;
  gender: string | null;
  prefecture: string | null;
  remoteOk: boolean;
  minAge: number | null;
  maxAge: number | null;
  minRank: string | null;
  requiredSkills: { code: string; minScore: number }[];
  agencyTrustScore: number;
}

const RANK_VALUE: Record<string, number> = { S: 5, A: 4, B: 3, C: 2, D: 1 };

function ageFromBirth(birth: Date): number {
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

// ---------------------------------------------------------------------
// 各サブスコア
// ---------------------------------------------------------------------

/** スキル適合度 (0-50) */
export function skillFitScore(asp: AspirantForMatch, job: JobForMatch): number {
  if (job.requiredSkills.length === 0) return 35; // 要件無しなら標準点
  const skillMap = new Map(asp.skills.map((s) => [s.code, s.finalScore]));
  let totalRatio = 0;
  for (const req of job.requiredSkills) {
    const have = skillMap.get(req.code) ?? 0;
    // 要求スコアに対する充足率（120% 以上は 1.0 でクリップ）
    const ratio = req.minScore === 0 ? 1 : Math.min(have / req.minScore, 1.2) / 1.2;
    totalRatio += ratio;
  }
  const avg = totalRatio / job.requiredSkills.length; // 0-1
  return Math.round(avg * 50);
}

/** 属性適合度 (0-20) */
export function attributeFitScore(asp: AspirantForMatch, job: JobForMatch): number {
  let score = 0;

  // 性別 (5)
  if (!job.gender || job.gender === 'ANY' || job.gender === asp.gender) score += 5;

  // 年齢 (5)
  const age = ageFromBirth(asp.birthDate);
  const minOk = job.minAge == null || age >= job.minAge;
  const maxOk = job.maxAge == null || age <= job.maxAge;
  if (minOk && maxOk) score += 5;

  // エリア (5)
  if (job.remoteOk || !job.prefecture || job.prefecture === asp.prefecture) score += 5;

  // ジャンル希望一致 (5)
  if (asp.desiredGenres.length === 0 || asp.desiredGenres.includes(job.genre)) {
    score += 5;
  }

  return score;
}

/** ランク適合度 (0-15) */
export function rankFitScore(asp: AspirantForMatch, job: JobForMatch): number {
  if (!job.minRank) return 12;
  const aspV = RANK_VALUE[asp.rank] ?? 1;
  const minV = RANK_VALUE[job.minRank] ?? 1;
  if (aspV >= minV) {
    // ランクを満たしている → 差分が小さいほど高得点 (オーバースペック減点)
    const over = aspV - minV;
    return Math.max(15 - over * 2, 8); // 上限 15、最低 8
  }
  // 満たない → 差分のペナルティ
  return Math.max(0, 15 - (minV - aspV) * 5);
}

/** 信頼性ボーナス (0-10): 事務所側の trustScore に応じて */
export function trustBonus(job: JobForMatch): number {
  return Math.round((job.agencyTrustScore / 100) * 10);
}

/** 活動意欲ボーナス (0-5) */
export function intentBonus(asp: AspirantForMatch): number {
  return asp.isOpenToScout ? 5 : 2;
}

// ---------------------------------------------------------------------
// 統合スコア
// ---------------------------------------------------------------------
export interface MatchBreakdown {
  total: number; // 0-100
  skill: number;
  attribute: number;
  rank: number;
  trust: number;
  intent: number;
  reasons: string[];
}

export function computeMatch(
  asp: AspirantForMatch,
  job: JobForMatch,
): MatchBreakdown {
  const skill = skillFitScore(asp, job);
  const attribute = attributeFitScore(asp, job);
  const rank = rankFitScore(asp, job);
  const trust = trustBonus(job);
  const intent = intentBonus(asp);
  const total = Math.min(100, skill + attribute + rank + trust + intent);

  const reasons: string[] = [];
  if (skill >= 40) reasons.push('要件スキルを高水準で満たしています');
  else if (skill >= 25) reasons.push('要件スキルをおおむね満たしています');
  else reasons.push('要件スキルが不足しています');

  if (attribute >= 18) reasons.push('属性条件 (年齢/性別/エリア) が完全一致');
  else if (attribute >= 12) reasons.push('属性条件がほぼ一致');

  if (job.minRank && RANK_VALUE[asp.rank] >= (RANK_VALUE[job.minRank] ?? 1)) {
    reasons.push(`求人最低ランク ${job.minRank} を満たしています`);
  }

  if (trust >= 8) reasons.push('信頼度の高い事務所です');

  return { total, skill, attribute, rank, trust, intent, reasons };
}

// ---------------------------------------------------------------------
// 推薦ヘルパー: スコア順ソート
// ---------------------------------------------------------------------
export function rankCandidates<T>(
  items: T[],
  scoreOf: (t: T) => number,
  limit = 20,
): T[] {
  return [...items]
    .sort((a, b) => scoreOf(b) - scoreOf(a))
    .slice(0, limit);
}
