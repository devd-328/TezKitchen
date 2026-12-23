import { expect, test } from 'vitest';
import { useApi } from './server.ts';

const api = useApi();

test('the API answers', async () => {
  const res = await api('/api/health');
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});

test('an unknown address is a JSON 404', async () => {
  const res = await api('/api/nothing');
  expect(res.status).toBe(404);
  expect(await res.json()).toHaveProperty('error');
});

test('broken JSON is refused without showing details', async () => {
  const res = await api('/api/health', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"broken',
  });
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: 'The request could not be read.' });
});
