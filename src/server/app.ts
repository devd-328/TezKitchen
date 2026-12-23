import express, { type ErrorRequestHandler } from 'express';
import type { MenuEntry } from '../lib/menu.ts';
import { allow, currentUser, sameSiteOnly } from './access.ts';
import { auth } from './auth.ts';
import { db } from './db.ts';

export const app = express();

app.disable('x-powered-by');
app.use('/api', sameSiteOnly, (_req, res, next) => {
  // Answers depend on who is logged in, so no browser or proxy may keep a copy.
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', auth);

app.get('/api/counters', allow('CASHIER', 'MANAGER'), async (_req, res) => {
  const { branchId } = currentUser(res);
  res.json(
    await db.counter.findMany({ where: { branchId }, select: { id: true, code: true }, orderBy: { code: 'asc' } }),
  );
});

app.get('/api/menu', allow('CASHIER', 'MANAGER'), async (_req, res) => {
  const { branchId } = currentUser(res);
  const items = await db.branchMenuItem.findMany({
    where: { branchId },
    select: {
      isAvailable: true,
      menuItem: { select: { id: true, name: true, category: true, price: true, contents: true } },
    },
    orderBy: { menuItem: { position: 'asc' } },
  });
  res.json(items.map(({ isAvailable, menuItem }): MenuEntry => ({ ...menuItem, isAvailable })));
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'There is nothing at this address.' });
});

// Express finds error handlers by their four parameters, so `_next` must stay.
const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  const badRequest = error.status >= 400 && error.status < 500;
  if (!badRequest) console.error(error);
  res
    .status(badRequest ? error.status : 500)
    .json({ error: badRequest ? 'The request could not be read.' : 'Something went wrong. Try again.' });
};
app.use(onError);
