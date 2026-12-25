import type { Metadata } from 'next';
import { ManagerShell } from '../manager-shell.tsx';
import { StockTable } from './stock-table.tsx';

export const metadata: Metadata = { title: 'Stock · TezKitchen' };

export default function StockPage() {
  return (
    <ManagerShell page="/manager/stock">
      <StockTable />
    </ManagerShell>
  );
}
