import express, { type ErrorRequestHandler } from 'express';
import type { MenuEntry } from '../lib/menu.ts';
import { salesDayStart } from '../lib/sales-day.ts';
import { allow, currentUser, sameSiteOnly } from './access.ts';
import { auth } from './auth.ts';
import { db } from './db.ts';
import { orders } from './orders.ts';
import { Refused } from './refused.ts';
import { reports } from './reports.ts';
import { stock } from './stock.ts';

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
  // `lastCount` is today's highest order number, so numbers carry on if a browser forgets its own.
  res.json(
    await db.$queryRaw`
      SELECT c."id", c."code", coalesce(max(split_part(o."orderNumber", '-', 2)::int), 0) AS "lastCount"
      FROM "Counter" c
      LEFT JOIN "Order" o ON o."counterId" = c."id" AND o."placedAt" >= ${salesDayStart(new Date())}
      WHERE c."branchId" = ${branchId}
      GROUP BY c."id" ORDER BY c."code"`,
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

app.use('/api/orders', orders);
app.use('/api/stock', stock);
app.use('/api/reports', reports);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'There is nothing at this address.' });
});

// Express finds error handlers by their four parameters, so `_next` must stay.
const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof Refused) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  const badRequest = error.status >= 400 && error.status < 500;
  if (!badRequest) console.error(error);
  res
    .status(badRequest ? error.status : 500)
    .json({ error: badRequest ? 'The request could not be read.' : 'Something went wrong. Try again.' });
};
app.use(onError);
