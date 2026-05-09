import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { ApplicationCreateSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';
import { matchAspirantToJob } from '@/lib/matching/recommend';

/** GET: 自分が関係する応募一覧 */
export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === 'ASPIRANT' && user.aspirantProfile) {
      const apps = await prisma.application.findMany({
        where: { aspirantId: user.aspirantProfile.id },
        include: {
          job: { include: { agency: { select: { companyName: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      });
      return ok(apps);
    }
    if (user.role === 'AGENCY' && user.agencyProfile) {
      const apps = await prisma.application.findMany({
        where: { agencyId: user.agencyProfile.id },
        include: {
          job: { select: { id: true, title: true } },
          aspirant: {
            select: {
              id: true,
              displayName: true,
              rank: true,
              totalScore: true,
              prefecture: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return ok(apps);
    }
    return ok([]);
  } catch (err) {
    return handleError(err);
  }
}

/** POST: 案件への応募 (志望者) */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (user.role !== 'ASPIRANT' || !user.aspirantProfile) {
      return fail('FORBIDDEN', 403);
    }
    const body = await req.json();
    const data = ApplicationCreateSchema.parse(body);

    const job = await prisma.job.findUnique({ where: { id: data.jobId } });
    if (!job || job.status !== 'PUBLISHED') return fail('JOB_NOT_AVAILABLE', 400);

    const match = await matchAspirantToJob(user.aspirantProfile.id, job.id);

    const application = await prisma.application.create({
      data: {
        jobId: job.id,
        aspirantId: user.aspirantProfile.id,
        agencyId: job.agencyId,
        message: data.message,
        matchScore: match?.total ?? null,
      },
    });

    // 事務所へ通知
    const agency = await prisma.agencyProfile.findUnique({
      where: { id: job.agencyId },
    });
    if (agency) {
      await prisma.notification.create({
        data: {
          userId: agency.userId,
          type: 'APPLICATION_UPDATED',
          title: `「${job.title}」に新規応募がありました`,
          body: `マッチ度 ${match?.total ?? '-'}点 / Rank ${user.aspirantProfile.rank}`,
          linkUrl: `/agency/applications/${application.id}`,
        },
      });
    }

    return ok({ application, match });
  } catch (err) {
    return handleError(err);
  }
}
