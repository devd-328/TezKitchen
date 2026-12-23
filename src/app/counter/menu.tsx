'use client';

import { useCallback, useEffect, useState } from 'react';
import { FoodArt } from '../../components/food-art.tsx';
import type { Category } from '../../generated/prisma/enums.ts';
import { callApi } from '../../lib/api.ts';
import { CATEGORIES, rupees, type MenuEntry } from '../../lib/menu.ts';
import styles from './menu.module.css';

export function Menu() {
  const [items, setItems] = useState<MenuEntry[]>();
  const [error, setError] = useState('');
  const [category, setCategory] = useState<Category | 'ALL'>('ALL');

  const load = useCallback(() => {
    setError('');
    callApi<MenuEntry[]>('/menu').then(setItems, (failure: Error) => setError(failure.message));
  }, []);
  useEffect(load, [load]);

  if (error) {
    return (
      <div role="alert" className={styles.message}>
        <p>{error}</p>
        <button type="button" onClick={load}>
          Try again
        </button>
      </div>
    );
  }
  if (!items) return <p role="status" className={styles.message}>Loading the menu…</p>;
  if (items.length === 0) return <p className={styles.message}>This branch has no menu items yet.</p>;

  const all = category === 'ALL';
  const chosen = items.filter((item) => all || item.category === category);
  const rest = items.filter((item) => !chosen.includes(item));

  return (
    <>
      <div className={styles.categories} role="group" aria-label="Menu category">
        {([['ALL', 'All'], ...CATEGORIES] as const).map(([id, name]) => (
          <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>
            {name}
          </button>
        ))}
      </div>
      <ul className={all ? styles.grid : styles.big}>
        {chosen.map((item) => (
          <Tile key={item.id} item={item} />
        ))}
      </ul>
      {/* The rest stays in reach, so adding fries to a burger never needs a second category tap. */}
      {rest.length > 0 && (
        <>
          <h2 className={styles.restTitle}>Rest of the menu</h2>
          <ul className={styles.mini}>
            {rest.map((item) => (
              <Tile key={item.id} item={item} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Tile({ item }: { item: MenuEntry }) {
  return (
    <li className={styles.tile} data-category={item.category} data-off={!item.isAvailable || undefined}>
      <span className={styles.stage}>
        <FoodArt id={item.id} />
      </span>
      <span className={styles.words}>
        <strong>{item.name}</strong>
        {item.contents && <span className={styles.contents}>{item.contents}</span>}
        <span>{item.isAvailable ? rupees(item.price) : 'Unavailable'}</span>
      </span>
    </li>
  );
}
