import { generateKeyPairSync } from 'node:crypto';
import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

if (existsSync('.env')) process.loadEnvFile('.env');
const testDatabase = process.env.TEST_DATABASE_URL ?? '';
const url = 'http://localhost:3100';

/** Only the live message test runs a server here. The other tests check that the app works without one. */
export const PRETEND_SUPABASE_PORT = 3101;
const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const pretendSupabase = {
  SUPABASE_URL: `http://localhost:${PRETEND_SUPABASE_PORT}`,
  SUPABASE_PUBLISHABLE_KEY: 'only-for-tests',
  SUPABASE_SECRET_KEY: 'only-for-tests',
  SUPABASE_SIGNING_KEY: JSON.stringify({ ...privateKey.export({ format: 'jwk' }), kid: 'only-for-tests' }),
};

/** Runs the finished build, because the counter only saves itself for offline use there. */
export default defineConfig({
  testDir: 'tests/browser',
  globalSetup: './tests/setup.ts',
  // The tests share one database, so they run one after another.
  workers: 1,
  forbidOnly: true,
  timeout: 60_000,
  // Chrome is already on the computer and on GitHub's machines, so no browser has to be downloaded.
  use: { baseURL: url, channel: 'chrome', viewport: { width: 1280, height: 800 }, trace: 'retain-on-failure' },
  webServer: {
    command: 'npx next start -p 3100',
    // Ready when a real page answers, because the first page after a start is slow.
    url: `${url}/login`,
    // Never join a server that is already running: it could be using the real database.
    reuseExistingServer: false,
    env: {
      DATABASE_URL: testDatabase,
      SESSION_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
      // Not the real one, so test orders never reach the real screens. See tests/browser/live.spec.ts.
      ...pretendSupabase,
    },
  },
});
