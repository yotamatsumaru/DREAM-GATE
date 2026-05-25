/**
 * =====================================================================
 * DREAM GATE - AI 自動採点 (GPT-4)
 * =====================================================================
 * 動画/音声などの Asset を入力に、カテゴリ別の 0-100 スコアと根拠を
 * GPT-4 から取得する。OpenAI API key が未設定なら demo モックを返す。
 * =====================================================================
 */
import { prisma } from '@/lib/prisma';
import { openai, isOpenAIConfigured, OPENAI_MODEL } from './openai';
import { recalcAspirantSkills } from '@/lib/skill/scoring';

// カテゴリ別のプロンプト雛形 (簡易)
const CATEGORY_PROMPT: Record<string, string> = {
  VOCAL:
    '日本のアイドル/アーティストオーディションの審査員として、歌唱力 (音程・声量・表現力・抑揚) を厳しめに採点してください。',
  DANCE:
    '日本のアイドル/アーティストオーディションの審査員として、ダンス (リズム感・キレ・表現力・身体能力) を厳しめに採点してください。',
  ACTING:
    '日本の芸能オーディションの審査員として、演技力 (感情表現・セリフ・自然さ) を厳しめに採点してください。',
  MC: '日本の芸能オーディションの審査員として、トーク・MC 力 (聞き取りやすさ・テンポ・面白さ・対応力) を採点してください。',
  VISUAL:
    '日本の芸能オーディションの審査員として、ビジュアル (清潔感・カメラ映え・印象) を採点してください。',
  SNS:
    '日本の芸能オーディションの審査員として、SNS 発信力 (構成力・ファン獲得力の potential) を採点してください。',
};

const SYSTEM_PROMPT = `あなたは日本の芸能事務所の経験豊富なオーディション審査員です。
出力は必ず以下の JSON を 1 つだけ返してください (前後に文章不可):
{
  "score": <0-100 の整数>,
  "reasoning": "<日本語で 80-200 字程度の評価理由>",
  "strengths": ["<長所>", ...],
  "weaknesses": ["<改善点>", ...]
}`;

export interface AIEvalResult {
  score: number;
  reasoning: string;
  strengths: string[];
  weaknesses: string[];
  raw?: any;
  demo: boolean;
}

/**
 * メイン関数: アセット (動画/音声 URL) を AI で採点する。
 */
export async function evaluateAssetWithAI(opts: {
  assetUrl: string;
  contentType: string;
  categoryCode: string;
  hint?: string;
}): Promise<AIEvalResult> {
  const catPrompt =
    CATEGORY_PROMPT[opts.categoryCode] ||
    `カテゴリ「${opts.categoryCode}」について、表現力・基礎力・将来性の総合点を採点してください。`;

  // demo モード: API key 無し or デモアセット
  if (!isOpenAIConfigured || opts.assetUrl.startsWith('https://demo.local/')) {
    return demoEval(opts.categoryCode, opts.assetUrl);
  }

  try {
    // 画像 URL なら Vision、それ以外 (video/audio) は URL を文章ベースで参照
    const isImage = opts.contentType.startsWith('image/');

    const userContent: any[] = [
      {
        type: 'text',
        text: `${catPrompt}\n\n以下の素材を採点してください。\nURL: ${opts.assetUrl}\n${
          opts.hint ? 'ヒント: ' + opts.hint + '\n' : ''
        }素材の音声/映像にアクセスできない場合は、URL とコンテキストから推測される範囲で慎重に採点し、reasoning にその旨を明記してください。`,
      },
    ];
    if (isImage) {
      userContent.push({
        type: 'image_url',
        image_url: { url: opts.assetUrl },
      });
    }

    const completion = await openai().chat.completions.create({
      model: OPENAI_MODEL,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent as any },
      ],
      temperature: 0.5,
      max_tokens: 600,
    });

    const text = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(text);
    return {
      score: clamp(parsed.score),
      reasoning: parsed.reasoning || '(no reasoning)',
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
      raw: completion,
      demo: false,
    };
  } catch (e: any) {
    // フォールバック: demo
    return {
      ...demoEval(opts.categoryCode, opts.assetUrl),
      reasoning: `AI 評価エラーのため概算値を返しました: ${e.message}`,
    };
  }
}

function clamp(v: any): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function demoEval(categoryCode: string, url: string): AIEvalResult {
  // URL のハッシュを使って 50-85 のレンジで疑似スコアを返す。
  let h = 0;
  for (const c of url + categoryCode) h = (h * 31 + c.charCodeAt(0)) & 0xffff;
  const score = 50 + (h % 36); // 50-85
  return {
    score,
    reasoning: `[DEMO] OpenAI API キーが未設定のため、デモ評価を返しています。カテゴリ ${categoryCode} の平均的な水準と判断されました。本番では GPT-4o による詳細な分析結果が表示されます。`,
    strengths: ['表現力に伸び代を感じる', '基礎は安定している'],
    weaknesses: ['応用パートで安定感を高めたい', '個性をもう一段強く打ち出したい'],
    demo: true,
  };
}

/**
 * AIEvaluation レコードを取り出して評価を実行し、結果を保存する。
 * 完了後、対応する SkillEvaluation を生成し、aspirant のスコアを再計算する。
 */
export async function runAIEvaluation(aiEvalId: string) {
  const job = await prisma.aIEvaluation.findUnique({
    where: { id: aiEvalId },
    include: { asset: true },
  });
  if (!job) throw new Error('AIEvaluation not found');
  if (job.status === 'DONE') return job;

  await prisma.aIEvaluation.update({
    where: { id: aiEvalId },
    data: { status: 'RUNNING', startedAt: new Date() },
  });

  try {
    const result = await evaluateAssetWithAI({
      assetUrl: job.asset.cdnUrl || `s3://${job.asset.s3Key}`,
      contentType: job.asset.contentType,
      categoryCode: job.categoryCode,
    });

    // SkillEvaluation を生成 (aspirantId が紐付いている場合)
    if (job.aspirantId) {
      const cat = await prisma.skillCategory.findUnique({
        where: { code: job.categoryCode },
      });
      if (cat) {
        await prisma.skillEvaluation.create({
          data: {
            aspirantId: job.aspirantId,
            categoryId: cat.id,
            score: result.score,
            comment: `[AI] ${result.reasoning}`,
            source: 'AI',
          },
        });
        await recalcAspirantSkills(job.aspirantId);
      }
    }

    const updated = await prisma.aIEvaluation.update({
      where: { id: aiEvalId },
      data: {
        status: 'DONE',
        score: result.score,
        reasoning: result.reasoning,
        metadata: JSON.stringify({
          strengths: result.strengths,
          weaknesses: result.weaknesses,
          demo: result.demo,
        }),
        completedAt: new Date(),
      },
    });
    return updated;
  } catch (e: any) {
    await prisma.aIEvaluation.update({
      where: { id: aiEvalId },
      data: {
        status: 'FAILED',
        errorMessage: e.message,
        completedAt: new Date(),
      },
    });
    throw e;
  }
}
