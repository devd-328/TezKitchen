import { Router } from 'express';
import type { DailyReport } from '../lib/report.ts';
import { salesDay } from '../lib/sales-day.ts';
import { allow, currentUser } from './access.ts';
import { db } from './db.ts';
import { Refused } from './refused.ts';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** The sales day that was asked for, or today's. */
function readDay(date: unknown) {
  if (date === undefined) return new Date(salesDay(new Date()));
  const day = new Date(typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) ? date : NaN);
  // JavaScript turns February 30 into March 2, so the date has to come back unchanged.
  if (Number.isNaN(day.getTime()) || salesDay(day) !== date) throw new Refused(400, 'This date is not right.');
  return day;
}

export const reports = Router();

reports.get('/daily', allow('MANAGER'), async (req, res) => {
  const { branchId } = currentUser(res);
  const day = readDay(req.query.date);
  // Reports use the time the order was taken, so a late offline order counts on its own day.
  const within = { gte: day, lt: new Date(day.getTime() + DAY_MS) };
  const sold = { branchId, placedAt: within, status: { not: 'CANCELLED' as const } };

  const [orders, best, flagged] = await Promise.all([
    db.order.findMany({ where: sold, select: { placedAt: true, total: true, paymentType: true } }),
    db.orderItem.groupBy({
      by: ['menuItemId'],
      where: { order: sold },
      _sum: { quantity: true },
      orderBy: [{ _sum: { quantity: 'desc' } }, { menuItemId: 'asc' }],
      take: 5,
    }),
    db.order.findMany({
      // An order from last night may arrive this morning. It is listed on both days, so nobody misses it.
      where: { branchId, priceFlagged: true, OR: [{ placedAt: within }, { syncedAt: within }] },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        placedAt: true,
        total: true,
        items: { select: { quantity: true, menuItem: { select: { price: true } } } },
      },
      orderBy: { placedAt: 'asc' },
    }),
  ]);
  const names = await db.menuItem.findMany({
    where: { id: { in: best.map((item) => item.menuItemId) } },
    select: { id: true, name: true },
  });

  // The total, the hours and the payments come from the same orders, so the parts always add up to the total.
  const hours = new Map<number, number>();
  const paid = { CASH: 0, CARD: 0 };
  for (const { placedAt, total, paymentType } of orders) {
    paid[paymentType] += total;
    const hour = Math.floor((placedAt.getTime() - day.getTime()) / HOUR_MS);
    hours.set(hour, (hours.get(hour) ?? 0) + total);
  }

  const answer: DailyReport = {
    date: salesDay(day),
    isToday: salesDay(day) === salesDay(new Date()),
    sales: orders.reduce((sum, { total }) => sum + total, 0),
    cash: paid.CASH,
    card: paid.CARD,
    orderCount: orders.length,
    hours: [...hours].map(([hour, sales]) => ({ hour, sales })),
    best: best.map(({ menuItemId, _sum }) => ({
      id: menuItemId,
      name: names.find(({ id }) => id === menuItemId)?.name ?? menuItemId,
      quantity: _sum.quantity ?? 0,
    })),
    flagged: flagged.map(({ items, placedAt, ...order }) => ({
      ...order,
      placedAt: placedAt.toISOString(),
      menuTotal: items.reduce((sum, { quantity, menuItem }) => sum + quantity * menuItem.price, 0),
    })),
  };
  res.json(answer);
});
