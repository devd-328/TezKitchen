'use client';

import { useState } from 'react';
import { rupees } from '../../lib/menu.ts';
import { dayText, type BranchDay, type BranchesReport } from '../../lib/report.ts';
import { amount } from '../../lib/stock.ts';
import { useLoaded } from '../../lib/use-loaded.ts';
import shared from '../manager/manager.module.css';
import { SalesDayPicker } from '../manager/sales-day-picker.tsx';
import today from '../manager/today.module.css';
import styles from './branches.module.css';

const count = (number: number) => number.toLocaleString('en-US');

export function Branches() {
  // Empty means today, so a page left open overnight moves on to the new day by itself.
  const [date, setDate] = useState('');
  const { data, error, reload } = useLoaded<BranchesReport>(`/reports/branches${date && `?date=${date}`}`);
  const branches = data?.branches ?? [];
  const sum = (part: (branch: BranchDay) => number) => branches.reduce((total, branch) => total + part(branch), 0);
  // The best branch comes first, so its bar is the full one.
  const most = branches[0]?.sales || 1;

  return (
    <div className={today.page}>
      {error && (
        <p role="alert" className={shared.alert}>
          {error} {data && 'These numbers may be out of date.'}
          <button type="button" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      <SalesDayPicker date={date} shown={data?.date} onChange={setDate} />
      {!data && !error && <p role="status">Loading branches…</p>}
      {data && (
        <>
          <section className={today.hero}>
            <div>
              <h1>{data.isToday ? 'Sales today, all branches' : 'Sales, all branches'}</h1>
              <strong className={today.sales}>{rupees(sum((branch) => branch.sales))}</strong>
              <span>{dayText(data.date)}, 5 am to 5 am. Cancelled orders are left out.</span>
            </div>
            <div className={`${today.tiles} ${styles.tiles}`}>
              <div>
                <strong className={today.money}>{rupees(sum((branch) => branch.cash))}</strong>
                cash
              </div>
              <div>
                <strong className={today.money}>{rupees(sum((branch) => branch.card))}</strong>
                card
              </div>
              <div>
                <strong className={today.money}>{count(sum((branch) => branch.orderCount))}</strong>
                orders
              </div>
              <div>
                <strong className={today.money}>{count(sum((branch) => branch.flaggedCount))}</strong>
                flagged
              </div>
            </div>
          </section>
          <section className={styles.card}>
            <h2>Branches</h2>
            <p>Best sales first. Flagged orders were taken offline at a price that didn’t match the menu.</p>
            {branches.length === 0 && <p>There are no branches yet.</p>}
            {branches.length > 0 && (
              <table>
                <thead>
                  <tr>
                    <th scope="col">Branch</th>
                    <th scope="col">Sales</th>
                    <th scope="col">Cash</th>
                    <th scope="col">Card</th>
                    <th scope="col">Orders</th>
                    <th scope="col">Flagged</th>
                    <th scope="col">Low on stock now</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((branch) => (
                    <tr key={branch.id}>
                      <th scope="row">{branch.name}</th>
                      <td data-name="Sales">
                        <strong>{rupees(branch.sales)}</strong>
                        <span className={styles.bar} aria-hidden="true">
                          <span style={{ width: `${(branch.sales / most) * 100}%` }} />
                        </span>
                      </td>
                      <td data-name="Cash">{rupees(branch.cash)}</td>
                      <td data-name="Card">{rupees(branch.card)}</td>
                      <td data-name="Orders">{count(branch.orderCount)}</td>
                      <td data-name="Flagged">{count(branch.flaggedCount)}</td>
                      <td data-name="Low on stock now">
                        {branch.low.length === 0 ? (
                          'Nothing is low'
                        ) : (
                          <ul>
                            {branch.low.map((item) => (
                              <li key={item.ingredientId}>
                                {item.name} <strong>{amount(item.quantity, item.unit)}</strong>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
