/**
 * =====================================================================
 * Stripe クライアント
 * =====================================================================
 * - 事務所サブスク (BASIC / PRO)
 * - 案件の有料掲載 (JOB_FEATURE)
 * - スカウトクレジット購入 (SCOUT_CREDIT)
 *
 * MVP では、Stripe SDK を遅延初期化し、ダミーキーでもアプリが起動できる
 * ようにしている。Webhook ハンドラと Checkout 作成を提供。
 * =====================================================================
 */
import Stripe from 'stripe';

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  _stripe = new Stripe(key, { apiVersion: '2025-02-24.acacia' as any });
  return _stripe;
}

export const SUBSCRIPTION_PLANS = {
  FREE: {
    code: 'FREE',
    name: 'Free',
    priceJpy: 0,
    features: ['案件 1 件まで掲載', 'スカウト 月 5 通'],
    stripePriceId: null as string | null,
  },
  BASIC: {
    code: 'BASIC',
    name: 'Basic',
    priceJpy: 9800,
    features: [
      '案件 10 件まで掲載',
      'スカウト 月 100 通',
      '志望者の連絡先閲覧',
      'マッチング推薦エンジン',
    ],
    stripePriceId: process.env.STRIPE_PRICE_AGENCY_BASIC ?? null,
  },
  PRO: {
    code: 'PRO',
    name: 'Pro',
    priceJpy: 29800,
    features: [
      '案件 無制限',
      'スカウト 無制限',
      '優先表示・トップ掲載',
      '専任サポート',
      'API 連携',
    ],
    stripePriceId: process.env.STRIPE_PRICE_AGENCY_PRO ?? null,
  },
} as const;

export type SubscriptionPlanCode = keyof typeof SUBSCRIPTION_PLANS;
