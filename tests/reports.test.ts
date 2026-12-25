import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { dayText, timeText, type DailyReport } from '../src/lib/report.ts';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const who: Record<string, { cookie: string }> = {};
let sanaId: string;
let startingStock: Awaited<ReturnType<typeof db.branchStock.findMany>>;

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  startingStock = await db.branchStock.findMany();
  for (const name of ['sana', 'imran', 'bilal', 'ayesha', 'hira']) who[name] = await loginAs(api, name);
  sanaId = (await db.user.findUniqueOrThrow({ where: { email: 'sana@tezkitchen.example' } })).id;
});
afterEach(async () => {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([db.branchStock.deleteMany(), db.branchStock.createMany({ data: startingStock })]);
});

type Line = [menuItemId: string, quantity: number, unitPrice: number];
/** Sends an order that was taken offline at a chosen time in Pakistan. */
async function taken(time: string, lines: Line[] = [['crispy', 1, 550]], more = {}) {
  const res = await api('/api/orders', post({
    clientOrderId: randomUUID(), counterId: 'lahore-A', orderNumber: 'A-001', paymentType: 'CASH', isOffline: true,
    cashierId: sanaId, placedAt: new Date(`${time}+05:00`).toISOString(),
    items: lines.map(([menuItemId, quantity, unitPrice]) => ({ menuItemId, quantity, unitPrice })),
    ...more,
  }, who.sana));
  expect(res.status).toBe(201);
}
const report = async (date = '', name = 'bilal') =>
  (await (await api(`/api/reports/daily${date && `?date=${date}`}`, { headers: who[name] })).json()) as DailyReport;

test('sales and the order count match the saved orders, without cancelled ones', async () => {
  await taken('2026-12-20T13:00:00', [['crispy', 2, 550], ['fries', 1, 250]]);
  await taken('2026-12-20T20:00:00', [['water', 1, 80]], { status: 'COLLECTED' });
  await taken('2026-12-20T21:00:00', [['family', 3, 2450]], { status: 'CANCELLED' });
  expect(await report('2026-12-20')).toMatchObject({ date: '2026-12-20', isToday: false, sales: 1430, orderCount: 2 });
});

test('an order at 1:30 am counts toward the previous day, and the day changes at 5 am', async () => {
  await taken('2026-12-21T01:30:00', [['water', 1, 80]]);
  await taken('2026-12-21T04:59:59', [['soft', 1, 120]]);
  await taken('2026-12-21T05:00:00', [['fries', 1, 250]]);
  expect((await report('2026-12-20')).sales).toBe(200);
  expect((await report('2026-12-21')).sales).toBe(250);
});

test('without a date it is today, and a late offline order counts on the day it was taken', async () => {
  await taken('2026-12-20T13:00:00');
  await api('/api/orders', post({
    clientOrderId: randomUUID(), counterId: 'lahore-A', orderNumber: 'A-002', paymentType: 'CARD',
    items: [{ menuItemId: 'water', quantity: 1 }],
  }, who.sana));
  expect(await report()).toMatchObject({ isToday: true, sales: 80, orderCount: 1 });
  expect(await report('2026-12-20')).toMatchObject({ sales: 550, orderCount: 1 });
});

test('best sellers are the top 5 by quantity, without cancelled orders', async () => {
  await taken('2026-12-20T13:00:00', [['crispy', 3, 550], ['fries', 5, 250], ['soft', 2, 120], ['water', 1, 80]]);
  await taken('2026-12-20T14:00:00', [['crispy', 4, 550], ['wings', 2, 520], ['solo', 1, 850], ['double', 3, 750]]);
  await taken('2026-12-20T15:00:00', [['family', 9, 2450]], { status: 'CANCELLED' });
  expect((await report('2026-12-20')).best).toEqual([
    { id: 'crispy', name: 'Crispy Burger', quantity: 7 },
    { id: 'fries', name: 'Fries', quantity: 5 },
    { id: 'double', name: 'Double Burger', quantity: 3 },
    { id: 'soft', name: 'Soft Drink', quantity: 2 },
    { id: 'wings', name: 'Hot Wings, 6 pc', quantity: 2 },
  ]);
});

test('offline orders at another price are listed on the day they were taken and the day they arrived', async () => {
  await taken('2026-12-20T19:40:00', [['crispy', 2, 500]], { orderNumber: 'A-058' });
  await taken('2026-12-20T19:41:00', [['crispy', 2, 550]], { orderNumber: 'A-059' });
  for (const date of ['2026-12-20', '']) {
    expect((await report(date)).flagged).toMatchObject([{ orderNumber: 'A-058', total: 1000, menuTotal: 1100 }]);
  }
  expect((await report('2026-12-19')).flagged).toEqual([]);
});

test('a manager sees only their own branch, and nobody else sees a report', async () => {
  await taken('2026-12-20T13:00:00', [['crispy', 1, 500]]);
  expect(await report('2026-12-20', 'ayesha')).toMatchObject({ sales: 0, orderCount: 0, best: [], flagged: [] });
  expect((await api('/api/reports/daily')).status).toBe(401);
  for (const name of ['sana', 'imran']) {
    expect((await api('/api/reports/daily', { headers: who[name] })).status).toBe(403);
  }
});

test.each(['yesterday', '2026-02-30', '2026-13-01', '2026-12-20T00:00:00Z', ''])('the date "%s" is refused', async (date) => {
  expect((await api(`/api/reports/daily?date=${date}`, { headers: who.bilal })).status).toBe(400);
});

test('days and times are written for Pakistan', () => {
  expect(dayText('2026-12-25')).toBe('Fri, Dec 25');
  expect(timeText('2026-12-25T14:40:00.000Z')).toMatch(/^7:40\sPM$/);
});
