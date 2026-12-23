import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node prisma/seed.ts' },
  // Migrations need a direct connection. The app itself uses the pooled DATABASE_URL.
  // `generate` needs no database, so a missing link must not stop it.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || '' },
});
