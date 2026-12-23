import { beforeEach, expect, test } from 'vitest';
import { db } from '../src/server/db.ts';
import { createSession, readSession } from '../src/server/session.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const email = 'sana@tezkitchen.example';
const password = 'only-for-tests';
const login = (body: unknown) => api('/api/auth/login', post(body));

beforeEach(() => db.loginLimit.deleteMany());

test('the right password logs in, whatever the case of the email', async () => {
  const res = await login({ email: ' Sana@TezKitchen.example ', password });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ name: 'Sana', role: 'CASHIER' });
  expect(res.headers.getSetCookie()[0]).toMatch(/^session=.+; Max-Age=43200; Path=\/; .*HttpOnly; SameSite=Lax$/);
});

test('a wrong password and an unknown email give the same answer and no session', async () => {
  const wrong = await login({ email, password: 'wrong' });
  const unknown = await login({ email: 'nobody@tezkitchen.example', password });
  expect([wrong.status, unknown.status]).toEqual([401, 401]);
  expect(await wrong.json()).toEqual(await unknown.json());
  expect(wrong.headers.getSetCookie()).toEqual([]);
});

test.each([{}, { email }, { email: 5, password }, { email, password: ['a'] }, { email, password: 'a'.repeat(255) }])(
  'bad input is refused: %j',
  async (body) => {
    expect((await login(body)).status).toBe(400);
  },
);

test('only 5 tries are allowed, even when they are sent at the same moment', async () => {
  const tries = await Promise.all(Array.from({ length: 8 }, () => login({ email, password: 'wrong' })));
  expect(tries.map((res) => res.status).sort()).toEqual([401, 401, 401, 401, 401, 429, 429, 429]);
  expect((await login({ email, password })).status).toBe(429);

  await db.loginLimit.update({ where: { email }, data: { windowStart: new Date(Date.now() - 16 * 60 * 1000) } });
  expect((await login({ email, password })).status).toBe(200);
});

test('logging in clears earlier failed tries', async () => {
  for (let i = 0; i < 4; i++) await login({ email, password: 'wrong' });
  expect((await login({ email, password })).status).toBe(200);
  expect((await login({ email, password: 'wrong' })).status).toBe(401);
});

test('a session ends after 12 hours and can’t be changed', () => {
  const now = Date.now();
  const token = createSession('user-1', now);
  const hours = (n: number) => now + n * 60 * 60 * 1000;
  expect(readSession(token, hours(11.9))).toBe('user-1');
  expect(readSession(token, hours(12))).toBeNull();
  expect(readSession(token.replace('user-1', 'user-2'), now)).toBeNull();
  expect(readSession(token.replace(/\.\d+\./, `.${hours(99)}.`), now)).toBeNull();
  expect(readSession('', now)).toBeNull();
});

test('a route refuses people who are not logged in, and roles that should not use it', async () => {
  expect((await api('/api/counters')).status).toBe(401);
  expect((await api('/api/counters', { headers: { cookie: 'session=made.9999999999999.up' } })).status).toBe(401);
  expect((await api('/api/counters', { headers: await loginAs(api, 'imran') })).status).toBe(403);
});

test('each person only sees the counters of their own branch', async () => {
  const counters = async (name: string) => {
    const res = await api('/api/counters?branchId=lahore', { headers: await loginAs(api, name) });
    return ((await res.json()) as { id: string }[]).map((counter) => counter.id);
  };
  expect(await counters('sana')).toEqual(['lahore-A', 'lahore-B']);
  expect(await counters('ayesha')).toEqual(['karachi-A', 'karachi-B']);
});

test('changes sent from another website are refused', async () => {
  const send = (origin: string) => api('/api/auth/logout', post({}, { origin }));
  expect((await send('https://evil.example')).status).toBe(403);
  expect((await send('null')).status).toBe(403);
});

test('logging out removes the cookie', async () => {
  const res = await api('/api/auth/logout', post({}));
  expect(res.status).toBe(204);
  expect(res.headers.getSetCookie()[0]).toMatch(/^session=;.*Expires=Thu, 01 Jan 1970/);
});
