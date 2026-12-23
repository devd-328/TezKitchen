import { Router } from 'express';
import { db } from './db.ts';
import { checkPassword, hashPassword } from './password.ts';
import { createSession, SESSION_COOKIE, SESSION_HOURS } from './session.ts';

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;

/**
 * Adds one attempt and returns the count. It is one statement, so many guesses sent at the same
 * moment are each counted.
 * shortcut: counts per email only, so someone could lock a cashier out on purpose for 15 minutes.
 * Also count per address if that ever happens.
 */
async function countAttempt(email: string) {
  const [row] = await db.$queryRaw<{ attempts: number }[]>`
    INSERT INTO "LoginLimit" AS l ("email", "attempts", "windowStart") VALUES (${email}, 1, now())
    ON CONFLICT ("email") DO UPDATE SET
      "attempts" = CASE WHEN l."windowStart" < now() - make_interval(mins => ${WINDOW_MINUTES}::int)
        THEN 1 ELSE l."attempts" + 1 END,
      "windowStart" = CASE WHEN l."windowStart" < now() - make_interval(mins => ${WINDOW_MINUTES}::int)
        THEN now() ELSE l."windowStart" END
    RETURNING "attempts"`;
  return row?.attempts ?? 1;
}

// Checked when the email is unknown, so both kinds of failure take the same time and
// nobody can find out which emails exist by measuring.
const unusedHash = hashPassword('no account has this password');

const cookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
} as const;

export const auth = Router();

auth.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const valid = (text: unknown): text is string => typeof text === 'string' && text !== '' && text.length <= 254;
  if (!valid(email) || !valid(password)) {
    res.status(400).json({ error: 'Enter your email and password.' });
    return;
  }

  const address = email.trim().toLowerCase();
  if ((await countAttempt(address)) > MAX_ATTEMPTS) {
    res.status(429).json({ error: `Too many tries. Wait ${WINDOW_MINUTES} minutes, then try again.` });
    return;
  }

  const user = await db.user.findUnique({ where: { email: address } });
  const correct = await checkPassword(password, user?.passwordHash ?? (await unusedHash));
  if (!user || !correct) {
    res.status(401).json({ error: 'The email or password is wrong.' });
    return;
  }

  await db.loginLimit.deleteMany({ where: { email: address } });
  res.cookie(SESSION_COOKIE, createSession(user.id), { ...cookie, maxAge: SESSION_HOURS * 60 * 60 * 1000 });
  res.json({ name: user.name, role: user.role });
});

auth.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, cookie);
  res.status(204).end();
});
