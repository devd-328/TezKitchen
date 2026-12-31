// Sample data: invented restaurant, invented staff. Rows that already exist are left alone,
// so running this twice changes nothing and never overwrites real orders or stock.
import { hashPassword } from '../src/server/password.ts';
import { db } from '../src/server/db.ts';
import { branches, ingredients, menu, SAMPLE_EMAIL, startingMenu, startingStock } from '../src/server/sample-data.ts';

const password = process.env.SEED_PASSWORD ?? '';
if (password.length < 8) throw new Error('Set SEED_PASSWORD in .env to at least 8 characters.');

const staff = [
  { name: 'Sana', role: 'CASHIER', branchId: 'lahore' },
  { name: 'Imran', role: 'KITCHEN', branchId: 'lahore' },
  { name: 'Bilal', role: 'MANAGER', branchId: 'lahore' },
  { name: 'Hira', role: 'CASHIER', branchId: 'karachi' },
  { name: 'Kamran', role: 'KITCHEN', branchId: 'karachi' },
  { name: 'Ayesha', role: 'MANAGER', branchId: 'karachi' },
  { name: 'Zara', role: 'HEAD_OFFICE', branchId: null },
] as const;

const recipes: Record<(typeof menu)[number]['id'], Record<string, number>> = {
  crispy: { bun: 1, fillet: 1, mayo: 20, lettuce: 15 },
  double: { bun: 1, fillet: 2, mayo: 30, lettuce: 20 },
  chicken: { 'chicken-piece': 2 },
  wings: { wing: 6 },
  fries: { potato: 120 },
  slaw: { cabbage: 100, mayo: 25 },
  soft: { cup: 1, cola: 300 },
  water: { 'water-bottle': 1 },
  solo: { bun: 1, fillet: 1, mayo: 20, lettuce: 15, potato: 120, cup: 1, cola: 300 },
  family: { 'chicken-piece': 8, potato: 240, cup: 4, cola: 1200 },
};

const users = await Promise.all(
  staff.map(async (person) => ({
    ...person,
    email: person.name.toLowerCase() + SAMPLE_EMAIL,
    passwordHash: await hashPassword(password),
  })),
);

const skipDuplicates = true;
await db.$transaction([
  db.branch.createMany({ skipDuplicates, data: branches }),
  db.counter.createMany({
    skipDuplicates,
    data: branches.flatMap(({ id }) => ['A', 'B'].map((code) => ({ id: `${id}-${code}`, branchId: id, code }))),
  }),
  db.user.createMany({ skipDuplicates, data: users }),
  db.ingredient.createMany({ skipDuplicates, data: ingredients.map(([id, name, unit]) => ({ id, name, unit })) }),
  db.menuItem.createMany({ skipDuplicates, data: menu.map((item, position) => ({ ...item, position })) }),
  db.recipe.createMany({
    skipDuplicates,
    data: Object.entries(recipes).flatMap(([menuItemId, uses]) =>
      Object.entries(uses).map(([ingredientId, quantityNeeded]) => ({ menuItemId, ingredientId, quantityNeeded })),
    ),
  }),
  db.branchMenuItem.createMany({ skipDuplicates, data: startingMenu }),
  db.branchStock.createMany({ skipDuplicates, data: startingStock }),
]);

await db.$disconnect();
console.log(`Sample data is ready. Log in as ${users.map((user) => user.email).join(', ')}.`);
