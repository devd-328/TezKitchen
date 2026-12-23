import { createHmac, timingSafeEqual } from 'node:crypto';
import { db } from './db.ts';

export const SESSION_COOKIE = 'session';
export const SESSION_HOURS = 12;

function sign(text: string) {
  const secret = process.env.SESSION_SECRET ?? '';
  if (secret.length < 32) throw new Error('Set SESSION_SECRET to at least 32 characters.');
  return createHmac('sha256', secret).update(text).digest();
}

/** Returns "userId.expiry.signature". Anyone can read it, but nobody can change it without the secret. */
export function createSession(userId: string, now = Date.now()) {
  const text = `${userId}.${now + SESSION_HOURS * 60 * 60 * 1000}`;
  return `${text}.${sign(text).toString('base64url')}`;
}

export function readSession(token: string, now = Date.now()) {
  const [userId = '', expiry = '', signature = ''] = token.split('.');
  const actual = Buffer.from(signature, 'base64url');
  const expected = sign(`${userId}.${expiry}`);
  const valid = actual.length === expected.length && timingSafeEqual(actual, expected);
  return valid && Number(expiry) > now ? userId : null;
}

/**
 * Finds the logged-in user. Role and branch are read from the database on every request, not from
 * the cookie, so removing someone or changing their role works straight away.
 */
export async function findUser(token: string | undefined) {
  const userId = token && readSession(token);
  if (!userId) return null;
  return db.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, role: true, branchId: true, branch: { select: { name: true } } },
  });
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof findUser>>>;
