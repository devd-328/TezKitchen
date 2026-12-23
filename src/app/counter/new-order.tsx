'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { callApi } from '../../lib/api.ts';
import { addToCart, cartTotal, countPieces, type CartLine } from '../../lib/cart.ts';
import { rupees, type MenuEntry } from '../../lib/menu.ts';
import { Menu } from './menu.tsx';
import styles from './new-order.module.css';
import { OrderPanel } from './order-panel.tsx';

export function NewOrder() {
  const [items, setItems] = useState<MenuEntry[]>();
  const [error, setError] = useState('');
  const [lines, setLines] = useState<CartLine[]>([]);

  const load = useCallback(() => {
    setError('');
    callApi<MenuEntry[]>('/menu').then(setItems, (failure: Error) => setError(failure.message));
  }, []);
  useEffect(load, [load]);

  const byId = useMemo(() => new Map(items?.map((item) => [item.id, item])), [items]);
  const total = cartTotal(lines, new Map(items?.map((item) => [item.id, item.price])));
  const pieces = countPieces(lines);

  if (error) {
    return (
      <main role="alert" className={styles.message}>
        <p>{error}</p>
        <button type="button" onClick={load}>
          Try again
        </button>
      </main>
    );
  }
  if (!items) return <main role="status" className={styles.message}>Loading the menu…</main>;
  if (items.length === 0) return <main className={styles.message}>This branch has no menu items yet.</main>;

  return (
    <div className={styles.columns}>
      <main className={styles.menu}>
        <Menu
          items={items}
          lines={lines}
          onAdd={(itemId) => setLines((now) => addToCart(now, { itemId, note: '', quantity: 1 }))}
        />
      </main>
      <OrderPanel
        title="New order"
        items={byId}
        lines={lines}
        total={total}
        onChange={setLines}
        empty={
          <>
            <strong>Ready for the next order</strong>
            <span>Tap an item to start.</span>
          </>
        }
      />
      {pieces > 0 && (
        <a className={styles.jump} href="#order">
          <span>
            {pieces} {pieces === 1 ? 'item' : 'items'}, {rupees(total)}
          </span>
          <span>See order</span>
        </a>
      )}
    </div>
  );
}
