import { requireRole } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';
import { recommendJobsForAspirant } from '@/lib/matching/recommend';

/** GET: 志望者向けおすすめ案件 */
export async function GET() {
  try {
    const user = await requireRole('ASPIRANT');
    const recs = await recommendJobsForAspirant(user.aspirantProfile!.id, 20);
    return ok(recs);
  } catch (err) {
    return handleError(err);
  }
}
