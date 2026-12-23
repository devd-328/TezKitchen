import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll } from 'vitest';
import { app } from '../src/server/app.ts';

/** Starts the real API on a free port, so tests send real requests. */
export function useApi() {
  let base = '';
  const server = app.listen(0);
  beforeAll(async () => {
    if (!server.listening) await new Promise((done) => server.once('listening', done));
    base = `http://localhost:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise((done) => server.close(done)));
  return (path: string, init?: RequestInit) => fetch(base + path, init);
}

export const post = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

/** Logs a sample user in and returns the headers that make a request theirs. */
export async function loginAs(api: ReturnType<typeof useApi>, name: string) {
  const res = await api('/api/auth/login', post({ email: `${name}@tezkitchen.example`, password: 'only-for-tests' }));
  if (!res.ok) throw new Error(`${name} could not log in: ${res.status}`);
  return { cookie: res.headers.getSetCookie()[0]?.split(';')[0] ?? '' };
}
