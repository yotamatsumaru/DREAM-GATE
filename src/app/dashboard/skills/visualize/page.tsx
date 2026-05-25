import { redirect } from 'next/navigation';
import Nav from '@/components/Nav';
import { getCurrentUser } from '@/lib/auth/session';
import VisualizeClient from './VisualizeClient';

export const dynamic = 'force-dynamic';

export default async function VisualizePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ASPIRANT') redirect('/agency');

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <VisualizeClient />
      </main>
    </>
  );
}
