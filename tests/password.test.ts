import { expect, test } from 'vitest';
import { checkPassword, hashPassword } from '../src/server/password.ts';

test('a password is checked against its hash, and equal passwords get different hashes', async () => {
  const [first, second] = await Promise.all([hashPassword('biryani-2026'), hashPassword('biryani-2026')]);
  expect(first).not.toContain('biryani');
  expect(first).not.toBe(second);
  expect(await checkPassword('biryani-2026', first)).toBe(true);
  expect(await checkPassword('biryani-2025', first)).toBe(false);
  expect(await checkPassword('biryani-2026', '')).toBe(false);
});
