import type { Metadata } from 'next';
import { requireBranchRole } from '../../server/page.ts';
import { CounterScreen } from './counter-screen.tsx';

export const metadata: Metadata = { title: 'Counter · TezKitchen' };

export default async function CounterPage() {
  const user = await requireBranchRole('CASHIER', 'MANAGER');
  return (
    <CounterScreen
      userId={user.id}
      name={user.name}
      branchId={user.branchId}
      branchName={user.branch.name}
      isManager={user.role === 'MANAGER'}
    />
  );
}
