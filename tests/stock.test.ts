import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { amount, isLow, readChange, type StockRow } from '../src/lib/stock.ts';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const who: Record<string, { cookie: string }> = {};
let startingStock: Awaited<ReturnType<typeof db.branchStock.findMany>>;

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  startingStock = await db.branchStock.findMany();
  for (const name of ['sana', 'imran', 'bilal', 'ayesha']) who[name] = await loginAs(api, name);
});
afterEach(async () => {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([db.branchStock.deleteMany(), db.branchStock.createMany({ data: startingStock })]);
});

const rows = async (name = 'bilal') => (await (await api('/api/stock', { headers: who[name] })).json()) as StockRow[];
const alerts = async () => (await rows()).filter(isLow).map((row) => row.name);
const quantity = async (ingredientId: string, name?: string) =>
  (await rows(name)).find((row) => row.ingredientId === ingredientId)?.quantity;
const change = (ingredientId: string, by: unknown, name = 'bilal') =>
  api(`/api/stock/${ingredientId}`, { ...post({ change: by }, who[name]), method: 'PATCH' });
const sell = (menuItemId: string) =>
  api('/api/orders', post({
    clientOrderId: randomUUID(), counterId: 'lahore-A', orderNumber: 'A-001', paymentType: 'CASH',
    items: [{ menuItemId, quantity: 1 }],
  }, who.sana));

test('a manager sees the branch’s stock by name', async () => {
  const all = await rows();
  expect(all).toHaveLength(11);
  expect(all[0]).toEqual({ ingredientId: 'bun', name: 'Burger buns', unit: 'PIECE', quantity: 40, lowStockLevel: 15 });
});

test('+20 and -3 are added to what is there', async () => {
  expect(await (await change('bun', 20)).json()).toMatchObject({ quantity: 60 });
  expect(await (await change('bun', -3)).json()).toMatchObject({ quantity: 57 });
});

test('a delivery entered while 10 orders arrive keeps every change', async () => {
  const all = await Promise.all([
    ...Array.from({ length: 10 }, () => sell('crispy')),
    change('bun', 20),
    change('bun', -3),
    change('fillet', 20),
  ]);
  expect(all.map((res) => res.status)).toEqual([...Array(10).fill(201), 200, 200, 200]);
  expect([await quantity('bun'), await quantity('fillet')]).toEqual([40 - 10 + 20 - 3, 22 - 10 + 20]);
});

test('one alert appears when stock falls to the low level, stays one, and goes with a delivery', async () => {
  expect(await alerts()).toEqual([]);
  await sell('crispy'); // 21 fillets, and the low level is 20
  expect(await alerts()).toEqual([]);
  await sell('crispy');
  expect(await alerts()).toEqual(['Chicken fillets']);
  await sell('crispy');
  await sell('crispy');
  expect(await alerts()).toEqual(['Chicken fillets']);
  await change('fillet', 30);
  expect(await alerts()).toEqual([]);
});

test('taking away more than there is changes nothing and says what is left', async () => {
  const res = await change('bun', -41);
  expect(res.status).toBe(409);
  expect((await res.json()).error).toBe('Only 40 left, so you can’t take away 41.');
  expect(await quantity('bun')).toBe(40);
});

test('stock that an offline order took below zero can be corrected upwards', async () => {
  await db.branchStock.update({
    where: { branchId_ingredientId: { branchId: 'lahore', ingredientId: 'fillet' } },
    data: { quantity: -2 },
  });
  expect(await alerts()).toEqual(['Chicken fillets']);
  expect(await (await change('fillet', 1)).json()).toMatchObject({ quantity: -1 });
});

test.each([0, 1.5, '20', null, undefined, 1_000_001, -1_000_001])('a change of %s is refused', async (by) => {
  expect((await change('bun', by)).status).toBe(400);
  expect(await quantity('bun')).toBe(40);
});

test('an unknown ingredient is not found', async () => {
  expect((await change('gold', 1)).status).toBe(404);
});

test('only managers can see or change stock, and only their own branch’s', async () => {
  expect((await api('/api/stock')).status).toBe(401);
  for (const name of ['sana', 'imran']) {
    expect((await api('/api/stock', { headers: who[name] })).status).toBe(403);
    expect((await change('bun', 5, name)).status).toBe(403);
  }
  await change('bun', 5, 'ayesha');
  expect([await quantity('bun'), await quantity('bun', 'ayesha')]).toEqual([40, 45]);
});

test('changes and amounts are read and written the way people do', () => {
  expect(['20', '+20', ' -3 ', '0', '1.5', '2e3', '', 'ten', '9999999'].map(readChange)).toEqual([
    20, 20, -3, null, null, null, null, null, null,
  ]);
  expect([amount(5000, 'GRAM'), amount(300, 'MILLILITRE'), amount(12, 'PIECE')]).toEqual(['5,000 g', '300 ml', '12']);
});
