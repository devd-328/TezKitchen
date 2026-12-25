'use client';

import { STATUS_NAME } from '../../lib/order-status.ts';
import { LATE_MINUTES, minutesWaited, waitingText } from '../../lib/open-orders.ts';
import { useOpenOrders } from '../../lib/use-open-orders.ts';
import styles from './kitchen-screen.module.css';

export function KitchenScreen() {
  const { orders, now, lost, problem, busy, move, reload } = useOpenOrders();
  const toCook = orders?.filter(({ status }) => status === 'NEW' || status === 'PREPARING') ?? [];
  const ready = orders?.filter(({ status }) => status === 'READY') ?? [];

  return (
    <>
      <main className={styles.page}>
        <h1 className="hidden">Kitchen</h1>
        {lost && (
          <p role="alert" className={styles.alert}>
            {lost.status === 401 ? 'Your login has ended. New orders may be missing.' : 'Reconnecting. New orders may be missing.'}
            {lost.status === 401 ? (
              <a href="/login">Log in</a>
            ) : (
              <button type="button" onClick={reload}>
                Try now
              </button>
            )}
          </p>
        )}
        {problem && (
          <p role="alert" className={styles.alert}>
            {problem}
          </p>
        )}
        {!orders && !lost && (
          <p role="status" className={styles.message}>
            Loading orders…
          </p>
        )}
        {orders && (
          <p role="status" className={toCook.length ? 'hidden' : styles.message}>
            {toCook.length ? `${toCook.length} waiting` : 'No orders waiting.'}
          </p>
        )}
        <div className={styles.grid}>
          {toCook.map((order) => {
            const minutes = minutesWaited(order.placedAt, now);
            const isNew = order.status === 'NEW';
            return (
              <article key={order.id} className={styles.ticket} aria-label={order.orderNumber}>
                <div className={styles.strip} data-status={minutes >= LATE_MINUTES ? 'LATE' : order.status}>
                  <span>{STATUS_NAME[order.status]}</span>
                  <span>{waitingText(minutes)}</span>
                </div>
                <div className={styles.bar} aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (minutes / LATE_MINUTES) * 100)}%` }} />
                </div>
                <h2>{order.orderNumber}</h2>
                <ul>
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <b>{item.quantity}</b>
                      <span>
                        {item.name}
                        {item.contents && <small>{item.contents}</small>}
                        {item.note && (
                          <strong className={styles.note} dir="auto">
                            {item.note}
                          </strong>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={isNew ? undefined : styles.done}
                  disabled={busy.includes(order.id)}
                  onClick={() => move(order, isNew ? 'PREPARING' : 'READY')}
                >
                  {isNew ? 'Start preparing' : 'Mark ready'}
                </button>
              </article>
            );
          })}
        </div>
      </main>
      {ready.length > 0 && (
        <section className={styles.shelf} aria-label="Ready for pickup">
          <h2>Ready for pickup</h2>
          <ul>
            {ready.map((order) => (
              <li key={order.id}>{order.orderNumber}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
