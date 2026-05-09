import Link from 'next/link';
import { PartyPopper, ArrowRight } from 'lucide-react';

export default function BillingSuccess({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-accent-400/10 px-4 dark:from-slate-900 dark:to-purple-950/40">
      <div className="card p-10 max-w-md text-center">
        <PartyPopper className="w-14 h-14 text-brand-500 mx-auto mb-4 dark:text-brand-400" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          決済が完了しました
        </h1>
        <p className="text-slate-600 mt-2 text-sm dark:text-slate-300">
          ご利用ありがとうございます。プランがすぐに反映されます。
        </p>
        {searchParams.session_id && (
          <p className="text-xs text-slate-400 mt-4 dark:text-slate-500">
            session: {searchParams.session_id}
          </p>
        )}
        <Link href="/agency" className="btn-primary mt-6">
          ダッシュボードへ
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </main>
  );
}
