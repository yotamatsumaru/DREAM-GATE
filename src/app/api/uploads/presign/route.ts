import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';
import { AssetPresignSchema } from '@/lib/validation';
import { buildS3Key, presignPut, isS3Configured, publicUrl } from '@/lib/aws/s3';

/**
 * POST /api/uploads/presign
 * { type, contentType, fileName?, fileSize? }
 * → { uploadUrl, assetId, s3Key, demo }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const data = AssetPresignSchema.parse(await req.json());

    const s3Key = buildS3Key({
      userId: user.id,
      type: data.type,
      contentType: data.contentType,
      fileName: data.fileName,
    });

    const uploadUrl = await presignPut({
      s3Key,
      contentType: data.contentType,
    });

    const asset = await prisma.asset.create({
      data: {
        userId: user.id,
        type: data.type,
        status: 'UPLOADING',
        s3Key,
        contentType: data.contentType,
        fileSize: data.fileSize,
        cdnUrl: publicUrl(s3Key),
      },
    });

    return ok({
      assetId: asset.id,
      s3Key,
      uploadUrl,
      cdnUrl: asset.cdnUrl,
      demo: !isS3Configured,
    });
  } catch (e) {
    return handleError(e);
  }
}
