import type { Metadata } from 'next';
import { Header } from '../../components/header.tsx';
import { requireRole } from '../../server/page.ts';
import shared from '../manager/manager.module.css';
import { Branches } from './branches.tsx';

export const metadata: Metadata = { title: 'All branches · TezKitchen' };

export default async function HeadOfficePage() {
  const user = await requireRole('HEAD_OFFICE');
  return (
    <>
      <Header place="Head office" name={user.name} />
      <main className={shared.page}>
        <Branches />
      </main>
    </>
  );
}
