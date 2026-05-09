/**
 * =====================================================================
 * Stripe Webhook ハンドラ
 * =====================================================================
 * 受信イベント:
 *   - checkout.session.completed
 *   - invoice.paid
 *   - invoice.payment_failed
 *   - customer.subscription.updated / deleted
 * =====================================================================
 */
import type Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { getStripe } from './client';

export async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      await onCheckoutCompleted(session);
      break;
    }
    case 'invoice.paid': {
      const invoice = event.data.object as Stripe.Invoice;
      await onInvoicePaid(invoice);
      break;
    }
    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      await onInvoiceFailed(invoice);
      break;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;
      await onSubscriptionChanged(sub);
      break;
    }
    default:
      // 他イベントはログのみ
      break;
  }
}

async function onCheckoutCompleted(session: Stripe.Checkout.Session) {
  const md = session.metadata ?? {};
  const agencyId = md.agencyId;
  const type = md.type as 'SUBSCRIPTION' | 'JOB_FEATURE' | 'SCOUT_CREDIT' | undefined;
  if (!agencyId || !type) return;

  await prisma.payment.updateMany({
    where: { stripeSessionId: session.id },
    data: {
      status: 'SUCCEEDED',
      paidAt: new Date(),
      amount: session.amount_total ?? 0,
      stripePaymentIntentId:
        typeof session.payment_intent === 'string' ? session.payment_intent : null,
    },
  });

  if (type === 'SUBSCRIPTION') {
    const plan = (md.plan as 'BASIC' | 'PRO') ?? 'BASIC';
    await prisma.agencyProfile.update({
      where: { id: agencyId },
      data: {
        subscriptionPlan: plan,
        subscriptionStatus: 'ACTIVE',
        stripeSubscriptionId:
          typeof session.subscription === 'string' ? session.subscription : null,
      },
    });
  }

  // 通知
  const agency = await prisma.agencyProfile.findUnique({
    where: { id: agencyId },
  });
  if (agency) {
    await prisma.notification.create({
      data: {
        userId: agency.userId,
        type: 'PAYMENT',
        title: '決済が完了しました',
        body:
          type === 'SUBSCRIPTION'
            ? `サブスクリプション (${md.plan}) の決済が完了しました。`
            : '決済が完了しました。',
        linkUrl: '/agency/billing',
      },
    });
  }
}

async function onInvoicePaid(invoice: Stripe.Invoice) {
  const customerId = typeof invoice.customer === 'string' ? invoice.customer : null;
  if (!customerId) return;
  const agency = await prisma.agencyProfile.findFirst({
    where: { stripeCustomerId: customerId },
  });
  if (!agency) return;

  await prisma.payment.create({
    data: {
      agencyId: agency.id,
      type: 'SUBSCRIPTION',
      amount: invoice.amount_paid ?? 0,
      status: 'SUCCEEDED',
      stripeInvoiceId: invoice.id ?? null,
      paidAt: new Date(),
    },
  });

  await prisma.agencyProfile.update({
    where: { id: agency.id },
    data: { subscriptionStatus: 'ACTIVE' },
  });
}

async function onInvoiceFailed(invoice: Stripe.Invoice) {
  const customerId = typeof invoice.customer === 'string' ? invoice.customer : null;
  if (!customerId) return;
  const agency = await prisma.agencyProfile.findFirst({
    where: { stripeCustomerId: customerId },
  });
  if (!agency) return;
  await prisma.agencyProfile.update({
    where: { id: agency.id },
    data: { subscriptionStatus: 'PAST_DUE' },
  });
}

async function onSubscriptionChanged(sub: Stripe.Subscription) {
  const agency = await prisma.agencyProfile.findFirst({
    where: { stripeSubscriptionId: sub.id },
  });
  if (!agency) return;

  let status: string = 'INACTIVE';
  if (sub.status === 'active' || sub.status === 'trialing') status = 'ACTIVE';
  else if (sub.status === 'past_due') status = 'PAST_DUE';
  else if (sub.status === 'canceled' || sub.status === 'unpaid') status = 'CANCELED';

  const endsAt = (sub as any).current_period_end
    ? new Date((sub as any).current_period_end * 1000)
    : null;

  await prisma.agencyProfile.update({
    where: { id: agency.id },
    data: {
      subscriptionStatus: status,
      subscriptionEndsAt: endsAt,
      subscriptionPlan: status === 'CANCELED' ? 'FREE' : agency.subscriptionPlan,
    },
  });
}

/** Webhook 署名検証 */
export function verifyStripeSignature(rawBody: string, sig: string | null) {
  if (!sig) throw new Error('Missing stripe-signature header');
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET not set');
  return getStripe().webhooks.constructEvent(rawBody, sig, secret);
}
