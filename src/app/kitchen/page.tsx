import type { Metadata } from 'next';
import { Header } from '../../components/header.tsx';
import { requireRole } from '../../server/page.ts';

export const metadata: Metadata = { title: 'Kitchen · TezKitchen' };

export default async function KitchenPage() {
  const user = await requireRole('KITCHEN');
  return (
    <>
      <Header place={user.branch.name} name={user.name} />
      <main style={{ padding: 20 }}>
        <h1>Kitchen</h1>
        <p>Not built yet. The live kitchen screen is step 12 of the build plan.</p>
      </main>
    </>
  );
}
