'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FoodArt } from '../../components/food-art.tsx';
import { rupees } from '../../lib/menu.ts';
import { dayText, timeText, type DailyReport } from '../../lib/report.ts';
import { amount, isLow, type StockRow } from '../../lib/stock.ts';
import { useLoaded } from '../../lib/use-loaded.ts';
import { HourChart } from './hour-chart.tsx';
import shared from './manager.module.css';
import styles from './today.module.css';

export function Today() {
  // Empty means today, so a page left open overnight moves on to the new day by itself.
  const [date, setDate] = useState('');
  const report = useLoaded<DailyReport>(`/reports/daily${date && `?date=${date}`}`);
  const stock = useLoaded<StockRow[]>('/stock');
  const low = stock.data?.filter(isLow);
  const { data } = report;
  const error = report.error || stock.error;
  const most = data?.best[0]?.quantity ?? 1;

  return (
    <div className={styles.page}>
      {error && (
        <p role="alert" className={shared.alert}>
          {error} {data && 'These numbers may be out of date.'}
          <button
            type="button"
            onClick={() => {
              report.reload();
              stock.reload();
            }}
          >
            Try again
          </button>
        </p>
      )}
      <label className={styles.date}>
        Sales day
        <input type="date" value={date || data?.date || ''} onChange={(event) => setDate(event.target.value)} />
        {date && (
          <button type="button" onClick={() => setDate('')}>
            Back to today
          </button>
        )}
      </label>
      {!data && !error && <p role="status">Loading sales…</p>}
      {data && (
        <section className={styles.hero}>
          <div className={styles.numbers}>
            <h1>{data.isToday ? 'Sales today' : 'Sales'}</h1>
            <strong className={styles.sales}>{rupees(data.sales)}</strong>
            <span>{dayText(data.date)}, 5 am to 5 am. Cancelled orders are left out.</span>
            <div className={styles.tiles}>
              <div>
                <strong className={styles.money}>{rupees(data.cash)}</strong>
                cash
              </div>
              <div>
                <strong className={styles.money}>{rupees(data.card)}</strong>
                card
              </div>
              <div>
                <strong>{data.orderCount.toLocaleString('en-US')}</strong>
                {data.orderCount === 1 ? 'order' : 'orders'}
              </div>
              <div>
                <strong>{low?.length ?? '…'}</strong>
                low on stock now
              </div>
            </div>
          </div>
          <HourChart hours={data.hours} />
        </section>
      )}
      <div className={styles.cards}>
        {low && (
          <section>
            <h2>Low stock</h2>
            {low.length === 0 && <p>Nothing is low.</p>}
            <ul className={styles.low}>
              {low.map((row) => (
                <li key={row.ingredientId}>
                  <div>
                    <strong>{row.name}</strong>
                    <strong>{amount(row.quantity, row.unit)}</strong>
                  </div>
                  <small>Low at {amount(row.lowStockLevel, row.unit)}</small>
                </li>
              ))}
            </ul>
            <Link href="/manager/stock">Update stock</Link>
          </section>
        )}
        {data && (
          <section>
            <h2>Best sellers</h2>
            {data.best.length === 0 && <p>No sales on this day.</p>}
            <ol className={styles.best}>
              {data.best.map((item) => (
                <li key={item.id}>
                  <FoodArt id={item.id} />
                  <div>
                    <div>
                      <span>{item.name}</span>
                      <strong>{item.quantity}</strong>
                    </div>
                    <span aria-hidden="true" style={{ width: `${(item.quantity / most) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        {data && (
          <section>
            <h2>Flagged orders</h2>
            <p>Taken offline at a price that didn’t match the menu.</p>
            {data.flagged.length === 0 && <p>None on this day.</p>}
            <ul className={styles.flagged}>
              {data.flagged.map((order) => (
                <li key={order.id}>
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <strong>{rupees(order.total)}</strong>
                  </div>
                  <div>
                    <span>
                      {timeText(order.placedAt)}
                      {order.status === 'CANCELLED' && ', cancelled'}
                    </span>
                    <span>Menu now {rupees(order.menuTotal)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
