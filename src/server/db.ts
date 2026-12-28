import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.ts';
import { SUPABASE_CA } from './supabase-ca.ts';

/**
 * Encryption alone doesn't prove who is on the other side. For Supabase, the server must also show a
 * certificate signed by Supabase for that exact address, or no password is sent.
 */
export function connectionTo(link = '') {
  if (!URL.canParse(link) || !/\.supabase\.(com|co)$/.test(new URL(link).hostname)) return { connectionString: link };
  const url = new URL(link);
  // These would win over the setting below, and they mean "encrypt, but don't check".
  url.searchParams.delete('sslmode');
  url.searchParams.delete('uselibpqcompat');
  return { connectionString: url.href, ssl: { ca: SUPABASE_CA } };
}

// Next.js reloads this file on every edit in development. Keeping the client on `globalThis` stops
// each reload from opening new database connections.
const store = globalThis as { db?: PrismaClient };

export const db = (store.db ??= new PrismaClient({
  adapter: new PrismaPg(connectionTo(process.env.DATABASE_URL)),
}));
