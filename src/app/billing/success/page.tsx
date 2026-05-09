import Link from 'next/link';

export default function BillingSuccess({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 to-accent-400/10 px-4">
      <div className="card p-10 max-w-md text-center">
        <div className="text-5xl mb-4">🎉</div>
        <h1 className="text-2xl font-bold">決済が完了しました</h1>
        <p className="text-slate-600 mt-2 text-sm">
          ご利用ありがとうございます。プランがすぐに反映されます。
        </p>
        {searchParams.session_id && (
          <p className="text-xs text-slate-400 mt-4">
            session: {searchParams.session_id}
          </p>
        )}
        <Link href="/agency" className="btn-primary mt-6 inline-block">
          ダッシュボードへ
        </Link>
      </div>
    </main>
  );
}
