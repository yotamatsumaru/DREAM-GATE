import Link from 'next/link';
import Nav from '@/components/Nav';

export default function DocsPage() {
  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-4 py-10 prose prose-slate">
        <h1 className="text-3xl font-bold">DREAM GATE ドキュメント</h1>
        <p className="text-slate-600">
          MVP 実装の設計ドキュメント。詳細は GitHub の <code>/docs</code>{' '}
          ディレクトリを参照してください。
        </p>
        <ul className="mt-6 space-y-2">
          <li>
            <Link href="/docs/er" className="text-brand-600 underline">
              データベース ER 図
            </Link>
          </li>
          <li>
            <Link href="/docs/skill" className="text-brand-600 underline">
              スキル評価アルゴリズム
            </Link>
          </li>
          <li>
            <Link href="/docs/match" className="text-brand-600 underline">
              マッチング / 推薦アルゴリズム
            </Link>
          </li>
          <li>
            <Link href="/docs/billing" className="text-brand-600 underline">
              決済 (Stripe) フロー
            </Link>
          </li>
        </ul>
      </main>
    </>
  );
}
