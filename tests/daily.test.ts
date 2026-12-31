import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { db } from '../src/server/db.ts';
import { startingMenu, startingStock } from '../src/server/sample-data.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const SECRET = 'only-for-tests-daily-secret';
let sana: { cookie: string };

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  sana = await loginAs(api, 'sana');
});
beforeEach(() => {
  process.env.CRON_SECRET = SECRET;
  process.env.RESET_DEMO = 'on';
});
afterEach(async () => {
  delete process.env.CRON_SECRET;
  delete process.env.RESET_DEMO;
  await db.user.deleteMany({ where: { email: 'owner@real-restaurant.pk' } });
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([
    db.branchStock.deleteMany(),
    db.branchStock.createMany({ data: startingStock }),
    db.branchMenuItem.deleteMany(),
    db.branchMenuItem.createMany({ data: startingMenu }),
  ]);
});

const run = (authorization = `Bearer ${SECRET}`) => api('/api/daily', { headers: { authorization } });
const place = () =>
  api('/api/orders', post({
    clientOrderId: randomUUID(), counterId: 'lahore-A', orderNumber: 'A-001', paymentType: 'CASH',
    items: [{ menuItemId: 'crispy', quantity: 1 }],
  }, sana));
const where = { branchId_ingredientId: { branchId: 'lahore', ingredientId: 'bun' } };
const buns = async () => (await db.branchStock.findUniqueOrThrow({ where })).quantity;
const byKey = <T extends object>(rows: T[]) => rows.map((row) => JSON.stringify(Object.entries(row).sort())).sort();

test('switched on, the reset removes orders and puts back every branch’s stock and menu', async () => {
  await place();
  await db.branchStock.updateMany({ data: { quantity: 1 } });
  await db.branchMenuItem.updateMany({ data: { isAvailable: false } });

  const res = await run();
  expect([res.status, await res.json()]).toEqual([200, { orders: 1, reset: true }]);
  expect([await db.order.count(), await db.orderItem.count()]).toEqual([0, 0]);
  expect(byKey(await db.branchStock.findMany())).toEqual(byKey(startingStock));
  expect(byKey(await db.branchMenuItem.findMany())).toEqual(byKey(startingMenu));
  expect((await place()).status).toBe(201);
});

test.each([undefined, '', 'off', 'ON', 'On', 'on ', 'true', '1', 'yes'])('with the switch at %j nothing is deleted', async (value) => {
  if (value === undefined) delete process.env.RESET_DEMO;
  else process.env.RESET_DEMO = value;
  await place();
  const res = await run();
  expect([res.status, await res.json()]).toEqual([200, { orders: 1, reset: false }]);
  expect([await db.order.count(), await buns()]).toEqual([1, 39]);
});

test('one real staff account stops the reset, even when it is switched on', async () => {
  const { branchId, passwordHash } = await db.user.findFirstOrThrow({ where: { role: 'MANAGER' } });
  await db.user.create({ data: { name: 'Owner', email: 'owner@real-restaurant.pk', role: 'MANAGER', branchId, passwordHash } });
  await place();
  expect((await run()).status).toBe(409);
  expect([await db.order.count(), await buns()]).toEqual([1, 39]);
});

test('nobody gets in without the secret, not even a manager', async () => {
  await place();
  for (const wrong of ['', 'Bearer ', 'Bearer wrong', SECRET, `Bearer ${SECRET} `.repeat(2)]) {
    expect((await run(wrong)).status).toBe(401);
  }
  expect((await api('/api/daily', { headers: await loginAs(api, 'bilal') })).status).toBe(401);
  // Without a secret in the settings the address is closed, instead of open to everyone.
  for (const missing of [undefined, '']) {
    if (missing === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = missing;
    for (const header of ['Bearer ', 'Bearer undefined', `Bearer ${SECRET}`]) expect((await run(header)).status).toBe(401);
  }
  expect(await db.order.count()).toBe(1);
});

test('orders placed during a reset never leave the stock wrong', async () => {
  await Promise.all([place(), place(), run(), place(), place(), place()]);
  expect(await buns()).toBe(40 - (await db.order.count()));
});

test('Vercel calls the address that exists, once a day, while the restaurant is closed', async () => {
  const { schedules, crons } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  // After closing at 3 am, and after the sales day changed at 5. Our address answers GET, but Vercel's default is POST.
  expect(schedules).toEqual({
    daily: { schedule: '0 6 * * *', timezone: 'Asia/Karachi', path: '/api/daily', requestMethod: 'GET' },
  });
  // With an old cron job as well, everything would run twice.
  expect(crons).toBeUndefined();
  expect((await api(schedules.daily.path, { headers: { authorization: `Bearer ${SECRET}` } })).status).toBe(200);
});
