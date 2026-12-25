import type { Metadata } from 'next';
import { ManagerShell } from './manager-shell.tsx';
import { Today } from './today.tsx';

export const metadata: Metadata = { title: 'Today · TezKitchen' };

export default function TodayPage() {
  return (
    <ManagerShell page="/manager">
      <Today />
    </ManagerShell>
  );
}
