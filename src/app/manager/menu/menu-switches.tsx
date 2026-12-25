'use client';

import { useState } from 'react';
import { FoodArt } from '../../../components/food-art.tsx';
import { callApi } from '../../../lib/api.ts';
import { rupees, type MenuEntry } from '../../../lib/menu.ts';
import { useLoaded } from '../../../lib/use-loaded.ts';
import shared from '../manager.module.css';
import styles from './menu-switches.module.css';

export function MenuSwitches() {
  const { data: items, error, reload } = useLoaded<MenuEntry[]>('/menu');
  const [saving, setSaving] = useState('');
  const [problem, setProblem] = useState('');

  async function flip({ id, name, isAvailable }: MenuEntry) {
    setSaving(id);
    setProblem('');
    try {
      await callApi(`/menu/${id}/availability`, { method: 'PATCH', body: { isAvailable: !isAvailable } });
    } catch (failure) {
      setProblem(`${name} was not changed. ${(failure as Error).message}`);
    }
    await reload();
    setSaving('');
  }

  return (
    <>
      {error && (
        <p role="alert" className={shared.alert}>
          {error} {items && 'This list may be out of date.'}
          <button type="button" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {problem && (
        <p role="alert" className={shared.alert}>
          {problem}
        </p>
      )}
      <h1 className={styles.title}>Menu</h1>
      <p className={styles.help}>
        Turn an item off and your counters can’t sell it. They see the change within 30 seconds. Deals have their own switch.
      </p>
      {!items && !error && <p role="status">Loading the menu…</p>}
      <ul className={styles.items}>
        {items?.map((item) => (
          <li key={item.id} data-off={!item.isAvailable || undefined}>
            <FoodArt id={item.id} />
            <div>
              <strong>{item.name}</strong>
              <span>{rupees(item.price)}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={item.isAvailable}
              aria-label={item.name}
              disabled={saving !== ''}
              onClick={() => flip(item)}
            >
              <span className={styles.track} />
              {item.isAvailable ? 'On sale' : 'Off'}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
