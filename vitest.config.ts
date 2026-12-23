import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

if (existsSync('.env')) process.loadEnvFile('.env');
const testDatabase = process.env.TEST_DATABASE_URL ?? '';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: 'tests/setup.ts',
    env: {
      DATABASE_URL: testDatabase,
      SEED_PASSWORD: 'only-for-tests',
      SESSION_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
    },
    // The files share one test database, so they run one after another.
    fileParallelism: false,
  },
});
