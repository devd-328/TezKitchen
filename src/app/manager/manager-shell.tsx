import Link from 'next/link';
import type { ReactNode } from 'react';
import { Header } from '../../components/header.tsx';
import { requireBranchRole } from '../../server/page.ts';
import styles from './manager.module.css';

const PAGES = [
  ['/manager', 'Today'],
  ['/manager/stock', 'Stock'],
  ['/manager/menu', 'Menu'],
] as const;

/** The header around every manager page. It also checks the role, so no page can forget to. */
export async function ManagerShell({ page, children }: { page: (typeof PAGES)[number][0]; children: ReactNode }) {
  const user = await requireBranchRole('MANAGER');
  return (
    <>
      <Header place={user.branch.name} name={user.name}>
        <nav className={styles.pages} aria-label="Manager pages">
          {PAGES.map(([path, name]) => (
            <Link key={path} href={path} aria-current={path === page ? 'page' : undefined}>
              {name}
            </Link>
          ))}
        </nav>
        <Link href="/counter">Open counter</Link>
      </Header>
      <main className={styles.page}>{children}</main>
    </>
  );
}
