'use client';

import { useState, type FormEvent } from 'react';
import { ApiError, callApi } from '../../../lib/api.ts';
import { amount, isLow, readChange, type StockRow } from '../../../lib/stock.ts';
import { useLoaded } from '../../../lib/use-loaded.ts';
import shared from '../manager.module.css';
import styles from './stock-table.module.css';

const left = ({ quantity, unit }: StockRow) =>
  quantity < 0 ? `${amount(-quantity, unit)} sold beyond what was recorded, count it` : `${amount(quantity, unit)} left`;

export function StockTable() {
  const { data: rows, error, reload } = useLoaded<StockRow[]>('/stock');
  /** The result of the last change, shown in that ingredient's row. */
  const [notice, setNotice] = useState({ row: '', text: '', isBad: false });
  const [saving, setSaving] = useState('');
  const low = rows?.filter(isLow) ?? [];

  async function update(event: FormEvent<HTMLFormElement>, row: StockRow) {
    event.preventDefault();
    const show = (text: string, isBad: boolean) => setNotice({ row: row.ingredientId, text, isBad });
    const form = event.currentTarget;
    const change = readChange(String(new FormData(form).get('change')));
    if (change === null) {
      show('Enter a whole number, such as 20 or -3.', true);
      return;
    }
    setSaving(row.ingredientId);
    show('', false);
    try {
      const now = await callApi<StockRow>(`/stock/${row.ingredientId}`, { method: 'PATCH', body: { change } });
      form.reset();
      show(`Saved. Now ${amount(now.quantity, now.unit)}.`, false);
    } catch (failure) {
      const { status, message } = failure as ApiError;
      // Sending +20 again could add it twice, so the manager has to look first.
      show(status === 0 ? 'No answer. Check the amount in stock before you try again.' : message, true);
    }
    await reload();
    setSaving('');
  }

  return (
    <>
      {error && (
        <p role="alert" className={shared.alert}>
          {error} {rows && 'These amounts may be out of date.'}
          <button type="button" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {!rows && !error && <p role="status">Loading stock…</p>}
      {rows && (
        <>
          <div role="status">
            {low.length > 0 && (
              <div className={styles.low}>
                <strong>Low on stock</strong>
                <ul>
                  {low.map((row) => (
                    <li key={row.ingredientId}>
                      <b>{row.name}</b> {left(row)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <section className={styles.card}>
            <h1>Stock</h1>
            <p>Enter what changed, such as 20 for a delivery or -3 for waste. Sales made at the same moment are kept.</p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Ingredient</th>
                  <th scope="col">In stock</th>
                  <th scope="col">Compared with the low-stock level</th>
                  <th scope="col">Change</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const state = row.quantity <= 0 ? 'Out' : isLow(row) ? 'Low' : 'OK';
                  return (
                    <tr key={row.ingredientId} data-low={isLow(row)}>
                      <th scope="row">{row.name}</th>
                      <td>{amount(row.quantity, row.unit)}</td>
                      <td>
                        <div className={styles.level}>
                          <span className={styles.state}>{state}</span>
                          <span>
                            {/* The mark sits at a quarter, so a full bar is four times the low level. */}
                            <span className={styles.bar} aria-hidden="true">
                              <span
                                style={{ width: `${Math.min(100, Math.max(0, (row.quantity / row.lowStockLevel) * 25))}%` }}
                              />
                            </span>
                            <small>Low at {amount(row.lowStockLevel, row.unit)}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        <form onSubmit={(event) => update(event, row)}>
                          <input name="change" aria-label={`Change for ${row.name}`} autoComplete="off" maxLength={8} />
                          <button type="submit" disabled={saving !== ''}>
                            {saving === row.ingredientId ? 'Saving…' : 'Update'}
                          </button>
                        </form>
                        <p role="status" className={notice.isBad ? styles.bad : styles.good}>
                          {notice.row === row.ingredientId && notice.text}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  );
}
