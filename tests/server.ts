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
