'use client';

import { useState } from 'react';
import { rupees } from '../../lib/menu.ts';
import { hourBars, hourName, type HourSales } from '../../lib/report.ts';
import styles from './hour-chart.module.css';

export function HourChart({ hours }: { hours: HourSales[] }) {
  const [chosen, setChosen] = useState<number>();
  const bars = hourBars(hours);
  const highest = Math.max(...bars.map((bar) => bar.sales));
  const busiest = bars.find((bar) => bar.sales === highest);
  const text = (bar: HourSales) => `${hourName(bar.hour)}: ${bar.sales ? rupees(bar.sales) : 'no sales'}`;

  const shown = bars.find((bar) => bar.hour === chosen);
  const summary = shown ? text(shown) : highest > 0 && busiest ? `Busiest at ${text(busiest)}` : 'No sales yet';

  return (
    <div className={styles.chart}>
      <div className={styles.top}>
        <h2>Sales by hour</h2>
        <strong>{summary}</strong>
      </div>
      {/* Each bar is a button, so its amount can be read by mouse, touch, keyboard and screen reader. */}
      <div className={styles.bars} onMouseLeave={() => setChosen(undefined)}>
        {bars.map((bar, index) => (
          <button
            key={bar.hour}
            type="button"
            aria-label={text(bar)}
            data-lit={(shown ?? busiest) === bar || undefined}
            onMouseEnter={() => setChosen(bar.hour)}
            onFocus={() => setChosen(bar.hour)}
            onBlur={() => setChosen(undefined)}
            onClick={() => setChosen(bar.hour)}
          >
            <span className={styles.slot}>
              <span style={{ height: `${highest && (bar.sales / highest) * 100}%` }} />
            </span>
            <span className={styles.hour}>{index % 3 === 0 && hourName(bar.hour)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
