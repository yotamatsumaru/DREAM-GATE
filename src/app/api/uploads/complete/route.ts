import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { AssetCompleteSchema } from '@/lib/validation';

/**
 * POST /api/uploads/complete
 * クライアント PUT 完了通知。Asset を READY にする。
 * 動画系の場合は MediaConvert ジョブをキック (本番) or 即 READY (DEMO)。
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = AssetCompleteSchema.parse(await req.json());

    const asset = await prisma.asset.findUnique({ where: { id: data.assetId } });
    if (!asset) return fail('NOT_FOUND', 404);
    if (asset.userId !== user.id) return fail('FORBIDDEN', 403);

    const isVideo =
      asset.type === 'PORTFOLIO_VIDEO' || asset.type === 'EVIDENCE_VIDEO';

    const updated = await prisma.asset.update({
      where: { id: asset.id },
      data: {
        status: isVideo && process.env.MEDIACONVERT_QUEUE ? 'PROCESSING' : 'READY',
        readyAt: isVideo && process.env.MEDIACONVERT_QUEUE ? null : new Date(),
        width: data.width,
        height: data.height,
        duration: data.duration,
      },
    });

    return ok({ asset: updated });
  } catch (e) {
    return handleError(e);
  }
}
