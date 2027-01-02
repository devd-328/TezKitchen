'use client';

import { useState } from 'react';
import welcome from '../components/welcome.module.css';
import type { OrderStatus } from '../generated/prisma/enums.ts';
import { addToCart, cartTotal, changeQuantity, countPieces, type CartLine } from '../lib/cart.ts';
import { rupees, type MenuEntry } from '../lib/menu.ts';
import { orderNumber } from '../lib/order-number.ts';
import { STATUS_NAME } from '../lib/order-status.ts';
import { amount, isLow, type StockRow } from '../lib/stock.ts';
import styles from './branch.module.css';
import { Tile } from './counter/menu.tsx';

type Props = { items: MenuEntry[]; stock: StockRow[]; recipes: Record<string, Record<string, number>> };
type Order = { count: number; lines: CartLine[]; status: OrderStatus; waiting: boolean };

const line = (itemId: string, quantity = 1, note = ''): CartLine => ({ itemId, note, quantity });
/** The order on the receipt at the top of the landing page. */
const FIRST: Order = { count: 14, lines: [line('crispy', 2, 'No onions'), line('fries')], status: 'NEW', waiting: false };
const orders = (count: number) => `${count} ${count === 1 ? 'order' : 'orders'}`;

/** A pretend branch that visitors can play with. It lives in this page only and never talks to the server. */
export function Branch({ items, stock, recipes }: Props) {
  const [online, setOnline] = useState(true);
  const [placed, setPlaced] = useState([FIRST]);
  const [lines, setLines] = useState([line('crispy'), line('soft')]);
  const [message, setMessage] = useState('This order is ready to place.');

  const nameOf = (id: string) => items.find((item) => item.id === id)?.name;
  const used = (ingredientId: string, sold: CartLine[]) =>
    sold.reduce((sum, { itemId, quantity }) => sum + (recipes[itemId]?.[ingredientId] ?? 0) * quantity, 0);

  const arrived = placed.filter((order) => !order.waiting);
  const waiting = placed.length - arrived.length;
  const left = stock.map((row) => ({
    ...row,
    quantity: row.quantity - used(row.ingredientId, arrived.flatMap((order) => order.lines)),
  }));
  const count = FIRST.count + placed.length;
  const number = orderNumber('A', count);

  function place() {
    const short = left.find((row) => used(row.ingredientId, lines) > row.quantity);
    // Same rule as the real app: an offline order is always accepted, because the customer has already paid.
    if (online && short) {
      setMessage(`Not enough ${short.name.toLowerCase()}. Remove something and try again.`);
      return;
    }
    setPlaced([...placed, { count, lines, status: 'NEW', waiting: !online }]);
    setLines([]);
    setMessage(online ? `${number} placed. The kitchen has it.` : `${number} is saved here until the internet is back.`);
  }

  function switchInternet() {
    setOnline(!online);
    if (online) setMessage('The internet is off. Place an order anyway.');
    else {
      setPlaced(placed.map((order) => ({ ...order, waiting: false })));
      setMessage(waiting ? `Back online. ${orders(waiting)} sent.` : 'Back online.');
    }
  }

  const move = (order: Order, status: OrderStatus) =>
    setPlaced(placed.map((other) => (other === order ? { ...order, status } : other)));
  const cooking = arrived.filter(({ status }) => status === 'NEW' || status === 'PREPARING');

  return (
    <div className={styles.branch}>
      <section className={styles.counter} aria-label="Counter">
        {!online && <p className={styles.offline}>Offline. {orders(waiting)} waiting to sync.</p>}
        <div className={styles.top}>
          <h3>Counter</h3>
          <button type="button" role="switch" aria-checked={online} className={styles.switch} onClick={switchInternet}>
            Internet
            <span aria-hidden="true">{online ? 'On' : 'Off'}</span>
          </button>
        </div>
        <div className={styles.till}>
          <ul className={styles.menu}>
            {items.map((item) => (
              <Tile
                key={item.id}
                item={item}
                count={countPieces(lines.filter(({ itemId }) => itemId === item.id))}
                locked={false}
                onAdd={(id) => setLines(addToCart(lines, line(id)))}
              />
            ))}
          </ul>
          <div>
            <div className={styles.paper}>
              <h4>{number}</h4>
              {lines.length === 0 && <p>Tap an item to start the next order.</p>}
              {lines.map((each) => (
                <div key={each.itemId} className={styles.line}>
                  <b>{each.quantity}</b>
                  <span>{nameOf(each.itemId)}</span>
                  <button
                    type="button"
                    aria-label={`Remove one ${nameOf(each.itemId)}`}
                    onClick={() => setLines(changeQuantity(lines, each, -1))}
                  >
                    −
                  </button>
                </div>
              ))}
              <div className={styles.total}>
                <span>Total</span>
                <strong>{rupees(cartTotal(lines, new Map(items.map(({ id, price }) => [id, price]))))}</strong>
              </div>
            </div>
            <div className={welcome.torn} aria-hidden="true" />
            <button type="button" className={styles.place} disabled={lines.length === 0} onClick={place}>
              Place order
            </button>
            <p role="status" className={styles.message}>
              {message}
            </p>
          </div>
        </div>
      </section>

      <section className={styles.kitchen} aria-label="Kitchen">
        <h3>Kitchen</h3>
        <div className={styles.tickets}>
          {cooking.length === 0 && <p>No orders waiting.</p>}
          {cooking.map((order) => (
            <article key={order.count} className={styles.ticket}>
              <div className={styles.strip} data-status={order.status}>
                {STATUS_NAME[order.status]}
              </div>
              <h4>{orderNumber('A', order.count)}</h4>
              <ul>
                {order.lines.map((each) => (
                  <li key={each.itemId}>
                    <b>{each.quantity}</b>
                    <span>
                      {nameOf(each.itemId)}
                      {each.note && <strong>{each.note}</strong>}
                    </span>
                  </li>
                ))}
              </ul>
              {order.status === 'NEW' ? (
                <button type="button" onClick={() => move(order, 'PREPARING')}>
                  Start preparing
                </button>
              ) : (
                <button type="button" className={styles.done} onClick={() => move(order, 'READY')}>
                  Mark ready
                </button>
              )}
            </article>
          ))}
        </div>
        <div className={styles.shelf}>
          <h4>Ready</h4>
          {arrived
            .filter(({ status }) => status === 'READY')
            .map((order) => (
              <button
                key={order.count}
                type="button"
                aria-label={`Mark ${orderNumber('A', order.count)} collected`}
                onClick={() => move(order, 'COLLECTED')}
              >
                {orderNumber('A', order.count)}
              </button>
            ))}
        </div>
      </section>

      <section className={styles.stock} aria-label="Stock">
        <h3>Stock</h3>
        <ul>
          {left.map((row, index) => (
            <li key={row.ingredientId} data-low={isLow(row) || undefined}>
              <span>
                {row.name} {isLow(row) && <strong>Low</strong>}
              </span>
              <b>{amount(row.quantity, row.unit)}</b>
              <div className={styles.bar} aria-hidden="true">
                <span style={{ width: `${Math.max(0, (row.quantity / stock[index]!.quantity) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
