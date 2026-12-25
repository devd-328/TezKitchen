import { Router } from 'express';
import type { MenuEntry } from '../lib/menu.ts';
import { allow, currentUser } from './access.ts';
import { db } from './db.ts';
import { announce } from './live.ts';
import { Refused } from './refused.ts';

export const menu = Router();

menu.get('/', allow('CASHIER', 'MANAGER'), async (_req, res) => {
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

menu.patch('/:id/availability', allow('MANAGER'), async (req, res) => {
  const { branchId } = currentUser(res);
  const menuItemId = String(req.params.id);
  // The new state is sent, not "switch it", so a double tap or two managers can't undo each other.
  const isAvailable = req.body?.isAvailable;
  if (typeof isAvailable !== 'boolean') throw new Refused(400, 'Choose on or off.');
  const { count } = await db.branchMenuItem.updateMany({ where: { branchId, menuItemId }, data: { isAvailable } });
  if (count === 0) throw new Refused(404, 'This item is not on your menu.');
  await announce(branchId, 'menu:updated', menuItemId);
  res.json({ id: menuItemId, isAvailable });
});
