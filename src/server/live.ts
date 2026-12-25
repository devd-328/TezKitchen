import { createPrivateKey, sign } from 'node:crypto';
import type { LiveAccess, LiveEvent } from '../lib/live.ts';

const TOKEN_SECONDS = 60 * 60;
const SEND_MS = 2_000;

const topicOf = (branchId: string) => `branch:${branchId}`;
const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url');

/**
 * What a browser needs to listen to its branch, or null if live messages are not set up. Supabase knows
 * the public half of our key, so it accepts the token. A database rule compares its branch to the channel.
 */
export function liveAccess(branchId: string, now = Date.now()): LiveAccess | null {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publicKey, SUPABASE_SIGNING_KEY: signingKey } = process.env;
  if (!url || !publicKey || !signingKey) return null;

  const jwk = JSON.parse(signingKey);
  const seconds = Math.floor(now / 1000);
  const text = `${encode({ alg: 'ES256', kid: jwk.kid, typ: 'JWT' })}.${encode({
    role: 'authenticated',
    branch_id: branchId,
    iat: seconds,
    exp: seconds + TOKEN_SECONDS,
  })}`;
  const key = createPrivateKey({ key: jwk, format: 'jwk' });
  // Tokens use the short signature form. OpenSSL's own form is longer and would be refused.
  const signature = sign('sha256', Buffer.from(text), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return { url, publicKey, topic: topicOf(branchId), token: `${text}.${signature}`, seconds: TOKEN_SECONDS };
}

/**
 * Tells the branch's open screens that something changed. It carries no details: the screens load those
 * through the API, which checks who is asking. A failure is only logged, because the change is already
 * saved and the screens also reload by themselves.
 */
export async function announce(branchId: string, event: LiveEvent, id: string) {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secretKey } = process.env;
  if (!url || !secretKey) return;
  try {
    const path = `${encodeURIComponent(topicOf(branchId))}/events/${encodeURIComponent(event)}`;
    const res = await fetch(`${url}/realtime/v1/api/broadcast/${path}?private=true`, {
      method: 'POST',
      headers: { apikey: secretKey, 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
      signal: AbortSignal.timeout(SEND_MS),
    });
    if (!res.ok) console.error(`Live message refused: ${res.status}`);
  } catch (error) {
    console.error('Live message not sent.', error);
  }
}
