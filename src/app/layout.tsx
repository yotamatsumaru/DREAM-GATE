import './globals.css';
import type { Metadata } from 'next';
import ThemeScript from '@/components/ThemeScript';

export const metadata: Metadata = {
  title: 'DREAM GATE - アイドル志望者×事務所マッチング',
  description:
    'スキルでつながる次世代アイドルマッチング。安全な事務所のみ掲載、実力の公平評価、即戦力発掘。',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100 transition-colors">
        {children}
      </body>
    </html>
  );
}
