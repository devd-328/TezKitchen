import { beforeEach, expect, test } from 'vitest';
import { rupees, type MenuEntry } from '../src/lib/menu.ts';
import { db } from '../src/server/db.ts';
import { loginAs, useApi } from './server.ts';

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

test('prices are written the way the PRD asks', () => {
  expect(rupees(1250)).toBe('Rs 1,250');
  expect(rupees(80)).toBe('Rs 80');
});
