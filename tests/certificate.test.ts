import { X509Certificate } from 'node:crypto';
import { expect, test } from 'vitest';
import { connectionTo } from '../src/server/db.ts';
import { SUPABASE_CA } from '../src/server/supabase-ca.ts';

const LINK = 'postgresql://postgres.abc:p%3Fss@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

test('a Supabase link always checks the certificate, whatever the link says', () => {
  for (const end of ['', '?sslmode=require', '?pgbouncer=true&uselibpqcompat=true&sslmode=require', '?sslmode=disable']) {
    const { connectionString, ssl } = connectionTo(LINK + end);
    expect(ssl).toEqual({ ca: SUPABASE_CA });
    expect(connectionString).not.toMatch(/ssl/i);
    expect(connectionString.startsWith(LINK)).toBe(true); // the encoded password is untouched
  }
});

test('other databases keep their own settings, and a lookalike address is not Supabase', () => {
  for (const link of [
    'postgresql://postgres:postgres@localhost:5432/tezkitchen',
    'postgresql://a:b@supabase.com.example.org:5432/x?sslmode=require',
    '',
  ]) {
    expect(connectionTo(link)).toEqual({ connectionString: link });
  }
});

test('the certificate is Supabase’s root, and warns us a year before it runs out', () => {
  const certificate = new X509Certificate(SUPABASE_CA);
  expect(certificate.subject).toContain('Supabase Root 2021 CA');
  const yearLeft = Date.parse(certificate.validTo) - Date.now();
  expect(yearLeft).toBeGreaterThan(365 * 24 * 60 * 60 * 1000);
});
