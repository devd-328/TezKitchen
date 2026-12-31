import { createPublicKey, generateKeyPairSync, randomUUID, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { db } from '../src/server/db.ts';
import { loginAs, post, useApi } from './server.ts';

const api = useApi();
const who: Record<string, { cookie: string }> = {};
let startingStock: Awaited<ReturnType<typeof db.branchStock.findMany>>;

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const signingKey = JSON.stringify({ ...privateKey.export({ format: 'jwk' }), kid: 'test-key' });

/** Stands in for Supabase: remembers every message, and can misbehave. */
let sent: { url: string; apikey?: string; body: unknown }[] = [];
let behaviour: 'ok' | 'error' | 'silent' = 'ok';
const supabase = createServer(async (req, res) => {
  let body = '';
  for await (const part of req) body += part;
  sent.push({ url: decodeURIComponent(req.url ?? ''), apikey: String(req.headers.apikey), body: JSON.parse(body) });
  if (behaviour !== 'silent') res.writeHead(behaviour === 'ok' ? 202 : 500).end();
});

beforeAll(async () => {
  await new Promise<void>((done) => supabase.listen(0, done));
  await db.loginLimit.deleteMany();
  startingStock = await db.branchStock.findMany();
  for (const name of ['sana', 'imran', 'bilal', 'ayesha', 'hira']) who[name] = await loginAs(api, name);
});
beforeEach(() => {
  sent = [];
  behaviour = 'ok';
  process.env.SUPABASE_URL = `http://localhost:${(supabase.address() as AddressInfo).port}`;
  process.env.SUPABASE_PUBLISHABLE_KEY = 'public-key';
  process.env.SUPABASE_SECRET_KEY = 'secret-key';
  process.env.SUPABASE_SIGNING_KEY = signingKey;
});
afterEach(async () => {
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.$transaction([db.branchStock.deleteMany(), db.branchStock.createMany({ data: startingStock })]);
});
afterAll(() => {
  process.env.SUPABASE_URL = '';
  supabase.closeAllConnections();
  supabase.close();
});

const place = (name = 'sana', more = {}) =>
  api('/api/orders', post({
    clientOrderId: randomUUID(), counterId: name === 'hira' ? 'karachi-A' : 'lahore-A', orderNumber: 'A-001',
    paymentType: 'CASH', items: [{ menuItemId: 'water', quantity: 1 }], ...more,
  }, who[name]));
const patch = (path: string, body: unknown, name: string) => api(path, { ...post(body, who[name]), method: 'PATCH' });
const access = async (name: string) => (await api('/api/realtime/token', { headers: who[name] })).json();
const claims = (token: string) => JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString());

test('head office gets no channel, so its page never tries to connect', async () => {
  const res = await api('/api/realtime/token', { headers: await loginAs(api, 'zara') });
  expect([res.status, await res.text()]).toEqual([204, '']);
});

test('every role gets a 1-hour token for its own branch, signed with our key', async () => {
  for (const [name, branch] of [['sana', 'lahore'], ['imran', 'lahore'], ['bilal', 'lahore'], ['ayesha', 'karachi']] as const) {
    const { token, topic, seconds } = await access(name);
    expect([topic, seconds]).toEqual([`branch:${branch}`, 3600]);
    const { role, branch_id, iat, exp } = claims(token);
    expect({ role, branch_id, lasts: exp - iat }).toEqual({ role: 'authenticated', branch_id: branch, lasts: 3600 });
    expect(Math.abs(iat - Date.now() / 1000)).toBeLessThan(10);

    const [head, body, signature] = token.split('.');
    expect(JSON.parse(Buffer.from(head, 'base64url').toString())).toEqual({ alg: 'ES256', kid: 'test-key', typ: 'JWT' });
    const key = { key: createPublicKey(publicKey.export({ type: 'spki', format: 'pem' })), dsaEncoding: 'ieee-p1363' } as const;
    expect(verify('sha256', Buffer.from(`${head}.${body}`), key, Buffer.from(signature, 'base64url'))).toBe(true);
  }
});

test('the browser never gets a private key, and needs a login', async () => {
  const text = JSON.stringify(await access('sana'));
  expect(text).not.toContain('secret-key');
  expect(text).not.toContain(JSON.parse(signingKey).d);
  expect((await api('/api/realtime/token')).status).toBe(401);
});

test('without the settings there is no token, no message, and orders still work', async () => {
  process.env.SUPABASE_URL = '';
  expect((await api('/api/realtime/token', { headers: who.sana })).status).toBe(204);
  expect((await place()).status).toBe(201);
  expect(sent).toEqual([]);
});

test('each change sends one private message to its own branch, with only an ID', async () => {
  const { id } = await (await place()).json();
  await patch(`/api/orders/${id}/status`, { status: 'PREPARING' }, 'imran');
  await place('hira');
  const slaw = (isAvailable: boolean) => patch('/api/menu/slaw/availability', { isAvailable }, 'bilal');
  await slaw(false);

  expect(sent.map(({ url }) => url)).toEqual([
    '/realtime/v1/api/broadcast/branch:lahore/events/order:new?private=true',
    '/realtime/v1/api/broadcast/branch:lahore/events/order:updated?private=true',
    '/realtime/v1/api/broadcast/branch:karachi/events/order:new?private=true',
    '/realtime/v1/api/broadcast/branch:lahore/events/menu:updated?private=true',
  ]);
  expect(sent[0]).toMatchObject({ apikey: 'secret-key', body: { id } });
  expect(Object.keys(sent[0]?.body as object)).toEqual(['id']);
});

test('a refused order sends nothing', async () => {
  expect((await place('sana', { items: [{ menuItemId: 'water', quantity: 99 }] })).status).toBe(409);
  expect(sent).toEqual([]);
});

test.each(['error', 'silent'] as const)('an order is still placed when Supabase answers with: %s', async (how) => {
  behaviour = how;
  const start = Date.now();
  expect((await place()).status).toBe(201);
  expect(Date.now() - start).toBeLessThan(4_000);
  expect(await db.order.count()).toBe(1);
});

test('the database rule lets a token hear its own branch only, and send nothing', async () => {
  const migration = readFileSync('prisma/migrations/20261226120000_live_channel/migration.sql', 'utf8');
  const undo = new Error('undo');
  const results: Record<string, unknown> = {};
  await db
    .$transaction(async (tx) => {
      const run = (sql: string) => tx.$executeRawUnsafe(sql);
      // The parts of Supabase that the rule uses.
      await run('CREATE SCHEMA realtime');
      await run('CREATE TABLE realtime.messages (extension text, topic text)');
      await run('ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY');
      await run(`CREATE FUNCTION realtime.topic() RETURNS text LANGUAGE sql AS $$ SELECT current_setting('realtime.topic', true) $$`);
      await run(`DO $$ BEGIN IF to_regrole('authenticated') IS NULL THEN CREATE ROLE authenticated; END IF; END $$`);
      await run('GRANT USAGE ON SCHEMA realtime TO authenticated');
      await run('GRANT SELECT, INSERT ON realtime.messages TO authenticated');
      await run(`INSERT INTO realtime.messages VALUES ('broadcast', ''), ('presence', '')`);
      await run(migration);
      await run('SET LOCAL ROLE authenticated');

      const canHear = async (channel: string, jwt: object | null) => {
        await run(`SELECT set_config('realtime.topic', '${channel}', true), set_config('request.jwt.claims', '${JSON.stringify(jwt ?? {})}', true)`);
        return (await tx.$queryRawUnsafe<unknown[]>('SELECT 1 FROM realtime.messages')).length;
      };
      results.own = await canHear('branch:lahore', { branch_id: 'lahore' });
      results.other = await canHear('branch:karachi', { branch_id: 'lahore' });
      results.everything = await canHear('branch:', { branch_id: 'lahore' });
      results.noBranch = await canHear('branch:lahore', null);
      results.send = await run(`INSERT INTO realtime.messages VALUES ('broadcast', '')`).catch((error) => String(error));
      throw undo;
    })
    .catch((error) => {
      // The refused INSERT above ends the transaction, so either way everything is undone.
      if (error !== undo && !results.send) throw error;
    });
  expect(results).toMatchObject({ own: 1, other: 0, everything: 0, noBranch: 0 });
  expect(results.send).toContain('row-level security');
});
