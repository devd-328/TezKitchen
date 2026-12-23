'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, callApi } from '../../lib/api.ts';
import { addToCart, cartTotal, countPieces, type CartLine } from '../../lib/cart.ts';
import { rupees, type MenuEntry } from '../../lib/menu.ts';
import { nextCount, orderNumber } from '../../lib/order-number.ts';
import { salesDay } from '../../lib/sales-day.ts';
import type { Counter } from './counter-choice.tsx';
import { Menu } from './menu.tsx';
import styles from './new-order.module.css';
import { OrderPanel } from './order-panel.tsx';

type Payment = 'CASH' | 'CARD';
type Placed = { orderNumber: string; total: number };

const numberKey = (counter: Counter) => `lastNumber:${counter.id}`;
const readNumber = (counter: Counter) => JSON.parse(localStorage.getItem(numberKey(counter)) ?? 'null');
const saveNumber = (counter: Counter, last: number) =>
  localStorage.setItem(numberKey(counter), JSON.stringify({ day: salesDay(new Date()), last }));

export function NewOrder({ counter }: { counter: Counter }) {
  const [items, setItems] = useState<MenuEntry[]>();
  const [error, setError] = useState('');
  const [lines, setLines] = useState<CartLine[]>([]);
  const [payment, setPayment] = useState<Payment>('CASH');
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState('');
  const [placed, setPlaced] = useState<Placed>();
  // An order that was sent but never answered. The server may have saved it, so it can't be changed:
  // it is sent again exactly as it was, with the same ID, until there is an answer.
  const [unanswered, setUnanswered] = useState<{ orderNumber: string }>();

  const load = useCallback(async () => {
    setError('');
    try {
      const [menu, counters] = await Promise.all([
        callApi<MenuEntry[]>('/menu'),
        callApi<(Counter & { lastCount: number })[]>('/counters'),
      ]);
      const serverLast = counters.find(({ id }) => id === counter.id)?.lastCount ?? 0;
      saveNumber(counter, nextCount(readNumber(counter), serverLast, new Date()) - 1);
      setItems(menu);
    } catch (failure) {
      setError((failure as Error).message);
    }
  }, [counter]);
  useEffect(() => {
    load();
  }, [load]);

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

  const count = nextCount(readNumber(counter), 0, new Date());
  const locked = sending || unanswered !== undefined;

  async function place() {
    const order = unanswered ?? {
      clientOrderId: crypto.randomUUID(),
      counterId: counter.id,
      orderNumber: orderNumber(counter.code, count),
      paymentType: payment,
      items: lines.map(({ itemId, quantity, note }) => ({ menuItemId: itemId, quantity, note })),
    };
    setSending(true);
    setRefusal('');
    try {
      const saved = await callApi<Placed>('/orders', { method: 'POST', body: order });
      saveNumber(counter, count);
      setPlaced(saved);
      setLines([]);
      setPayment('CASH');
      setUnanswered(undefined);
    } catch (failure) {
      const { status, message } = failure as ApiError;
      // No answer, or a server error: it may or may not be saved. An expired login says nothing new
      // about an order that was already unanswered.
      if (status === 0 || status >= 500 || (status === 401 && unanswered)) {
        setUnanswered(order);
        setRefusal(
          status === 401
            ? message
            : `No answer yet. ${order.orderNumber} may already be saved, so don’t type it again. Tap Try again.`,
        );
      } else {
        setUnanswered(undefined);
        setRefusal(message);
        // The menu here may be out of date, such as an item that was just switched off.
        if (status === 409) callApi<MenuEntry[]>('/menu').then(setItems, () => {});
      }
    } finally {
      setSending(false);
    }
  }

  function change(next: CartLine[]) {
    setLines(next);
    setRefusal('');
    setPlaced(undefined);
  }

  return (
    <div className={styles.columns}>
      <main className={styles.menu}>
        <Menu
          items={items}
          lines={lines}
          locked={locked}
          onAdd={(itemId) => change(addToCart(lines, { itemId, note: '', quantity: 1 }))}
        />
      </main>
      <OrderPanel
        title={unanswered?.orderNumber ?? orderNumber(counter.code, count)}
        items={byId}
        lines={lines}
        total={total}
        locked={locked}
        onChange={change}
        empty={
          placed ? (
            <>
              <strong>{placed.orderNumber} placed</strong>
              <span>{rupees(placed.total)}. Tap an item to start the next order.</span>
            </>
          ) : (
            <>
              <strong>Ready for the next order</strong>
              <span>Tap an item to start.</span>
            </>
          )
        }
      >
        <div className={styles.finish}>
          {refusal && <p role="alert">{refusal}</p>}
          <div className={styles.payment} role="group" aria-label="Payment">
            {(['CASH', 'CARD'] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={payment === type}
                disabled={locked}
                onClick={() => setPayment(type)}
              >
                {type === 'CASH' ? 'Cash' : 'Card'}
              </button>
            ))}
          </div>
          <button type="button" className={styles.place} disabled={sending || pieces === 0} onClick={place}>
            {sending ? 'Placing order…' : unanswered ? 'Try again' : 'Place order'}
          </button>
        </div>
      </OrderPanel>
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
