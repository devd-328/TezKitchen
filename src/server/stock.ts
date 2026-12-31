import { Router } from 'express';
import { amount, isChange, type StockRow } from '../lib/stock.ts';
import { allow, currentUser } from './access.ts';
import { db } from './db.ts';
import { Refused } from './refused.ts';

export const row = { ingredientId: true, quantity: true, lowStockLevel: true, ingredient: { select: { name: true, unit: true } } } as const;

export const toRow = ({ ingredient, ...rest }: Omit<StockRow, 'name' | 'unit'> & { ingredient: Pick<StockRow, 'name' | 'unit'> }): StockRow => ({
  ...rest,
  ...ingredient,
});

export const stock = Router();

stock.get('/', allow('MANAGER'), async (_req, res) => {
  const { branchId } = currentUser(res);
  const rows = await db.branchStock.findMany({ where: { branchId }, select: row, orderBy: { ingredient: { name: 'asc' } } });
  res.json(rows.map(toRow));
});

stock.patch('/:ingredientId', allow('MANAGER'), async (req, res) => {
  const { branchId } = currentUser(res);
  const ingredientId = String(req.params.ingredientId);
  const change = req.body?.change;
  if (!isChange(change)) throw new Refused(400, 'Enter a whole number, such as 20 or -3.');

  // The database adds the change to whatever is there at that moment, so a sale made meanwhile is kept.
  // Taking away more than there is would be a typing mistake, so that updates nothing.
  const { count } = await db.branchStock.updateMany({
    where: { branchId, ingredientId, quantity: change < 0 ? { gte: -change } : undefined },
    data: { quantity: { increment: change } },
  });
  const now = await db.branchStock.findUnique({ where: { branchId_ingredientId: { branchId, ingredientId } }, select: row });
  if (!now) throw new Refused(404, 'This ingredient was not found.');
  if (count === 0) {
    const left = amount(Math.max(0, now.quantity), now.ingredient.unit);
    throw new Refused(409, `Only ${left} left, so you can’t take away ${amount(-change, now.ingredient.unit)}.`);
  }
  res.json(toRow(now));
});
