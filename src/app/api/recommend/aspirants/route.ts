import { NextRequest } from 'next/server';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { recommendAspirantsForJob } from '@/lib/matching/recommend';

/** GET: 事務所向けスカウト候補（jobId 指定） */
export async function GET(req: NextRequest) {
  try {
    await requireRole('AGENCY');
    const url = new URL(req.url);
    const jobId = url.searchParams.get('jobId');
    if (!jobId) return fail('jobId is required', 400);
    const recs = await recommendAspirantsForJob(jobId, 30);
    return ok(recs);
  } catch (err) {
    return handleError(err);
  }
}
