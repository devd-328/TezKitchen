import type { ReactNode } from 'react';
import { FoodArt } from './food-art.tsx';
import styles from './welcome.module.css';

/** One ring of the truck-art flower: the same ellipse repeated around the middle. */
function Ring({ count, y, rx, ry, colour }: { count: number; y: number; rx: number; ry: number; colour: string }) {
  return Array.from({ length: count }, (_, i) => (
    <ellipse key={i} cx="200" cy={y} rx={rx} ry={ry} fill={colour} transform={`rotate(${(i * 360) / count} 200 200)`} />
  ));
}

/** The page behind the login form and the counter choice: a flower on one side, a paper ticket on the other. */
export function Welcome({ children }: { children: ReactNode }) {
  return (
    <div className={styles.split}>
      <div className={styles.hero}>
        <div className={styles.medal} aria-hidden="true">
          <svg viewBox="0 0 400 400">
            <Ring count={16} y={40} rx={26} ry={36} colour="#F2B705" />
            <Ring count={16} y={36} rx={15} ry={23} colour="#C4511C" />
            <Ring count={16} y={30} rx={6} ry={10} colour="#FFFFFF" />
            <circle cx="200" cy="200" r="138" fill="#0A4331" />
            <Ring count={24} y={76} rx={11} ry={11} colour="#7FB5A2" />
            <Ring count={24} y={76} rx={5} ry={5} colour="#FFFFFF" />
            <circle cx="200" cy="200" r="108" fill="#FBE3A6" />
          </svg>
          <FoodArt id="crispy" className={styles.burger} />
        </div>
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
          <div className="trim" aria-hidden="true" />
          <div className={styles.paper}>{children}</div>
          <div className={styles.torn} aria-hidden="true" />
        </div>
      </main>
    </div>
  );
}
