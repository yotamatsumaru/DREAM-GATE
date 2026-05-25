import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { AdminTrustScoreSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const admin = await requireRole('ADMIN');
    const data = AdminTrustScoreSchema.parse(await req.json());

    const agency = await prisma.agencyProfile.findUnique({ where: { id: params.id } });
    if (!agency) return fail('NOT_FOUND', 404);

    const updated = await prisma.agencyProfile.update({
      where: { id: params.id },
      data: {
        trustScore: data.trustScore,
        trustBadge: data.trustBadge ?? null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'AGENCY_TRUST_ADJUST',
        target: `AgencyProfile:${params.id}`,
        metadata: JSON.stringify({
          before: { trustScore: agency.trustScore, trustBadge: agency.trustBadge },
          after: { trustScore: data.trustScore, trustBadge: data.trustBadge },
          reason: data.reason,
        }),
      },
    });

    return ok({ agency: updated });
  } catch (e) {
    return handleError(e);
  }
}
