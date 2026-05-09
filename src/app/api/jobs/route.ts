import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser, getCurrentUser } from '@/lib/auth/session';
import { JobUpsertSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9一-龯ぁ-んァ-ヶー]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) +
    '-' +
    Math.random().toString(36).slice(2, 8)
  );
}

/** GET: 公開案件一覧（フィルタ付き） */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const genre = url.searchParams.get('genre') || undefined;
    const prefecture = url.searchParams.get('prefecture') || undefined;
    const jobType = url.searchParams.get('jobType') || undefined;
    const q = url.searchParams.get('q') || undefined;

    const jobs = await prisma.job.findMany({
      where: {
        status: 'PUBLISHED',
        ...(genre ? { genre } : {}),
        ...(prefecture ? { prefecture } : {}),
        ...(jobType ? { jobType } : {}),
        ...(q ? { title: { contains: q } } : {}),
      },
      include: {
        agency: {
          select: {
            id: true,
            companyName: true,
            logoUrl: true,
            trustScore: true,
            trustBadge: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: { publishedAt: 'desc' },
      take: 50,
    });
    return ok(jobs);
  } catch (err) {
    return handleError(err);
  }
}

/** POST: 案件を作成（事務所のみ） */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (user.role !== 'AGENCY') return fail('FORBIDDEN', 403);
    if (!user.agencyProfile) return fail('AGENCY_PROFILE_REQUIRED', 400);

    const body = await req.json();
    const data = JobUpsertSchema.parse(body);

    const job = await prisma.job.create({
      data: {
        agencyId: user.agencyProfile.id,
        title: data.title,
        slug: slugify(data.title),
        description: data.description,
        jobType: data.jobType,
        genre: data.genre,
        minAge: data.minAge,
        maxAge: data.maxAge,
        gender: data.gender,
        prefecture: data.prefecture,
        remoteOk: data.remoteOk ?? false,
        requiredSkills: data.requiredSkills
          ? JSON.stringify(data.requiredSkills)
          : null,
        minRank: data.minRank,
        compensationType: data.compensationType,
        compensationMin: data.compensationMin,
        compensationMax: data.compensationMax,
        applicationDeadline: data.applicationDeadline
          ? new Date(data.applicationDeadline)
          : null,
        status: data.status,
        publishedAt: data.status === 'PUBLISHED' ? new Date() : null,
      },
    });
    return ok(job);
  } catch (err) {
    return handleError(err);
  }
}
