import type { ReactNode } from 'react';
import { Burger } from './burger.tsx';
import styles from './welcome.module.css';

/** The page behind the login form and the counter choice: a burger on one side, a paper ticket on the other. */
export function Welcome({ children }: { children: ReactNode }) {
  return (
    <div className={styles.split}>
      <div className={styles.hero}>
        <Burger />
        <div>
          <strong className={styles.name}>TezKitchen</strong>
          <span className={styles.urdu} lang="ur" dir="rtl">
            تیز کچن
          </span>
        </div>
        <span className={styles.line}>From the counter to the kitchen in seconds</span>
      </div>
      <main className={styles.side}>
        <div className={styles.ticket}>
          <div className={styles.paper}>{children}</div>
          <div className={styles.torn} aria-hidden="true" />
        </div>
      </main>
    </div>
  );
}
