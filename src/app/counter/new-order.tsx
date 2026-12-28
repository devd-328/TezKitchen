'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, callApi } from '../../lib/api.ts';
import { addToCart, cartTotal, cashChange, countPieces, type CartLine } from '../../lib/cart.ts';
import { listen } from '../../lib/live.ts';
import { rupees, type MenuEntry } from '../../lib/menu.ts';
import { nextCount, orderNumber } from '../../lib/order-number.ts';
import type { Placed, WaitingOrder } from '../../lib/outbox.ts';
import { salesDay } from '../../lib/sales-day.ts';
import type { Counter } from './counter-choice.tsx';
import { Menu } from './menu.tsx';
import styles from './new-order.module.css';
import { OrderPanel } from './order-panel.tsx';
import { Receipt } from './receipt.tsx';

type Payment = 'CASH' | 'CARD';
type Props = {
  counter: Counter;
  branchId: string;
  branchName: string;
  userId: string;
  cashierName: string;
  /** Returns nothing if the order was kept on this device to be sent later. */
  onPlace: (order: WaitingOrder) => Promise<Placed | undefined>;
};

const numberKey = (counter: Counter) => `lastNumber:${counter.id}`;
const readNumber = (counter: Counter) => JSON.parse(localStorage.getItem(numberKey(counter)) ?? 'null');
const saveNumber = (counter: Counter, last: number) =>
  localStorage.setItem(numberKey(counter), JSON.stringify({ day: salesDay(new Date()), last }));

const RELOAD_MS = 30_000;
const RETRY_MS = 10_000;
const menuKey = (branchId: string) => `menu:${branchId}`;
const readMenu = (branchId: string): MenuEntry[] | null => JSON.parse(localStorage.getItem(menuKey(branchId)) ?? 'null');

export function NewOrder({ counter, branchId, branchName, userId, cashierName, onPlace }: Props) {
  const [items, setItems] = useState<MenuEntry[]>();
  /** True while the menu on screen is the copy saved on this device. */
  const [isOldMenu, setIsOldMenu] = useState(false);
  const [error, setError] = useState('');
  const [lines, setLines] = useState<CartLine[]>([]);
  const [payment, setPayment] = useState<Payment>('CASH');
  /** What the cashier typed. Empty means they did not need help with the change. */
  const [cash, setCash] = useState('');
  /** The number of the order being sent */
  const [sending, setSending] = useState('');
  const [refusal, setRefusal] = useState('');
  const [placed, setPlaced] = useState<{ order: WaitingOrder; isWaiting: boolean; cash?: number }>();

  const load = useCallback(async () => {
    setError('');
    try {
      const [menu, counters] = await Promise.all([
        callApi<MenuEntry[]>('/menu'),
        callApi<(Counter & { lastCount: number })[]>('/counters'),
      ]);
      const serverLast = counters.find(({ id }) => id === counter.id)?.lastCount ?? 0;
      saveNumber(counter, nextCount(readNumber(counter), serverLast, new Date()) - 1);
      localStorage.setItem(menuKey(branchId), JSON.stringify(menu));
      setItems(menu);
      setIsOldMenu(false);
    } catch (failure) {
      const saved = readMenu(branchId);
      if (saved) {
        setItems((current) => current ?? saved);
        setIsOldMenu(true);
      } else {
        setError((failure as Error).message);
      }
    }
  }, [counter, branchId]);
  useEffect(() => {
    load();
  }, [load]);
  // The manager may switch an item off at any moment. With a saved copy, prices may be old too, so ask sooner.
  useEffect(() => {
    const timer = setInterval(() => !document.hidden && load(), isOldMenu ? RETRY_MS : RELOAD_MS);
    return () => clearInterval(timer);
  }, [isOldMenu, load]);
  useEffect(
    () =>
      listen((event) => {
        if (event === 'menu:updated' || event === 'connected') load();
      }),
    [load],
  );

  const byId = useMemo(() => new Map(items?.map((item) => [item.id, item])), [items]);
  const total = cartTotal(lines, new Map(items?.map((item) => [item.id, item.price])));
  const pieces = countPieces(lines);
  const received = payment === 'CASH' && cash !== '' ? Number(cash) : undefined;
  const change = received === undefined ? undefined : cashChange(received, total);
  const placedChange = placed?.cash === undefined ? undefined : cashChange(placed.cash, placed.order.total);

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
  const locked = sending !== '';

  async function place() {
    const order: WaitingOrder = {
      clientOrderId: crypto.randomUUID(),
      branchId,
      counterId: counter.id,
      cashierId: userId,
      orderNumber: orderNumber(counter.code, count),
      paymentType: payment,
      placedAt: new Date().toISOString(),
      total,
      items: lines.map(({ itemId, quantity, note }) => {
        const { name = 'Item', price = 0 } = byId.get(itemId) ?? {};
        return { menuItemId: itemId, name, quantity, note, unitPrice: price };
      }),
    };
    setSending(order.orderNumber);
    setRefusal('');
    // Used up before sending, so a refresh in the middle can't give the number to the next order.
    saveNumber(counter, count);
    try {
      const saved = await onPlace(order);
      // The server may have used a newer price, so the change and the receipt follow what it saved.
      const prices = new Map(saved?.items.map((item) => [item.menuItemId, item.unitPrice]));
      const items = order.items.map((item) => ({ ...item, unitPrice: prices.get(item.menuItemId) ?? item.unitPrice }));
      setPlaced({ order: { ...order, items, total: saved?.total ?? total }, isWaiting: !saved, cash: received });
      setLines([]);
      setCash('');
      setPayment('CASH');
    } catch (failure) {
      saveNumber(counter, count - 1);
      const refused = failure instanceof ApiError;
      setRefusal(
        refused ? failure.message : 'This device could not save the order, so it was not sent. Free some space and try again.',
      );
      // The menu here may be out of date, such as an item that was just switched off.
      if (refused && failure.status === 409) callApi<MenuEntry[]>('/menu').then(setItems, () => {});
    } finally {
      setSending('');
    }
  }

  function changeLines(next: CartLine[]) {
    setLines(next);
    // An order that was cleared must not leave its cash to the next customer.
    if (next.length === 0) setCash('');
    setRefusal('');
    setPlaced(undefined);
  }

  return (
    <div className={styles.columns}>
      <main className={styles.menu}>
        {isOldMenu && (
          <p role="status" className={styles.old}>
            Can’t reach TezKitchen. This is the last menu saved on this device. You can still take orders.
          </p>
        )}
        <Menu
          items={items}
          lines={lines}
          locked={locked}
          onAdd={(itemId) => changeLines(addToCart(lines, { itemId, note: '', quantity: 1 }))}
        />
      </main>
      <OrderPanel
        title={sending || orderNumber(counter.code, count)}
        items={byId}
        lines={lines}
        total={total}
        locked={locked}
        onChange={changeLines}
        empty={
          placed ? (
            <>
              <strong>
                {placed.order.orderNumber} {placed.isWaiting ? 'saved on this device' : 'placed'}
              </strong>
              {placedChange && (
                <strong>
                  {placedChange.label} {rupees(placedChange.amount)}
                </strong>
              )}
              <span>
                {rupees(placed.order.total)}. {placed.isWaiting && 'It is sent by itself later, so don’t type it again. '}
                Tap an item to start the next order.
              </span>
              <button type="button" className={styles.print} onClick={() => window.print()}>
                Print receipt
              </button>
              <Receipt order={placed.order} branchName={branchName} cashierName={cashierName} cash={placed.cash} />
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
          {payment === 'CASH' && pieces > 0 && (
            <div className={styles.cash}>
              <label htmlFor="cash">Cash received</label>
              <input
                id="cash"
                inputMode="numeric"
                autoComplete="off"
                maxLength={7}
                placeholder="Optional"
                value={cash}
                disabled={locked}
                onChange={(event) => setCash(event.target.value.replace(/\D/g, ''))}
              />
              <output htmlFor="cash">
                {change && (
                  <>
                    {change.label} <strong>{rupees(change.amount)}</strong>
                  </>
                )}
              </output>
            </div>
          )}
          <button
            type="button"
            className={styles.place}
            disabled={locked || pieces === 0 || (received !== undefined && received < total)}
            onClick={place}
          >
            {sending ? 'Placing order…' : 'Place order'}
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
