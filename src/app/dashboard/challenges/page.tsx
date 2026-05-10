import { redirect } from 'next/navigation';
import Nav from '@/components/Nav';
import { getCurrentUser } from '@/lib/auth/session';
import ChallengesClient from './ChallengesClient';

export const dynamic = 'force-dynamic';

export default async function ChallengesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ASPIRANT') redirect('/agency');

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <ChallengesClient />
      </main>
    </>
  );
}
