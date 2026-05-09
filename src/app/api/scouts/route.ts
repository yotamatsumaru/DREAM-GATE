import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { ScoutCreateSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';
import { matchAspirantToJob } from '@/lib/matching/recommend';

/** GET: 自分が関係するスカウト一覧 */
export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === 'ASPIRANT' && user.aspirantProfile) {
      const scouts = await prisma.scout.findMany({
        where: { aspirantId: user.aspirantProfile.id },
        include: {
          agency: {
            select: {
              id: true,
              companyName: true,
              logoUrl: true,
              trustScore: true,
              trustBadge: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return ok(scouts);
    }
    if (user.role === 'AGENCY' && user.agencyProfile) {
      const scouts = await prisma.scout.findMany({
        where: { agencyId: user.agencyProfile.id },
        include: {
          aspirant: {
            select: {
              id: true,
              displayName: true,
              rank: true,
              totalScore: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return ok(scouts);
    }
    return ok([]);
  } catch (err) {
    return handleError(err);
  }
}

/** POST: 事務所が志望者にスカウトを送信 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (user.role !== 'AGENCY' || !user.agencyProfile) return fail('FORBIDDEN', 403);

    const body = await req.json();
    const data = ScoutCreateSchema.parse(body);

    const aspirant = await prisma.aspirantProfile.findUnique({
      where: { id: data.aspirantId },
    });
    if (!aspirant) return fail('ASPIRANT_NOT_FOUND', 404);
    if (!aspirant.isOpenToScout) return fail('ASPIRANT_NOT_OPEN_TO_SCOUT', 400);

    const matchScore = data.jobId
      ? (await matchAspirantToJob(aspirant.id, data.jobId))?.total ?? null
      : null;

    const expiresAt = new Date(
      Date.now() + (data.expiresInDays ?? 14) * 24 * 60 * 60 * 1000,
    );

    const scout = await prisma.scout.create({
      data: {
        agencyId: user.agencyProfile.id,
        aspirantId: aspirant.id,
        jobId: data.jobId,
        subject: data.subject,
        body: data.body,
        matchScore,
        expiresAt,
      },
    });

    await prisma.notification.create({
      data: {
        userId: aspirant.userId,
        type: 'SCOUT_RECEIVED',
        title: `${user.agencyProfile.companyName} からスカウトが届きました`,
        body: data.subject,
        linkUrl: `/dashboard/scouts/${scout.id}`,
      },
    });

    return ok(scout);
  } catch (err) {
    return handleError(err);
  }
}
