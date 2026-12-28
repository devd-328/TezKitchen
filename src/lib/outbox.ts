import type { PaymentType } from '../generated/prisma/enums.ts';
import { ApiError, callApi } from './api.ts';

/** An order kept in the browser until the server confirms it. It holds everything needed to show and send it. */
export type WaitingOrder = {
  clientOrderId: string;
  branchId: string;
  counterId: string;
  cashierId: string;
  orderNumber: string;
  paymentType: PaymentType;
  placedAt: string;
  total: number;
  /** Set when the cashier finished the order before it was sent. */
  status?: 'COLLECTED' | 'CANCELLED';
  items: { menuItemId: string; name: string; quantity: number; note: string; unitPrice: number }[];
  /** Why the server refused it. It is kept, but not sent again until someone asks. */
  problem?: string;
  /** The server has this order but refused the change to it, so this copy is no longer needed. */
  isSaved?: boolean;
};

export type Placed = {
  clientOrderId: string;
  orderNumber: string;
  total: number;
  items: { menuItemId: string; unitPrice: number }[];
};
export type Connection = 'ok' | 'offline' | 'login';

export type Outbox = {
  all(): Promise<WaitingOrder[]>;
  save(order: WaitingOrder): Promise<unknown>;
  /**
   * Removes an order that was sent, or replaces it with `next`. Does nothing if the cashier finished the
   * order while it was being sent, because that still has to reach the server.
   */
  settle(sent: WaitingOrder, next?: WaitingOrder): Promise<unknown>;
};

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('tezkitchen', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('orders', { keyPath: 'clientOrderId' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (orders: IDBObjectStore) => IDBRequest<T>) {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      // "strict" waits for the disk, so an order survives the tablet losing power right after.
      const transaction = database.transaction('orders', mode, { durability: 'strict' });
      const request = work(transaction.objectStore('orders'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export const browserOutbox: Outbox = {
  all: () => run('readonly', (orders) => orders.getAll()),
  save: (order) => run('readwrite', (orders) => orders.put(order)),
  // The check and the change are one transaction, so a tap can't slip in between them.
  settle: (sent, next) =>
    run('readwrite', (orders) => {
      const request = orders.get(sent.clientOrderId);
      request.onsuccess = () => {
        if (request.result?.status !== sent.status) return;
        if (next) orders.put(next);
        else orders.delete(sent.clientOrderId);
      };
      return request;
    }),
};

export async function sendOrder(order: WaitingOrder, isOffline: boolean) {
  const saved = await callApi<Placed>('/orders', { method: 'POST', body: { ...order, isOffline } });
  // A Wi-Fi login page can answer in place of our server. Only our server knows this ID.
  if (saved.clientOrderId !== order.clientOrderId) throw new ApiError(0, 'The answer did not come from TezKitchen.');
  return saved;
}

/** The server read the order and said no, so nothing was saved. Any other failure leaves that unknown. */
export const isRefusal = ({ status }: ApiError) => status === 400 || status === 409;

export const connectionAfter = ({ status }: ApiError): Connection =>
  status === 401 || status === 403 ? 'login' : 'offline';

/** This branch's orders, oldest first. Another branch's orders stay saved until its staff log in here. */
export const waitingFor = async (outbox: Outbox, branchId: string) =>
  (await outbox.all())
    .filter((order) => order.branchId === branchId)
    .sort((a, b) => a.placedAt.localeCompare(b.placedAt));

/** Sends the waiting orders one at a time. An order leaves the browser only after the server confirms it. */
export async function syncOrders(
  outbox: Outbox,
  branchId: string,
  send: (order: WaitingOrder) => Promise<unknown>,
): Promise<Connection> {
  let connection: Connection = 'ok';
  for (const { clientOrderId } of await waitingFor(outbox, branchId)) {
    // Read again, because the cashier may have finished it while the ones before it were sent.
    const order = (await outbox.all()).find((one) => one.clientOrderId === clientOrderId);
    if (!order || order.problem) continue;
    try {
      await send(order);
    } catch (error) {
      const failure = error as ApiError;
      if (isRefusal(failure)) {
        await outbox.settle(order, { ...order, problem: failure.message, isSaved: failure.status === 409 });
        continue;
      }
      connection = connectionAfter(failure);
      // Without internet or a login the rest would fail too. A server error may be about this order only.
      if (failure.status === 0 || connection === 'login') return connection;
      continue;
    }
    await outbox.settle(order);
  }
  return connection;
}

const orders = (count: number) => (count === 1 ? '1 order' : `${count} orders`);

/** The banner on the counter screen, or an empty text when nothing is waiting. */
export function bannerText(waiting: WaitingOrder[], connection: Connection) {
  const refused = waiting.filter((order) => order.problem).length;
  const unsent = waiting.length - refused;
  const parts = [];
  if (unsent > 0) {
    if (connection === 'offline') parts.push(`Offline. ${orders(unsent)} waiting to sync.`);
    else if (connection === 'login') parts.push(`Log in to send ${orders(unsent)}.`);
    else parts.push(`Sending ${orders(unsent)}…`);
  }
  if (refused > 0) parts.push(`${orders(refused)} refused. See why in Open orders.`);
  return parts.join(' ');
}
