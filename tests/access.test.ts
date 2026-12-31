import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { Role } from '../src/generated/prisma/enums.ts';
import { currentUser } from '../src/server/access.ts';
import { app } from '../src/server/app.ts';
import { db } from '../src/server/db.ts';
import { startingMenu, startingStock } from '../src/server/sample-data.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const PEOPLE: Record<Role, string> = { CASHIER: 'sana', KITCHEN: 'imran', MANAGER: 'bilal', HEAD_OFFICE: 'zara' };
const ROLES = Object.keys(PEOPLE) as Role[];
const who: Record<string, { cookie: string }> = {};

beforeAll(async () => {
  await db.loginLimit.deleteMany();
  for (const name of [...Object.values(PEOPLE), 'ayesha', 'hira', 'kamran']) who[name] = await loginAs(api, name);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([
    db.branchStock.deleteMany(),
    db.branchStock.createMany({ data: startingStock }),
    db.branchMenuItem.deleteMany(),
    db.branchMenuItem.createMany({ data: startingMenu }),
  ]);
});

/** Every address of the API and who may use it. PUBLIC needs no login, SECRET is tested in daily.test.ts. */
const ROUTES: Record<string, Role[] | 'PUBLIC' | 'SECRET'> = {
  'GET /api/health': 'PUBLIC',
  'POST /api/auth/login': 'PUBLIC',
  'POST /api/auth/logout': 'PUBLIC',
  'GET /api/daily': 'SECRET',
  'GET /api/counters': ['CASHIER', 'MANAGER'],
  'GET /api/realtime/token': ['CASHIER', 'KITCHEN', 'MANAGER', 'HEAD_OFFICE'],
  'GET /api/menu': ['CASHIER', 'MANAGER'],
  'PATCH /api/menu/:id/availability': ['MANAGER'],
  'GET /api/orders': ['CASHIER', 'KITCHEN', 'MANAGER'],
  'POST /api/orders': ['CASHIER', 'MANAGER'],
  'PATCH /api/orders/:id/status': ['CASHIER', 'KITCHEN', 'MANAGER'],
  'GET /api/stock': ['MANAGER'],
  'PATCH /api/stock/:ingredientId': ['MANAGER'],
  'GET /api/reports/daily': ['MANAGER'],
  'GET /api/reports/branches': ['HEAD_OFFICE'],
};
const guarded = Object.entries(ROUTES).filter((route): route is [string, Role[]] => Array.isArray(route[1]));
const call = (route: string, headers: Record<string, string> = {}) => {
  const [method = '', path = ''] = route.split(' ');
  const init = method === 'GET' ? { headers } : { ...post({}, headers), method };
  return api(path.replace(/:\w+/, 'nothing'), init);
};

type Layer = { route?: { path: string; methods: Record<string, boolean> }; handle: { stack?: Layer[] }; match(path: string): boolean };
/** Reads the addresses out of Express itself, so a new one can't be forgotten in the list above. */
function routesOf(stack: Layer[], prefix = ''): string[] {
  return stack.flatMap((layer) => {
    if (layer.route) {
      const path = (prefix + layer.route.path).replace(/\/$/, '');
      return Object.keys(layer.route.methods).map((method) => `${method.toUpperCase()} ${path}`);
    }
    const inner = layer.handle.stack;
    const mounts = ['/api/auth', '/api/menu', '/api/orders', '/api/stock', '/api/reports', '/api/daily'];
    return inner ? routesOf(inner, mounts.find((mount) => layer.match(mount)) ?? '/unknown') : [];
  });
}

test('the list above names every address the API has', () => {
  const { stack } = app.router as unknown as { stack: Layer[] };
  expect(routesOf(stack).sort()).toEqual(Object.keys(ROUTES).sort());
});

test.each(guarded)('%s needs a login and one of: %s', async (route, roles) => {
  expect((await call(route)).status).toBe(401);
  expect((await call(route, { cookie: 'session=made.up.token' })).status).toBe(401);
  for (const role of ROLES) {
    const { status } = await call(route, who[PEOPLE[role]]);
    if (roles.includes(role)) expect([role, status]).not.toEqual([role, 401]);
    // An order step has its own rules per status, tested in order-status.test.ts.
    if (!route.includes('/status')) expect([role, status === 403]).toEqual([role, !roles.includes(role)]);
  }
});

test('a branch address refuses head office, even if someone allows the role there by mistake', () => {
  const as = (branchId: string | null) => ({ locals: { user: { branchId } } }) as unknown as Parameters<typeof currentUser>[0];
  expect(() => currentUser(as(null))).toThrow('Your role can’t do this.');
  expect(currentUser(as('lahore')).branchId).toBe('lahore');
});

test('nobody in Lahore can read or change anything of Karachi’s', async () => {
  const order = {
    clientOrderId: randomUUID(), counterId: 'karachi-A', orderNumber: 'A-777', paymentType: 'CASH',
    items: [{ menuItemId: 'water', quantity: 1 }],
  };
  const { id } = await (await api('/api/orders', post(order, who.hira))).json();
  const snapshot = async () => JSON.stringify([
    await db.order.findMany(), await db.branchStock.findMany({ where: { branchId: 'karachi' }, orderBy: { ingredientId: 'asc' } }),
    await db.branchMenuItem.findMany({ where: { branchId: 'karachi' }, orderBy: { menuItemId: 'asc' } }),
  ]);
  const before = await snapshot();

  for (const path of ['/api/orders', '/api/reports/daily', '/api/counters', '/api/stock', '/api/menu']) {
    const text = await (await api(path, { headers: who.bilal })).text();
    expect(text).not.toContain('A-777');
    expect(text).not.toContain('karachi');
  }
  // Naming the other branch in the request changes nothing either.
  const patch = (path: string, body: object, name: string) => api(path, { ...post({ branchId: 'karachi', ...body }, who[name]), method: 'PATCH' });
  expect((await patch(`/api/orders/${id}/status`, { status: 'CANCELLED' }, 'bilal')).status).toBe(404);
  expect((await patch(`/api/orders/${id}/status`, { status: 'PREPARING' }, 'imran')).status).toBe(404);
  expect((await patch('/api/stock/water-bottle?branchId=karachi', { change: 5 }, 'bilal')).status).toBe(200);
  expect((await patch('/api/menu/slaw/availability?branchId=karachi', { isAvailable: false }, 'bilal')).status).toBe(200);
  expect(await snapshot()).toBe(before);
});

const NASTY: unknown[] = [
  null, undefined, '', ' ', '\u0000', 'a\u0000b', '\ud800', "'; DROP TABLE \"Order\"; --", '<script>alert(1)</script>', 'x'.repeat(90_000),
  0, -1, 1.5, 1e308, Number.MAX_SAFE_INTEGER, true, [], [null], {}, { toString: 1 }, { gte: 0 }, '__proto__', 'constructor',
];
const goodOrder = () => ({
  clientOrderId: randomUUID() as unknown, counterId: 'lahore-A' as unknown, orderNumber: 'A-001' as unknown,
  paymentType: 'CASH' as unknown, isOffline: true, cashierId: 'x' as unknown, placedAt: new Date().toISOString() as unknown, status: 'NEW' as unknown,
  items: [{ menuItemId: 'water' as unknown, quantity: 1 as unknown, note: '' as unknown, unitPrice: 80 as unknown }] as unknown,
});

test('nasty input never causes a server error', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  const cashierId = (await db.user.findFirstOrThrow({ where: { name: 'Sana' } })).id;
  const tries: [string, Promise<Response>][] = [];
  const send = (what: string, path: string, body: unknown, name: string, method = 'POST') =>
    tries.push([what, api(path, { ...post(body, who[name]), method })]);

  for (const [i, bad] of NASTY.entries()) {
    for (const field of ['clientOrderId', 'counterId', 'orderNumber', 'paymentType', 'cashierId', 'placedAt', 'status', 'items']) {
      send(`order ${field} #${i}`, '/api/orders', { ...goodOrder(), cashierId, [field]: bad }, 'sana');
    }
    for (const field of ['menuItemId', 'quantity', 'note', 'unitPrice']) {
      const line = { menuItemId: 'water', quantity: 1, note: '', unitPrice: 80, [field]: bad };
      send(`line ${field} #${i}`, '/api/orders', { ...goodOrder(), cashierId, items: [line] }, 'sana');
    }
    send(`status #${i}`, `/api/orders/${randomUUID()}/status`, { status: bad }, 'sana', 'PATCH');
    send(`stock #${i}`, '/api/stock/bun', { change: bad }, 'bilal', 'PATCH');
    send(`menu #${i}`, '/api/menu/slaw/availability', { isAvailable: bad }, 'bilal', 'PATCH');
    send(`login #${i}`, '/api/auth/login', { email: bad, password: bad }, 'sana');
    if (tries.length > 60) await Promise.all(tries.map(([, answer]) => answer));
  }
  for (const id of ['%00', '%ED%A0%80', '%', "'%20OR%201=1", 'x'.repeat(3000)]) {
    send(`id ${id.slice(0, 9)}`, `/api/orders/${id}/status`, { status: 'CANCELLED' }, 'sana', 'PATCH');
    send(`stock id ${id.slice(0, 9)}`, `/api/stock/${id}`, { change: 5 }, 'bilal', 'PATCH');
    send(`menu id ${id.slice(0, 9)}`, `/api/menu/${id}/availability`, { isAvailable: true }, 'bilal', 'PATCH');
    tries.push([`date ${id.slice(0, 9)}`, api(`/api/reports/daily?date=${id}`, { headers: who.bilal })]);
  }
  const failed: string[] = [];
  for (const [what, answer] of tries) if ((await answer).status >= 500) failed.push(what);
  expect(failed).toEqual([]);
  expect(errors).not.toHaveBeenCalled();
  // Hundreds of requests, so a busy computer needs more than the usual 5 seconds.
}, 20_000);

test('a note with an invisible null character is saved without it', async () => {
  const cashierId = (await db.user.findFirstOrThrow({ where: { name: 'Sana' } })).id;
  const items = [{ menuItemId: 'water', quantity: 1, note: 'No\u0000 ice', unitPrice: 80 }];
  expect((await api('/api/orders', post({ ...goodOrder(), cashierId, items }, who.sana))).status).toBe(201);
  expect((await db.orderItem.findFirstOrThrow()).note).toBe('No ice');
});

test('when the database fails, the answer says nothing about it', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(db.branchStock, 'findMany').mockRejectedValue(new Error('password authentication failed for user "postgres" at db.example:5432') as never);
  const res = await api('/api/stock', { headers: who.bilal });
  expect([res.status, await res.json()]).toEqual([500, { error: 'Something went wrong. Try again.' }]);
});
