import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { AdminAgencyVerifySchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const admin = await requireRole('ADMIN');
    const data = AdminAgencyVerifySchema.parse(await req.json());

    const agency = await prisma.agencyProfile.findUnique({
      where: { id: params.id },
      include: { user: true },
    });
    if (!agency) return fail('NOT_FOUND', 404);

    const updated = await prisma.agencyProfile.update({
      where: { id: params.id },
      data: {
        verificationStatus: data.status,
        verifiedAt: data.status === 'APPROVED' ? new Date() : null,
      },
    });

    // 通知 + 監査ログ
    await prisma.notification.create({
      data: {
        userId: agency.userId,
        type: 'AGENCY_VERIFICATION',
        title:
          data.status === 'APPROVED'
            ? '事務所審査が承認されました'
            : data.status === 'REJECTED'
              ? '事務所審査が却下されました'
              : `事務所審査ステータス: ${data.status}`,
        body: data.comment || '運営からの連絡があります。',
        linkUrl: '/agency',
      },
    });
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'AGENCY_VERIFY',
        target: `AgencyProfile:${params.id}`,
        metadata: JSON.stringify({ status: data.status, comment: data.comment }),
      },
    });

    return ok({ agency: updated });
  } catch (e) {
    return handleError(e);
  }
}
