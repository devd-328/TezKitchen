import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { dayText, hourBars, hourName, timeText, type BranchesReport, type DailyReport } from '../src/lib/report.ts';
import { isLow, type StockRow } from '../src/lib/stock.ts';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const who: Record<string, { cookie: string }> = {};
let sanaId: string;
let hiraId: string;
let startingStock: Awaited<ReturnType<typeof db.branchStock.findMany>>;

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  startingStock = await db.branchStock.findMany();
  for (const name of ['sana', 'imran', 'bilal', 'ayesha', 'hira', 'zara']) who[name] = await loginAs(api, name);
  hiraId = (await db.user.findUniqueOrThrow({ where: { email: 'hira@tezkitchen.example' } })).id;
  sanaId = (await db.user.findUniqueOrThrow({ where: { email: 'sana@tezkitchen.example' } })).id;
});
afterEach(async () => {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([db.branchStock.deleteMany(), db.branchStock.createMany({ data: startingStock })]);
});

type Line = [menuItemId: string, quantity: number, unitPrice: number];
/** Sends an order that was taken offline at a chosen time in Pakistan. */
async function taken(time: string, lines: Line[] = [['crispy', 1, 550]], more = {}, name = 'sana') {
  const res = await api('/api/orders', post({
    clientOrderId: randomUUID(), counterId: 'lahore-A', orderNumber: 'A-001', paymentType: 'CASH', isOffline: true,
    cashierId: sanaId, placedAt: new Date(`${time}+05:00`).toISOString(),
    items: lines.map(([menuItemId, quantity, unitPrice]) => ({ menuItemId, quantity, unitPrice })),
    ...more,
  }, who[name]));
  expect(res.status).toBe(201);
}
const takenInKarachi = (time: string, lines: Line[], more = {}) =>
  taken(time, lines, { counterId: 'karachi-A', cashierId: hiraId, ...more }, 'hira');
const report = async (date = '', name = 'bilal') =>
  (await (await api(`/api/reports/daily${date && `?date=${date}`}`, { headers: who[name] })).json()) as DailyReport;

test('sales and the order count match the saved orders, without cancelled ones', async () => {
  await taken('2026-12-20T13:00:00', [['crispy', 2, 550], ['fries', 1, 250]]);
  await taken('2026-12-20T20:00:00', [['water', 1, 80]], { status: 'COLLECTED' });
  await taken('2026-12-20T21:00:00', [['family', 3, 2450]], { status: 'CANCELLED' });
  expect(await report('2026-12-20')).toMatchObject({ date: '2026-12-20', isToday: false, sales: 1430, orderCount: 2 });
});

test('cash and card add up to the sales, without cancelled orders', async () => {
  await taken('2026-12-20T13:00:00', [['crispy', 2, 550]]);
  await taken('2026-12-20T14:00:00', [['fries', 1, 250]], { paymentType: 'CARD' });
  await taken('2026-12-20T15:00:00', [['water', 1, 80]], { paymentType: 'CARD', status: 'COLLECTED' });
  await taken('2026-12-20T16:00:00', [['family', 1, 2450]], { paymentType: 'CARD', status: 'CANCELLED' });
  expect(await report('2026-12-20')).toMatchObject({ sales: 1430, cash: 1100, card: 330 });
  expect(await report('2026-12-19')).toMatchObject({ sales: 0, cash: 0, card: 0 });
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

test('sales by hour add up to the day, run from 12 pm to 3 am, and leave out cancelled orders', async () => {
  await taken('2026-12-20T12:00:00', [['water', 1, 80]]);
  await taken('2026-12-20T12:59:59', [['water', 1, 80]]);
  await taken('2026-12-21T00:10:00', [['fries', 1, 250]]);
  await taken('2026-12-21T02:59:59', [['soft', 1, 120]]);
  await taken('2026-12-20T18:00:00', [['family', 1, 2450]], { status: 'CANCELLED' });
  const { hours, sales } = await report('2026-12-20');
  const bars = hourBars(hours);
  expect(bars.map(({ hour }) => hourName(hour))).toEqual([
    '12 pm', '1 pm', '2 pm', '3 pm', '4 pm', '5 pm', '6 pm', '7 pm', '8 pm', '9 pm', '10 pm', '11 pm', '12 am', '1 am', '2 am',
  ]);
  expect(bars.filter((bar) => bar.sales > 0).map((bar) => [hourName(bar.hour), bar.sales])).toEqual([
    ['12 pm', 160], ['12 am', 250], ['2 am', 120],
  ]);
  expect(bars.reduce((sum, bar) => sum + bar.sales, 0)).toBe(sales);
});

test('an order outside opening hours gets its own bar, in the right place', () => {
  const names = hourBars([{ hour: 6, sales: 80 }, { hour: 23, sales: 50 }]).map(({ hour }) => hourName(hour));
  expect([names[0], names[1], names.at(-2), names.at(-1)]).toEqual(['11 am', '12 pm', '2 am', '4 am']);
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

const branches = async (date = '') =>
  (await (await api(`/api/reports/branches${date && `?date=${date}`}`, { headers: who.zara })).json()) as BranchesReport;

test('head office sees the same numbers as each branch’s own manager, best sales first', async () => {
  await taken('2026-12-20T05:00:00', [['water', 1, 80]]);
  await taken('2026-12-20T13:00:00', [['crispy', 1, 500]], { paymentType: 'CARD' });
  await taken('2026-12-20T14:00:00', [['family', 1, 2450]], { status: 'CANCELLED' });
  await taken('2026-12-21T05:00:00', [['family', 1, 2450]]);
  await takenInKarachi('2026-12-21T04:59:59', [['double', 2, 750]]);
  await takenInKarachi('2026-12-20T15:00:00', [['fries', 1, 250]], { paymentType: 'CARD' });

  const { date, isToday, branches: rows } = await branches('2026-12-20');
  expect({ date, isToday }).toEqual({ date: '2026-12-20', isToday: false });
  expect(rows.map(({ name, sales }) => [name, sales])).toEqual([['Karachi', 1750], ['Lahore', 580]]);
  for (const [id, manager] of [['lahore', 'bilal'], ['karachi', 'ayesha']] as const) {
    const { sales, cash, card, orderCount, flagged } = await report('2026-12-20', manager);
    const stock = (await (await api('/api/stock', { headers: who[manager] })).json()) as StockRow[];
    const { name: _, ...row } = rows.find((branch) => branch.id === id) ?? { name: '' };
    expect(row).toEqual({ id, sales, cash, card, orderCount, flaggedCount: flagged.length, low: stock.filter(isLow) });
  }
  expect(rows.map((row) => row.flaggedCount)).toEqual([0, 1]);
});

test('a branch without orders is listed, and low stock is what is low now', async () => {
  const at = (branchId: string, quantity: number) => ({ where: { branchId, ingredientId: 'bun' }, data: { quantity } });
  await db.branchStock.updateMany(at('karachi', 15));
  await db.branchStock.updateMany(at('lahore', 16));
  const { branches: rows } = await branches('2026-12-19');
  expect(rows.map(({ name, sales, orderCount, low }) => [name, sales, orderCount, low.map((item) => item.name)])).toEqual([
    ['Karachi', 0, 0, ['Burger buns']], ['Lahore', 0, 0, []],
  ]);
  expect((await branches()).isToday).toBe(true);
  expect((await api('/api/reports/branches?date=2026-02-30', { headers: who.zara })).status).toBe(400);
});

test('days and times are written for Pakistan', () => {
  expect(dayText('2026-12-25')).toBe('Fri, Dec 25');
  expect(timeText('2026-12-25T14:40:00.000Z')).toMatch(/^7:40\sPM$/);
});
