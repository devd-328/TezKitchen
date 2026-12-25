import type { Metadata } from 'next';
import { ManagerShell } from './manager-shell.tsx';

export const metadata: Metadata = { title: 'Today · TezKitchen' };

export default function TodayPage() {
  return (
    <ManagerShell page="/manager">
      <h1>Today</h1>
      <p>Not built yet. Sales come in step 17 of the build plan.</p>
    </ManagerShell>
  );
}
