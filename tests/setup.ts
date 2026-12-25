import { execSync } from 'node:child_process';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';

/** Rebuilds the test database from the migrations and sample data before each test run. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? '';
  // This wipes everything, so refuse any database that isn't clearly for tests.
  if (!URL.canParse(url) || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('Set TEST_DATABASE_URL to a database whose name ends in _test.');
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  await db.$executeRawUnsafe('DROP SCHEMA public CASCADE');
  await db.$executeRawUnsafe('CREATE SCHEMA public');
  // Supabase runs on UTC. A database installed in Pakistan doesn't, and would save times 5 hours off.
  await db.$executeRawUnsafe(`ALTER DATABASE "${new URL(url).pathname.slice(1)}" SET timezone TO 'UTC'`);
  await db.$disconnect();

  const env = { ...process.env, DATABASE_URL: url, DIRECT_URL: url, SEED_PASSWORD: 'only-for-tests' };
  execSync('npx prisma migrate deploy', { env, stdio: 'pipe' });
  execSync('node prisma/seed.ts', { env, stdio: 'pipe' });
}
