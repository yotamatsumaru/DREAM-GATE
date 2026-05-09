import { NextRequest } from 'next/server';
import { requireRole } from '@/lib/auth/session';
import { ok, fail, handleError } from '@/lib/api';
import { createCheckoutSession } from '@/lib/stripe/checkout';
import { z } from 'zod';

const CheckoutSchema = z.object({
  type: z.enum(['SUBSCRIPTION', 'JOB_FEATURE', 'SCOUT_CREDIT']),
  plan: z.enum(['BASIC', 'PRO']).optional(),
  jobId: z.string().optional(),
  quantity: z.number().int().min(1).max(1000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole('AGENCY');
    if (!user.agencyProfile) return fail('AGENCY_PROFILE_REQUIRED', 400);
    const body = await req.json();
    const data = CheckoutSchema.parse(body);

    // Stripe キーが未設定の場合は MVP デモ用のスタブ応答
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY === 'sk_test_dummy') {
      return ok({
        url: '/billing/success?session_id=demo_' + Date.now(),
        sessionId: 'demo_' + Date.now(),
        demo: true,
      });
    }

    const result = await createCheckoutSession({
      agencyId: user.agencyProfile.id,
      type: data.type,
      plan: data.plan,
      jobId: data.jobId,
      quantity: data.quantity,
    });
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}
