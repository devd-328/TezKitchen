import type { Metadata } from 'next';
import { ManagerShell } from '../manager-shell.tsx';
import { MenuSwitches } from './menu-switches.tsx';

export const metadata: Metadata = { title: 'Menu · TezKitchen' };

export default function MenuPage() {
  return (
    <ManagerShell page="/manager/menu">
      <MenuSwitches />
    </ManagerShell>
  );
}
