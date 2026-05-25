/**
 * =====================================================================
 * DREAM GATE - スキル分析ロジック
 * =====================================================================
 *
 * 役割:
 *  - パーセンタイル算出 (同じランク帯 / 全体 における相対位置)
 *  - 強み (突出スキル) / 伸びしろ (低位スキル) の自動抽出
 *  - 自己申告と検証スコアの乖離を検知 (誇張/過小評価の指摘)
 *  - サマリーコメント (日本語) を生成
 * =====================================================================
 */

export interface SkillSummary {
  code: string;
  name: string;
  selfScore: number;
  verifiedScore: number;
  finalScore: number;
  weight: number;
  evaluationCount: number;
}

export interface SkillStats {
  // 全体平均 / 同ランク内平均（カテゴリごと）
  globalAverages: Record<string, number>;
  rankAverages: Record<string, number>;
  // 全体に対するパーセンタイル (totalScore ベース、0-100、上位ほど高い)
  percentile: number;
  // 同ランク内パーセンタイル
  rankPercentile: number;
  // 強み・伸びしろ (code 配列)
  strengthCodes: string[];
  weaknessCodes: string[];
  // 自己申告と検証スコアの乖離が大きいスキル (誇張: self - verified > 25)
  overclaimCodes: string[];
  // サマリーコメント
  summary: string;
  // バランス指数: 0-100。値が大きいほどバランスが良い (= スキルの分散が小さい)
  balanceIndex: number;
}

/**
 * 強み判定: 平均よりも +15 以上高い、または 75 以上のスキル
 * 伸びしろ判定: 平均よりも -15 以上低い、かつ 50 未満のスキル
 */
export function pickStrengthsAndWeaknesses(skills: SkillSummary[]): {
  strengths: string[];
  weaknesses: string[];
} {
  if (skills.length === 0) return { strengths: [], weaknesses: [] };
  const avg =
    skills.reduce((sum, s) => sum + s.finalScore, 0) / skills.length;

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  for (const s of skills) {
    if (s.finalScore - avg >= 15 || s.finalScore >= 75) {
      strengths.push(s.code);
    } else if (avg - s.finalScore >= 15 && s.finalScore < 50) {
      weaknesses.push(s.code);
    }
  }
  // それぞれ最大 3 件 (スコア順)
  return {
    strengths: strengths
      .map((c) => skills.find((s) => s.code === c)!)
      .sort((a, b) => b.finalScore - a.finalScore)
      .slice(0, 3)
      .map((s) => s.code),
    weaknesses: weaknesses
      .map((c) => skills.find((s) => s.code === c)!)
      .sort((a, b) => a.finalScore - b.finalScore)
      .slice(0, 3)
      .map((s) => s.code),
  };
}

/**
 * 誇張検知: selfScore - verifiedScore >= 25 のスキル
 *  - 評価件数が 0 件のものは除外 (検証されていないので比較不能)
 */
export function pickOverclaim(skills: SkillSummary[]): string[] {
  return skills
    .filter((s) => s.evaluationCount > 0 && s.selfScore - s.verifiedScore >= 25)
    .sort((a, b) => b.selfScore - b.verifiedScore - (a.selfScore - a.verifiedScore))
    .slice(0, 3)
    .map((s) => s.code);
}

/**
 * バランス指数:
 *  100 - 標準偏差 をクランプして 0-100 に。
 *  分散が大きい → バランス悪 (= 値が小さくなる)
 */
export function computeBalanceIndex(skills: SkillSummary[]): number {
  if (skills.length < 2) return 50;
  const mean =
    skills.reduce((s, x) => s + x.finalScore, 0) / skills.length;
  const variance =
    skills.reduce((s, x) => s + (x.finalScore - mean) ** 2, 0) / skills.length;
  const sd = Math.sqrt(variance);
  // 標準偏差は通常 0〜30 程度。30 で 0、0 で 100 に線形マップ。
  const idx = Math.max(0, Math.min(100, 100 - (sd / 30) * 100));
  return Math.round(idx);
}

/**
 * パーセンタイル算出
 *  scores: 全体の totalScore 配列 (自分自身を含む)
 *  myScore: 自分の totalScore
 *  戻り値: 0-100 (上位ほど高い)
 */
export function percentileOf(scores: number[], myScore: number): number {
  if (scores.length === 0) return 0;
  const below = scores.filter((s) => s < myScore).length;
  return Math.round((below / scores.length) * 100);
}

/**
 * 日本語サマリーコメント生成
 */
export function buildSummary(args: {
  rank: string;
  totalScore: number;
  percentile: number;
  rankPercentile: number;
  strengthNames: string[];
  weaknessNames: string[];
  overclaimNames: string[];
  balanceIndex: number;
  evaluationCountTotal: number;
}): string {
  const lines: string[] = [];

  // ランクとパーセンタイル
  if (args.totalScore === 0) {
    lines.push(
      'まだスコアが算出されていません。スキルの自己申告と証跡アップロードを進めましょう。',
    );
  } else {
    lines.push(
      `現在のランクは ${args.rank}、Total Score ${args.totalScore} / 1000 です。全体の上位 ${100 - args.percentile}%（同ランク内では上位 ${100 - args.rankPercentile}%）に位置しています。`,
    );
  }

  // 強み
  if (args.strengthNames.length > 0) {
    lines.push(
      `あなたの強みは「${args.strengthNames.join('・')}」。事務所への自己アピールでこのスキルを前面に押し出しましょう。`,
    );
  }

  // 伸びしろ
  if (args.weaknessNames.length > 0) {
    lines.push(
      `伸びしろは「${args.weaknessNames.join('・')}」。これらの証跡を追加してスコアを引き上げると、ランクアップにつながります。`,
    );
  }

  // 誇張警告
  if (args.overclaimNames.length > 0) {
    lines.push(
      `「${args.overclaimNames.join('・')}」は自己申告と検証スコアの差が大きい傾向があります。証跡をもう一度ご確認ください。`,
    );
  }

  // バランス
  if (args.evaluationCountTotal > 0) {
    if (args.balanceIndex >= 75) {
      lines.push(
        `スキルバランスは良好（${args.balanceIndex}/100）。オールラウンド型としてアピールできます。`,
      );
    } else if (args.balanceIndex < 40) {
      lines.push(
        `スキルバランス（${args.balanceIndex}/100）にばらつきがあります。一芸特化のキャラクター作りも有効です。`,
      );
    }
  } else {
    lines.push(
      'まだ第三者評価がありません。証跡動画をアップロードすると AI が自動採点を行い、信頼度が向上します。',
    );
  }

  return lines.join('\n');
}

/**
 * トレンド判定 (直近2件と1個前を比較)
 *  evaluations は createdAt 昇順を想定
 */
export function trendFromEvaluations(
  evaluations: { score: number; createdAt: Date | string }[],
): 'up' | 'down' | 'flat' {
  if (evaluations.length < 2) return 'flat';
  const sorted = [...evaluations].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  const half = Math.max(1, Math.floor(sorted.length / 2));
  const olderAvg =
    sorted.slice(0, half).reduce((s, e) => s + e.score, 0) / half;
  const newerAvg =
    sorted.slice(-half).reduce((s, e) => s + e.score, 0) / half;
  const diff = newerAvg - olderAvg;
  if (diff >= 5) return 'up';
  if (diff <= -5) return 'down';
  return 'flat';
}
