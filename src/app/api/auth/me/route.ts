import { getCurrentUser } from '@/lib/auth/session';
import { ok } from '@/lib/api';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return ok(null);
  return ok({
    id: user.id,
    email: user.email,
    role: user.role,
    aspirantProfile: user.aspirantProfile,
    agencyProfile: user.agencyProfile,
  });
}
