import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth/session';
import { JobUpsertSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const job = await prisma.job.findUnique({
      where: { id: params.id },
      include: {
        agency: {
          select: {
            id: true,
            companyName: true,
            logoUrl: true,
            description: true,
            trustScore: true,
            trustBadge: true,
            verificationStatus: true,
            prefecture: true,
            websiteUrl: true,
          },
        },
      },
    });
    if (!job) return fail('NOT_FOUND', 404);
    return ok(job);
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const user = await requireUser();
    if (user.role !== 'AGENCY' || !user.agencyProfile) return fail('FORBIDDEN', 403);

    const job = await prisma.job.findUnique({ where: { id: params.id } });
    if (!job) return fail('NOT_FOUND', 404);
    if (job.agencyId !== user.agencyProfile.id) return fail('FORBIDDEN', 403);

    const body = await req.json();
    const data = JobUpsertSchema.partial().parse(body);

    const updated = await prisma.job.update({
      where: { id: job.id },
      data: {
        ...data,
        requiredSkills: data.requiredSkills
          ? JSON.stringify(data.requiredSkills)
          : undefined,
        applicationDeadline: data.applicationDeadline
          ? new Date(data.applicationDeadline)
          : undefined,
        publishedAt:
          data.status === 'PUBLISHED' && !job.publishedAt ? new Date() : undefined,
      },
    });
    return ok(updated);
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const user = await requireUser();
    if (user.role !== 'AGENCY' || !user.agencyProfile) return fail('FORBIDDEN', 403);
    const job = await prisma.job.findUnique({ where: { id: params.id } });
    if (!job) return fail('NOT_FOUND', 404);
    if (job.agencyId !== user.agencyProfile.id) return fail('FORBIDDEN', 403);
    await prisma.job.delete({ where: { id: job.id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleError(err);
  }
}
