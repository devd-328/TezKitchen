import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { nextCount, orderNumber } from '../src/lib/order-number.ts';
import { salesDay } from '../src/lib/sales-day.ts';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
let sana: { cookie: string };
let hira: { cookie: string };
let startingStock: Awaited<ReturnType<typeof db.branchStock.findMany>>;

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  startingStock = await db.branchStock.findMany();
});
beforeEach(async () => {
  sana ??= await loginAs(api, 'sana');
  hira ??= await loginAs(api, 'hira');
});
afterEach(async () => {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([db.branchStock.deleteMany(), db.branchStock.createMany({ data: startingStock })]);
});

type Line = { menuItemId: string; quantity: number; note?: string; unitPrice?: number };
const order = (items: Line[], more = {}) => ({
  clientOrderId: randomUUID(),
  counterId: 'lahore-A',
  orderNumber: 'A-001',
  paymentType: 'CASH',
  items,
  ...more,
});
const place = (body: unknown, who = sana) => api('/api/orders', post(body, who));
const one = (menuItemId: string, quantity = 1): Line => ({ menuItemId, quantity });

const stockOf = async (ingredientId: string, branchId = 'lahore') =>
  (await db.branchStock.findUniqueOrThrow({ where: { branchId_ingredientId: { branchId, ingredientId } } })).quantity;
const setStock = (ingredientId: string, quantity: number) =>
  db.branchStock.update({ where: { branchId_ingredientId: { branchId: 'lahore', ingredientId } }, data: { quantity } });

test('an order is saved with the right total, lines and cashier', async () => {
  const res = await place(order([one('crispy'), { ...one('crispy'), note: ' No mayo ' }, one('fries', 2)]));
  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({ orderNumber: 'A-001', status: 'NEW', total: 1600 });

  const saved = await db.order.findFirstOrThrow({ include: { items: true, cashier: true } });
  expect(saved).toMatchObject({ total: 1600, branchId: 'lahore', isOffline: false, cashier: { name: 'Sana' } });
  expect(saved.items.map(({ menuItemId, quantity, unitPrice, note }) => [menuItemId, quantity, unitPrice, note]).sort()).toEqual(
    [['crispy', 1, 550, null], ['crispy', 1, 550, 'No mayo'], ['fries', 2, 250, null]].sort(),
  );
});

test('a price sent by the browser is ignored', async () => {
  const res = await place(order([{ ...one('crispy'), unitPrice: 1 }], { total: 1 }));
  // The receipt is printed from this answer, so it has the saved prices too.
  expect(await res.json()).toMatchObject({ total: 550, items: [{ menuItemId: 'crispy', unitPrice: 550 }] });
});

test('3 burgers using 1 bun each remove 3 buns, and a note changes nothing', async () => {
  await place(order([one('crispy', 2), { ...one('crispy'), note: 'No mayo' }]));
  expect(await stockOf('bun')).toBe(37);
  expect(await stockOf('mayo')).toBe(1940);
  expect(await stockOf('bun', 'karachi')).toBe(40);
});

test('a deal reduces every ingredient in it', async () => {
  const uses = ['bun', 'fillet', 'mayo', 'lettuce', 'potato', 'cup', 'cola'];
  const before = await Promise.all(uses.map((id) => stockOf(id)));
  await place(order([one('solo', 2)]));
  const after = await Promise.all(uses.map((id) => stockOf(id)));
  expect(before.map((quantity, i) => quantity - (after[i] ?? 0))).toEqual([2, 2, 40, 30, 240, 2, 600]);
});

test('if one ingredient is short, nothing is saved, no stock changes and the message names it', async () => {
  await setStock('fillet', 1);
  const res = await place(order([one('crispy', 2), one('fries')]));
  expect(res.status).toBe(409);
  expect((await res.json()).error).toBe(
    'Not enough stock: Chicken fillets (need 2, 1 left). Remove something and try again.',
  );
  expect(await db.order.count()).toBe(0);
  expect([await stockOf('bun'), await stockOf('fillet'), await stockOf('potato')]).toEqual([40, 1, 5000]);
});

test('two orders for the last item at the same moment: one succeeds, one is refused', async () => {
  for (let round = 0; round < 5; round++) {
    await setStock('water-bottle', 1);
    const results = await Promise.all([place(order([one('water')])), place(order([one('water')]))]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await stockOf('water-bottle')).toBe(0);
  }
});

test('the same order sent twice is saved once, and stock drops once', async () => {
  const body = order([one('crispy')]);
  const first = await place(body);
  const second = await place(body);
  expect([first.status, second.status]).toEqual([201, 200]);
  expect(await second.json()).toEqual(await first.json());
  expect(await db.order.count()).toBe(1);
  expect(await stockOf('bun')).toBe(39);
});

test('the same order sent 5 times at the same moment is still saved once', async () => {
  const body = order([one('crispy')]);
  const results = await Promise.all(Array.from({ length: 5 }, () => place(body)));
  expect(results.map((res) => res.status).sort()).toEqual([200, 200, 200, 200, 201]);
  expect(await db.order.count()).toBe(1);
  expect(await stockOf('bun')).toBe(39);
});

test('many different orders at once never block each other, and stock stays exact', async () => {
  const mixes = [
    [one('crispy'), one('fries')],
    [one('fries'), one('soft'), one('crispy')],
    [one('solo')],
    [one('soft'), one('double')],
  ];
  const results = await Promise.all(Array.from({ length: 12 }, (_, i) => place(order(mixes[i % 4] ?? []))));
  expect(results.map((res) => res.status)).toEqual(Array(12).fill(201));
  expect([await stockOf('bun'), await stockOf('fillet'), await stockOf('potato'), await stockOf('cup')]).toEqual([
    40 - 12, 22 - 15, 5000 - 9 * 120, 132 - 9,
  ]);
});

test('an unavailable item is refused', async () => {
  const res = await place(order([one('slaw')]));
  expect(res.status).toBe(409);
  expect((await res.json()).error).toContain('Coleslaw is unavailable');
});

test('an old order keeps its price after the menu changes', async () => {
  await place(order([one('water')]));
  await db.menuItem.update({ where: { id: 'water' }, data: { price: 90 } });
  try {
    expect((await db.orderItem.findFirstOrThrow()).unitPrice).toBe(80);
    expect((await db.order.findFirstOrThrow()).total).toBe(80);
  } finally {
    await db.menuItem.update({ where: { id: 'water' }, data: { price: 80 } });
  }
});

test.each([
  ['no items', { items: [] }],
  ['zero of an item', { items: [one('crispy', 0)] }],
  ['half an item', { items: [one('crispy', 1.5)] }],
  ['a minus quantity', { items: [one('crispy', -1)] }],
  ['too many', { items: [one('crispy', 100)] }],
  ['an unknown item', { items: [one('pizza')] }],
  ['a note over 100 characters', { items: [{ ...one('crispy'), note: 'a'.repeat(101) }] }],
  ['an ID that is not a UUID', { clientOrderId: '1' }],
  ['an unknown payment', { paymentType: 'GOLD' }],
  ['a number from another counter', { orderNumber: 'B-001' }],
  ['a counter in another branch', { counterId: 'karachi-A' }],
])('bad input is refused: %s', async (_name, change) => {
  expect((await place(order([one('crispy')], change))).status).toBe(400);
  expect(await db.order.count()).toBe(0);
});

test('orders need a login and the right role, and stay inside the branch', async () => {
  expect((await place(order([one('water')]), { cookie: '' })).status).toBe(401);
  expect((await place(order([one('water')]), await loginAs(api, 'imran'))).status).toBe(403);

  const body = order([one('water')]);
  await place(body);
  const stolen = await place({ ...body, counterId: 'karachi-A' }, hira);
  expect(stolen.status).toBe(409);
  expect(JSON.stringify(await stolen.json())).not.toContain('A-001');
});

test('the server sends the last number of each counter, for today only', async () => {
  await place(order([one('water')], { orderNumber: 'A-1000' }));
  await place(order([one('water')], { orderNumber: 'A-999' }));
  await place(order([one('water')], { orderNumber: 'B-007', counterId: 'lahore-B' }));
  const lastCounts = async () => {
    const res = await api('/api/counters', { headers: sana });
    return ((await res.json()) as { lastCount: number }[]).map((counter) => counter.lastCount);
  };
  expect(await lastCounts()).toEqual([1000, 7]);
  await db.order.updateMany({ data: { placedAt: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
  expect(await lastCounts()).toEqual([0, 0]);
});

test('the sales day changes at 5 am in Pakistan, not at midnight', () => {
  expect(salesDay(new Date('2026-12-24T01:30:00+05:00'))).toBe('2026-12-23');
  expect(salesDay(new Date('2026-12-24T04:59:59+05:00'))).toBe('2026-12-23');
  expect(salesDay(new Date('2026-12-24T05:00:00+05:00'))).toBe('2026-12-24');
});

test('order numbers carry on during a sales day and restart on the next', () => {
  const now = new Date('2026-12-24T01:00:00+05:00');
  expect(orderNumber('A', 14)).toBe('A-014');
  expect(nextCount(null, 0, now)).toBe(1);
  expect(nextCount({ day: '2026-12-23', last: 14 }, 9, now)).toBe(15);
  expect(nextCount({ day: '2026-12-23', last: 2 }, 9, now)).toBe(10);
  expect(nextCount({ day: '2026-12-22', last: 80 }, 0, now)).toBe(1);
});
