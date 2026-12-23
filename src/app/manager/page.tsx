import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '../../components/header.tsx';
import { requireRole } from '../../server/page.ts';

export const metadata: Metadata = { title: 'Manager · TezKitchen' };

export default async function ManagerPage() {
  const user = await requireRole('MANAGER');
  return (
    <>
      <Header place={user.branch.name} name={user.name}>
        <Link href="/counter">Open counter</Link>
      </Header>
      <main style={{ padding: 20 }}>
        <h1>Manager</h1>
        <p>Not built yet. Sales, stock and menu pages are steps 16 to 19 of the build plan.</p>
      </main>
    </>
  );
}
