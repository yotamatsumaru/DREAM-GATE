import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { AIEvaluateSchema } from '@/lib/validation';
import { runAIEvaluation } from '@/lib/ai/evaluator';

/**
 * POST /api/ai/evaluate
 * { assetId, categoryCode, aspirantId? }
 * AIEvaluation ジョブを作成して即時実行する (デモは同期、本番は別 worker 推奨)。
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = AIEvaluateSchema.parse(await req.json());

    const asset = await prisma.asset.findUnique({ where: { id: data.assetId } });
    if (!asset) return fail('ASSET_NOT_FOUND', 404);
    if (asset.userId !== user.id && user.role !== 'ADMIN') {
      return fail('FORBIDDEN', 403);
    }

    // aspirantId 解決: 未指定なら自分の AspirantProfile を試す
    let aspirantId = data.aspirantId;
    if (!aspirantId && user.role === 'ASPIRANT') {
      const ap = await prisma.aspirantProfile.findUnique({
        where: { userId: user.id },
      });
      aspirantId = ap?.id;
    }

    const job = await prisma.aIEvaluation.create({
      data: {
        assetId: data.assetId,
        aspirantId,
        categoryCode: data.categoryCode,
        status: 'PENDING',
      },
    });

    // 同期実行 (本番ではキューに積むのが望ましい)
    let final;
    try {
      final = await runAIEvaluation(job.id);
    } catch (e: any) {
      return ok({ job: { id: job.id, status: 'FAILED', error: e.message } });
    }
    return ok({
      job: {
        id: final.id,
        status: final.status,
        score: final.score,
        reasoning: final.reasoning,
      },
    });
  } catch (e) {
    return handleError(e);
  }
}

/**
 * GET /api/ai/evaluate?assetId=...
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const assetId = url.searchParams.get('assetId');
    if (!assetId) return fail('ASSET_ID_REQUIRED', 400);
    const asset = await prisma.asset.findUnique({ where: { id: assetId } });
    if (!asset) return fail('ASSET_NOT_FOUND', 404);
    if (asset.userId !== user.id && user.role !== 'ADMIN') {
      return fail('FORBIDDEN', 403);
    }
    const evals = await prisma.aIEvaluation.findMany({
      where: { assetId },
      orderBy: { createdAt: 'desc' },
    });
    return ok({ evaluations: evals });
  } catch (e) {
    return handleError(e);
  }
}
