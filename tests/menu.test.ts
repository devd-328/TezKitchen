import { beforeEach, expect, test } from 'vitest';
import { rupees, type MenuEntry } from '../src/lib/menu.ts';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
beforeEach(() => db.loginLimit.deleteMany());

const menuFor = async (name: string) => {
  const res = await api('/api/menu', { headers: await loginAs(api, name) });
  return (await res.json()) as MenuEntry[];
};

test('the menu comes in menu order, with whole rupee prices', async () => {
  const menu = await menuFor('sana');
  expect(menu.map((item) => item.id)).toEqual([
    'crispy', 'double', 'chicken', 'wings', 'fries', 'slaw', 'soft', 'water', 'solo', 'family',
  ]);
  expect(menu[0]).toEqual({
    id: 'crispy', name: 'Crispy Burger', category: 'BURGERS', price: 550, contents: null, isAvailable: true,
  });
});

test('availability belongs to one branch: coleslaw is off in Lahore and on in Karachi', async () => {
  const slaw = (menu: MenuEntry[]) => menu.find((item) => item.id === 'slaw')?.isAvailable;
  expect(slaw(await menuFor('sana'))).toBe(false);
  expect(slaw(await menuFor('hira'))).toBe(true);
});

test('the menu needs a login, and kitchen staff can’t open it', async () => {
  expect((await api('/api/menu')).status).toBe(401);
  expect((await api('/api/menu', { headers: await loginAs(api, 'imran') })).status).toBe(403);
});

const setSlaw = async (name: string, isAvailable: unknown, id = 'slaw') =>
  (await api(`/api/menu/${id}/availability`, { ...post({ isAvailable }, await loginAs(api, name)), method: 'PATCH' })).status;
const slawIn = async (name: string) => (await menuFor(name)).find(({ id }) => id === 'slaw')?.isAvailable;

test('a manager turns an item on and off for their own branch only', async () => {
  try {
    expect(await setSlaw('bilal', true)).toBe(200);
    expect([await slawIn('sana'), await slawIn('hira')]).toEqual([true, true]);
    expect(await setSlaw('bilal', false)).toBe(200);
    expect(await setSlaw('bilal', false)).toBe(200); // a double tap changes nothing
    expect([await slawIn('sana'), await slawIn('hira')]).toEqual([false, true]);
  } finally {
    await db.branchMenuItem.updateMany({ where: { menuItemId: 'slaw', branchId: 'lahore' }, data: { isAvailable: false } });
  }
});

test('only managers can turn an item on or off, and only a known item with a clear answer', async () => {
  expect(await setSlaw('sana', true)).toBe(403);
  expect(await setSlaw('imran', true)).toBe(403);
  for (const answer of ['yes', 1, null, undefined]) expect(await setSlaw('bilal', answer)).toBe(400);
  expect(await setSlaw('bilal', true, 'pizza')).toBe(404);
  expect(await slawIn('sana')).toBe(false);
});

test('prices are written the way the PRD asks', () => {
  expect(rupees(1250)).toBe('Rs 1,250');
  expect(rupees(80)).toBe('Rs 80');
});
