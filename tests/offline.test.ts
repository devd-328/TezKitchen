import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { ApiError } from '../src/lib/api.ts';
import { bannerText, syncOrders, type Outbox, type Placed, type WaitingOrder } from '../src/lib/outbox.ts';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
let sana: { cookie: string };
let bilal: { cookie: string };
let sanaId: string;
let startingStock: Awaited<ReturnType<typeof db.branchStock.findMany>>;

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  startingStock = await db.branchStock.findMany();
  sana = await loginAs(api, 'sana');
  bilal = await loginAs(api, 'bilal');
  sanaId = await idOf('sana');
});
afterEach(async () => {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([db.branchStock.deleteMany(), db.branchStock.createMany({ data: startingStock })]);
});

const idOf = async (name: string) =>
  (await db.user.findUniqueOrThrow({ where: { email: `${name}@tezkitchen.example` } })).id;

const HOUR = 60 * 60 * 1000;
const line = (menuItemId: string, quantity: number, unitPrice: number) => ({
  menuItemId,
  name: menuItemId,
  quantity,
  note: '',
  unitPrice,
});
/** Waiting order number `count`, taken one hour ago. */
const order = (count = 1, more: Partial<WaitingOrder> = {}): WaitingOrder => ({
  clientOrderId: randomUUID(),
  branchId: 'lahore',
  counterId: 'lahore-A',
  cashierId: sanaId,
  orderNumber: `A-${String(count).padStart(3, '0')}`,
  paymentType: 'CASH',
  placedAt: new Date(Date.now() - HOUR + count).toISOString(),
  total: 550,
  items: [line('crispy', 1, 550)],
  ...more,
});

const place = (body: object, who = sana) => api('/api/orders', post({ ...body, isOffline: true }, who));
/** Sends to the real API and fails the same way the browser does. */
async function send(body: WaitingOrder, who = sana) {
  const res = await place(body, who);
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, data.error);
  return data as Placed;
}
/** Stands in for the browser's storage, which Node doesn't have. */
function outboxOf(...orders: WaitingOrder[]) {
  const saved = new Map(orders.map((one) => [one.clientOrderId, one]));
  const outbox: Outbox = {
    all: async () => [...saved.values()],
    save: async (one) => saved.set(one.clientOrderId, one),
    settle: async (sent, next) => {
      if (saved.get(sent.clientOrderId)?.status !== sent.status) return;
      if (next) saved.set(next.clientOrderId, next);
      else saved.delete(sent.clientOrderId);
    },
  };
  return { outbox, left: () => [...saved.values()] };
}
const stockOf = async (ingredientId: string) =>
  (await db.branchStock.findUniqueOrThrow({ where: { branchId_ingredientId: { branchId: 'lahore', ingredientId } } })).quantity;
const setStock = (ingredientId: string, quantity: number) =>
  db.branchStock.update({ where: { branchId_ingredientId: { branchId: 'lahore', ingredientId } }, data: { quantity } });

test('10 offline orders all sync in order, with none lost and none repeated, on a connection that keeps failing', async () => {
  const taken = Array.from({ length: 10 }, (_, i) => order(i + 1));
  const { outbox, left } = outboxOf(...taken.toReversed());
  const arrived: string[] = [];
  let request = 0;
  // Every third request never arrives. Every fourth is saved, but its answer is lost.
  const unreliable = async (one: WaitingOrder) => {
    request++;
    if (request % 3 === 0) throw new ApiError(0, 'lost on the way there');
    await send(one);
    if (!arrived.includes(one.orderNumber)) arrived.push(one.orderNumber);
    if (request % 4 === 0) throw new ApiError(0, 'lost on the way back');
  };

  let rounds = 0;
  while ((await syncOrders(outbox, 'lahore', unreliable)) !== 'ok') {
    if (++rounds > 30) throw new Error('The orders never finished syncing.');
  }

  expect(rounds).toBeGreaterThan(3);
  expect(left()).toEqual([]);
  expect(arrived).toEqual(taken.map(({ orderNumber }) => orderNumber));
  const saved = await db.order.findMany({ orderBy: { placedAt: 'asc' } });
  expect(saved.map(({ clientOrderId }) => clientOrderId)).toEqual(taken.map(({ clientOrderId }) => clientOrderId));
  expect(await stockOf('bun')).toBe(30);
});

test('one bad order stays with its reason and does not block the others', async () => {
  const bad = order(1, { counterId: 'karachi-A' });
  const { outbox, left } = outboxOf(bad, order(2), order(3));
  expect(await syncOrders(outbox, 'lahore', send)).toBe('ok');
  expect(left()).toEqual([{ ...bad, problem: 'This counter is not right. Choose the counter again.', isSaved: false }]);
  expect(await db.order.count()).toBe(2);
});

test('a server error on one order leaves it waiting and does not block the others', async () => {
  const [first, second] = [order(1), order(2)];
  const { outbox, left } = outboxOf(first, second);
  const failsOnFirst = async (one: WaitingOrder) => {
    if (one === first) throw new ApiError(500, 'Something went wrong. Try again.');
    return send(one);
  };
  expect(await syncOrders(outbox, 'lahore', failsOnFirst)).toBe('offline');
  expect(left()).toEqual([first]);
});

test('without internet only one request is tried, and every order is kept', async () => {
  const { outbox, left } = outboxOf(order(1), order(2));
  let tries = 0;
  const noInternet = async () => {
    tries++;
    throw new ApiError(0, 'no internet');
  };
  expect(await syncOrders(outbox, 'lahore', noInternet)).toBe('offline');
  expect([tries, left().length]).toEqual([1, 2]);
});

test('orders wait for a login, then are saved under the cashier who took them', async () => {
  const { outbox, left } = outboxOf(order(1), order(2));
  expect(await syncOrders(outbox, 'lahore', (one) => send(one, { cookie: '' }))).toBe('login');
  expect(left()).toHaveLength(2);
  expect(await syncOrders(outbox, 'lahore', (one) => send(one, bilal))).toBe('ok');
  expect((await db.order.findMany()).map(({ cashierId }) => cashierId)).toEqual([sanaId, sanaId]);
});

test('orders of another branch are left alone', async () => {
  const { outbox, left } = outboxOf(order(1));
  expect(await syncOrders(outbox, 'karachi', send)).toBe('ok');
  expect(left()).toHaveLength(1);
  expect(await db.order.count()).toBe(0);
});

test('a cashier from another branch is refused', async () => {
  const res = await place(order(1, { cashierId: await idOf('hira') }));
  expect(res.status).toBe(400);
  expect(await db.order.count()).toBe(0);
});

test('an offline order is accepted without enough stock, and stock goes below zero', async () => {
  await setStock('fillet', 1);
  expect((await place(order(1, { items: [line('crispy', 3, 550)] }))).status).toBe(201);
  expect([await stockOf('fillet'), await stockOf('bun')]).toEqual([-2, 37]);
});

test('an offline order is accepted for an item that was switched off', async () => {
  const { price } = await db.menuItem.findUniqueOrThrow({ where: { id: 'slaw' } });
  expect((await place(order(1, { items: [line('slaw', 1, price)] }))).status).toBe(201);
});

test('an offline order keeps the price the customer saw, and is flagged only if it is different', async () => {
  await place(order(1, { items: [line('crispy', 2, 500), line('water', 1, 80)] }));
  await place(order(2));
  const [changed, same] = await db.order.findMany({ include: { items: true }, orderBy: { placedAt: 'asc' } });
  expect(changed).toMatchObject({ total: 1080, isOffline: true, priceFlagged: true });
  expect(changed?.items.find(({ menuItemId }) => menuItemId === 'crispy')?.unitPrice).toBe(500);
  expect(same).toMatchObject({ total: 550, isOffline: true, priceFlagged: false });
});

test('an offline order keeps the time it was taken, unless that is in the future', async () => {
  const past = order(1, { placedAt: '2026-12-20T18:30:00.000Z' });
  const future = order(2, { placedAt: new Date(Date.now() + 5 * HOUR).toISOString() });
  await place(past);
  await place(future);
  const [first, second] = await db.order.findMany({ orderBy: { orderNumber: 'asc' } });
  expect(first?.placedAt.toISOString()).toBe(past.placedAt);
  expect(second?.placedAt.getTime()).toBeLessThanOrEqual(Date.now());
});

test('an online order ignores the price, cashier and time sent by the browser', async () => {
  const body = { ...order(1, { items: [line('crispy', 1, 1)] }), isOffline: false };
  expect((await api('/api/orders', post(body, bilal))).status).toBe(201);
  const saved = await db.order.findFirstOrThrow();
  expect(saved).toMatchObject({ total: 550, isOffline: false, priceFlagged: false, cashierId: await idOf('bilal') });
  expect(Date.now() - saved.placedAt.getTime()).toBeLessThan(HOUR / 2);
});

test.each([
  ['no price', { items: [{ ...line('crispy', 1, 550), unitPrice: undefined }] }],
  ['a minus price', { items: [line('crispy', 1, -550)] }],
  ['half a rupee', { items: [line('crispy', 1, 0.5)] }],
  ['a price that is far too high', { items: [line('crispy', 1, 100_001)] }],
  ['no time', { placedAt: undefined }],
  ['a time that is not a time', { placedAt: '2026-13-45T99:00:00.000Z' }],
  ['no cashier', { cashierId: undefined }],
  ['a status that only the kitchen can set', { status: 'READY' }],
])('a bad offline order is refused: %s', async (_name, change) => {
  expect((await place({ ...order(1), ...change })).status).toBe(400);
  expect(await db.order.count()).toBe(0);
});

const kitchenList = async () => {
  const res = await api('/api/orders', { headers: await loginAs(api, 'imran') });
  return ((await res.json()) as { orders: { orderNumber: string }[] }).orders.map(({ orderNumber }) => orderNumber);
};

test('an order that syncs as Collected takes stock but never reaches the kitchen', async () => {
  const { outbox, left } = outboxOf(order(1, { status: 'COLLECTED' }), order(2));
  expect(await syncOrders(outbox, 'lahore', send)).toBe('ok');
  expect(left()).toEqual([]);
  expect(await kitchenList()).toEqual(['A-002']);
  expect(await stockOf('bun')).toBe(38);
});

test('an order that syncs as Cancelled is saved but does not change stock', async () => {
  const cancelled = order(1, { status: 'CANCELLED' });
  expect([(await place(cancelled)).status, (await place(cancelled)).status]).toEqual([201, 200]);
  expect((await db.order.findFirstOrThrow()).status).toBe('CANCELLED');
  expect(await stockOf('bun')).toBe(40);
  expect(await kitchenList()).toEqual([]);
});

test('cancelling an order the server already had puts its stock back once', async () => {
  const taken = order(1);
  await place(taken);
  expect(await stockOf('bun')).toBe(39);
  await Promise.all([1, 2, 3].map(() => place({ ...taken, status: 'CANCELLED' })));
  expect((await db.order.findFirstOrThrow()).status).toBe('CANCELLED');
  expect(await stockOf('bun')).toBe(40);
});

test('a cancel is refused once the kitchen has started, and the cashier is told', async () => {
  const taken = order(1);
  await place(taken);
  await db.order.updateMany({ data: { status: 'PREPARING' } });
  const { outbox, left } = outboxOf({ ...taken, status: 'CANCELLED' });
  expect(await syncOrders(outbox, 'lahore', send)).toBe('ok');
  expect(left()).toMatchObject([{ problem: 'A-001 is Preparing, so it can’t change to Cancelled.', isSaved: true }]);
  expect((await db.order.findFirstOrThrow()).status).toBe('PREPARING');
  expect(await stockOf('bun')).toBe(39);
});

test.each(['NEW', 'PREPARING', 'READY'] as const)('Collected closes an order the server has as %s', async (status) => {
  const taken = order(1);
  await place(taken);
  await db.order.updateMany({ data: { status } });
  expect((await place({ ...taken, status: 'COLLECTED' })).status).toBe(200);
  expect((await db.order.findFirstOrThrow()).status).toBe('COLLECTED');
  expect(await stockOf('bun')).toBe(39);
});

test('an order finished while it was being sent keeps that, and sends it next', async () => {
  const taken = order(1);
  const { outbox, left } = outboxOf(taken);
  const finishedMeanwhile = async (one: WaitingOrder) => {
    await send(one);
    await outbox.save({ ...one, status: 'COLLECTED' });
  };
  await syncOrders(outbox, 'lahore', finishedMeanwhile);
  expect(left()).toEqual([{ ...taken, status: 'COLLECTED' }]);
  await syncOrders(outbox, 'lahore', send);
  expect(left()).toEqual([]);
  expect((await db.order.findFirstOrThrow()).status).toBe('COLLECTED');
});

test('an online order can’t choose its own status', async () => {
  const body = { ...order(1), isOffline: false, status: 'COLLECTED' };
  expect((await api('/api/orders', post(body, sana))).status).toBe(201);
  expect((await db.order.findFirstOrThrow()).status).toBe('NEW');
});

test('the banner counts the waiting orders and says why they wait', () => {
  const refused = order(9, { problem: 'No.' });
  expect(bannerText([], 'offline')).toBe('');
  expect(bannerText([order(1)], 'offline')).toBe('Offline. 1 order waiting to sync.');
  expect(bannerText([order(1), order(2), order(3)], 'offline')).toBe('Offline. 3 orders waiting to sync.');
  expect(bannerText([order(1), order(2)], 'login')).toBe('Log in to send 2 orders.');
  expect(bannerText([order(1), refused], 'ok')).toBe('Sending 1 order… 1 order refused. See why in Open orders.');
});
