import { redirect } from 'next/navigation';
import Nav from '@/components/Nav';
import { getCurrentUser } from '@/lib/auth/session';
import TrainingClient from './TrainingClient';

export const dynamic = 'force-dynamic';

export default async function TrainingPage({
  params,
}: {
  params: { skillCode: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ASPIRANT') redirect('/agency');

  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <TrainingClient skillCode={params.skillCode.toUpperCase()} />
      </main>
    </>
  );
}
