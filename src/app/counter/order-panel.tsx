'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { FoodArt } from '../../components/food-art.tsx';
import { changeQuantity, countPieces, MAX_NOTE, setNote, type CartLine } from '../../lib/cart.ts';
import { rupees, type MenuEntry } from '../../lib/menu.ts';
import styles from './order-panel.module.css';

type Props = {
  title: string;
  items: Map<string, MenuEntry>;
  lines: CartLine[];
  total: number;
  onChange: (lines: CartLine[]) => void;
  /** Shown instead of the lines while the order is empty */
  empty: ReactNode;
  /** While true, the order can't be changed */
  locked?: boolean;
  children?: ReactNode;
};

const lineKey = (line: CartLine) => `${line.itemId}|${line.note}`;

export function OrderPanel({ title, items, lines, total, onChange, empty, locked = false, children }: Props) {
  const [editing, setEditing] = useState('');
  const pieces = countPieces(lines);

  function saveNote(event: FormEvent<HTMLFormElement>, line: CartLine) {
    event.preventDefault();
    onChange(setNote(lines, line, String(new FormData(event.currentTarget).get('note'))));
    setEditing('');
  }

  return (
    <aside id="order" className={styles.panel} aria-label="Current order">
      <div className={styles.receipt}>
        <div className={styles.paper}>
          <div className={styles.top}>
            <h2>{title}</h2>
            <span>
              {pieces} {pieces === 1 ? 'item' : 'items'}
            </span>
          </div>
          <div className={styles.lines}>
            {lines.length === 0 && (
              <div role="status" className={styles.empty}>
                <FoodArt id="solo" />
                {empty}
              </div>
            )}
            {lines.map((line) => {
              const item = items.get(line.itemId);
              const name = item?.name ?? 'Item';
              const key = lineKey(line);
              return (
                <div key={key} className={styles.line}>
                  <div className={styles.name}>
                    <span>{name}</span>
                    <span>{rupees((item?.price ?? 0) * line.quantity)}</span>
                  </div>
                  {line.note && (
                    <span className={styles.note} dir="auto">
                      {line.note}
                    </span>
                  )}
                  <div className={styles.controls}>
                    <button
                      type="button"
                      disabled={locked}
                      aria-label={`Remove one ${name}`}
                      onClick={() => onChange(changeQuantity(lines, line, -1))}
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      disabled={locked}
                      aria-label={`Add one ${name}`}
                      onClick={() => onChange(changeQuantity(lines, line, 1))}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      disabled={locked}
                      className={styles.noteButton}
                      aria-expanded={editing === key}
                      aria-label={`${line.note ? 'Edit' : 'Add'} note for ${name}`}
                      onClick={() => setEditing(editing === key ? '' : key)}
                    >
                      {line.note ? 'Edit note' : 'Add note'}
                    </button>
                  </div>
                  {editing === key && !locked && (
                    <form className={styles.noteForm} onSubmit={(event) => saveNote(event, line)}>
                      <label htmlFor="note">Note for the kitchen, in English or Urdu</label>
                      <div>
                        <input
                          id="note"
                          name="note"
                          dir="auto"
                          autoFocus
                          autoComplete="off"
                          maxLength={MAX_NOTE}
                          defaultValue={line.note}
                        />
                        <button type="submit">Save</button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
          <div className={styles.total}>
            <span>Total</span>
            <strong>{rupees(total)}</strong>
          </div>
        </div>
        <div className={styles.torn} aria-hidden="true" />
      </div>
      {children}
    </aside>
  );
}
