import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { filesIn } from '../src/lib/offline-page.ts';

type Handler = (event: { request: object; respondWith(answer: Promise<string>): void }) => void;

/** Runs the real service worker with a saved counter page and a pretend network. */
function worker(network: () => Promise<unknown>, saved: string[] = ['/counter']) {
  const handlers = new Map<string, Handler>();
  const context = {
    URL,
    Promise,
    // The time limit passes at once.
    setTimeout: (done: (value: unknown) => void, _ms: number, value: unknown) => setImmediate(done, value),
    fetch: network,
    caches: { match: async (path: string) => (saved.includes(path) ? `saved ${path}` : undefined) },
    self: {
      location: { origin: 'https://tez.example' },
      addEventListener: (name: string, handler: Handler) => handlers.set(name, handler),
    },
  };
  runInNewContext(readFileSync('public/sw.js', 'utf8'), context);
  /** Returns 'untouched' when the worker leaves the request to the browser. */
  return async (path: string, mode = 'navigate') => {
    let answer: unknown = 'untouched';
    const request = { url: new URL(path, 'https://tez.example').href, mode };
    handlers.get('fetch')?.({ request, respondWith: (value) => (answer = value) });
    return answer;
  };
}

const down = () => Promise.reject(new TypeError('Failed to fetch'));

test('the counter page opens from the saved copy when the server is down, broken or too slow', async () => {
  expect(await worker(down)('/counter')).toBe('saved /counter');
  expect(await worker(async () => ({ status: 503 }))('/counter')).toBe('saved /counter');
  expect(await worker(() => new Promise(() => {}))('/counter')).toBe('saved /counter');
});

test('a working server always wins over the saved copy, also when it asks for a login', async () => {
  const fresh = { status: 200 };
  expect(await worker(async () => fresh)('/counter')).toBe(fresh);
  const redirect = { status: 0, type: 'opaqueredirect' };
  expect(await worker(async () => redirect)('/counter')).toBe(redirect);
});

test('manager pages, the kitchen, the login and the API are never touched', async () => {
  const open = worker(down);
  for (const path of ['/manager', '/manager/stock', '/head-office', '/kitchen', '/login', '/', '/counter/x']) {
    expect(await open(path), path).toBe('untouched');
  }
  for (const path of ['/api/menu', '/api/orders', '/api/reports/daily', '/counter']) {
    expect(await open(path, 'cors'), path).toBe('untouched');
  }
  expect(await open('https://other.example/counter')).toBe('untouched');
});

test('the worker itself never saves anything', () => {
  expect(readFileSync('public/sw.js', 'utf8')).not.toMatch(/\.(put|add|addAll|open)\(/);
});

test('every file named in the page is found once', () => {
  const html =
    '<link href="/_next/static/media/a.woff2?dpl=1"/><script src="/_next/static/chunks/b.js"></script>' +
    '<script>self.__next_f.push([1,"[\\"/_next/static/chunks/b.js\\",\\"/_next/static/chunks/c.js\\"]"])</script>';
  expect(filesIn(html)).toEqual([
    '/_next/static/media/a.woff2?dpl=1',
    '/_next/static/chunks/b.js',
    '/_next/static/chunks/c.js',
  ]);
});
