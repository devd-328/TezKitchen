'use client';

import { useState } from 'react';
import { FoodArt } from '../../components/food-art.tsx';
import type { Category } from '../../generated/prisma/enums.ts';
import { countPieces, type CartLine } from '../../lib/cart.ts';
import { CATEGORIES, rupees, type MenuEntry } from '../../lib/menu.ts';
import styles from './menu.module.css';

type Props = { items: MenuEntry[]; lines: CartLine[]; onAdd: (itemId: string) => void; locked?: boolean };

export function Menu({ items, lines, onAdd, locked = false }: Props) {
  const [category, setCategory] = useState<Category | 'ALL'>('ALL');

  const all = category === 'ALL';
  const chosen = items.filter((item) => all || item.category === category);
  const rest = items.filter((item) => !chosen.includes(item));
  const tile = (item: MenuEntry) => (
    <Tile
      key={item.id}
      item={item}
      count={countPieces(lines.filter((line) => line.itemId === item.id))}
      locked={locked}
      onAdd={onAdd}
    />
  );

  return (
    <>
      <div className={styles.categories} role="group" aria-label="Menu category">
        {([['ALL', 'All'], ...CATEGORIES] as const).map(([id, name]) => (
          <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>
            {name}
          </button>
        ))}
      </div>
      <ul className={all ? styles.grid : styles.big}>{chosen.map(tile)}</ul>
      {/* The rest stays in reach, so adding fries to a burger never needs a second category tap. */}
      {rest.length > 0 && (
        <>
          <h2 className={styles.restTitle}>Rest of the menu</h2>
          <ul className={styles.mini}>{rest.map(tile)}</ul>
        </>
      )}
    </>
  );
}

type TileProps = { item: MenuEntry; count: number; locked: boolean; onAdd: (itemId: string) => void };

export function Tile({ item, count, locked, onAdd }: TileProps) {
  return (
    <li data-category={item.category}>
      <button
        type="button"
        className={styles.tile}
        data-category={item.category}
        data-off={!item.isAvailable || undefined}
        data-chosen={count > 0 || undefined}
        disabled={!item.isAvailable || locked}
        onClick={() => onAdd(item.id)}
      >
        <span className={styles.stage}>
          <FoodArt id={item.id} />
        </span>
        <span className={styles.words}>
          <strong>{item.name}</strong>
          {item.contents && <span className={styles.contents}>{item.contents}</span>}
          <span>{item.isAvailable ? rupees(item.price) : 'Unavailable'}</span>
        </span>
        {count > 0 && (
          <span className={styles.count}>
            {count}
            <span className="hidden"> in this order</span>
          </span>
        )}
      </button>
    </li>
  );
}
