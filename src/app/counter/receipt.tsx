import { createPortal } from 'react-dom';
import { cashChange } from '../../lib/cart.ts';
import { rupees } from '../../lib/menu.ts';
import type { WaitingOrder } from '../../lib/outbox.ts';
import styles from './receipt.module.css';

type Props = {
  order: WaitingOrder;
  branchName: string;
  cashierName: string;
  /** Left out when the customer paid by card, or the cashier did not type the cash. */
  cash?: number;
};

const dateAndTime = (time: string) =>
  new Date(time).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' });

function Row({ name, amount }: { name: string; amount: string }) {
  return (
    <div className={styles.row}>
      <span>{name}</span>
      <span>{amount}</span>
    </div>
  );
}

/** Only seen on paper. It sits next to the app in the page, so printing can hide everything else. */
export function Receipt({ order, branchName, cashierName, cash }: Props) {
  const change = cash === undefined ? undefined : cashChange(cash, order.total);
  return createPortal(
    <section className={styles.receipt} aria-label="Receipt">
      <h1>TezKitchen</h1>
      <p>{branchName}</p>
      <h2>{order.orderNumber}</h2>
      <p>{dateAndTime(order.placedAt)}</p>
      <p>Cashier: {cashierName}</p>
      <div className={styles.block}>
        {order.items.map((item, index) => (
          <Row key={index} name={`${item.quantity} × ${item.name}`} amount={rupees(item.unitPrice * item.quantity)} />
        ))}
      </div>
      <div className={styles.total}>
        <Row name="Total" amount={rupees(order.total)} />
      </div>
      <div className={styles.block}>
        <Row name="Paid by" amount={order.paymentType === 'CASH' ? 'Cash' : 'Card'} />
        {cash !== undefined && <Row name="Cash received" amount={rupees(cash)} />}
        {change && <Row name={change.label} amount={rupees(change.amount)} />}
      </div>
    </section>,
    document.body,
  );
}
