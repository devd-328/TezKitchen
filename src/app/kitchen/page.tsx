import type { Metadata } from 'next';
import { Header } from '../../components/header.tsx';
import { requireBranchRole } from '../../server/page.ts';
import { KitchenScreen } from './kitchen-screen.tsx';
import styles from './kitchen-screen.module.css';

export const metadata: Metadata = { title: 'Kitchen · TezKitchen' };

export default async function KitchenPage() {
  const user = await requireBranchRole('KITCHEN');
  return (
    <div className={styles.shell}>
      <Header place={`${user.branch.name}, Kitchen`} name={user.name} />
      <KitchenScreen />
    </div>
  );
}
