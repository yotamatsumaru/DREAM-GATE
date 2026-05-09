import { NextRequest, NextResponse } from 'next/server';
import { handleStripeEvent, verifyStripeSignature } from '@/lib/stripe/webhook';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const sig = req.headers.get('stripe-signature');
  const raw = await req.text();
  try {
    const event = verifyStripeSignature(raw, sig);
    await handleStripeEvent(event);
    return NextResponse.json({ received: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 },
    );
  }
}
