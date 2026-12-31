import { randomUUID } from 'node:crypto';
import { execSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { db } from '../src/server/db.ts';

const counts = async () => ({
  branches: await db.branch.count(),
  counters: await db.counter.count(),
  users: await db.user.count(),
  menu: await db.menuItem.count(),
  deals: await db.menuItem.count({ where: { category: 'DEALS' } }),
  recipes: await db.recipe.count(),
  stock: await db.branchStock.count(),
});

test('the sample data has everything the PRD asks for, and running it twice changes nothing', async () => {
  const before = await counts();
  expect(before).toMatchObject({ branches: 2, counters: 4, users: 7, menu: 10, deals: 2 });

  const bun = { branchId_ingredientId: { branchId: 'lahore', ingredientId: 'bun' } };
  await db.branchStock.update({ where: bun, data: { quantity: 7 } });
  execSync('node prisma/seed.ts', { stdio: 'pipe' });

  expect(await counts()).toEqual(before);
  expect((await db.branchStock.findUniqueOrThrow({ where: bun })).quantity).toBe(7);
  await db.branchStock.update({ where: bun, data: { quantity: 40 } });
});

test('every menu item has a recipe', async () => {
  expect(await db.menuItem.findMany({ where: { recipe: { none: {} } } })).toEqual([]);
});

test('a deal uses the same ingredients as buying its items one by one', async () => {
  const uses = async (items: Record<string, number>) => {
    const total: Record<string, number> = {};
    for (const line of await db.recipe.findMany({ where: { menuItemId: { in: Object.keys(items) } } })) {
      const quantity = line.quantityNeeded * (items[line.menuItemId] ?? 0);
      total[line.ingredientId] = (total[line.ingredientId] ?? 0) + quantity;
    }
    return total;
  };
  expect(await uses({ solo: 1 })).toEqual(await uses({ crispy: 1, fries: 1, soft: 1 }));
  expect(await uses({ family: 1 })).toEqual(await uses({ chicken: 4, fries: 2, soft: 4 }));
});

test('the database refuses a second order with the same browser ID', async () => {
  const cashier = await db.user.findUniqueOrThrow({ where: { email: 'sana@tezkitchen.example' } });
  const order = {
    clientOrderId: randomUUID(),
    orderNumber: 'A-001',
    branchId: 'lahore',
    counterId: 'lahore-A',
    cashierId: cashier.id,
    paymentType: 'CASH',
    total: 550,
    placedAt: new Date(),
  } as const;
  const saved = await db.order.create({ data: order });
  await expect(db.order.create({ data: order })).rejects.toMatchObject({ code: 'P2002' });
  await db.order.delete({ where: { id: saved.id } });
});

test('only head office has no branch', async () => {
  const change = (name: string, data: { role?: 'MANAGER'; branchId?: string | null }) =>
    db.user.update({ where: { email: `${name}@tezkitchen.example` }, data });
  await expect(change('bilal', { branchId: null })).rejects.toThrow('User_only_head_office_has_no_branch');
  await expect(change('zara', { branchId: 'lahore' })).rejects.toThrow('User_only_head_office_has_no_branch');
  await expect(change('zara', { role: 'MANAGER' })).rejects.toThrow('User_only_head_office_has_no_branch');
});

test('every table refuses direct access through Supabase', async () => {
  const open = await db.$queryRaw`
    SELECT relname FROM pg_class
    WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND NOT relrowsecurity`;
  expect(open).toEqual([]);
});
