import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, expect, test } from 'vitest';
import type { OrderStatus } from '../src/generated/prisma/enums.ts';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const who: Record<string, { cookie: string }> = {};
let startingStock: Awaited<ReturnType<typeof db.branchStock.findMany>>;

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  startingStock = await db.branchStock.findMany();
  for (const name of ['sana', 'imran', 'bilal', 'hira', 'kamran']) who[name] = await loginAs(api, name);
});
afterEach(async () => {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([db.branchStock.deleteMany(), db.branchStock.createMany({ data: startingStock })]);
});

const stock = () => db.branchStock.findMany({ orderBy: [{ branchId: 'asc' }, { ingredientId: 'asc' }] });

async function newOrder(status: OrderStatus = 'NEW', items = [{ menuItemId: 'solo', quantity: 2 }]): Promise<string> {
  const body = { clientOrderId: randomUUID(), counterId: 'lahore-A', orderNumber: 'A-001', paymentType: 'CASH', items };
  const { id } = await (await api('/api/orders', post(body, who.sana))).json();
  if (status !== 'NEW') await db.order.update({ where: { id }, data: { status } });
  return id;
}
const move = (id: string, status: unknown, name: string) =>
  api(`/api/orders/${id}/status`, { ...post({ status }, who[name]), method: 'PATCH' });
const statusOf = async (id: string) => (await db.order.findUniqueOrThrow({ where: { id } })).status;

test('an order goes from New to Collected', async () => {
  const id = await newOrder();
  for (const [status, name] of [['PREPARING', 'imran'], ['READY', 'imran'], ['COLLECTED', 'sana']] as const) {
    const res = await move(id, status, name);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id, status });
  }
  expect(await statusOf(id)).toBe('COLLECTED');
});

const ALL: OrderStatus[] = ['NEW', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED'];
const ALLOWED = ['NEW>PREPARING', 'PREPARING>READY', 'READY>COLLECTED', 'NEW>CANCELLED'];

test('every other step is refused and changes nothing', async () => {
  const id = await newOrder();
  const before = await stock();
  for (const from of ALL) {
    for (const to of ALL) {
      if (from === to || ALLOWED.includes(`${from}>${to}`)) continue;
      await db.order.update({ where: { id }, data: { status: from } });
      const res = await move(id, to, to === 'PREPARING' || to === 'READY' ? 'imran' : 'sana');
      expect([from, to, res.status]).toEqual([from, to, to === 'NEW' ? 400 : 409]);
      expect(await statusOf(id)).toBe(from);
    }
  }
  expect(await stock()).toEqual(before);
});

test('each role can only do its own steps', async () => {
  const id = await newOrder();
  expect((await move(id, 'CANCELLED', 'imran')).status).toBe(403);
  for (const name of ['sana', 'bilal']) expect((await move(id, 'PREPARING', name)).status).toBe(403);
  expect((await api(`/api/orders/${id}/status`, { ...post({ status: 'PREPARING' }), method: 'PATCH' })).status).toBe(401);
  expect(await statusOf(id)).toBe('NEW');
  expect((await move(id, 'CANCELLED', 'bilal')).status).toBe(200);
});

test('another branch can’t move the order, and is told nothing about it', async () => {
  const id = await newOrder();
  expect((await move(id, 'CANCELLED', 'hira')).status).toBe(404);
  expect((await move(id, 'PREPARING', 'kamran')).status).toBe(404);
  expect(await statusOf(id)).toBe('NEW');
});

test('bad input is refused', async () => {
  const id = await newOrder();
  for (const status of [undefined, null, 5, 'constructor', 'preparing', ['PREPARING']]) {
    expect((await move(id, status, 'imran')).status).toBe(400);
  }
  expect((await move('nothing', 'PREPARING', 'imran')).status).toBe(404);
});

test('cancelling puts back exactly what the order took', async () => {
  const before = await stock();
  const id = await newOrder('NEW', [{ menuItemId: 'solo', quantity: 2 }, { menuItemId: 'crispy', quantity: 1 }]);
  expect(await stock()).not.toEqual(before);
  expect((await move(id, 'CANCELLED', 'sana')).status).toBe(200);
  expect(await stock()).toEqual(before);
});

test('5 cancels at the same moment add the stock back once', async () => {
  const before = await stock();
  const id = await newOrder();
  const results = await Promise.all(Array.from({ length: 5 }, () => move(id, 'CANCELLED', 'sana')));
  expect(results.map((res) => res.status)).toEqual([200, 200, 200, 200, 200]);
  expect(await stock()).toEqual(before);
});

test('if Cancel and Preparing arrive together, only one succeeds', async () => {
  for (let round = 0; round < 8; round++) {
    const before = await stock();
    const id = await newOrder();
    const taken = await stock();
    const both = [() => move(id, 'CANCELLED', 'sana'), () => move(id, 'PREPARING', 'imran')];
    if (round % 2) both.reverse();
    const results = await Promise.all(both.map((send) => send()));
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await stock()).toEqual((await statusOf(id)) === 'CANCELLED' ? before : taken);
  }
});

const list = async (name: string) => (await api('/api/orders', { headers: who[name] })).json();

test('open orders are listed oldest first, without finished ones', async () => {
  const old = await newOrder('READY');
  const late = await newOrder('NEW', [{ menuItemId: 'fries', quantity: 3 }]);
  await db.order.update({ where: { id: late }, data: { placedAt: new Date(Date.now() - 3_600_000) } });
  await newOrder('COLLECTED');
  await newOrder('CANCELLED');

  const { now, orders } = await list('imran');
  expect(orders.map((order: { id: string }) => order.id)).toEqual([late, old]);
  expect(orders[0]).toMatchObject({ status: 'NEW', total: 750, items: [{ name: 'Fries', quantity: 3, note: null }] });
  expect(orders[1].items[0]).toMatchObject({ name: 'Solo Deal', contents: 'Crispy Burger, Fries, Soft Drink' });
  expect(Math.abs(Date.parse(now) - Date.now())).toBeLessThan(5_000);
});

test('the list only shows this branch, and needs a login', async () => {
  await newOrder();
  expect((await list('sana')).orders).toHaveLength(1);
  for (const name of ['hira', 'kamran']) expect((await list(name)).orders).toEqual([]);
  expect((await api('/api/orders')).status).toBe(401);
});
