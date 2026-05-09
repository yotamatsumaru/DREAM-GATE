import Link from 'next/link';

export default function BillingCancel() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="card p-10 max-w-md text-center">
        <h1 className="text-2xl font-bold">決済がキャンセルされました</h1>
        <p className="text-slate-600 mt-2 text-sm">
          いつでも再度お申し込みいただけます。
        </p>
        <Link href="/agency/billing" className="btn-primary mt-6 inline-block">
          プラン選択に戻る
        </Link>
      </div>
    </main>
  );
}
