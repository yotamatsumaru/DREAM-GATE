/**
 * =====================================================================
 * Stripe Checkout セッション生成
 * =====================================================================
 *  - サブスク (BASIC / PRO)
 *  - ワンタイム決済 (案件特集掲載 / スカウトクレジット)
 *
 * フロー:
 *  1. クライアントが POST /api/billing/checkout を叩く
 *  2. サーバーが Stripe Checkout Session を作成し URL を返す
 *  3. ユーザーが Stripe にリダイレクトされ決済
 *  4. 成功後 /billing/success?session_id=... に戻る
 *  5. Webhook (checkout.session.completed) が DB を更新
 * =====================================================================
 */
import type Stripe from 'stripe';
import { getStripe, SUBSCRIPTION_PLANS, type SubscriptionPlanCode } from './client';
import { prisma } from '@/lib/prisma';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export interface CheckoutInput {
  agencyId: string;
  type: 'SUBSCRIPTION' | 'JOB_FEATURE' | 'SCOUT_CREDIT';
  plan?: SubscriptionPlanCode; // SUBSCRIPTION 時のみ
  jobId?: string;              // JOB_FEATURE 時のみ
  quantity?: number;           // SCOUT_CREDIT 時のみ
}

export async function createCheckoutSession(
  input: CheckoutInput,
): Promise<{ url: string; sessionId: string }> {
  const agency = await prisma.agencyProfile.findUnique({
    where: { id: input.agencyId },
    include: { user: true },
  });
  if (!agency) throw new Error('Agency not found');

  // Stripe Customer を作成 or 再利用
  const stripe = getStripe();
  let customerId = agency.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: agency.user.email,
      name: agency.companyName,
      metadata: { agencyId: agency.id },
    });
    customerId = customer.id;
    await prisma.agencyProfile.update({
      where: { id: agency.id },
      data: { stripeCustomerId: customerId },
    });
  }

  let sessionParams: Stripe.Checkout.SessionCreateParams;

  if (input.type === 'SUBSCRIPTION') {
    if (!input.plan || input.plan === 'FREE') {
      throw new Error('Subscription plan must be BASIC or PRO');
    }
    const plan = SUBSCRIPTION_PLANS[input.plan];
    if (!plan.stripePriceId) {
      // MVP: Stripe Price ID 未設定でもデモが動くよう動的価格を作成
      sessionParams = {
        mode: 'subscription',
        customer: customerId,
        line_items: [
          {
            price_data: {
              currency: 'jpy',
              recurring: { interval: 'month' },
              unit_amount: plan.priceJpy,
              product_data: { name: `DREAM GATE ${plan.name} 月額プラン` },
            },
            quantity: 1,
          },
        ],
        success_url: `${APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${APP_URL}/billing/cancel`,
        metadata: { agencyId: agency.id, plan: input.plan, type: input.type },
      };
    } else {
      sessionParams = {
        mode: 'subscription',
        customer: customerId,
        line_items: [{ price: plan.stripePriceId, quantity: 1 }],
        success_url: `${APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${APP_URL}/billing/cancel`,
        metadata: { agencyId: agency.id, plan: input.plan, type: input.type },
      };
    }
  } else if (input.type === 'JOB_FEATURE') {
    if (!input.jobId) throw new Error('jobId is required for JOB_FEATURE');
    sessionParams = {
      mode: 'payment',
      customer: customerId,
      line_items: [
        {
          price_data: {
            currency: 'jpy',
            unit_amount: 5000,
            product_data: { name: '案件トップ掲載 (7日間)' },
          },
          quantity: 1,
        },
      ],
      success_url: `${APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/billing/cancel`,
      metadata: { agencyId: agency.id, jobId: input.jobId, type: input.type },
    };
  } else {
    // SCOUT_CREDIT: 1 通あたり 500 円
    const qty = input.quantity ?? 10;
    sessionParams = {
      mode: 'payment',
      customer: customerId,
      line_items: [
        {
          price_data: {
            currency: 'jpy',
            unit_amount: 500,
            product_data: { name: 'スカウトクレジット' },
          },
          quantity: qty,
        },
      ],
      success_url: `${APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/billing/cancel`,
      metadata: { agencyId: agency.id, quantity: String(qty), type: input.type },
    };
  }

  const session = await stripe.checkout.sessions.create(sessionParams);

  // 仮の Payment レコード作成
  await prisma.payment.create({
    data: {
      agencyId: agency.id,
      type: input.type,
      amount: (session.amount_total ?? 0) || 0,
      status: 'PENDING',
      stripeSessionId: session.id,
      metadata: JSON.stringify(input),
    },
  });

  return { url: session.url!, sessionId: session.id };
}
