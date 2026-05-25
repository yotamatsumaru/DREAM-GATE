/**
 * =====================================================================
 * DREAM GATE - Skill Trial Scoring Helper
 * =====================================================================
 * Challenge / DailyTask / PeerReview / LiveAudition / Training / Improv
 * の各機能で算出されたスコアを SkillEvaluation に書き込み、
 * recalcAspirantSkills() で finalScore / rank を更新する共通レイヤ。
 * =====================================================================
 */
import { prisma } from '@/lib/prisma';
import { recalcAspirantSkills } from './scoring';

export type TrialSource =
  | 'CHALLENGE_AI'
  | 'CHALLENGE_HUMAN'
  | 'PEER'
  | 'DAILY'
  | 'AUDITION'
  | 'TRAINING'
  | 'IMPROV';

/** SkillEvaluation.source への正規化 (HUMAN / AI / AUDITION のいずれか) */
function normalizeSource(src: TrialSource): 'HUMAN' | 'AI' | 'AUDITION' {
  switch (src) {
    case 'AUDITION':
      return 'AUDITION';
    case 'CHALLENGE_AI':
    case 'TRAINING':
    case 'DAILY':
      return 'AI';
    case 'CHALLENGE_HUMAN':
    case 'PEER':
    case 'IMPROV':
      return 'HUMAN';
  }
}

/**
 * 試し系機能のスコアを SkillEvaluation に書き込み、
 * 関連スキルを再計算する。
 */
export async function recordTrialEvaluation(opts: {
  aspirantId: string;
  categoryCode: string;
  score: number; // 0-100
  source: TrialSource;
  evaluatorId?: string | null;
  comment?: string | null;
  recalc?: boolean;
}) {
  const { aspirantId, categoryCode, score, source, evaluatorId, comment, recalc = true } =
    opts;

  const category = await prisma.skillCategory.findUnique({ where: { code: categoryCode } });
  if (!category) throw new Error(`SkillCategory not found: ${categoryCode}`);

  const clamped = Math.max(0, Math.min(100, Math.round(score)));

  const evalRecord = await prisma.skillEvaluation.create({
    data: {
      aspirantId,
      categoryId: category.id,
      evaluatorId: evaluatorId ?? null,
      score: clamped,
      comment: comment ?? null,
      source: normalizeSource(source),
    },
  });

  // AspirantSkill が無ければ作成
  await prisma.aspirantSkill.upsert({
    where: {
      aspirantId_categoryId: { aspirantId, categoryId: category.id },
    },
    update: {},
    create: {
      aspirantId,
      categoryId: category.id,
      selfScore: 0,
    },
  });

  if (recalc) {
    await recalcAspirantSkills(aspirantId);
  }

  return evalRecord;
}

/**
 * AI モック採点：本番は GPT-4V/Whisper を呼び出すが、
 * 現状は決定論的スコアと講評を返す。
 */
export function mockAiScore(opts: {
  categoryCode: string;
  difficulty: number;
  metadataSeed?: string;
}): { score: number; feedback: string } {
  const { categoryCode, difficulty, metadataSeed = '' } = opts;
  // 0-100 の擬似スコア（カテゴリ別の傾向 + 難易度補正）
  const base: Record<string, number> = {
    VOCAL: 62,
    DANCE: 65,
    ACTING: 58,
    MC: 60,
    VISUAL: 70,
    SNS: 55,
  };
  let s = base[categoryCode] ?? 60;
  // ハッシュで再現性のあるブレ
  let h = 0;
  for (const c of metadataSeed + categoryCode) h = (h * 31 + c.charCodeAt(0)) | 0;
  const jitter = Math.abs(h % 18) - 9; // -9..+8
  s += jitter - (difficulty - 1) * 2;
  s = Math.max(35, Math.min(92, s));

  const tones: Record<string, string[]> = {
    VOCAL: [
      '音程の安定感が良好。サビ後半で僅かにピッチが下がる傾向。',
      '声量は十分。ビブラートのコントロールに伸びしろ。',
    ],
    DANCE: [
      'リズム感は◎。アイソレーションをもう少し意識すると一段上に。',
      '振り入れの精度が高い。表情とのリンクで完成度UP。',
    ],
    ACTING: [
      '感情の振れ幅が表現されている。語尾の抜きで余韻を意識。',
      '台詞の輪郭が明瞭。間（ま）の取り方で更に深まります。',
    ],
    MC: [
      '滑舌は良好。話速がやや速め。文末をゆっくりすると説得力増。',
      '笑顔率高め。フィラー語（えーと）が少し多い印象。',
    ],
    VISUAL: [
      '構図と表情のバランス良好。背景処理に改善余地。',
      '清潔感あり。ライティングを追加すると一段引き上がる。',
    ],
    SNS: [
      '掴みは良好。3秒目で離脱されない設計に。',
      'トレンド要素は組み込めている。フックの強化を推奨。',
    ],
  };
  const arr = tones[categoryCode] ?? ['良いパフォーマンス。継続して取り組みましょう。'];
  const feedback = arr[Math.abs(h) % arr.length];

  return { score: s, feedback };
}

/**
 * ピアレビュー集計：複数の PeerReview から軸別の平均値を計算
 */
export function aggregatePeerScores(
  reviews: Array<{
    scoreVocal: number | null;
    scoreDance: number | null;
    scoreActing: number | null;
    scoreMc: number | null;
    scoreVisual: number | null;
    scoreSns: number | null;
    reliability: number;
  }>,
): Record<string, number | null> {
  const axes: Array<['VOCAL' | 'DANCE' | 'ACTING' | 'MC' | 'VISUAL' | 'SNS', keyof typeof reviews[number]]> = [
    ['VOCAL', 'scoreVocal'],
    ['DANCE', 'scoreDance'],
    ['ACTING', 'scoreActing'],
    ['MC', 'scoreMc'],
    ['VISUAL', 'scoreVisual'],
    ['SNS', 'scoreSns'],
  ];
  const out: Record<string, number | null> = {};
  for (const [code, key] of axes) {
    let sum = 0;
    let w = 0;
    for (const r of reviews) {
      const v = r[key] as number | null;
      if (v == null) continue;
      const weight = Math.max(0.1, Math.min(1.0, r.reliability));
      sum += v * weight;
      w += weight;
    }
    out[code] = w > 0 ? Math.round(sum / w) : null;
  }
  return out;
}

/** Streak (連続日数) の更新 */
export async function bumpStreak(aspirantId: string): Promise<{
  currentStreak: number;
  bestStreak: number;
  badges: string[];
}> {
  const today = new Date().toISOString().slice(0, 10);
  const yest = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);

  const existing = await prisma.streak.findUnique({ where: { aspirantId } });
  let currentStreak = 1;
  let bestStreak = 1;
  let totalDays = 1;
  let badges: string[] = [];

  if (existing) {
    badges = JSON.parse(existing.badgesJson || '[]');
    if (existing.lastActiveOn === today) {
      // すでに今日カウント済み
      return {
        currentStreak: existing.currentStreak,
        bestStreak: existing.bestStreak,
        badges,
      };
    }
    if (existing.lastActiveOn === yest) {
      currentStreak = existing.currentStreak + 1;
    } else {
      currentStreak = 1;
    }
    bestStreak = Math.max(existing.bestStreak, currentStreak);
    totalDays = existing.totalDays + 1;
  }

  // バッジ閾値
  const badgeMap: Array<[number, string]> = [
    [3, 'STREAK_3'],
    [7, 'STREAK_7'],
    [14, 'STREAK_14'],
    [30, 'STREAK_30'],
    [100, 'STREAK_100'],
  ];
  for (const [n, b] of badgeMap) {
    if (currentStreak >= n && !badges.includes(b)) badges.push(b);
  }

  await prisma.streak.upsert({
    where: { aspirantId },
    create: {
      aspirantId,
      currentStreak,
      bestStreak,
      lastActiveOn: today,
      totalDays,
      badgesJson: JSON.stringify(badges),
    },
    update: {
      currentStreak,
      bestStreak,
      lastActiveOn: today,
      totalDays,
      badgesJson: JSON.stringify(badges),
    },
  });

  return { currentStreak, bestStreak, badges };
}
