'use client';

import { useState, type ReactNode } from 'react';
import type { OrderStatus } from '../../generated/prisma/enums.ts';
import { rupees } from '../../lib/menu.ts';
import { LATE_MINUTES, minutesWaited, waitingText, type OpenOrder } from '../../lib/open-orders.ts';
import { STATUS_NAME } from '../../lib/order-status.ts';
import type { WaitingOrder } from '../../lib/outbox.ts';
import { useOpenOrders } from '../../lib/use-open-orders.ts';
import styles from './open-orders.module.css';

const COLUMNS: { status: OrderStatus; empty: string }[] = [
  { status: 'READY', empty: 'Nothing to hand over.' },
  { status: 'PREPARING', empty: 'Nothing is being cooked.' },
  { status: 'NEW', empty: 'No new orders.' },
];

type CardProps = {
  orderNumber: string;
  minutes: number;
  items: { name: string; quantity: number; note: string | null }[];
  total: number;
  children?: ReactNode;
};

function Card({ orderNumber, minutes, items, total, children }: CardProps) {
  return (
    <article className={styles.order}>
      <div className={styles.top}>
        <h3>{orderNumber}</h3>
        <span className={minutes >= LATE_MINUTES ? styles.late : undefined}>{waitingText(minutes)}</span>
      </div>
      <ul>
        {items.map((item, index) => (
          <li key={index}>
            {item.quantity} {item.name}
            {item.note && <bdi>{item.note}</bdi>}
          </li>
        ))}
      </ul>
      <strong>{rupees(total)}</strong>
      {children}
    </article>
  );
}

type CancelProps = { orderNumber: string; disabled?: boolean; onCancel: () => void };

/** Asks for a second tap, because a cancelled order can't be brought back. */
function CancelButton({ orderNumber, disabled, onCancel }: CancelProps) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" disabled={disabled} onClick={() => setAsking(true)}>
        Cancel order
      </button>
    );
  }
  return (
    <div className={styles.confirm} role="group" aria-label={`Cancel ${orderNumber}?`}>
      <button type="button" autoFocus onClick={() => setAsking(false)}>
        Keep it
      </button>
      <button
        type="button"
        className={styles.danger}
        onClick={() => {
          setAsking(false);
          onCancel();
        }}
      >
        Yes, cancel
      </button>
    </div>
  );
}

type Props = {
  waiting: WaitingOrder[];
  onResend: (order: WaitingOrder) => void;
  onDismiss: (order: WaitingOrder) => void;
};

export function OpenOrders({ waiting, onResend, onDismiss }: Props) {
  const { orders, now, lost, problem, busy, move, reload } = useOpenOrders();

  function waitingActions(order: WaitingOrder) {
    if (order.problem) {
      return (
        <>
          <p className={styles.problem}>{order.problem}</p>
          {order.isSaved ? (
            <button type="button" onClick={() => onDismiss(order)}>
              Remove from this list
            </button>
          ) : (
            <button type="button" onClick={() => onResend(order)}>
              Send again
            </button>
          )}
        </>
      );
    }
    if (order.status) return <p className={styles.finished}>{STATUS_NAME[order.status]}. Not sent yet.</p>;
    return (
      <>
        <button type="button" className={styles.main} onClick={() => onResend({ ...order, status: 'COLLECTED' })}>
          Mark collected
        </button>
        <CancelButton
          orderNumber={order.orderNumber}
          onCancel={() => onResend({ ...order, status: 'CANCELLED' })}
        />
      </>
    );
  }

  function actions(order: OpenOrder) {
    const waiting = busy.includes(order.id);
    if (order.status === 'READY') {
      return (
        <button type="button" className={styles.main} disabled={waiting} onClick={() => move(order, 'COLLECTED')}>
          Mark collected
        </button>
      );
    }
    if (order.status !== 'NEW') return null;
    return (
      <CancelButton orderNumber={order.orderNumber} disabled={waiting} onCancel={() => move(order, 'CANCELLED')} />
    );
  }

  return (
    <main className={styles.page}>
      <h1 className="hidden">Open orders</h1>
      {lost && (
        <p role="alert" className={styles.alert}>
          {lost.message} {orders && 'These orders may be out of date.'}
          <button type="button" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {problem && (
        <p role="alert" className={styles.alert}>
          {problem}
        </p>
      )}
      {waiting.length > 0 && (
        <section className={styles.waiting} aria-label="Waiting to sync">
          <h2>
            Waiting to sync <span>{waiting.length}</span>
          </h2>
          {waiting.some((order) => !order.isSaved) && (
            <p>The kitchen can’t see these yet. Tell them, and don’t type the orders again.</p>
          )}
          <div className={styles.columns}>
            {waiting.map((order) => (
              // This device set the time, so its own clock measures the wait.
              <Card key={order.clientOrderId} {...order} minutes={minutesWaited(order.placedAt, Date.now())}>
                {waitingActions(order)}
              </Card>
            ))}
          </div>
        </section>
      )}
      {!orders && !lost && <p role="status">Loading open orders…</p>}
      {orders && (
        <div className={styles.columns}>
          {COLUMNS.map(({ status, empty }) => {
            const list = orders.filter((order) => order.status === status);
            return (
              <section key={status} aria-label={STATUS_NAME[status]}>
                <h2 data-status={status}>
                  {STATUS_NAME[status]} <span>{list.length}</span>
                </h2>
                {list.length === 0 && <p>{empty}</p>}
                {list.map((order) => (
                  <Card key={order.id} {...order} minutes={minutesWaited(order.placedAt, now)}>
                    {actions(order)}
                  </Card>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
