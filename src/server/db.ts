import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.ts';

// Next.js reloads this file on every edit in development. Keeping the client on `globalThis` stops
// each reload from opening new database connections.
const store = globalThis as { db?: PrismaClient };

export const db = (store.db ??= new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
}));
